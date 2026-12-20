import type { AccentCode } from '../data/flyersDecks';
import { resolveCharacterVoiceProfile } from './characterVoices';

export interface SpeakOptions {
  rate?: number;
  accent?: AccentCode;
  speaker?: string;
}

const FEMALE_NAME_HINTS = [
  'natalie', 'ms natalie', 'như', 'nhu', 'grace', 'maya', 'chloe',
  'lucy', 'emma', 'anna', 'sara', 'sarah', 'mary', 'amy', 'lily', 'emily',
  'katy', 'kate', 'sophie', 'mia', 'olivia', 'mom', 'mum', 'mother', 'girl',
  'woman', 'mrs', 'ms', 'miss', 'cô', 'minh anh', 'linh', 'hoa', 'mai', 'lan',
  'speaker b', 'b',
];

const MALE_NAME_HINTS = [
  'daniel', 'finn', 'leo', 'carter',
  'tom', 'ben', 'jack', 'john', 'peter', 'alex', 'sam', 'david', 'harry',
  'george', 'oliver', 'dad', 'father', 'boy', 'man', 'mr', 'sir', 'thầy',
  'speaker a', 'a',
];

const FEMALE_VOICE_RE =
  /female|libby|sonia|maisie|samantha|victoria|karen|zira|hazel|serena|susan|aria|jenny|ava|kate|moira|tessa|fiona|veena|allison|nicky|martha|stephanie|google uk english female|google us english/i;

const MALE_VOICE_RE =
  /\bmale\b|ryan|daniel|george|david|mark|alex|guy|oliver|arthur|thomas|alfie|google uk english male/i;

let pendingSpeakTimer: number | null = null;

function clearPendingSpeakTimer(): void {
  if (pendingSpeakTimer !== null && typeof window !== 'undefined') {
    window.clearTimeout(pendingSpeakTimer);
    pendingSpeakTimer = null;
  }
}

function clamp(val: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, val));
}

function detectSpeakerGender(speaker?: string): 'female' | 'male' | null {
  if (!speaker) return null;
  const clean = speaker.trim().toLowerCase().replace(/[.,!?]+/g, ' ').replace(/\s+/g, ' ').trim();
  if (FEMALE_NAME_HINTS.some((hint) => clean === hint || clean.startsWith(`${hint} `) || clean.endsWith(` ${hint}`))) {
    return 'female';
  }
  if (MALE_NAME_HINTS.some((hint) => clean === hint || clean.startsWith(`${hint} `) || clean.endsWith(` ${hint}`))) {
    return 'male';
  }
  return null;
}

function pickVoiceAndPitch(
  accent: AccentCode = 'en-GB',
  speaker?: string
): { voice?: SpeechSynthesisVoice; pitch: number; rateMultiplier: number } {
  const profile = resolveCharacterVoiceProfile(speaker);
  const gender = profile?.gender ?? detectSpeakerGender(speaker);
  const rateMultiplier = profile?.rateMultiplier ?? 1;
  const fallbackPitch = profile?.fallbackPitch ?? (gender === 'female' ? 1.16 : gender === 'male' ? 0.88 : 1);
  const matchedPitch = profile?.pitch ?? (gender === 'female' ? 1.04 : gender === 'male' ? 0.96 : 1);

  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return { pitch: clamp(fallbackPitch, 0.7, 1.4), rateMultiplier };
  }
  const voices = window.speechSynthesis.getVoices();
  if (voices.length === 0) {
    return { pitch: clamp(fallbackPitch, 0.7, 1.4), rateMultiplier };
  }

  const langPrefix = accent.toLowerCase();
  const allEngPool = voices.filter((v) => v.lang.toLowerCase().startsWith('en'));
  const exactPool = allEngPool.filter((v) => v.lang.toLowerCase().replace('_', '-') === langPrefix);
  const engPool = exactPool.length > 0 ? exactPool : allEngPool;
  if (engPool.length === 0) {
    return { pitch: clamp(fallbackPitch, 0.7, 1.4), rateMultiplier };
  }

  // 1) Try character-specific ordered voice preferences first (exact accent, then any en-*)
  if (profile) {
    for (const pattern of profile.preferredVoices) {
      const exactHit = engPool.find((v) => pattern.test(v.name));
      if (exactHit) return { voice: exactHit, pitch: clamp(matchedPitch, 0.7, 1.4), rateMultiplier };
    }
    for (const pattern of profile.preferredVoices) {
      const anyEngHit = allEngPool.find((v) => pattern.test(v.name));
      if (anyEngHit) return { voice: anyEngHit, pitch: clamp(matchedPitch, 0.7, 1.4), rateMultiplier };
    }
  }

  // 2) Fallback to gender-matched voice in exact accent, then across all en-* voices
  if (gender === 'female') {
    const exactMatch = engPool.find((v) => FEMALE_VOICE_RE.test(v.name) && !MALE_VOICE_RE.test(v.name));
    if (exactMatch) return { voice: exactMatch, pitch: clamp(matchedPitch, 0.7, 1.4), rateMultiplier };
    const anyEngMatch = allEngPool.find((v) => FEMALE_VOICE_RE.test(v.name) && !MALE_VOICE_RE.test(v.name));
    if (anyEngMatch) return { voice: anyEngMatch, pitch: clamp(matchedPitch, 0.7, 1.4), rateMultiplier };
    return { voice: engPool[0], pitch: clamp(fallbackPitch, 0.7, 1.4), rateMultiplier };
  }

  if (gender === 'male') {
    const exactMatch = engPool.find((v) => MALE_VOICE_RE.test(v.name) && !/female/i.test(v.name));
    if (exactMatch) return { voice: exactMatch, pitch: clamp(matchedPitch, 0.7, 1.4), rateMultiplier };
    const anyEngMatch = allEngPool.find((v) => MALE_VOICE_RE.test(v.name) && !/female/i.test(v.name));
    if (anyEngMatch) return { voice: anyEngMatch, pitch: clamp(matchedPitch, 0.7, 1.4), rateMultiplier };
    return { voice: engPool[0], pitch: clamp(fallbackPitch, 0.7, 1.4), rateMultiplier };
  }

  return { voice: engPool[0], pitch: 1, rateMultiplier };
}

