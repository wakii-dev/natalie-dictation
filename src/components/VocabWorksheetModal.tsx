import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Check,
  Copy,
  Eye,
  FileText,
  ListChecks,
  Printer,
  Shuffle,
  Star,
  X,
} from 'lucide-react';
import type { VocabItem } from '../data/flyersDecks';
import { type CefrLevel, inferDeckCefrLevel } from '../data/cefrLevels';
import { splitExampleHighlights } from '../utils/highlightExample';
import { formatPos } from '../utils/speech';
import {
  type GrammarChoiceItem,
  type UnscrambleItem,
  type WorksheetTier,
  buildGuidedWritingPrompts,
  buildUnscrambleItemForVocab,
  canBuildUnscrambleItem,
  extractGrammarItemForVocab,
} from '../utils/vocabGrammarExercises';

type TierChoice = 'auto' | WorksheetTier;

interface VocabWorksheetModalProps {
  open: boolean;
  onClose: () => void;
  deckId?: string;
  deckTitle: string;
  deckGrade?: string;
  deckCefrLevel?: CefrLevel;
  items: VocabItem[];
  starredIds?: string[];
}

interface SavedVocabWorksheetConfig {
  selectedIds: string[];
  distractorsText: string;
  tierChoice: TierChoice;
}

const STORAGE_PREFIX = 'vocab_worksheet_v1:';

const TIER_LABELS: Record<WorksheetTier, string> = {
  basic: 'Cơ bản',
  standard: 'Vừa',
  advanced: 'Nâng cao',
};

function mapLevelToTier(level: CefrLevel): WorksheetTier {
  if (level === 'A1') return 'basic';
  if (level === 'A2') return 'standard';
  return 'advanced';
}

