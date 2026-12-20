export type MistakeSource = 'typing' | 'dictation' | 'cloze' | 'scramble' | 'choice';

export const REVIEW_THRESHOLD = 2;
export const AUTO_GRADUATE_CORRECT_COUNT = 2;

export const MISTAKE_SOURCE_LABELS: Record<MistakeSource, string> = {
  typing: 'Gõ chữ',
  dictation: 'Nghe chép',
  cloze: 'Điền chỗ trống',
  scramble: 'Sắp xếp câu',
  choice: 'Trắc nghiệm',
};

export interface MistakeEntry {
  itemId: string;
  deckId: string;
  deckTitle: string;
  en: string;
  vi: string;
  ipa?: string;
  pos?: string;
  speaker?: string;
  wrongCount: number;
  correctAfterWrong: number;
  sources: MistakeSource[];
  lastWrongAt: number;
  dismissed?: boolean;
}

export type MistakeMap = Record<string, MistakeEntry>;

const STORAGE_PREFIX = 'flyers_review_mistakes_v1__';
const VALID_SOURCES: MistakeSource[] = ['typing', 'dictation', 'cloze', 'scramble', 'choice'];

function getStorageKey(userKey: string): string {
  const safe = (userKey || 'guest').trim().toLowerCase().replace(/[^a-z0-9_-]/g, '_') || 'guest';
  return `${STORAGE_PREFIX}${safe}`;
}

export function loadMistakesMap(userKey: string): MistakeMap {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(getStorageKey(userKey));
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, Partial<MistakeEntry>>;
    if (!parsed || typeof parsed !== 'object') return {};

    const clean: MistakeMap = {};
    for (const [key, entry] of Object.entries(parsed)) {
      if (!entry || typeof entry.itemId !== 'string' || typeof entry.en !== 'string') continue;
      const wrongCount =
        typeof entry.wrongCount === 'number' && Number.isFinite(entry.wrongCount) && entry.wrongCount >= 0
          ? Math.floor(entry.wrongCount)
          : 0;
      const correctAfterWrong =
        typeof entry.correctAfterWrong === 'number' &&
        Number.isFinite(entry.correctAfterWrong) &&
        entry.correctAfterWrong >= 0
          ? Math.floor(entry.correctAfterWrong)
          : 0;
      const sources = Array.isArray(entry.sources)
        ? entry.sources.filter((s): s is MistakeSource =>
            typeof s === 'string' && VALID_SOURCES.includes(s as MistakeSource)
          )
        : [];
      clean[key] = {
        itemId: entry.itemId,
        deckId: typeof entry.deckId === 'string' ? entry.deckId : '',
        deckTitle: typeof entry.deckTitle === 'string' ? entry.deckTitle : '',
        en: entry.en,
        vi: typeof entry.vi === 'string' ? entry.vi : '',
        ipa: typeof entry.ipa === 'string' ? entry.ipa : undefined,
        pos: typeof entry.pos === 'string' ? entry.pos : undefined,
        speaker: typeof entry.speaker === 'string' ? entry.speaker : undefined,
        wrongCount,
        correctAfterWrong,
        sources,
        lastWrongAt:
          typeof entry.lastWrongAt === 'number' && Number.isFinite(entry.lastWrongAt)
            ? entry.lastWrongAt
            : Date.now(),
        dismissed: Boolean(entry.dismissed),
      };
    }
    return clean;
  } catch {
    return {};
  }
}

export function saveMistakesMap(userKey: string, map: MistakeMap): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(getStorageKey(userKey), JSON.stringify(map));
  } catch {
    // ignore storage quota errors
  }
}

export function recordMistakeEntry(
  prev: MistakeMap,
  payload: {
    itemId: string;
    deckId: string;
    deckTitle: string;
    en: string;
    vi: string;
    ipa?: string;
    pos?: string;
    speaker?: string;
    source: MistakeSource;
  }
): { nextMap: MistakeMap; justQualified: boolean; entry: MistakeEntry } {
  const existing = prev[payload.itemId];
  const wasQualified = Boolean(
    existing && !existing.dismissed && existing.wrongCount >= REVIEW_THRESHOLD
  );
  const nextSources = existing
    ? existing.sources.includes(payload.source)
      ? existing.sources
      : [...existing.sources, payload.source]
    : [payload.source];

  const nextEntry: MistakeEntry = {
    itemId: payload.itemId,
    deckId: payload.deckId,
    deckTitle: payload.deckTitle,
    en: payload.en,
    vi: payload.vi,
    ipa: payload.ipa,
    pos: payload.pos,
    speaker: payload.speaker,
    wrongCount: (existing?.wrongCount ?? 0) + 1,
    correctAfterWrong: 0,
    sources: nextSources,
    lastWrongAt: Date.now(),
    dismissed: false,
  };

  const nowQualified = !nextEntry.dismissed && nextEntry.wrongCount >= REVIEW_THRESHOLD;
  return {
    nextMap: { ...prev, [payload.itemId]: nextEntry },
    justQualified: !wasQualified && nowQualified,
    entry: nextEntry,
  };
}

export function recordCorrectReviewEntry(prev: MistakeMap, itemId: string): MistakeMap {
  const existing = prev[itemId];
  if (!existing || existing.dismissed) return prev;
  if (existing.wrongCount < REVIEW_THRESHOLD) {
    // Cleanly answered before hitting threshold: decrement wrong pressure gently
    const nextWrong = Math.max(0, existing.wrongCount - 1);
    if (nextWrong === 0) {
      const next = { ...prev };
      delete next[itemId];
      return next;
    }
    return {
      ...prev,
      [itemId]: { ...existing, wrongCount: nextWrong },
    };
  }
  const nextCorrect = existing.correctAfterWrong + 1;
  if (nextCorrect >= AUTO_GRADUATE_CORRECT_COUNT) {
    return {
      ...prev,
      [itemId]: {
        ...existing,
        correctAfterWrong: nextCorrect,
        dismissed: true,
      },
    };
  }
  return {
    ...prev,
    [itemId]: {
      ...existing,
      correctAfterWrong: nextCorrect,
    },
  };
}

export function dismissMistakeEntry(prev: MistakeMap, itemId: string): MistakeMap {
  const existing = prev[itemId];
  if (!existing) return prev;
  return {
    ...prev,
    [itemId]: {
      ...existing,
      dismissed: true,
      correctAfterWrong: AUTO_GRADUATE_CORRECT_COUNT,
    },
  };
}

export function getReviewListForDeck(map: MistakeMap, deckId: string): MistakeEntry[] {
  return Object.values(map)
    .filter((entry) => entry.deckId === deckId && !entry.dismissed && entry.wrongCount >= REVIEW_THRESHOLD)
    .sort((a, b) => {
      if (b.wrongCount !== a.wrongCount) return b.wrongCount - a.wrongCount;
      return b.lastWrongAt - a.lastWrongAt;
    });
}
