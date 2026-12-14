export function speakEnglish(text: string, rate = 0.92): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return;
  }

  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'en-GB';
    utterance.rate = rate;

    const voices = window.speechSynthesis.getVoices();
    const preferredVoice =
      voices.find((v) => v.lang === 'en-GB') ||
      voices.find((v) => v.lang.startsWith('en-'));

    if (preferredVoice) {
      utterance.voice = preferredVoice;
    }

    window.speechSynthesis.speak(utterance);
  } catch {
    // Graceful no-op when audio synthesis is unavailable
  }
}

export function stopSpeaking(): void {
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
  rate = 0.92,
  signal?: AbortSignal
): Promise<void> {
  return new Promise((resolve) => {
    if (
      signal?.aborted ||
      typeof window === 'undefined' ||
      !('speechSynthesis' in window)
    ) {
      resolve();
      return;
    }

    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      window.clearTimeout(fallbackTimer);
      signal?.removeEventListener('abort', onAbort);
      resolve();
    };

    const onAbort = () => {
      stopSpeaking();
      finish();
    };

    signal?.addEventListener('abort', onAbort, { once: true });

    // Safety timeout in case a browser fails to fire onend
    const estimatedMs = Math.max(2200, Math.round((text.length * 95) / Math.max(rate, 0.5)) + 1500);
    const fallbackTimer = window.setTimeout(finish, estimatedMs);

    try {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = 'en-GB';
      utterance.rate = rate;

      const voices = window.speechSynthesis.getVoices();
      const preferredVoice =
        voices.find((v) => v.lang === 'en-GB') ||
        voices.find((v) => v.lang.startsWith('en-'));

      if (preferredVoice) {
        utterance.voice = preferredVoice;
      }

      utterance.onend = finish;
      utterance.onerror = finish;
      window.speechSynthesis.speak(utterance);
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
