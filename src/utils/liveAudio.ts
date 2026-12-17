export function checkVoiceSupport(): { supported: boolean; reason?: string } {
  if (typeof window === 'undefined') {
    return { supported: false, reason: 'Voice mode is only available in the browser.' };
  }
  if (!navigator.mediaDevices || typeof navigator.mediaDevices.getUserMedia !== 'function') {
    return {
      supported: false,
      reason:
        'Microphone access is unavailable in this browser or context (HTTPS is required). Use text chat below.',
    };
  }
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) {
    return {
      supported: false,
      reason: 'Web Audio API is not supported in this browser. Use text chat below.',
    };
  }
  if (typeof WebSocket === 'undefined') {
    return {
      supported: false,
      reason: 'Real-time WebSocket connections are unavailable in this browser.',
    };
  }
  return { supported: true };
}

export function classifyMicrophoneError(err: unknown): string {
  if (err instanceof DOMException) {
    if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
      return 'Microphone permission was denied. Allow microphone access in your browser site settings or continue with text chat.';
    }
    if (err.name === 'NotFoundError' || err.name === 'DevicesNotFoundError') {
      return 'No microphone was detected on this device. Connect a microphone or switch to text chat.';
    }
    if (err.name === 'NotReadableError' || err.name === 'TrackStartError') {
      return 'Your microphone is currently in use by another app. Close the other app and try again.';
    }
    if (err.name === 'SecurityError') {
      return 'Microphone access requires a secure HTTPS connection.';
    }
  }
  if (err instanceof Error && err.message) {
    return err.message;
  }
  return 'Unable to access the microphone. Please use text chat instead.';
}

export function resampleFloat32(
  input: Float32Array,
  sourceRate: number,
  targetRate: number
): Float32Array {
  if (sourceRate === targetRate || sourceRate <= 0) {
    return input;
  }
  const ratio = sourceRate / targetRate;
  const outputLength = Math.max(1, Math.round(input.length / ratio));
  const output = new Float32Array(outputLength);
  for (let i = 0; i < outputLength; i += 1) {
    const srcIdx = i * ratio;
    const low = Math.floor(srcIdx);
    const high = Math.min(input.length - 1, low + 1);
    const frac = srcIdx - low;
    output[i] = input[low] * (1 - frac) + input[high] * frac;
  }
  return output;
}

export function float32ToPcm16Base64(floatData: Float32Array): string {
  const buffer = new ArrayBuffer(floatData.length * 2);
  const view = new DataView(buffer);
  for (let i = 0; i < floatData.length; i += 1) {
    const clamped = Math.max(-1, Math.min(1, floatData[i]));
    const int16 = clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff;
    view.setInt16(i * 2, int16, true);
  }
  const bytes = new Uint8Array(buffer);
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

export function base64Pcm16ToFloat32(base64: string): Float32Array {
  const binary = atob(base64);
  const byteLength = binary.length;
  const bytes = new Uint8Array(byteLength);
  for (let i = 0; i < byteLength; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  const view = new DataView(bytes.buffer);
  const sampleCount = Math.floor(byteLength / 2);
  const floatData = new Float32Array(sampleCount);
  for (let i = 0; i < sampleCount; i += 1) {
    floatData[i] = view.getInt16(i * 2, true) / 32768;
  }
  return floatData;
}
