import React from 'react';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  Globe,
  Loader2,
  MessageCircle,
  MessageSquare,
  Mic,
  MicOff,
  PhoneOff,
  RotateCcw,
  Shield,
  Square,
  Volume2,
} from 'lucide-react';
import { useHarisVerse } from '../context/HarisVerseContext.tsx';
import { useGeminiLiveVoice } from '../hooks/useGeminiLiveVoice.ts';
import type { VoiceState } from '../shared/types.ts';
import { CtaButtonList } from './CtaActions.tsx';

function getStateDisplay(state: VoiceState, isMuted: boolean): {
  label: string;
  helper: string;
  badgeClass: string;
} {
  if (state === 'connecting') {
    return {
      label: 'Connecting',
      helper: 'Establishing secure Gemini Live voice channel...',
      badgeClass: 'border-emerald-500/30 bg-emerald-950/40 text-emerald-300',
    };
  }
  if (state === 'listening') {
    return {
      label: isMuted ? 'Muted' : 'Listening',
      helper: isMuted
        ? 'Microphone is muted. Unmute to speak in English, Malayalam, or Manglish.'
        : 'Speak naturally in English, Malayalam, or Manglish. Interrupt anytime.',
      badgeClass: isMuted
        ? 'border-amber-500/30 bg-amber-950/30 text-amber-200'
        : 'border-emerald-500/40 bg-emerald-950/50 text-emerald-300',
    };
  }
  if (state === 'thinking') {
    return {
      label: 'Thinking',
      helper: 'Processing your question and preparing a spoken response...',
      badgeClass: 'border-emerald-500/30 bg-emerald-950/40 text-emerald-200',
    };
  }
  if (state === 'speaking') {
    return {
      label: 'Speaking',
      helper: 'Playing HarisVerse AI response. Start speaking anytime to interrupt.',
      badgeClass: 'border-emerald-400/50 bg-emerald-900/50 text-white',
    };
  }
  if (state === 'error') {
    return {
      label: 'Error',
      helper: 'Voice session interrupted or unavailable. Retry or switch to text chat.',
      badgeClass: 'border-rose-500/40 bg-rose-950/40 text-rose-200',
    };
  }
  return {
    label: 'Idle',
    helper: 'Tap the microphone button below to begin a live voice conversation.',
    badgeClass: 'border-white/10 bg-[#111614] text-zinc-300',
  };
}

