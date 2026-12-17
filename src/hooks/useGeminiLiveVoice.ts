import { useCallback, useEffect, useRef, useState } from 'react';
import type { LeadSubmissionOutcome } from '../context/HarisVerseContext.tsx';
import type {
  GroundingCitation,
  LanguageMode,
  VoiceLeadDraft,
  VoicePresetName,
  VoiceSessionTokenResponse,
  VoiceState,
} from '../shared/types.ts';
import {
  base64Pcm16ToFloat32,
  checkVoiceSupport,
  classifyMicrophoneError,
  float32ToPcm16Base64,
  resampleFloat32,
} from '../utils/liveAudio.ts';

interface UseGeminiLiveVoiceOptions {
  languageMode: LanguageMode;
  onFinalizeTurn?: (userText: string, assistantText: string, citations?: GroundingCitation[]) => void;
  onLeadSubmitted?: (outcome: LeadSubmissionOutcome) => void;
}

export function useGeminiLiveVoice({
  languageMode,
  onFinalizeTurn,
  onLeadSubmitted,
}: UseGeminiLiveVoiceOptions) {
  const [voiceState, setVoiceState] = useState<VoiceState>('idle');
  const [isMuted, setIsMuted] = useState(false);
  const [micActive, setMicActive] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [activeVoiceName, setActiveVoiceName] = useState<VoicePresetName>('Zephyr');

  const [liveInputTranscript, setLiveInputTranscript] = useState('');
  const [liveOutputTranscript, setLiveOutputTranscript] = useState('');
  const [searchingQuery, setSearchingQuery] = useState<string | null>(null);
  const [voiceCitations, setVoiceCitations] = useState<GroundingCitation[]>([]);
  const [voiceLeadDraft, setVoiceLeadDraft] = useState<VoiceLeadDraft | null>(null);
  const [voiceLeadOutcome, setVoiceLeadOutcome] = useState<LeadSubmissionOutcome | null>(null);
  const [audioLevels, setAudioLevels] = useState<number[]>(() => new Array(16).fill(0.08));
  const [canReplay, setCanReplay] = useState(false);

  // Refs for WebSocket & Audio callbacks to prevent stale closures
  const wsRef = useRef<WebSocket | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const inputCtxRef = useRef<AudioContext | null>(null);
  const outputCtxRef = useRef<AudioContext | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const inputSourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const inputAnalyserRef = useRef<AnalyserNode | null>(null);
  const outputAnalyserRef = useRef<AnalyserNode | null>(null);
  const nextStartTimeRef = useRef<number>(0);
  const activeSourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());

  const isMutedRef = useRef(false);
  const voiceStateRef = useRef<VoiceState>('idle');
  const currentTurnAudioRef = useRef<string[]>([]);
  const lastTurnAudioRef = useRef<string[]>([]);
  const pendingInputTextRef = useRef('');
  const pendingOutputTextRef = useRef('');
  const pendingCitationsRef = useRef<GroundingCitation[]>([]);
  const animFrameRef = useRef<number | null>(null);

  const onFinalizeTurnRef = useRef(onFinalizeTurn);
  onFinalizeTurnRef.current = onFinalizeTurn;
  const onLeadSubmittedRef = useRef(onLeadSubmitted);
  onLeadSubmittedRef.current = onLeadSubmitted;

  useEffect(() => {
    isMutedRef.current = isMuted;
  }, [isMuted]);

  const updateVoiceState = useCallback((next: VoiceState) => {
    voiceStateRef.current = next;
    setVoiceState(next);
  }, []);

  const stopPlayback = useCallback(() => {
    for (const src of activeSourcesRef.current) {
      try {
        src.stop();
        src.disconnect();
      } catch {
        // Ignore already-stopped nodes
      }
    }
    activeSourcesRef.current.clear();
    if (outputCtxRef.current) {
      nextStartTimeRef.current = outputCtxRef.current.currentTime;
    } else {
      nextStartTimeRef.current = 0;
    }
    if (voiceStateRef.current === 'speaking') {
      updateVoiceState('listening');
    }
  }, [updateVoiceState]);

  const schedulePcmPlayback = useCallback(
    (base64Chunk: string, saveToTurnBuffer: boolean) => {
      const outCtx = outputCtxRef.current;
      if (!outCtx) return;

      if (outCtx.state === 'suspended') {
        void outCtx.resume();
      }

      if (saveToTurnBuffer) {
        currentTurnAudioRef.current.push(base64Chunk);
      }

      const floatSamples = base64Pcm16ToFloat32(base64Chunk);
      if (floatSamples.length === 0) return;

      const audioBuffer = outCtx.createBuffer(1, floatSamples.length, 24000);
      audioBuffer.getChannelData(0).set(floatSamples);

      const source = outCtx.createBufferSource();
      source.buffer = audioBuffer;

      if (outputAnalyserRef.current) {
        source.connect(outputAnalyserRef.current);
      } else {
        source.connect(outCtx.destination);
      }

      const startTime = Math.max(outCtx.currentTime + 0.015, nextStartTimeRef.current);
      source.start(startTime);
      nextStartTimeRef.current = startTime + audioBuffer.duration;

      activeSourcesRef.current.add(source);
      updateVoiceState('speaking');

      source.onended = () => {
        activeSourcesRef.current.delete(source);
        if (
          activeSourcesRef.current.size === 0 &&
          voiceStateRef.current === 'speaking'
        ) {
          updateVoiceState('listening');
        }
      };
    },
    [updateVoiceState]
  );

  const cleanupResources = useCallback(() => {
    if (animFrameRef.current !== null) {
      cancelAnimationFrame(animFrameRef.current);
      animFrameRef.current = null;
    }

    stopPlayback();

    if (wsRef.current) {
      try {
        if (wsRef.current.readyState === WebSocket.OPEN) {
          wsRef.current.send(JSON.stringify({ type: 'end' }));
        }
        wsRef.current.close();
      } catch {
        // Ignore close errors
      }
      wsRef.current = null;
    }

    if (processorRef.current) {
      try {
        processorRef.current.disconnect();
        processorRef.current.onaudioprocess = null;
      } catch {
        // Ignore
      }
      processorRef.current = null;
    }

    if (inputSourceRef.current) {
      try {
        inputSourceRef.current.disconnect();
      } catch {
        // Ignore
      }
      inputSourceRef.current = null;
    }

    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) {
        track.stop();
      }
      streamRef.current = null;
    }
    setMicActive(false);

    if (inputCtxRef.current) {
      void inputCtxRef.current.close().catch(() => {});
      inputCtxRef.current = null;
    }

    if (outputCtxRef.current) {
      void outputCtxRef.current.close().catch(() => {});
      outputCtxRef.current = null;
    }

    inputAnalyserRef.current = null;
    outputAnalyserRef.current = null;
    setAudioLevels(new Array(16).fill(0.08));
  }, [stopPlayback]);

  const startVisualizerLoop = useCallback(() => {
    const freqBuffer = new Uint8Array(32);

    const tick = () => {
      const state = voiceStateRef.current;
      const analyser =
        state === 'speaking' ? outputAnalyserRef.current : inputAnalyserRef.current;

      if (analyser && (state === 'listening' || state === 'speaking')) {
        analyser.getByteFrequencyData(freqBuffer);
        const bars: number[] = [];
        for (let i = 0; i < 16; i += 1) {
          const raw = freqBuffer[i] ?? 0;
          const normalized =
            state === 'listening' && isMutedRef.current
              ? 0.08
              : Math.max(0.08, Math.min(1, raw / 180));
          bars.push(normalized);
        }
        setAudioLevels(bars);
      } else if (state === 'thinking' || state === 'connecting') {
        const t = Date.now() / 220;
        const bars = Array.from({ length: 16 }, (_, i) =>
          Math.max(0.14, 0.25 + 0.2 * Math.sin(t + i * 0.55))
        );
        setAudioLevels(bars);
      } else {
        setAudioLevels(new Array(16).fill(0.08));
      }

      animFrameRef.current = requestAnimationFrame(tick);
    };

    animFrameRef.current = requestAnimationFrame(tick);
  }, []);

  const startVoiceSession = useCallback(async () => {
    const support = checkVoiceSupport();
    if (!support.supported) {
      setErrorMessage(support.reason || 'Voice mode is unsupported.');
      updateVoiceState('error');
      return;
    }

    cleanupResources();
    setErrorMessage(null);
    setLiveInputTranscript('');
    setLiveOutputTranscript('');
    setSearchingQuery(null);
    setVoiceCitations([]);
    setVoiceLeadOutcome(null);
    setIsMuted(false);
    isMutedRef.current = false;
    pendingInputTextRef.current = '';
    pendingOutputTextRef.current = '';
    pendingCitationsRef.current = [];
    currentTurnAudioRef.current = [];
    updateVoiceState('connecting');

    try {
      // Request microphone access strictly upon user action
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });
      streamRef.current = stream;
      setMicActive(true);

      const sessionRes = await fetch('/api/live/session', { method: 'POST' });
      const sessionData = (await sessionRes.json()) as Partial<VoiceSessionTokenResponse> & {
        error?: string;
      };
      if (!sessionRes.ok || !sessionData.token || !sessionData.wsPath) {
        throw new Error(
          sessionData.error || 'Unable to obtain a secure voice session token.'
        );
      }
      if (sessionData.voiceName) {
        setActiveVoiceName(sessionData.voiceName);
      }

      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;

      const inputCtx = new AudioCtx({ sampleRate: 16000 });
      const outputCtx = new AudioCtx({ sampleRate: 24000 });
      inputCtxRef.current = inputCtx;
      outputCtxRef.current = outputCtx;

      if (inputCtx.state === 'suspended') await inputCtx.resume();
      if (outputCtx.state === 'suspended') await outputCtx.resume();

      const inputAnalyser = inputCtx.createAnalyser();
      inputAnalyser.fftSize = 64;
      inputAnalyserRef.current = inputAnalyser;

      const outputAnalyser = outputCtx.createAnalyser();
      outputAnalyser.fftSize = 64;
      outputAnalyser.connect(outputCtx.destination);
      outputAnalyserRef.current = outputAnalyser;

      const source = inputCtx.createMediaStreamSource(stream);
      inputSourceRef.current = source;
      source.connect(inputAnalyser);

      const processor = inputCtx.createScriptProcessor(4096, 1, 1);
      processorRef.current = processor;

      // Silent sink keeps ScriptProcessor firing without mic loopback echo
      const zeroGain = inputCtx.createGain();
      zeroGain.gain.value = 0;
      source.connect(processor);
      processor.connect(zeroGain);
      zeroGain.connect(inputCtx.destination);

      const wsProto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const wsUrl = `${wsProto}//${window.location.host}${sessionData.wsPath}?token=${encodeURIComponent(
        sessionData.token
      )}&lang=${encodeURIComponent(languageMode)}`;

      const ws = new WebSocket(wsUrl);
      wsRef.current = ws;

      ws.onopen = () => {
        startVisualizerLoop();
      };

      processor.onaudioprocess = (event) => {
        if (
          !wsRef.current ||
          wsRef.current.readyState !== WebSocket.OPEN ||
          isMutedRef.current
        ) {
          return;
        }
        const rawFloat = event.inputBuffer.getChannelData(0);
        const resampled = resampleFloat32(rawFloat, inputCtx.sampleRate, 16000);
        const base64Audio = float32ToPcm16Base64(resampled);
        wsRef.current.send(JSON.stringify({ type: 'audio', data: base64Audio }));
      };

      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data as string) as {
            type: string;
            text?: string;
            data?: string;
            query?: string;
            citations?: GroundingCitation[];
            draft?: VoiceLeadDraft;
            outcome?: LeadSubmissionOutcome;
            message?: string;
            reason?: string;
            voiceName?: VoicePresetName;
          };

          if (msg.type === 'ready') {
            if (msg.voiceName) setActiveVoiceName(msg.voiceName);
            updateVoiceState('listening');
          } else if (msg.type === 'input_transcript' && msg.text) {
            pendingInputTextRef.current += msg.text;
            setLiveInputTranscript(pendingInputTextRef.current.trim());
            if (voiceStateRef.current === 'listening') {
              updateVoiceState('thinking');
            }
          } else if (msg.type === 'output_transcript' && msg.text) {
            pendingOutputTextRef.current += msg.text;
            setLiveOutputTranscript(pendingOutputTextRef.current.trim());
          } else if (msg.type === 'audio' && msg.data) {
            setSearchingQuery(null);
            schedulePcmPlayback(msg.data, true);
          } else if (msg.type === 'interrupted') {
            stopPlayback();
            currentTurnAudioRef.current = [];
            pendingOutputTextRef.current = '';
            setLiveOutputTranscript('');
            updateVoiceState('listening');
          } else if (msg.type === 'searching') {
            setSearchingQuery(msg.query || 'latest marketing updates');
            updateVoiceState('thinking');
          } else if (msg.type === 'citations' && msg.citations) {
            pendingCitationsRef.current = msg.citations;
            setVoiceCitations(msg.citations);
          } else if (msg.type === 'lead_draft' && msg.draft) {
            setVoiceLeadDraft(msg.draft);
          } else if (msg.type === 'lead_submitted' && msg.outcome) {
            setVoiceLeadOutcome(msg.outcome);
            setVoiceLeadDraft(null);
            onLeadSubmittedRef.current?.(msg.outcome);
          } else if (msg.type === 'turn_complete') {
            setSearchingQuery(null);
            if (currentTurnAudioRef.current.length > 0) {
              lastTurnAudioRef.current = [...currentTurnAudioRef.current];
              currentTurnAudioRef.current = [];
              setCanReplay(true);
            }
            const userFinal = pendingInputTextRef.current.trim();
            const aiFinal = pendingOutputTextRef.current.trim();
            const cites = pendingCitationsRef.current;
            if (userFinal || aiFinal) {
              onFinalizeTurnRef.current?.(userFinal, aiFinal, cites);
            }
            pendingInputTextRef.current = '';
            pendingOutputTextRef.current = '';
            pendingCitationsRef.current = [];
            if (activeSourcesRef.current.size === 0) {
              updateVoiceState('listening');
            }
          } else if (msg.type === 'error') {
            setErrorMessage(msg.message || 'Voice connection encountered an error.');
            updateVoiceState('error');
          } else if (msg.type === 'session_closed') {
            if (voiceStateRef.current !== 'idle' && voiceStateRef.current !== 'error') {
              setErrorMessage(
                msg.reason || 'Voice session ended. Tap Reconnect or continue with text chat.'
              );
              updateVoiceState('error');
            }
          }
        } catch {
          // Ignore malformed WS message
        }
      };

      ws.onerror = () => {
        setErrorMessage('WebSocket connection lost. You can reconnect or switch to text chat.');
        updateVoiceState('error');
      };

      ws.onclose = () => {
        if (voiceStateRef.current !== 'idle' && voiceStateRef.current !== 'error') {
          setErrorMessage('Voice session disconnected. Tap Reconnect or continue with text chat.');
          updateVoiceState('error');
        }
      };
    } catch (err) {
      cleanupResources();
      setErrorMessage(classifyMicrophoneError(err));
      updateVoiceState('error');
    }
  }, [cleanupResources, languageMode, schedulePcmPlayback, startVisualizerLoop, stopPlayback, updateVoiceState]);

  const endVoiceSession = useCallback(() => {
    cleanupResources();
    lastTurnAudioRef.current = [];
    currentTurnAudioRef.current = [];
    setCanReplay(false);
    setSearchingQuery(null);
    setErrorMessage(null);
    updateVoiceState('idle');
  }, [cleanupResources, updateVoiceState]);

  const toggleMute = useCallback(() => {
    setIsMuted((prev) => {
      const next = !prev;
      isMutedRef.current = next;
      return next;
    });
  }, []);

  const replayLastResponse = useCallback(() => {
    const chunks = lastTurnAudioRef.current;
    if (!chunks.length || !outputCtxRef.current) return;
    stopPlayback();
    for (const chunk of chunks) {
      schedulePcmPlayback(chunk, false);
    }
  }, [schedulePcmPlayback, stopPlayback]);

  const sendVoiceTextMessage = useCallback((text: string) => {
    const trimmed = text.trim();
    if (!trimmed || !wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) return;
    wsRef.current.send(JSON.stringify({ type: 'text', text: trimmed }));
    updateVoiceState('thinking');
  }, [updateVoiceState]);

  // Sync language changes live without reconnecting
  useEffect(() => {
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: 'language_update', languageMode }));
    }
  }, [languageMode]);

  useEffect(() => {
    return () => {
      cleanupResources();
    };
  }, [cleanupResources]);

  return {
    voiceState,
    isMuted,
    micActive,
    errorMessage,
    activeVoiceName,
    liveInputTranscript,
    liveOutputTranscript,
    searchingQuery,
    voiceCitations,
    voiceLeadDraft,
    voiceLeadOutcome,
    audioLevels,
    canReplay,
    startVoiceSession,
    endVoiceSession,
    toggleMute,
    stopSpeaking: stopPlayback,
    replayLastResponse,
    sendVoiceTextMessage,
  };
}
