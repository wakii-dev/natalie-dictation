import type { AccentCode, VocabItem } from '../data/flyersDecks';
import { speakEnglish, speakEnglishPromise, stopSpeaking } from './speech';

let sharedAudioEl: HTMLAudioElement | null = null;
let sharedAudioSrc = '';
let sharedAudioCtx: AudioContext | null = null;
let sharedAnalyser: AnalyserNode | null = null;
let sharedSourceNode: MediaElementAudioSourceNode | null = null;
let sharedTimeDomainBuf: Uint8Array<ArrayBuffer> | null = null;
let analyserFailed = false;
let smoothedAmplitude = 0;
let activeStopTimer: number | null = null;
let activePrecisionTimer: number | null = null;
let activeTimeUpdateHandler: (() => void) | null = null;
let activeEndedHandler: (() => void) | null = null;
let activeSeekedHandler: (() => void) | null = null;
let activePlayCancel: (() => void) | null = null;

function isSameOriginAudioUrl(src: string): boolean {
  if (!src) return false;
  if (src.startsWith('/') || src.startsWith('data:') || src.startsWith('blob:')) return true;
  if (typeof window === 'undefined') return false;
  try {
    return new URL(src, window.location.href).origin === window.location.origin;
  } catch {
    return false;
  }
}

function ensureAudioAnalyser(audio: HTMLAudioElement, src: string): void {
  if (analyserFailed || typeof window === 'undefined') return;
  if (!isSameOriginAudioUrl(src)) return;
  try {
    if (!sharedAudioCtx) {
      const AudioCtxCtor =
        window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtxCtor) {
        analyserFailed = true;
        return;
      }
      sharedAudioCtx = new AudioCtxCtor();
    }
    if (!sharedAnalyser) {
      sharedAnalyser = sharedAudioCtx.createAnalyser();
      sharedAnalyser.fftSize = 256;
      sharedAnalyser.smoothingTimeConstant = 0.45;
      sharedTimeDomainBuf = new Uint8Array(new ArrayBuffer(sharedAnalyser.frequencyBinCount));
    }
    if (!sharedSourceNode) {
      sharedSourceNode = sharedAudioCtx.createMediaElementSource(audio);
      sharedSourceNode.connect(sharedAnalyser);
      sharedAnalyser.connect(sharedAudioCtx.destination);
    }
    if (sharedAudioCtx.state === 'suspended') {
      void sharedAudioCtx.resume().catch(() => {
        // ignore autoplay resume rejection
      });
    }
  } catch {
    analyserFailed = true;
  }
}

function clearAudioSegmentListeners(): void {
  if (activeStopTimer !== null && typeof window !== 'undefined') {
    window.clearTimeout(activeStopTimer);
    activeStopTimer = null;
  }
  if (activePrecisionTimer !== null && typeof window !== 'undefined') {
    window.clearInterval(activePrecisionTimer);
    activePrecisionTimer = null;
  }
  if (sharedAudioEl && activeTimeUpdateHandler) {
    sharedAudioEl.removeEventListener('timeupdate', activeTimeUpdateHandler);
    activeTimeUpdateHandler = null;
  }
  if (sharedAudioEl && activeEndedHandler) {
    sharedAudioEl.removeEventListener('ended', activeEndedHandler);
    activeEndedHandler = null;
  }
  if (sharedAudioEl && activeSeekedHandler) {
    sharedAudioEl.removeEventListener('seeked', activeSeekedHandler);
    activeSeekedHandler = null;
  }
  if (activePlayCancel) {
    const cancel = activePlayCancel;
    activePlayCancel = null;
    cancel();
  }
}

export function stopDictationAudio(): void {
  clearAudioSegmentListeners();
  smoothedAmplitude = 0;
  if (sharedAudioEl) {
    try {
      sharedAudioEl.pause();
    } catch {
      // ignore
    }
  }
  stopSpeaking();
}