function resolveOptions(rateOrOpts: number | SpeakOptions = 0.92): SpeakOptions {
  if (typeof rateOrOpts === 'number') {
    return { rate: rateOrOpts, accent: 'en-GB' };
  }
  return {
    rate: rateOrOpts.rate ?? 0.92,
    accent: rateOrOpts.accent ?? 'en-GB',
    speaker: rateOrOpts.speaker,
  };
}

export function speakEnglish(text: string, rateOrOptions: number | SpeakOptions = 0.92): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window) || !text.trim()) {
    return;
  }

  const opts = resolveOptions(rateOrOptions);
  const accent = opts.accent || 'en-GB';
  const rate = opts.rate ?? 0.92;

  try {
    clearPendingSpeakTimer();
    const wasBusy = window.speechSynthesis.speaking || window.speechSynthesis.pending;
    window.speechSynthesis.cancel();

    const triggerSpeak = () => {
      pendingSpeakTimer = null;
      const utterance = new SpeechSynthesisUtterance(text);
      const { voice, pitch, rateMultiplier } = pickVoiceAndPitch(accent, opts.speaker);
      utterance.lang = accent;
      utterance.rate = clamp(rate * rateMultiplier, 0.6, 1.35);
      utterance.pitch = pitch;
      if (voice) {
        utterance.voice = voice;
      }
      window.speechSynthesis.speak(utterance);
    };

    if (wasBusy) {
      pendingSpeakTimer = window.setTimeout(triggerSpeak, 110);
    } else {
      triggerSpeak();
    }
  } catch {
    // Graceful no-op when audio synthesis is unavailable
  }
}

export function stopSpeaking(): void {
  clearPendingSpeakTimer();
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return;
  }
  try {
    window.speechSynthesis.cancel();
  } catch {
    // ignore
  }
}

export function speakEnglishPromise(
  text: string,
  rateOrOptions: number | SpeakOptions = 0.92,
  signal?: AbortSignal
): Promise<void> {
  const opts = resolveOptions(rateOrOptions);
  const accent = opts.accent || 'en-GB';
  const rate = opts.rate ?? 0.92;

  return new Promise((resolve) => {
    if (
      signal?.aborted ||
      typeof window === 'undefined' ||
      !('speechSynthesis' in window) ||
      !text.trim()
    ) {
      resolve();
      return;
    }

    let settled = false;
    let delayTimer: number | null = null;
    const finish = () => {
      if (settled) return;
      settled = true;
      if (delayTimer !== null) {
        window.clearTimeout(delayTimer);
        delayTimer = null;
      }
      window.clearTimeout(fallbackTimer);
      signal?.removeEventListener('abort', onAbort);
      resolve();
    };

    const onAbort = () => {
      stopSpeaking();
      finish();
    };

    signal?.addEventListener('abort', onAbort, { once: true });

    const estimatedMs = Math.max(2500, Math.round((text.length * 95) / Math.max(rate, 0.5)) + 1600);
    const fallbackTimer = window.setTimeout(finish, estimatedMs);

    try {
      clearPendingSpeakTimer();
      const wasBusy = window.speechSynthesis.speaking || window.speechSynthesis.pending;
      window.speechSynthesis.cancel();

      const startUtterance = () => {
        if (settled || signal?.aborted) {
          finish();
          return;
        }
        const utterance = new SpeechSynthesisUtterance(text);
        const { voice, pitch, rateMultiplier } = pickVoiceAndPitch(accent, opts.speaker);
        utterance.lang = accent;
        utterance.rate = clamp(rate * rateMultiplier, 0.6, 1.35);
        utterance.pitch = pitch;
        if (voice) {
          utterance.voice = voice;
        }

        utterance.onend = finish;
        utterance.onerror = finish;
        window.speechSynthesis.speak(utterance);
      };

      if (wasBusy) {
        delayTimer = window.setTimeout(startUtterance, 110);
      } else {
        startUtterance();
      }
    } catch {
      finish();
    }
  });
}

export function isSpeechSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

export function formatPos(pos?: string): string {
  switch (pos?.toLowerCase()) {
    case 'n':
      return 'danh từ';
    case 'v':
      return 'động từ';
    case 'adj':
      return 'tính từ';
    case 'adv':
      return 'trạng từ';
    case 'phr':
      return 'cụm từ';
    case 'prep':
      return 'giới từ';
    case 'conj':
      return 'liên từ';
    case 'pron':
      return 'đại từ';
    case 'det':
      return 'mạo từ';
    case 'num':
      return 'số từ';
    case 'int':
      return 'thán từ';
    default:
      return pos || '';
  }
}