function hashSeed(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function seededShuffle<T>(arr: T[], seedInput: number): T[] {
  const copy = [...arr];
  let s = seedInput || 1;
  const nextRand = () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 0x100000000;
  };
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(nextRand() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function parseDistractors(text: string): string[] {
  return text
    .split(/[,;\n]+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

function buildSpellingHint(en: string, tier: WorksheetTier): string {
  if (tier === 'advanced') return '';
  const words = en.trim().split(/\s+/);
  const maskedWords = words.map((word) => {
    const chars = Array.from(word);
    if (chars.length === 0) return '';
    const isLetter = (ch: string) => /[A-Za-z0-9]/.test(ch);
    const letterPositions = chars
      .map((ch, idx) => (isLetter(ch) ? idx : -1))
      .filter((idx) => idx >= 0);

    if (letterPositions.length === 0) return word;
    const firstIdx = letterPositions[0];
    const lastIdx = letterPositions[letterPositions.length - 1];

    return chars
      .map((ch, idx) => {
        if (!isLetter(ch)) return ch;
        if (tier === 'basic') {
          if (idx === firstIdx) return ch;
          if (letterPositions.length >= 4 && idx === lastIdx) return ch;
          return '_';
        }
        return idx === firstIdx ? ch : '_';
      })
      .join(' ');
  });

  return maskedWords.join('   /   ');
}

function countLetters(en: string): number {
  return (en.match(/[A-Za-z0-9]/g) || []).length;
}

function toAlphaLabel(idx: number): string {
  return String.fromCharCode(97 + (idx % 26));
}

function toUpperAlpha(idx: number): string {
  return String.fromCharCode(65 + (idx % 26));
}

interface BlankSentenceEntry {
  item: VocabItem;
  before: string;
  answer: string;
  after: string;
  hasMatch: boolean;
}

function extractBlankSentence(item: VocabItem): BlankSentenceEntry {
  const example = (item.example || '').trim();
  if (!example) {
    return { item, before: '', answer: '', after: '', hasMatch: false };
  }
  const segs = splitExampleHighlights(example, item);
  const matchIdx = segs.findIndex((s) => s.bold);
  if (matchIdx === -1) {
    return { item, before: '', answer: '', after: '', hasMatch: false };
  }
  const before = segs
    .slice(0, matchIdx)
    .map((s) => s.text)
    .join('');
  const answer = segs[matchIdx].text;
  const after = segs
    .slice(matchIdx + 1)
    .map((s) => s.text)
    .join('');
  return { item, before, answer, after, hasMatch: true };
}

function pickDistractorItems(
  target: VocabItem,
  pool: VocabItem[],
  count: number,
  seed: number
): VocabItem[] {
  const targetNorm = target.en.trim().toLowerCase();
  const candidates = pool.filter(
    (c) => c.id !== target.id && c.en.trim().toLowerCase() !== targetNorm
  );
  const samePos = target.pos
    ? candidates.filter((c) => c.pos && c.pos.toLowerCase() === target.pos?.toLowerCase())
    : [];
  const otherPos = candidates.filter((c) => !samePos.includes(c));
  const ordered = [
    ...seededShuffle(samePos, seed + 17),
    ...seededShuffle(otherPos, seed + 53),
  ];
  const seen = new Set<string>();
  const out: VocabItem[] = [];
  for (const c of ordered) {
    const key = c.en.trim().toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(c);
    if (out.length >= count) break;
  }
  return out;
}

export function VocabWorksheetModal({
  open,
  onClose,
  deckId,
  deckTitle,
  deckGrade,
  deckCefrLevel,
  items,
  starredIds = [],
}: VocabWorksheetModalProps) {
  const storageKey = `${STORAGE_PREFIX}${deckId || deckTitle}`;
  const inferredTier = useMemo(
    () =>
      mapLevelToTier(
        inferDeckCefrLevel({
          cefrLevel: deckCefrLevel,
          id: deckId,
          grade: deckGrade,
          title: deckTitle,
        })
      ),
    [deckCefrLevel, deckId, deckGrade, deckTitle]
  );

  const [viewMode, setViewMode] = useState<'preview' | 'pick'>('preview');
  const [tierChoice, setTierChoice] = useState<TierChoice>('auto');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [distractorsText, setDistractorsText] = useState('');
  const [hasLoadedConfig, setHasLoadedConfig] = useState(false);

  const [includeSectionA, setIncludeSectionA] = useState(true);
  const [includeSectionB, setIncludeSectionB] = useState(true);
  const [includeGrammar, setIncludeGrammar] = useState(true);
  const [includePos, setIncludePos] = useState(true);
  const [includeIpa, setIncludeIpa] = useState(false);
  const [includeWordBank, setIncludeWordBank] = useState(true);
  const [includeSentenceWrite, setIncludeSentenceWrite] = useState(true);
  const [shuffleOrder, setShuffleOrder] = useState(false);
  const [shuffleNonce, setShuffleNonce] = useState(1);
  const [includeAnswerKey, setIncludeAnswerKey] = useState(true);
  const [copiedMode, setCopiedMode] = useState<'quiz' | 'key' | null>(null);

  const activeTier: WorksheetTier = tierChoice === 'auto' ? inferredTier : tierChoice;

  // Load saved selection per deck when modal opens
  useEffect(() => {
    if (!open) return;
    const validIds = new Set(items.map((it) => it.id));
    let loaded: SavedVocabWorksheetConfig | null = null;
    try {
      const raw = window.localStorage.getItem(storageKey);
      if (raw) {
        loaded = JSON.parse(raw) as SavedVocabWorksheetConfig;
      }
    } catch {
      loaded = null;
    }

    if (loaded && Array.isArray(loaded.selectedIds)) {
      const filtered = loaded.selectedIds.filter((id) => validIds.has(id));
      setSelectedIds(filtered.length > 0 ? filtered : items.map((it) => it.id));
      setDistractorsText(typeof loaded.distractorsText === 'string' ? loaded.distractorsText : '');
      if (
        loaded.tierChoice === 'auto' ||
        loaded.tierChoice === 'basic' ||
        loaded.tierChoice === 'standard' ||
        loaded.tierChoice === 'advanced'
      ) {
        setTierChoice(loaded.tierChoice);
      } else {
        setTierChoice('auto');
      }
    } else {
      setSelectedIds(items.map((it) => it.id));
      setDistractorsText('');
      setTierChoice('auto');
    }
    setViewMode('preview');
    setCopiedMode(null);
    setHasLoadedConfig(true);
  }, [open, storageKey, items]);

  // Persist teacher selection & distractors automatically
  useEffect(() => {
    if (!open || !hasLoadedConfig) return;
    const payload: SavedVocabWorksheetConfig = {
      selectedIds,
      distractorsText,
      tierChoice,
    };
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(payload));
    } catch {
      // Ignore storage quota errors
    }
  }, [open, hasLoadedConfig, storageKey, selectedIds, distractorsText, tierChoice]);

  // Isolate printable worksheet portal at document.body level (avoids blank page 1)
  useEffect(() => {
    if (!open) return;
    document.body.classList.add('printing-worksheet');
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.classList.remove('printing-worksheet');
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose]);

  const baseSeed = useMemo(
    () => hashSeed(`${deckId || deckTitle}:${activeTier}:${shuffleNonce}`),
    [deckId, deckTitle, activeTier, shuffleNonce]
  );

  const selectedIdSet = useMemo(() => new Set(selectedIds), [selectedIds]);
  const starredSet = useMemo(() => new Set(starredIds), [starredIds]);

  // Deduplicate selected items by normalized English word so no word ever repeats
  const selectedItems = useMemo(() => {
    const seenWords = new Set<string>();
    const deduped: VocabItem[] = [];
    for (const it of items) {
      if (!selectedIdSet.has(it.id)) continue;
      const key = it.en.trim().toLowerCase();
      if (!key || seenWords.has(key)) continue;
      seenWords.add(key);
      deduped.push(it);
    }
    if (shuffleOrder) {
      return seededShuffle(deduped, baseSeed + 101);
    }
    return deduped;
  }, [items, selectedIdSet, shuffleOrder, baseSeed]);

  const customDistractors = useMemo(
    () => parseDistractors(distractorsText),
    [distractorsText]
  );

  // Strictly disjoint allocator for Section B: EVERY word is used in AT MOST ONE exercise
  const sectionBData = useMemo(() => {
    const emptyMatching = {
      pairs: [] as VocabItem[],
      rightOrder: [] as Array<{ item: VocabItem; origIdx: number }>,
    };
    const emptyFill = {
      entries: [] as BlankSentenceEntry[],
      wordBank: [] as string[],
    };

    if (!includeSectionB || selectedItems.length === 0) {
      return {
        matchingData: emptyMatching,
        fillBlankData: emptyFill,
        grammarItems: [] as GrammarChoiceItem[],
        unscrambleItems: [] as UnscrambleItem[],
        mcqQuestions: [] as Array<{
          item: VocabItem;
          promptText: string;
          promptType: 'context' | 'vi';
          options: Array<{ text: string; isCorrect: boolean }>;
          correctLabel: string;
        }>,
        guidedWritingItems: [] as ReturnType<typeof buildGuidedWritingPrompts>,
      };
    }

    const pool = seededShuffle(selectedItems, baseSeed + 173);
    const usedIds = new Set<string>();
    const usedWordKeys = new Set<string>();

    const wordKey = (it: VocabItem) => it.en.trim().toLowerCase();
    const isFree = (it: VocabItem) => !usedIds.has(it.id) && !usedWordKeys.has(wordKey(it));
    const claim = (it: VocabItem) => {
      usedIds.add(it.id);
      usedWordKeys.add(wordKey(it));
    };

    // Precompute eligibility
    const blankCache = new Map<string, BlankSentenceEntry>();
    for (const it of pool) {
      blankCache.set(it.id, extractBlankSentence(it));
    }
    const grammarCache = new Map<string, GrammarChoiceItem | null>();
    if (includeGrammar) {
      pool.forEach((it, idx) => {
        grammarCache.set(it.id, extractGrammarItemForVocab(it, activeTier, baseSeed + idx * 41));
      });
    }

    const enableMatch = activeTier !== 'advanced' && pool.length >= 2;
    const enableFill = pool.some((it) => blankCache.get(it.id)?.hasMatch);
    const enableGrammar = includeGrammar && pool.some((it) => Boolean(grammarCache.get(it.id)));
    const enableMcq = activeTier === 'advanced' && items.length >= 4;
    const enableUnscramble =
      includeGrammar && pool.some((it) => canBuildUnscrambleItem(it, activeTier));
    const enableWrite = includeSentenceWrite;

    // Balanced target caps per exercise (never overlaps, never starves one exercise)
    const matchCap = enableMatch ? (activeTier === 'basic' ? 6 : 6) : 0;
    const fillCap = enableFill ? (activeTier === 'basic' ? 5 : 6) : 0;
    const grammarCap = enableGrammar ? (activeTier === 'basic' ? 4 : 5) : 0;
    const mcqCap = enableMcq ? 4 : 0;
    const unscrambleCap = enableUnscramble ? 2 : 0;
    const writeCap = enableWrite ? (activeTier === 'basic' ? 2 : activeTier === 'standard' ? 3 : 4) : 0;

    const matchBucket: VocabItem[] = [];
    const fillBucket: BlankSentenceEntry[] = [];
    const grammarBucket: GrammarChoiceItem[] = [];
    const mcqBucket: VocabItem[] = [];
    const unscrambleBucket: UnscrambleItem[] = [];
    const writeBucket: VocabItem[] = [];

    const takeFirst = (predicate: (it: VocabItem) => boolean): VocabItem | null => {
      for (const it of pool) {
        if (isFree(it) && predicate(it)) {
          claim(it);
          return it;
        }
      }
      return null;
    };

    // Round-robin pass: prioritize constrained exercises each round so all active types get fair share
    let madeProgress = true;
    while (madeProgress && usedIds.size < pool.length) {
      madeProgress = false;

      if (unscrambleBucket.length < unscrambleCap) {
        const picked = takeFirst((it) => canBuildUnscrambleItem(it, activeTier));
        if (picked) {
          const built = buildUnscrambleItemForVocab(picked, activeTier, baseSeed);
          if (built) {
            unscrambleBucket.push(built);
            madeProgress = true;
          }
        }
      }

      if (grammarBucket.length < grammarCap) {
        const picked = takeFirst((it) => Boolean(grammarCache.get(it.id)));
        if (picked) {
          const g = grammarCache.get(picked.id);
          if (g) {
            grammarBucket.push(g);
            madeProgress = true;
          }
        }
      }

      if (mcqBucket.length < mcqCap) {
        const picked =
          takeFirst((it) => Boolean(blankCache.get(it.id)?.hasMatch)) || takeFirst(() => true);
        if (picked) {
          mcqBucket.push(picked);
          madeProgress = true;
        }
      }

      if (fillBucket.length < fillCap) {
        const picked = takeFirst((it) => Boolean(blankCache.get(it.id)?.hasMatch));
        if (picked) {
          const entry = blankCache.get(picked.id);
          if (entry?.hasMatch) {
            fillBucket.push(entry);
            madeProgress = true;
          }
        }
      }

      if (matchBucket.length < matchCap) {
        const picked = takeFirst(() => true);
        if (picked) {
          matchBucket.push(picked);
          madeProgress = true;
        }
      }

      if (writeBucket.length < writeCap) {
        const picked = takeFirst(() => true);
        if (picked) {
          writeBucket.push(picked);
          madeProgress = true;
        }
      }
    }

    // Matching needs at least 2 distinct items; if only 1 ended up in it, donate to another active bucket
    if (matchBucket.length === 1) {
      const lone = matchBucket.pop()!;
      if (writeCap > 0) {
        writeBucket.push(lone);
      } else if (enableFill && blankCache.get(lone.id)?.hasMatch) {
        fillBucket.push(blankCache.get(lone.id)!);
      } else if (enableGrammar && grammarCache.get(lone.id)) {
        grammarBucket.push(grammarCache.get(lone.id)!);
      } else {
        usedIds.delete(lone.id);
        usedWordKeys.delete(wordKey(lone));
      }
    }

    // Build Matching shuffled right column
    const indexedPairs = matchBucket.map((item, origIdx) => ({ item, origIdx }));
    const rightOrder = seededShuffle(indexedPairs, baseSeed + 211);

    // Build Fill-in-the-blank Word Bank avoiding ANY word used in any other Section B exercise
    const fillAnswers = fillBucket.map((e) => e.answer);
    const bankUsedNorm = new Set<string>([
      ...usedWordKeys,
      ...fillAnswers.map((a) => a.trim().toLowerCase()),
    ]);
    const autoDistractorCount =
      fillBucket.length === 0 ? 0 : activeTier === 'basic' ? 0 : activeTier === 'standard' ? 2 : 3;

    // Prefer words completely outside Section B so Word Bank never duplicates or spoils other tasks
    const unusedOutsideB = seededShuffle(
      items.filter((it) => !bankUsedNorm.has(it.en.trim().toLowerCase())),
      baseSeed + 307
    );
    const autoDistractors: string[] = [];
    for (const candidate of unusedOutsideB) {
      if (autoDistractors.length >= autoDistractorCount) break;
      const w = candidate.en.trim();
      const k = w.toLowerCase();
      if (!w || bankUsedNorm.has(k)) continue;
      bankUsedNorm.add(k);
      autoDistractors.push(w);
    }

    const extraCustom: string[] = [];
    for (const d of customDistractors) {
      const k = d.toLowerCase();
      if (!bankUsedNorm.has(k)) {
        bankUsedNorm.add(k);
        extraCustom.push(d);
      }
    }

    const wordBank = seededShuffle(
      [...fillAnswers, ...autoDistractors, ...extraCustom],
      baseSeed + 389
    );

    // Build Advanced Context MCQ (prefer distractors not already tested in Section B)
    const outsideBPool = items.filter((it) => !usedWordKeys.has(wordKey(it)));
    const mcqQuestions = mcqBucket.map((item, idx) => {
      const blankEntry = blankCache.get(item.id) || extractBlankSentence(item);
      const useContext = blankEntry.hasMatch;
      const promptText = useContext
        ? `${blankEntry.before}__________${blankEntry.after}`
        : item.vi;
      const correctOptionText = useContext ? blankEntry.answer : item.en.trim();

      const preferredPool = outsideBPool.length >= 3 ? outsideBPool : items;
      let distractors = pickDistractorItems(item, preferredPool, 3, baseSeed + idx * 31);
      if (distractors.length < 3) {
        const extra = pickDistractorItems(item, items, 6, baseSeed + idx * 37);
        const seen = new Set([
          item.en.trim().toLowerCase(),
          correctOptionText.trim().toLowerCase(),
          ...distractors.map((d) => d.en.trim().toLowerCase()),
        ]);
        for (const cand of extra) {
          const k = cand.en.trim().toLowerCase();
          if (seen.has(k)) continue;
          seen.add(k);
          distractors = [...distractors, cand];
          if (distractors.length >= 3) break;
        }
      }

      const rawOptions = [
        { text: correctOptionText, isCorrect: true },
        ...distractors.map((d) => ({ text: d.en.trim(), isCorrect: false })),
      ];
      const options = seededShuffle(rawOptions, baseSeed + 503 + idx * 19);
      const correctIdx = options.findIndex((o) => o.isCorrect);
      return {
        item,
        promptText,
        promptType: (useContext ? 'context' : 'vi') as 'context' | 'vi',
        options,
        correctLabel: correctIdx >= 0 ? toUpperAlpha(correctIdx) : 'A',
      };
    });

    const guidedWritingItems = buildGuidedWritingPrompts(
      writeBucket,
      activeTier,
      baseSeed,
      writeBucket.length
    );

    return {
      matchingData: { pairs: matchBucket, rightOrder },
      fillBlankData: { entries: fillBucket, wordBank },
      grammarItems: grammarBucket,
      unscrambleItems: unscrambleBucket,
      mcqQuestions,
      guidedWritingItems,
    };
  }, [
    includeSectionB,
    includeGrammar,
    includeSentenceWrite,
    selectedItems,
    items,
    activeTier,
    customDistractors,
    baseSeed,
  ]);

  const {
    matchingData,
    fillBlankData,
    grammarItems,
    unscrambleItems,
    mcqQuestions,
    guidedWritingItems,
  } = sectionBData;

  if (!open) return null;

  const hasAnySectionB =
    includeSectionB &&
    (matchingData.pairs.length > 0 ||
      fillBlankData.entries.length > 0 ||
      grammarItems.length > 0 ||
      unscrambleItems.length > 0 ||
      mcqQuestions.length > 0 ||
      guidedWritingItems.length > 0);

  // Numbering for visible sub-exercises inside Section B
  let nextBIndex = 0;
  const matchNo = matchingData.pairs.length > 0 ? ++nextBIndex : 0;
  const fillNo = fillBlankData.entries.length > 0 ? ++nextBIndex : 0;
  const grammarNo = grammarItems.length > 0 ? ++nextBIndex : 0;
  const mcqNo = mcqQuestions.length > 0 ? ++nextBIndex : 0;
  const unscrambleNo = unscrambleItems.length > 0 ? ++nextBIndex : 0;
  const writeNo = guidedWritingItems.length > 0 ? ++nextBIndex : 0;

  // Dynamic visual page numbers for screen preview
  let pageCount = 0;
  const pageANum = includeSectionA ? ++pageCount : 0;
  const pageBNum = hasAnySectionB ? ++pageCount : 0;
  const pageKeyNum = includeAnswerKey && selectedItems.length > 0 ? ++pageCount : 0;

  const toggleItem = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleSelectAll = () => setSelectedIds(items.map((it) => it.id));
  const handleClearAll = () => setSelectedIds([]);
  const handlePickRandom = (count: number) => {
    const picked = seededShuffle(items, Math.floor(Math.random() * 1_000_000))
      .slice(0, Math.min(count, items.length))
      .map((it) => it.id);
    setSelectedIds(picked);
  };
  const handlePickStarred = () => {
    const picked = items.filter((it) => starredSet.has(it.id)).map((it) => it.id);
    if (picked.length > 0) setSelectedIds(picked);
  };

  const buildPlainQuizText = () => {
    const lines: string[] = [];

    if (includeSectionA && selectedItems.length > 0) {
      lines.push(`=== TRANG ${pageANum}: PHẦN A. CHÍNH TẢ TỪ VỰNG ===`);
      lines.push(`${deckTitle} · Mức độ: ${TIER_LABELS[activeTier]} · ${selectedItems.length} từ`);
      lines.push(`Họ tên: ______________________  Lớp: ________  Ngày: ___/___/_____  Điểm: _____`);
      lines.push('');
      selectedItems.forEach((item, idx) => {
        const meta: string[] = [];
        if (includePos && item.pos) meta.push(`(${formatPos(item.pos)})`);
        if (includeIpa && item.ipa) meta.push(item.ipa);
        const hint = buildSpellingHint(item.en, activeTier);
        const lineEnd =
          activeTier === 'advanced'
            ? '_________________________'
            : `${hint}   (${countLetters(item.en)} chữ)`;
        lines.push(`${idx + 1}. ${item.vi} ${meta.join(' ')} → ${lineEnd}`);
      });
      lines.push('');
    }

    if (hasAnySectionB) {
      lines.push(`=== TRANG ${pageBNum}: PHẦN B. VẬN DỤNG TỪ VỰNG & NGỮ PHÁP ===`);
      lines.push(`${deckTitle} · Họ tên: ______________________  Lớp: ________  Điểm: _____`);
      lines.push('');

      if (matchNo > 0) {
        lines.push(`Bài ${matchNo}. Nối từ tiếng Anh với nghĩa tiếng Việt:`);
        matchingData.pairs.forEach((item, i) => {
          const right = matchingData.rightOrder[i];
          lines.push(`  ${i + 1}. ${item.en}        ${toAlphaLabel(i)}. ${right.item.vi}`);
        });
        lines.push(
          `  Trả lời: ${matchingData.pairs.map((_, i) => `${i + 1}-___`).join('  ')}`
        );
        lines.push('');
      }

      if (fillNo > 0) {
        lines.push(`Bài ${fillNo}. Chọn từ thích hợp điền vào chỗ trống:`);
        if (includeWordBank && fillBlankData.wordBank.length > 0) {
          lines.push(`  Word Bank: ${fillBlankData.wordBank.join('  |  ')}`);
        }
        fillBlankData.entries.forEach((entry, i) => {
          lines.push(`  ${i + 1}. ${entry.before}____________${entry.after}`);
          if (activeTier !== 'advanced' && entry.item.exampleVi) {
            lines.push(`     (${entry.item.exampleVi})`);
          }
        });
        lines.push('');
      }

      if (grammarNo > 0) {
        lines.push(`Bài ${grammarNo}. Chọn đáp án ngữ pháp & từ vựng đúng:`);
        grammarItems.forEach((g, i) => {
          lines.push(`  ${i + 1}. [${g.instructionTag}] ${g.sentence}`);
          lines.push(
            `     ${g.options.map((opt, oi) => `${toUpperAlpha(oi)}. ${opt}`).join('    ')}`
          );
          if (g.viHint) lines.push(`     (${g.viHint})`);
        });
        lines.push('');
      }

      if (mcqNo > 0) {
        lines.push(`Bài ${mcqNo}. Khoanh tròn từ vựng phù hợp theo ngữ cảnh:`);
        mcqQuestions.forEach((q, i) => {
          lines.push(`  ${i + 1}. ${q.promptText}`);
          lines.push(
            `     ${q.options.map((o, oi) => `${toUpperAlpha(oi)}. ${o.text}`).join('    ')}`
          );
        });
        lines.push('');
      }

      if (unscrambleNo > 0) {
        lines.push(`Bài ${unscrambleNo}. Sắp xếp các từ sau thành câu hoàn chỉnh:`);
        unscrambleItems.forEach((u, i) => {
          lines.push(`  ${i + 1}. ${u.chunks.join(' / ')}`);
          if (u.viHint) lines.push(`     (${u.viHint})`);
          lines.push(`     → ___________________________________________`);
        });
        lines.push('');
      }

      if (writeNo > 0) {
        lines.push(`Bài ${writeNo}. Đặt câu vận dụng theo gợi ý ngữ pháp:`);
        guidedWritingItems.forEach((w, i) => {
          lines.push(`  ${i + 1}. ${w.word} (${w.vi}) — ${w.cueVi}`);
          lines.push(`     → ${w.starter || ''}_______________________________________`);
        });
      }
    }

    return lines.join('\n');
  };

  const buildPlainAnswerKeyText = () => {
    const lines: string[] = [
      `ĐÁP ÁN — ${deckTitle} (${TIER_LABELS[activeTier]})`,
      '',
    ];
    if (includeSectionA && selectedItems.length > 0) {
      lines.push('PHẦN A. CHÍNH TẢ');
      selectedItems.forEach((item, idx) => {
        lines.push(
          `${idx + 1}. ${item.en}${includeIpa && item.ipa ? ` ${item.ipa}` : ''} — ${item.vi}`
        );
      });
      lines.push('');
    }
    if (hasAnySectionB) {
      lines.push('PHẦN B. VẬN DỤNG TỪ VỰNG & NGỮ PHÁP');
      if (matchNo > 0) {
        const matchKey = matchingData.pairs.map((_, i) => {
          const rightPos = matchingData.rightOrder.findIndex((r) => r.origIdx === i);
          return `${i + 1}-${toAlphaLabel(rightPos)}`;
        });
        lines.push(`Bài ${matchNo} (Nối từ): ${matchKey.join(', ')}`);
      }
      if (fillNo > 0) {
        lines.push(
          `Bài ${fillNo} (Điền từ): ${fillBlankData.entries
            .map((e, i) => `${i + 1}. ${e.answer}`)
            .join('  |  ')}`
        );
      }
      if (grammarNo > 0) {
        lines.push(
          `Bài ${grammarNo} (Ngữ pháp): ${grammarItems
            .map((g, i) => `${i + 1}-${g.answerLabel} (${g.answer})`)
            .join(', ')}`
        );
      }
      if (mcqNo > 0) {
        lines.push(
          `Bài ${mcqNo} (Trắc nghiệm): ${mcqQuestions
            .map((q, i) => `${i + 1}-${q.correctLabel} (${q.options.find((o) => o.isCorrect)?.text || q.item.en})`)
            .join(', ')}`
        );
      }
      if (unscrambleNo > 0) {
        lines.push(`Bài ${unscrambleNo} (Sắp xếp câu):`);
        unscrambleItems.forEach((u, i) => {
          lines.push(`  ${i + 1}. ${u.answer}`);
        });
      }
    }
    return lines.join('\n');
  };

  const handleCopy = async (kind: 'quiz' | 'key') => {
    const payload = kind === 'quiz' ? buildPlainQuizText() : buildPlainAnswerKeyText();
    try {
      await navigator.clipboard.writeText(payload);
      setCopiedMode(kind);
      window.setTimeout(() => setCopiedMode((prev) => (prev === kind ? null : prev)), 2000);
    } catch {
      // Clipboard blocked
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const pageCardClass =
    'mx-auto max-w-3xl bg-white border border-slate-200 rounded-xl shadow-xs p-6 sm:p-8 text-slate-900 space-y-5 print:max-w-none print:border-none print:rounded-none print:shadow-none print:p-0 print:space-y-4';

  const worksheetSheetContent = (
    <div className="space-y-6 print:space-y-0">
      {selectedItems.length === 0 ? (
        <div className={pageCardClass}>
          <div className="rounded-lg border border-dashed border-slate-300 bg-slate-50 py-10 px-4 text-center text-sm text-slate-500">
            Chưa chọn từ vựng nào. Hãy chuyển sang tab{' '}
            <strong className="text-slate-700">Chọn từ</strong> để chọn các từ cần kiểm tra.
          </div>
        </div>
      ) : (
        <>
          {/* PAGE 1: SECTION A — VOCABULARY SPELLING */}
          {includeSectionA && (
            <div className={`${pageCardClass} worksheet-print-frame print:space-y-0`}>
              <div className="worksheet-print-spacer-head" aria-hidden="true">
                <div className="worksheet-print-spacer-row">
                  <div className="worksheet-print-spacer-cell" />
                </div>
              </div>
              <div className="worksheet-print-body-group">
                <div className="worksheet-print-body-row">
                  <div className="worksheet-print-body-cell">
                    <div className="space-y-5 print:space-y-4">
              <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-slate-400 print:hidden">
                <span>Trang {pageANum} / {pageCount} · Phần A</span>
                <span>Khi in sẽ nằm riêng 1 trang</span>
              </div>

              <div className="border-b-2 border-slate-900 pb-3 space-y-2">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      Phiếu bài tập từ vựng · Phần A · Mức độ: {TIER_LABELS[activeTier]}
                    </p>
                    <h3 className="text-lg sm:text-xl font-bold text-slate-900 mt-0.5">
                      {deckTitle}
                    </h3>
                  </div>
                  <span className="px-2.5 py-1 rounded-md border border-slate-300 text-xs font-mono font-bold text-slate-700 shrink-0">
                    {selectedItems.length} từ
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-slate-700 pt-1">
                  <span>Họ tên: _____________________________</span>
                  <span>Lớp: __________</span>
                  <span>Ngày: ___/___/_____</span>
                  <span>Điểm A: ______</span>
                </div>
              </div>

              <section className="space-y-2.5">
                <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-slate-300 pb-1">
                  <h4 className="text-sm font-extrabold uppercase tracking-wide text-slate-900">
                    Phần A. Chính tả từ vựng
                  </h4>
                  <span className="text-[11px] text-slate-500 italic">
                    {activeTier === 'basic'
                      ? 'Nhìn nghĩa và chữ gợi ý để viết đúng từ'
                      : activeTier === 'standard'
                      ? 'Nhìn nghĩa và chữ cái đầu để hoàn thành từ'
                      : 'Nhìn nghĩa tiếng Việt và viết đầy đủ từ tiếng Anh'}
                  </span>
                </div>

                <div className="overflow-hidden rounded-lg border border-slate-300 print:overflow-visible print:rounded-none print:border-0">
                  <table className="w-full text-left border-collapse text-xs sm:text-sm">
                    <thead>
                      <tr className="bg-slate-100 text-slate-700 text-[11px] uppercase tracking-wider print:bg-slate-50">
                        <th className="py-1.5 px-2.5 border-b border-slate-300 print:border w-9 text-center">
                          #
                        </th>
                        <th className="py-1.5 px-2.5 border-b border-r border-slate-300 print:border w-[44%]">
                          Nghĩa tiếng Việt
                        </th>
                        <th className="py-1.5 px-2.5 border-b border-slate-300 print:border">
                          Viết từ tiếng Anh
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {selectedItems.map((item, idx) => {
                        const hint = buildSpellingHint(item.en, activeTier);
                        return (
                          <tr
                            key={`spell-${item.id}`}
                            className="worksheet-print-item border-b border-slate-200 last:border-b-0 print:border-slate-300"
                          >
                            <td className="py-2 px-2 text-center font-mono font-bold text-slate-600 text-xs print:border print:border-slate-300">
                              {idx + 1}
                            </td>
                            <td className="py-2 px-2.5 border-r border-slate-200 align-middle print:border print:border-slate-300">
                              <span className="font-semibold text-slate-900">{item.vi}</span>
                              {includePos && item.pos && (
                                <span className="ml-1.5 text-[11px] italic text-slate-500">
                                  ({formatPos(item.pos)})
                                </span>
                              )}
                              {includeIpa && item.ipa && (
                                <span className="block text-[11px] font-mono text-slate-500">
                                  {item.ipa}
                                </span>
                              )}
                            </td>
                            <td className="py-2 px-2.5 align-middle print:border print:border-slate-300">
                              {activeTier === 'advanced' ? (
                                <div className="border-b border-slate-500 h-5 w-full max-w-[230px]" />
                              ) : (
                                <div className="flex flex-wrap items-baseline justify-between gap-2">
                                  <span className="font-mono text-sm tracking-wide text-slate-800 whitespace-pre-wrap">
                                    {hint}
                                  </span>
                                  <span className="text-[10px] text-slate-400 font-mono shrink-0">
                                    ({countLetters(item.en)} chữ)
                                  </span>
                                </div>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </section>
                    </div>
                  </div>
                </div>
              </div>
              <div className="worksheet-print-spacer-foot" aria-hidden="true">
                <div className="worksheet-print-spacer-row">
                  <div className="worksheet-print-spacer-cell" />
                </div>
              </div>
            </div>
          )}

          {/* PAGE 2: SECTION B — VOCABULARY & GRAMMAR APPLICATION (separate printed page) */}
          {hasAnySectionB && (
            <div
              className={`${pageCardClass} worksheet-print-frame print:space-y-0 ${includeSectionA ? 'worksheet-page-break' : ''}`}
            >
              <div className="worksheet-print-spacer-head" aria-hidden="true">
                <div className="worksheet-print-spacer-row">
                  <div className="worksheet-print-spacer-cell" />
                </div>
              </div>
              <div className="worksheet-print-body-group">
                <div className="worksheet-print-body-row">
                  <div className="worksheet-print-body-cell">
                    <div className="space-y-5 print:space-y-4">
              <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-slate-400 print:hidden">
                <span>Trang {pageBNum} / {pageCount} · Phần B</span>
                <span>Tự động ngắt sang trang mới khi in</span>
              </div>

              {/* Compact page B header so teachers can hand out A and B separately */}
              <div className="border-b-2 border-slate-900 pb-2.5 space-y-1.5">
                <div className="flex items-baseline justify-between gap-3">
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      Phiếu bài tập từ vựng &amp; ngữ pháp · Phần B · Mức độ: {TIER_LABELS[activeTier]}
                    </p>
                    <h3 className="text-base sm:text-lg font-bold text-slate-900">
                      {deckTitle}
                    </h3>
                  </div>
                  <span className="text-xs font-mono font-bold text-slate-600 shrink-0">
                    Phần B
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-slate-700">
                  <span>Họ tên: _____________________________</span>
                  <span>Lớp: __________</span>
                  <span>Điểm B: ______</span>
                </div>
              </div>

              <section className="space-y-4">
                <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-slate-300 pb-1">
                  <h4 className="text-sm font-extrabold uppercase tracking-wide text-slate-900">
                    Phần B. Bài tập vận dụng từ vựng &amp; ngữ pháp
                  </h4>
                  <span className="text-[11px] text-slate-500 italic">
                    Mỗi từ chỉ xuất hiện 1 lần ở Phần B
                  </span>
                </div>

                {/* Matching */}
                {matchNo > 0 && (
                  <div className="worksheet-print-item space-y-1.5">
                    <p className="text-xs sm:text-sm font-bold text-slate-900">
                      Bài {matchNo}. Nối từ tiếng Anh ở cột trái với nghĩa tiếng Việt phù hợp ở cột phải.
                    </p>
                    <div className="grid grid-cols-2 gap-x-6 gap-y-1 text-xs sm:text-sm">
                      <div className="space-y-1">
                        {matchingData.pairs.map((item, i) => (
                          <div
                            key={`m-l-${item.id}`}
                            className="flex items-baseline gap-2 py-0.5 border-b border-dotted border-slate-200"
                          >
                            <span className="font-mono font-bold text-slate-700 w-5 shrink-0">
                              {i + 1}.
                            </span>
                            <span className="font-semibold text-slate-900">{item.en}</span>
                            {includePos && item.pos && (
                              <span className="text-[10px] italic text-slate-500">
                                ({formatPos(item.pos)})
                              </span>
                            )}
                          </div>
                        ))}
                      </div>
                      <div className="space-y-1">
                        {matchingData.rightOrder.map((entry, i) => (
                          <div
                            key={`m-r-${entry.item.id}`}
                            className="flex items-baseline gap-2 py-0.5 border-b border-dotted border-slate-200"
                          >
                            <span className="font-mono font-bold text-slate-700 w-5 shrink-0">
                              {toAlphaLabel(i)}.
                            </span>
                            <span className="text-slate-800">{entry.item.vi}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-x-4 gap-y-1 pt-1 text-xs font-mono text-slate-700">
                      <span className="font-sans font-bold text-slate-600">Trả lời:</span>
                      {matchingData.pairs.map((item, i) => (
                        <span key={`m-ans-${item.id}`}>
                          {i + 1} - <span className="inline-block w-6 border-b border-slate-700" />
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Fill in the blank from example sentences */}
                {fillNo > 0 && (
                  <div className="space-y-2">
                    <p className="text-xs sm:text-sm font-bold text-slate-900">
                      Bài {fillNo}. Chọn từ thích hợp điền vào chỗ trống trong các câu sau.
                    </p>
                    {includeWordBank && fillBlankData.wordBank.length > 0 && (
                      <div className="worksheet-print-item rounded-lg border border-dashed border-slate-400 bg-slate-50 p-2 print:bg-white">
                        <p className="text-[10px] font-bold uppercase tracking-wider text-slate-600 mb-1">
                          Word Bank (Ngân hàng từ)
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                          {fillBlankData.wordBank.map((w, idx) => (
                            <span
                              key={`${w}-${idx}`}
                              className="px-2 py-0.5 rounded bg-white border border-slate-300 text-xs font-semibold text-slate-800"
                            >
                              {w}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                    <ol className="space-y-2 text-xs sm:text-sm leading-relaxed">
                      {fillBlankData.entries.map((entry, idx) => (
                        <li key={`fb-${entry.item.id}`} className="worksheet-print-item space-y-0.5">
                          <div className="flex items-baseline gap-2">
                            <span className="font-mono font-bold text-slate-700 text-xs w-5 shrink-0">
                              {idx + 1}.
                            </span>
                            <div className="flex-1 text-slate-900">
                              <span>{entry.before}</span>
                              <span className="inline-block mx-1 border-b border-slate-800 text-center font-mono text-[10px] text-slate-500 px-1 align-baseline">
                                {'\u00A0'.repeat(Math.max(8, Math.min(18, entry.answer.length + 3)))}
                              </span>
                              <span>{entry.after}</span>
                            </div>
                          </div>
                          {activeTier !== 'advanced' && entry.item.exampleVi && (
                            <p className="pl-7 text-[11px] italic text-slate-500">
                              {entry.item.exampleVi}
                            </p>
                          )}
                        </li>
                      ))}
                    </ol>
                  </div>
                )}

                {/* Grammar + Vocab choice in context */}
                {grammarNo > 0 && (
                  <div className="space-y-2">
                    <p className="text-xs sm:text-sm font-bold text-slate-900">
                      Bài {grammarNo}. Vận dụng ngữ pháp &amp; từ vựng: khoanh tròn đáp án đúng.
                    </p>
                    <ol className="space-y-2 text-xs sm:text-sm">
                      {grammarItems.map((g, idx) => (
                        <li
                          key={g.id}
                          className="worksheet-print-item rounded-lg border border-slate-200 px-3 py-1.5 space-y-1 print:border-slate-300"
                        >
                          <div className="flex items-baseline justify-between gap-2">
                            <p className="text-slate-900">
                              <span className="font-mono font-bold mr-1.5">{idx + 1}.</span>
                              <span>{g.sentence}</span>
                            </p>
                            <span className="text-[10px] font-semibold text-slate-500 shrink-0 italic">
                              ({g.instructionTag})
                            </span>
                          </div>
                          <div className="flex flex-wrap gap-x-5 gap-y-1 pl-4 text-xs">
                            {g.options.map((opt, oi) => (
                              <span key={`${g.id}-o-${oi}`} className="text-slate-800">
                                <strong className="font-mono mr-1">{toUpperAlpha(oi)}.</strong>
                                {opt}
                              </span>
                            ))}
                          </div>
                          {g.viHint && (
                            <p className="pl-4 text-[10px] italic text-slate-500">{g.viHint}</p>
                          )}
                        </li>
                      ))}
                    </ol>
                  </div>
                )}

                {/* Advanced context vocabulary MCQ */}
                {mcqNo > 0 && (
                  <div className="space-y-2">
                    <p className="text-xs sm:text-sm font-bold text-slate-900">
                      Bài {mcqNo}. Chọn từ vựng đúng nhất theo ngữ cảnh câu.
                    </p>
                    <ol className="grid grid-cols-1 gap-2 text-xs sm:text-sm">
                      {mcqQuestions.map((q, idx) => (
                        <li
                          key={`mcq-${q.item.id}`}
                          className="worksheet-print-item rounded-lg border border-slate-200 px-3 py-1.5 space-y-1 print:border-slate-300"
                        >
                          <p className="font-medium text-slate-900">
                            <span className="font-mono font-bold mr-1.5">{idx + 1}.</span>
                            {q.promptType === 'vi' ? (
                              <>
                                Từ nào có nghĩa là{' '}
                                <span className="underline decoration-dotted">"{q.promptText}"</span>?
                              </>
                            ) : (
                              q.promptText
                            )}
                          </p>
                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-x-3 gap-y-1 pl-4 text-xs">
                            {q.options.map((opt, oi) => (
                              <span key={`${q.item.id}-o-${oi}`} className="text-slate-800">
                                <strong className="font-mono mr-1">{toUpperAlpha(oi)}.</strong>
                                {opt.text}
                              </span>
                            ))}
                          </div>
                        </li>
                      ))}
                    </ol>
                  </div>
                )}

                {/* Unscramble sentences */}
                {unscrambleNo > 0 && (
                  <div className="worksheet-print-item space-y-2">
                    <p className="text-xs sm:text-sm font-bold text-slate-900">
                      Bài {unscrambleNo}. Sắp xếp các từ/cụm từ sau thành câu đúng ngữ pháp.
                    </p>
                    <ol className="space-y-2.5 text-xs sm:text-sm">
                      {unscrambleItems.map((u, idx) => (
                        <li key={u.id} className="worksheet-print-item space-y-1">
                          <p className="text-slate-800">
                            <span className="font-mono font-bold mr-1.5">{idx + 1}.</span>
                            <span className="font-medium">{u.chunks.join('  /  ')}</span>
                          </p>
                          {u.viHint && (
                            <p className="pl-5 text-[11px] italic text-slate-500">{u.viHint}</p>
                          )}
                          <div className="border-b border-slate-400 h-5 ml-5" />
                        </li>
                      ))}
                    </ol>
                  </div>
                )}

                {/* Guided sentence writing combining vocab + grammar */}
                {writeNo > 0 && (
                  <div className="worksheet-print-item space-y-2">
                    <p className="text-xs sm:text-sm font-bold text-slate-900">
                      Bài {writeNo}. Đặt câu vận dụng từ vựng kết hợp gợi ý ngữ pháp.
                    </p>
                    <ol className="space-y-2.5 text-xs sm:text-sm">
                      {guidedWritingItems.map((item, idx) => (
                        <li key={item.id} className="worksheet-print-item space-y-1">
                          <p className="text-slate-900">
                            <span className="font-mono font-bold mr-1.5">{idx + 1}.</span>
                            <strong>{item.word}</strong>
                            <span className="ml-1.5 text-xs text-slate-500 italic">
                              ({item.vi})
                            </span>
                            <span className="ml-2 text-xs text-slate-600">— {item.cueVi}</span>
                          </p>
                          <div className="flex items-end gap-1 ml-5 border-b border-slate-400 h-5 text-xs text-slate-500">
                            {item.starter ? <span>{item.starter}</span> : null}
                          </div>
                          {activeTier === 'advanced' && (
                            <div className="border-b border-dotted border-slate-300 h-4 ml-5" />
                          )}
                        </li>
                      ))}
                    </ol>
                  </div>
                )}
              </section>
                    </div>
                  </div>
                </div>
              </div>
              <div className="worksheet-print-spacer-foot" aria-hidden="true">
                <div className="worksheet-print-spacer-row">
                  <div className="worksheet-print-spacer-cell" />
                </div>
              </div>
            </div>
          )}

          {/* PAGE 3: ANSWER KEY (separate printed page) */}
          {includeAnswerKey && (
            <div className={`${pageCardClass} worksheet-print-frame print:space-y-0 worksheet-page-break`}>
              <div className="worksheet-print-spacer-head" aria-hidden="true">
                <div className="worksheet-print-spacer-row">
                  <div className="worksheet-print-spacer-cell" />
                </div>
              </div>
              <div className="worksheet-print-body-group">
                <div className="worksheet-print-body-row">
                  <div className="worksheet-print-body-cell">
                    <div className="space-y-5 print:space-y-4">
              <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-slate-400 print:hidden">
                <span>Trang {pageKeyNum} / {pageCount} · Đáp án</span>
                <span>Tách riêng trang cuối để giáo viên giữ lại</span>
              </div>

              <div className="flex items-center justify-between gap-2 border-b-2 border-slate-900 pb-2">
                <h4 className="text-sm sm:text-base font-extrabold uppercase tracking-wider text-slate-900">
                  Đáp án (Answer Key) — {deckTitle}
                </h4>
                <span className="text-xs font-semibold text-slate-500">
                  Mức độ: {TIER_LABELS[activeTier]}
                </span>
              </div>

              {includeSectionA && (
                <div className="space-y-1.5">
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-700">
                    Phần A. Chính tả từ vựng
                  </p>
                  <ol className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1 text-xs text-slate-700">
                    {selectedItems.map((item, idx) => (
                      <li key={`ak-a-${item.id}`} className="worksheet-print-item flex items-baseline gap-1.5">
                        <span className="font-mono font-bold text-slate-900 shrink-0">
                          {idx + 1}.
                        </span>
                        <span className="font-bold text-emerald-800">{item.en}</span>
                        {includeIpa && item.ipa && (
                          <span className="font-mono text-[10px] text-slate-500">{item.ipa}</span>
                        )}
                        <span className="text-slate-400">— {item.vi}</span>
                      </li>
                    ))}
                  </ol>
                </div>
              )}

              {hasAnySectionB && (
                <div className="space-y-2.5 text-xs text-slate-700">
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-700">
                    Phần B. Vận dụng từ vựng &amp; ngữ pháp
                  </p>
                  {matchNo > 0 && (
                    <p className="worksheet-print-item">
                      <strong className="text-slate-900">Bài {matchNo} (Nối từ): </strong>
                      {matchingData.pairs
                        .map((_, i) => {
                          const rightPos = matchingData.rightOrder.findIndex((r) => r.origIdx === i);
                          return `${i + 1}-${toAlphaLabel(rightPos)}`;
                        })
                        .join(', ')}
                    </p>
                  )}
                  {fillNo > 0 && (
                    <p className="worksheet-print-item">
                      <strong className="text-slate-900">Bài {fillNo} (Điền từ): </strong>
                      {fillBlankData.entries
                        .map((e, i) => `(${i + 1}) ${e.answer}`)
                        .join('  ·  ')}
                    </p>
                  )}
                  {grammarNo > 0 && (
                    <p className="worksheet-print-item">
                      <strong className="text-slate-900">Bài {grammarNo} (Ngữ pháp): </strong>
                      {grammarItems
                        .map((g, i) => `${i + 1}-${g.answerLabel} (${g.answer})`)
                        .join(', ')}
                    </p>
                  )}
                  {mcqNo > 0 && (
                    <p className="worksheet-print-item">
                      <strong className="text-slate-900">Bài {mcqNo} (Trắc nghiệm): </strong>
                      {mcqQuestions
                        .map((q, i) => {
                          const ansWord = q.options.find((o) => o.isCorrect)?.text || q.item.en;
                          return `${i + 1}-${q.correctLabel} (${ansWord})`;
                        })
                        .join(', ')}
                    </p>
                  )}
                  {unscrambleNo > 0 && (
                    <div className="worksheet-print-item space-y-1">
                      <p className="font-bold text-slate-900">Bài {unscrambleNo} (Sắp xếp câu):</p>
                      <ol className="list-decimal list-inside pl-2 space-y-0.5">
                        {unscrambleItems.map((u) => (
                          <li key={`ak-us-${u.id}`} className="text-emerald-800 font-semibold">
                            {u.answer}
                          </li>
                        ))}
                      </ol>
                    </div>
                  )}
                  {writeNo > 0 && (
                    <p className="worksheet-print-item italic text-slate-500">
                      Bài {writeNo} (Đặt câu vận dụng): Giáo viên chấm theo đúng từ vựng, cấu trúc
                      ngữ pháp gợi ý và chính tả.
                    </p>
                  )}
                </div>
              )}
                    </div>
                  </div>
                </div>
              </div>
              <div className="worksheet-print-spacer-foot" aria-hidden="true">
                <div className="worksheet-print-spacer-row">
                  <div className="worksheet-print-spacer-cell" />
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );

  return (
    <>
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Xuất phiếu bài tập từ vựng"
        className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-3 sm:p-5 print:hidden"
        onClick={onClose}
      >
        <div
          className="w-full max-w-4xl max-h-[92vh] flex flex-col rounded-2xl bg-white border border-slate-200 shadow-2xl overflow-hidden"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Modal Header */}
          <div className="flex items-center justify-between gap-3 px-4 sm:px-6 py-3.5 border-b border-slate-200 bg-slate-50">
            <div className="flex items-center gap-2 min-w-0">
              <FileText className="w-5 h-5 text-[#1769AA] shrink-0" />
              <div className="min-w-0">
                <h2 className="text-sm sm:text-base font-bold text-slate-900 truncate">
                  Xuất phiếu bài tập từ vựng
                </h2>
                <p className="text-xs text-slate-500 truncate">
                  {deckTitle} · {selectedItems.length}/{items.length} từ · {pageCount} trang A4 · Mức
                  độ: {TIER_LABELS[activeTier]}
                  {tierChoice === 'auto' ? ' (theo bài học)' : ''} · Không trùng từ ở Phần B
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Đóng"
              className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-200/70 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Toolbar Row 1 */}
          <div className="flex flex-wrap items-center justify-between gap-2 px-4 sm:px-6 py-3 border-b border-slate-100 bg-white">
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex items-center p-0.5 rounded-lg bg-slate-100 border border-slate-200">
                <button
                  type="button"
                  onClick={() => setViewMode('preview')}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-bold transition-colors whitespace-nowrap ${
                    viewMode === 'preview'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Eye className="w-3.5 h-3.5" />
                  Xem trước ({pageCount} trang)
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('pick')}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-bold transition-colors whitespace-nowrap ${
                    viewMode === 'pick'
                      ? 'bg-amber-400 text-slate-950 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <ListChecks className="w-3.5 h-3.5" />
                  Chọn từ ({selectedItems.length})
                </button>
              </div>

              <div className="inline-flex items-center p-0.5 rounded-lg bg-slate-100 border border-slate-200">
                {(['auto', 'basic', 'standard', 'advanced'] as const).map((choice) => {
                  const label = choice === 'auto' ? 'Theo bài' : TIER_LABELS[choice];
                  const active = tierChoice === choice;
                  return (
                    <button
                      key={choice}
                      type="button"
                      onClick={() => setTierChoice(choice)}
                      title={
                        choice === 'auto'
                          ? `Tự căn chỉnh từ vựng & ngữ pháp theo trình độ bài học (${TIER_LABELS[inferredTier]})`
                          : `Chỉnh độ khó phiếu sang mức ${label}`
                      }
                      className={`px-2.5 py-1 rounded-md text-xs font-bold transition-colors whitespace-nowrap ${
                        active
                          ? 'bg-[#1769AA] text-white'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => void handleCopy('quiz')}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold transition-colors whitespace-nowrap"
              >
                {copiedMode === 'quiz' ? (
                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
                {copiedMode === 'quiz' ? 'Đã copy đề' : 'Copy đề'}
              </button>
              <button
                type="button"
                onClick={() => void handleCopy('key')}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold transition-colors whitespace-nowrap"
              >
                {copiedMode === 'key' ? (
                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
                {copiedMode === 'key' ? 'Đã copy đáp án' : 'Copy đáp án'}
              </button>
              <button
                type="button"
                onClick={handlePrint}
                disabled={selectedItems.length === 0}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1769AA] hover:bg-[#12558B] disabled:opacity-45 text-white text-xs font-bold transition-colors whitespace-nowrap"
              >
                <Printer className="w-3.5 h-3.5" />
                In / Lưu PDF
              </button>
            </div>
          </div>

          {/* Toolbar Row 2 */}
          <div className="flex flex-wrap items-center gap-1.5 px-4 sm:px-6 py-2 border-b border-slate-100 bg-slate-50/70">
            <label className="inline-flex items-center gap-1.5 px-2 py-1 rounded-md bg-white border border-slate-200 text-[11px] font-semibold text-slate-700 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={includeSectionA}
                onChange={(e) => setIncludeSectionA(e.target.checked)}
                className="accent-[#1769AA]"
              />
              Phần A: Chính tả
            </label>
            <label className="inline-flex items-center gap-1.5 px-2 py-1 rounded-md bg-white border border-slate-200 text-[11px] font-semibold text-slate-700 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={includeSectionB}
                onChange={(e) => setIncludeSectionB(e.target.checked)}
                className="accent-[#1769AA]"
              />
              Phần B: Vận dụng
            </label>
            <label className="inline-flex items-center gap-1.5 px-2 py-1 rounded-md bg-white border border-slate-200 text-[11px] font-semibold text-slate-700 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={includeGrammar}
                onChange={(e) => setIncludeGrammar(e.target.checked)}
                className="accent-[#1769AA]"
              />
              Ngữ pháp &amp; Xếp câu
            </label>
            <label className="inline-flex items-center gap-1.5 px-2 py-1 rounded-md bg-white border border-slate-200 text-[11px] font-semibold text-slate-700 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={includePos}
                onChange={(e) => setIncludePos(e.target.checked)}
                className="accent-[#1769AA]"
              />
              Từ loại
            </label>
            <label className="inline-flex items-center gap-1.5 px-2 py-1 rounded-md bg-white border border-slate-200 text-[11px] font-semibold text-slate-700 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={includeIpa}
                onChange={(e) => setIncludeIpa(e.target.checked)}
                className="accent-[#1769AA]"
              />
              IPA
            </label>
            <label className="inline-flex items-center gap-1.5 px-2 py-1 rounded-md bg-white border border-slate-200 text-[11px] font-semibold text-slate-700 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={includeWordBank}
                onChange={(e) => setIncludeWordBank(e.target.checked)}
                className="accent-[#1769AA]"
              />
              Word Bank
            </label>
            <label className="inline-flex items-center gap-1.5 px-2 py-1 rounded-md bg-white border border-slate-200 text-[11px] font-semibold text-slate-700 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={includeSentenceWrite}
                onChange={(e) => setIncludeSentenceWrite(e.target.checked)}
                className="accent-[#1769AA]"
              />
              Đặt câu
            </label>
            <label className="inline-flex items-center gap-1.5 px-2 py-1 rounded-md bg-white border border-slate-200 text-[11px] font-semibold text-slate-700 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={shuffleOrder}
                onChange={(e) => setShuffleOrder(e.target.checked)}
                className="accent-[#1769AA]"
              />
              Xáo trộn
            </label>
            <label className="inline-flex items-center gap-1.5 px-2 py-1 rounded-md bg-white border border-slate-200 text-[11px] font-semibold text-slate-700 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={includeAnswerKey}
                onChange={(e) => setIncludeAnswerKey(e.target.checked)}
                className="accent-[#1769AA]"
              />
              Trang đáp án
            </label>
            <button
              type="button"
              onClick={() => setShuffleNonce((n) => n + 1)}
              title="Đảo lại thứ tự câu hỏi và đáp án"
              className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-white border border-slate-200 hover:bg-slate-100 text-[11px] font-bold text-slate-700 transition-colors"
            >
              <Shuffle className="w-3 h-3" />
              Đảo đề
            </button>
          </div>

          {/* Interactive Word Selection Mode */}
          {viewMode === 'pick' && (
            <div className="flex-1 overflow-y-auto bg-slate-50 p-4 sm:p-5 space-y-3">
              <div className="rounded-xl bg-white border border-slate-200 p-3 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={handleSelectAll}
                      className="px-2.5 py-1 rounded-md bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-800 transition-colors"
                    >
                      Tất cả ({items.length})
                    </button>
                    <button
                      type="button"
                      onClick={handleClearAll}
                      className="px-2.5 py-1 rounded-md bg-slate-100 hover:bg-rose-100 hover:text-rose-700 text-xs font-bold text-slate-700 transition-colors"
                    >
                      Bỏ hết
                    </button>
                    <button
                      type="button"
                      onClick={() => handlePickRandom(10)}
                      className="px-2.5 py-1 rounded-md bg-sky-50 hover:bg-sky-100 text-xs font-bold text-[#1769AA] border border-sky-200 transition-colors"
                    >
                      Ngẫu nhiên 10
                    </button>
                    {items.length > 10 && (
                      <button
                        type="button"
                        onClick={() => handlePickRandom(15)}
                        className="px-2.5 py-1 rounded-md bg-sky-50 hover:bg-sky-100 text-xs font-bold text-[#1769AA] border border-sky-200 transition-colors"
                      >
                        Ngẫu nhiên 15
                      </button>
                    )}
                    {starredIds.length > 0 && (
                      <button
                        type="button"
                        onClick={handlePickStarred}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-amber-50 hover:bg-amber-100 text-xs font-bold text-amber-800 border border-amber-200 transition-colors"
                      >
                        <Star className="w-3 h-3 fill-amber-500 text-amber-500" />
                        Chỉ từ đã lưu ({starredIds.length})
                      </button>
                    )}
                  </div>
                  <span className="text-[11px] text-slate-500">Tự động lưu cho bài học này</span>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center gap-1.5 pt-1 border-t border-slate-100">
                  <label
                    htmlFor="vocab-worksheet-distractors"
                    className="text-xs font-bold text-slate-700 shrink-0"
                  >
                    Từ nhiễu Word Bank:
                  </label>
                  <input
                    id="vocab-worksheet-distractors"
                    type="text"
                    value={distractorsText}
                    onChange={(e) => setDistractorsText(e.target.value)}
                    placeholder="Ví dụ: window, garden, table (cách nhau bằng dấu phẩy)"
                    className="flex-1 px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-[#1769AA]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {items.map((item, idx) => {
                  const checked = selectedIdSet.has(item.id);
                  const isStarred = starredSet.has(item.id);
                  const hasExample = extractBlankSentence(item).hasMatch;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => toggleItem(item.id)}
                      className={`flex items-start gap-2.5 p-2.5 rounded-xl border text-left transition-colors ${
                        checked
                          ? 'bg-sky-50/70 border-[#1769AA]'
                          : 'bg-white border-slate-200 hover:border-slate-300 opacity-75'
                      }`}
                    >
                      <span
                        className={`mt-0.5 w-4 h-4 rounded flex items-center justify-center border shrink-0 ${
                          checked
                            ? 'bg-[#1769AA] border-[#1769AA] text-white'
                            : 'bg-white border-slate-300'
                        }`}
                      >
                        {checked && <Check className="w-3 h-3" />}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="font-mono text-[10px] font-bold text-slate-400">
                            {idx + 1}.
                          </span>
                          <span className="text-sm font-bold text-slate-900 break-words">
                            {item.en}
                          </span>
                          {item.pos && (
                            <span className="text-[10px] italic text-slate-500">
                              ({formatPos(item.pos)})
                            </span>
                          )}
                          {isStarred && (
                            <Star className="w-3 h-3 fill-amber-400 text-amber-500 shrink-0" />
                          )}
                        </div>
                        <p className="text-xs text-slate-600 truncate">{item.vi}</p>
                        {!hasExample && (
                          <p className="text-[10px] text-amber-700 mt-0.5">
                            Chưa có câu ví dụ cho bài điền từ
                          </p>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* On-screen stacked A4 pages preview */}
          {viewMode === 'preview' && (
            <div className="flex-1 overflow-y-auto bg-slate-100 p-4 sm:p-6">
              {worksheetSheetContent}
            </div>
          )}
        </div>
      </div>

      {/* Direct child of <body> used exclusively when printing — prevents blank page 1 */}
      {typeof document !== 'undefined' &&
        createPortal(
          <div id="printable-worksheet-portal" className="hidden print:block">
            {worksheetSheetContent}
          </div>,
          document.body
        )}
    </>
  );
}