export function VoiceAssistantPanel({
  compact = false,
  onSwitchToText,
}: {
  compact?: boolean;
  onSwitchToText: () => void;
}) {
  const { languageMode, appendVoiceTurn, setLastLeadOutcome } = useHarisVerse();

  const {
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
    stopSpeaking,
    replayLastResponse,
    sendVoiceTextMessage,
  } = useGeminiLiveVoice({
    languageMode,
    onFinalizeTurn: appendVoiceTurn,
    onLeadSubmitted: (outcome) => setLastLeadOutcome(outcome),
  });

  const stateUi = getStateDisplay(voiceState, isMuted);
  const isActiveSession =
    voiceState === 'connecting' ||
    voiceState === 'listening' ||
    voiceState === 'thinking' ||
    voiceState === 'speaking';

  const hasCapturedDraftFields = Boolean(
    voiceLeadDraft &&
      (voiceLeadDraft.fullName ||
        voiceLeadDraft.businessName ||
        voiceLeadDraft.whatsappNumber ||
        voiceLeadDraft.email ||
        voiceLeadDraft.requiredService ||
        voiceLeadDraft.mainGoal)
  );

  return (
    <div
      className={`flex h-full flex-col overflow-y-auto bg-[#0A0A0B] ${
        compact ? 'p-4' : 'mx-auto w-full max-w-3xl p-5 sm:p-8'
      }`}
    >
      {/* Top Status Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] pb-4">
        <div className="flex items-center gap-2.5">
          <span
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium ${stateUi.badgeClass}`}
          >
            {voiceState === 'connecting' || voiceState === 'thinking' ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : voiceState === 'speaking' ? (
              <Volume2 className="h-3.5 w-3.5" />
            ) : voiceState === 'error' ? (
              <AlertCircle className="h-3.5 w-3.5" />
            ) : isMuted ? (
              <MicOff className="h-3.5 w-3.5" />
            ) : (
              <Mic className="h-3.5 w-3.5" />
            )}
            <span>{stateUi.label}</span>
          </span>

          <span className="text-xs text-zinc-400">
            {micActive ? (isMuted ? 'Mic Muted' : 'Mic Active') : 'Mic Off'}
          </span>
          <span className="hidden text-xs text-zinc-500 sm:inline">· Voice: {activeVoiceName}</span>
        </div>

        <button
          type="button"
          onClick={() => {
            endVoiceSession();
            onSwitchToText();
          }}
          className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#111614] px-3 py-1.5 text-xs font-medium text-zinc-200 transition-colors hover:border-emerald-500/40 hover:text-white"
        >
          <MessageSquare className="h-3.5 w-3.5 text-emerald-400" />
          Text Chat
        </button>
      </div>

      {/* Center Animated Mic & Sound Wave Visualizer */}
      <div
        className={`flex flex-col items-center justify-center rounded-2xl border border-white/[0.08] bg-[#111614] text-center ${
          compact ? 'mt-4 px-4 py-6' : 'mt-6 px-6 py-9'
        }`}
      >
        {/* Prominent Animated Microphone Button */}
        <div className="relative flex items-center justify-center">
          {isActiveSession && !isMuted && (
            <span
              aria-hidden="true"
              className="absolute h-24 w-24 rounded-full border border-emerald-400/35 motion-safe:animate-ping"
              style={{ animationDuration: '2.2s' }}
            />
          )}
          <button
            type="button"
            onClick={() => {
              if (voiceState === 'idle' || voiceState === 'error') {
                void startVoiceSession();
              } else {
                toggleMute();
              }
            }}
            aria-label={
              voiceState === 'idle' || voiceState === 'error'
                ? 'Start real-time voice conversation'
                : isMuted
                  ? 'Unmute microphone'
                  : 'Mute microphone'
            }
            className={`relative z-10 flex h-20 w-20 items-center justify-center rounded-full border transition-transform duration-150 hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300 ${
              voiceState === 'error'
                ? 'border-rose-400/40 bg-rose-900/50 text-white'
                : isMuted
                  ? 'border-amber-400/40 bg-amber-900/40 text-amber-200'
                  : 'emerald-ring-glow border-emerald-400/50 bg-gradient-to-br from-emerald-800 via-emerald-600 to-emerald-500 text-white'
            }`}
          >
            {voiceState === 'connecting' ? (
              <Loader2 className="h-8 w-8 animate-spin" />
            ) : isMuted ? (
              <MicOff className="h-8 w-8" />
            ) : (
              <Mic className="h-8 w-8" />
            )}
          </button>
        </div>

        {/* Audio Visualizer Sound Waves */}
        <div
          aria-hidden="true"
          className="mt-5 flex h-10 items-center justify-center gap-1"
        >
          {audioLevels.map((level, idx) => (
            <span
              key={idx}
              className={`w-1.5 rounded-full transition-all duration-75 ${
                voiceState === 'speaking'
                  ? 'bg-emerald-300'
                  : voiceState === 'listening' && !isMuted
                    ? 'bg-emerald-500'
                    : voiceState === 'thinking' || voiceState === 'connecting'
                      ? 'bg-emerald-600/70'
                      : 'bg-zinc-700'
              }`}
              style={{ height: `${Math.round(6 + level * 32)}px` }}
            />
          ))}
        </div>

        <p className="mt-3 max-w-md text-xs leading-relaxed text-zinc-300">
          {searchingQuery ? `Searching live web sources for "${searchingQuery}"...` : stateUi.helper}
        </p>

        {/* Voice Controls Bar */}
        <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
          {(voiceState === 'idle' || voiceState === 'error') && (
            <button
              type="button"
              onClick={() => void startVoiceSession()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-emerald-500"
            >
              <Mic className="h-3.5 w-3.5" />
              {voiceState === 'error' ? 'Reconnect Voice' : 'Start Voice Chat'}
            </button>
          )}

          {isActiveSession && (
            <>
              <button
                type="button"
                onClick={toggleMute}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium transition-colors ${
                  isMuted
                    ? 'border-amber-500/40 bg-amber-950/30 text-amber-200 hover:bg-amber-900/40'
                    : 'border-white/15 bg-[#0A0A0B] text-zinc-200 hover:border-emerald-500/40'
                }`}
              >
                {isMuted ? <Mic className="h-3.5 w-3.5" /> : <MicOff className="h-3.5 w-3.5" />}
                {isMuted ? 'Unmute' : 'Mute'}
              </button>

              {voiceState === 'speaking' && (
                <button
                  type="button"
                  onClick={stopSpeaking}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/40 bg-emerald-950/40 px-3 py-2 text-xs font-medium text-emerald-200 hover:bg-emerald-900/50"
                >
                  <Square className="h-3 w-3 fill-current" />
                  Stop Speaking
                </button>
              )}

              <button
                type="button"
                disabled={!canReplay || voiceState === 'speaking'}
                onClick={replayLastResponse}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#0A0A0B] px-3 py-2 text-xs font-medium text-zinc-200 hover:border-emerald-500/40 disabled:opacity-40"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Replay
              </button>

              <button
                type="button"
                onClick={endVoiceSession}
                className="inline-flex items-center gap-1.5 rounded-lg border border-rose-500/40 bg-rose-950/35 px-3 py-2 text-xs font-medium text-rose-200 hover:bg-rose-900/45"
              >
                <PhoneOff className="h-3.5 w-3.5" />
                Stop Mic & End
              </button>
            </>
          )}
        </div>
      </div>

      {/* Error & Fallback Banner */}
      {errorMessage && (
        <div
          role="alert"
          className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-500/35 bg-rose-950/25 p-3.5 text-xs text-rose-200"
        >
          <div className="flex items-start gap-2">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
            <span>{errorMessage}</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void startVoiceSession()}
              className="rounded-md bg-rose-800/60 px-2.5 py-1.5 font-medium text-white hover:bg-rose-700/70"
            >
              Retry Voice
            </button>
            <button
              type="button"
              onClick={() => {
                endVoiceSession();
                onSwitchToText();
              }}
              className="rounded-md border border-white/15 px-2.5 py-1.5 font-medium text-white hover:bg-white/10"
            >
              Use Text Chat
            </button>
          </div>
        </div>
      )}

      {/* Live Speech & AI Transcripts */}
      {(liveInputTranscript || liveOutputTranscript) && (
        <div className="mt-4 space-y-3">
          {liveInputTranscript && (
            <div className="rounded-xl border border-white/[0.08] bg-[#0E1110] p-3.5">
              <p className="text-[11px] font-medium text-zinc-400">You (Live Transcript)</p>
              <p className="mt-1 text-sm leading-relaxed text-white">{liveInputTranscript}</p>
            </div>
          )}
          {liveOutputTranscript && (
            <div className="rounded-xl border border-emerald-500/25 bg-[#111614] p-3.5">
              <p className="text-[11px] font-medium text-emerald-400">
                HarisVerse AI (Spoken Reply)
              </p>
              <p className="mt-1 text-sm leading-relaxed text-[#E6ECE9]">
                {liveOutputTranscript}
              </p>
            </div>
          )}
        </div>
      )}

      {/* Grounded Citations from Live Voice Search */}
      {voiceCitations.length > 0 && (
        <div className="mt-4 rounded-xl border border-white/[0.08] bg-[#111614] p-3.5">
          <p className="mb-2 flex items-center gap-1.5 text-xs font-medium text-emerald-400">
            <Globe className="h-3.5 w-3.5" />
            Verified Google Search Sources
          </p>
          <div className="flex flex-wrap gap-1.5">
            {voiceCitations.map((c) => (
              <a
                key={c.url}
                href={c.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded-md border border-white/10 bg-[#0A0A0B] px-2.5 py-1 text-xs text-zinc-300 hover:border-emerald-500/40 hover:text-emerald-300"
              >
                <span className="max-w-[200px] truncate">{c.title}</span>
                <ExternalLink className="h-3 w-3 shrink-0" />
              </a>
            ))}
          </div>
        </div>
      )}

      {/* Live Voice-Captured Lead Draft */}
      {hasCapturedDraftFields && !voiceLeadOutcome && voiceLeadDraft && (
        <div className="mt-4 rounded-xl border border-emerald-500/30 bg-[#111614] p-4 text-xs">
          <p className="font-semibold text-emerald-400">Captured Voice Enquiry Draft</p>
          <p className="mt-0.5 text-zinc-400">
            HarisVerse AI will read these back and ask for your consent before submitting.
          </p>
          <div className="mt-3 grid gap-1.5 sm:grid-cols-2">
            {voiceLeadDraft.fullName && (
              <div>
                <span className="text-zinc-500">Name: </span>
                <span className="text-white">{voiceLeadDraft.fullName}</span>
              </div>
            )}
            {voiceLeadDraft.businessName && (
              <div>
                <span className="text-zinc-500">Business: </span>
                <span className="text-white">{voiceLeadDraft.businessName}</span>
              </div>
            )}
            {voiceLeadDraft.whatsappNumber && (
              <div>
                <span className="text-zinc-500">WhatsApp: </span>
                <span className="font-mono text-white">{voiceLeadDraft.whatsappNumber}</span>
              </div>
            )}
            {voiceLeadDraft.email && (
              <div>
                <span className="text-zinc-500">Email: </span>
                <span className="text-white">{voiceLeadDraft.email}</span>
              </div>
            )}
            {voiceLeadDraft.requiredService && (
              <div>
                <span className="text-zinc-500">Service: </span>
                <span className="text-emerald-300">{voiceLeadDraft.requiredService}</span>
              </div>
            )}
            {voiceLeadDraft.businessWebsite && (
              <div>
                <span className="text-zinc-500">Website: </span>
                <span className="text-zinc-200">{voiceLeadDraft.businessWebsite}</span>
              </div>
            )}
          </div>
          {voiceLeadDraft.mainGoal && (
            <div className="mt-2 border-t border-white/[0.06] pt-2">
              <span className="text-zinc-500">Goal: </span>
              <span className="text-zinc-200">{voiceLeadDraft.mainGoal}</span>
            </div>
          )}

          {isActiveSession &&
            voiceLeadDraft.fullName &&
            voiceLeadDraft.businessName &&
            voiceLeadDraft.whatsappNumber &&
            voiceLeadDraft.email &&
            voiceLeadDraft.requiredService &&
            voiceLeadDraft.mainGoal && (
              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() =>
                    sendVoiceTextMessage(
                      'Yes, I confirm my details and give consent to submit this enquiry to Muhammed Haris.'
                    )
                  }
                  className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-emerald-500"
                >
                  Confirm & Submit Enquiry
                </button>
              </div>
            )}
        </div>
      )}

      {/* Voice Lead Submission Result (Email + WhatsApp Click-to-Chat) */}
      {voiceLeadOutcome && (
        <div className="mt-4 rounded-xl border border-emerald-500/35 bg-[#111614] p-4 text-xs">
          <div className="flex items-center gap-2 text-emerald-400">
            <CheckCircle2 className="h-4 w-4" />
            <span className="font-semibold text-white">
              Voice Enquiry Submitted ({voiceLeadOutcome.leadId})
            </span>
          </div>
          <div
            className={`mt-2.5 rounded-lg border p-3 ${
              voiceLeadOutcome.emailNotificationStatus === 'sent'
                ? 'border-emerald-500/25 bg-emerald-950/30 text-emerald-200'
                : 'border-amber-500/30 bg-amber-950/25 text-amber-200'
            }`}
          >
            <div className="mb-1 flex items-center gap-1.5 font-medium">
              {voiceLeadOutcome.emailNotificationStatus === 'sent' ? (
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
              ) : (
                <AlertTriangle className="h-3.5 w-3.5 text-amber-400" />
              )}
              <span>
                {voiceLeadOutcome.emailNotificationStatus === 'sent'
                  ? 'Email Notification Sent'
                  : 'Email Setup Notice'}
              </span>
            </div>
            <p>{voiceLeadOutcome.emailNotificationNote}</p>
          </div>
          <div className="mt-3">
            <a
              href={voiceLeadOutcome.whatsappPrefillUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-3.5 py-2 font-medium text-white hover:bg-emerald-500"
            >
              <MessageCircle className="h-3.5 w-3.5" />
              Review & Send on WhatsApp
              <ExternalLink className="h-3 w-3" />
            </a>
          </div>
        </div>
      )}

      {/* Contextual CTA Shortcuts & Privacy Notice */}
      <div className="mt-auto space-y-3 pt-5">
        <div className="border-t border-white/[0.08] pt-4">
          <p className="mb-2 text-[11px] font-medium text-zinc-400">Quick Actions</p>
          <CtaButtonList ctaIds={['whatsapp', 'consultation', 'quote']} inChat />
        </div>

        <div className="flex items-start gap-2 rounded-xl border border-white/[0.06] bg-[#0E1110] px-3.5 py-2.5 text-[11px] text-zinc-400">
          <Shield className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
          <span>
            Privacy Notice: Microphone permission is requested only when you activate Voice Mode.
            Audio streams live for real-time replies and is never recorded or stored permanently.
          </span>
        </div>
      </div>
    </div>
  );
}
