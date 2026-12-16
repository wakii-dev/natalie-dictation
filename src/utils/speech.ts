import type { AccentCode } from '../data/flyersDecks';

export interface SpeakOptions {
  rate?: number;
  accent?: AccentCode;
  speaker?: string;
}

const FEMALE_NAME_HINTS = [
  'lucy', 'emma', 'anna', 'sara', 'sarah', 'mary', 'amy', 'lily', 'emily',
  'katy', 'kate', 'sophie', 'mia', 'olivia', 'mom', 'mum', 'mother', 'girl',
  'woman', 'mrs', 'ms', 'miss', 'minh anh', 'linh', 'hoa', 'mai', 'lan',
  'speaker b', 'b',
];

const MALE_NAME_HINTS = [
  'tom', 'ben', 'jack', 'john', 'peter', 'alex', 'sam', 'david', 'harry',
  'george', 'oliver', 'dad', 'father', 'boy', 'man', 'mr', 'sir',
  'speaker a', 'a',
];

let pendingSpeakTimer: number | null = null;

function clearPendingSpeakTimer(): void {
  if (pendingSpeakTimer !== null && typeof window !== 'undefined') {
    window.clearTimeout(pendingSpeakTimer);
    pendingSpeakTimer = null;
  }
}

function detectSpeakerGender(speaker?: string): 'female' | 'male' | null {
  if (!speaker) return null;
  const clean = speaker.trim().toLowerCase();
  if (FEMALE_NAME_HINTS.some((hint) => clean === hint || clean.startsWith(`${hint} `) || clean.endsWith(` ${hint}`))) {
    return 'female';
  }
  if (MALE_NAME_HINTS.some((hint) => clean === hint || clean.startsWith(`${hint} `) || clean.endsWith(` ${hint}`))) {
    return 'male';
  }
  return null;
}

function selectPreferredVoice(accent: AccentCode = 'en-GB', speaker?: string): SpeechSynthesisVoice | undefined {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return undefined;
  const voices = window.speechSynthesis.getVoices();
  if (voices.length === 0) return undefined;

  const langPrefix = accent.toLowerCase();
  const exactPool = voices.filter((v) => v.lang.toLowerCase().replace('_', '-') === langPrefix);
  const engPool = exactPool.length > 0 ? exactPool : voices.filter((v) => v.lang.toLowerCase().startsWith('en'));
  if (engPool.length === 0) return undefined;

  const gender = detectSpeakerGender(speaker);
  if (gender === 'female') {
    const match = engPool.find((v) =>
      /female|libby|sonia|samantha|victoria|karen|zira|hazel|serena|susan|aria|jenny|ava/i.test(v.name)
    );
    if (match) return match;
  } else if (gender === 'male') {
    const match = engPool.find((v) =>
      /male|ryan|daniel|george|david|mark|alex|guy|oliver|arthur|thomas/i.test(v.name)
    );
    if (match) return match;
  }

  return engPool[0];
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
      utterance.lang = accent;
      utterance.rate = rate;

      const voice = selectPreferredVoice(accent, opts.speaker);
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
        utterance.lang = accent;
        utterance.rate = rate;

        const voice = selectPreferredVoice(accent, opts.speaker);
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