function getOrCreateAudioEl(src: string): HTMLAudioElement {
  if (!sharedAudioEl) {
    sharedAudioEl = new Audio();
    sharedAudioEl.preload = 'auto';
  }
  if (sharedAudioSrc !== src) {
    // Set crossOrigin only for same-origin URLs so remote hosts without CORS still play cleanly
    if (isSameOriginAudioUrl(src)) {
      sharedAudioEl.crossOrigin = 'anonymous';
    } else {
      sharedAudioEl.removeAttribute('crossorigin');
    }
    sharedAudioEl.src = src;
    sharedAudioSrc = src;
    sharedAudioEl.load();
  }
  return sharedAudioEl;
}

export function preloadDictationAudio(audioUrl?: string | null): void {
  if (!audioUrl) return;
  try {
    getOrCreateAudioEl(audioUrl);
  } catch {
    // ignore preload errors
  }
}

export function getSharedAudioCurrentTime(): number | null {
  if (!sharedAudioEl || sharedAudioEl.paused) return null;
  const t = sharedAudioEl.currentTime;
  return Number.isFinite(t) ? t : null;
}

export function getSharedAudioAmplitude(): number | null {
  if (
    analyserFailed ||
    !sharedAudioEl ||
    sharedAudioEl.paused ||
    !sharedAnalyser ||
    !sharedTimeDomainBuf ||
    !sharedAudioCtx ||
    sharedAudioCtx.state !== 'running'
  ) {
    smoothedAmplitude = 0;
    return null;
  }
  try {
    sharedAnalyser.getByteTimeDomainData(sharedTimeDomainBuf);
    let sumSq = 0;
    for (let i = 0; i < sharedTimeDomainBuf.length; i += 1) {
      const norm = (sharedTimeDomainBuf[i] - 128) / 128;
      sumSq += norm * norm;
    }
    const rms = Math.sqrt(sumSq / sharedTimeDomainBuf.length);
    const boosted = Math.min(1, Math.max(0, rms * 3.4));
    const coeff = boosted > smoothedAmplitude ? 0.55 : 0.24;
    smoothedAmplitude += (boosted - smoothedAmplitude) * coeff;
    return smoothedAmplitude;
  } catch {
    return null;
  }
}

export async function playItemSegmentPromise(params: {
  item: VocabItem;
  audioUrl?: string | null;
  accent?: AccentCode;
  rate?: number;
  loop?: boolean;
  signal?: AbortSignal;
}): Promise<void> {
  const { item, audioUrl, accent = 'en-GB', rate = 0.95, loop = false, signal } = params;

  stopDictationAudio();

  if (signal?.aborted) return;

  const hasValidAudio =
    Boolean(audioUrl) &&
    typeof item.startSec === 'number' &&
    typeof item.endSec === 'number' &&
    item.endSec > item.startSec;

  if (!hasValidAudio || !audioUrl) {
    await speakEnglishPromise(item.en, { rate, accent, speaker: item.speaker }, signal);
    if (loop && !signal?.aborted) {
      await new Promise((r) => setTimeout(r, 450));
      if (!signal?.aborted) {
        await playItemSegmentPromise(params);
      }
    }
    return;
  }

  return new Promise((resolve) => {
    let settled = false;
    const audio = getOrCreateAudioEl(audioUrl);
    const startSec = Math.max(0, item.startSec ?? 0);
    const endSec = Math.max(startSec + 0.35, item.endSec ?? startSec + 3);

    const finish = (useFallback = false) => {
      if (settled) return;
      settled = true;
      clearAudioSegmentListeners();
      smoothedAmplitude = 0;
      signal?.removeEventListener('abort', onAbort);
      try {
        audio.pause();
      } catch {
        // ignore
      }
      if (useFallback && !signal?.aborted) {
        void speakEnglishPromise(item.en, { rate, accent, speaker: item.speaker }, signal).then(resolve);
      } else {
        resolve();
      }
    };

    const onAbort = () => finish(false);
    signal?.addEventListener('abort', onAbort, { once: true });
    activePlayCancel = () => finish(false);

    const startPlayback = () => {
      if (settled || signal?.aborted) {
        finish(false);
        return;
      }

      let seekReady = Math.abs(audio.currentTime - startSec) <= 0.35;
      try {
        audio.playbackRate = Math.min(2, Math.max(0.5, rate));
        if (!seekReady || Math.abs(audio.currentTime - startSec) > 0.08) {
          audio.currentTime = startSec;
          seekReady = !audio.seeking && Math.abs(audio.currentTime - startSec) <= 0.35;
        }
      } catch {
        // ignore seek error before metadata ready
      }

      const handleSeeked = () => {
        seekReady = true;
      };

      const checkBoundary = () => {
        if (settled) return;
        if (!seekReady) {
          if (!audio.seeking && Math.abs(audio.currentTime - startSec) <= 0.6) {
            seekReady = true;
          } else {
            return;
          }
        }
        if (audio.seeking) return;
        if (audio.currentTime >= endSec - 0.015) {
          if (loop && !signal?.aborted) {
            audio.currentTime = startSec;
          } else {
            finish(false);
          }
        }
      };

      const handleEnded = () => {
        if (loop && !signal?.aborted) {
          audio.currentTime = startSec;
          void audio.play().catch(() => finish(true));
        } else {
          finish(false);
        }
      };

      activeSeekedHandler = handleSeeked;
      activeTimeUpdateHandler = checkBoundary;
      activeEndedHandler = handleEnded;
      audio.addEventListener('seeked', handleSeeked);
      audio.addEventListener('timeupdate', checkBoundary);
      audio.addEventListener('ended', handleEnded);
      activePrecisionTimer = window.setInterval(checkBoundary, 25);

      const expectedDurationMs = Math.max(
        2000,
        Math.round(((endSec - startSec) / Math.max(rate, 0.5)) * 1000) + 1500
      );

      ensureAudioAnalyser(audio, audioUrl);

      audio
        .play()
        .then(() => {
          if (!settled && !loop) {
            activeStopTimer = window.setTimeout(() => finish(false), expectedDurationMs);
          }
        })
        .catch(() => {
          finish(true);
        });
    };

    if (audio.readyState >= 1) {
      startPlayback();
    } else {
      const onLoaded = () => {
        audio.removeEventListener('loadedmetadata', onLoaded);
        audio.removeEventListener('error', onErr);
        startPlayback();
      };
      const onErr = () => {
        audio.removeEventListener('loadedmetadata', onLoaded);
        audio.removeEventListener('error', onErr);
        finish(true);
      };
      audio.addEventListener('loadedmetadata', onLoaded);
      audio.addEventListener('error', onErr);
    }
  });
}

export function playItemSegment(params: {
  item: VocabItem;
  audioUrl?: string | null;
  accent?: AccentCode;
  rate?: number;
  loop?: boolean;
  onStart?: () => void;
  onEnd?: () => void;
}): () => void {
  const controller = new AbortController();
  params.onStart?.();

  if (
    !params.audioUrl ||
    typeof params.item.startSec !== 'number' ||
    typeof params.item.endSec !== 'number' ||
    params.item.endSec <= params.item.startSec
  ) {
    stopDictationAudio();
    speakEnglish(params.item.en, {
      rate: params.rate ?? 0.92,
      accent: params.accent ?? 'en-GB',
      speaker: params.item.speaker,
    });
    const estMs = Math.max(1200, Math.round((params.item.en.length * 80) / Math.max(params.rate ?? 0.92, 0.5)));
    const timer = window.setTimeout(() => params.onEnd?.(), estMs);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
      stopDictationAudio();
    };
  }

  void playItemSegmentPromise({ ...params, signal: controller.signal }).finally(() => {
    params.onEnd?.();
  });

  return () => {
    controller.abort();
    stopDictationAudio();
  };
}
