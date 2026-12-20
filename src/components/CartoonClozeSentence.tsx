import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Check,
  Gift,
  HelpCircle,
  KeyRound,
  Keyboard,
  ListChecks,
  Puzzle,
  Sparkles,
  Star,
  Volume2,
  X,
} from 'lucide-react';
import type { AccentCode, VocabItem } from '../data/flyersDecks';
import {
  type ClozeDifficulty,
  buildClozeSegments,
  isSingleWordMatch,
  normalizeWordToken,
} from '../utils/passageParser';
import { playHitLetterFx, playMissLetterFx } from '../utils/soundFx';
import { speakEnglish } from '../utils/speech';

export type CartoonClozeMode = 'input' | 'mcq';

const COVER_ICONS = [HelpCircle, Sparkles, Gift, KeyRound, Puzzle, Star] as const;

const FALLBACK_DISTRACTORS = [
  'always',
  'before',
  'behind',
  'bright',
  'change',
  'clever',
  'corner',
  'dinner',
  'famous',
  'forest',
  'friend',
  'garden',
  'happy',
  'island',
  'jungle',
  'market',
  'middle',
  'museum',
  'planet',
  'pocket',
  'pretty',
  'quiet',
  'river',
  'school',
  'secret',
  'silver',
  'spring',
  'summer',
  'temple',
  'ticket',
  'travel',
  'window',
];

function hashString(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function seededShuffle<T>(items: T[], seedStr: string): T[] {
  const out = [...items];
  let seed = hashString(seedStr) || 1;
  const rand = () => {
    seed = Math.imul(seed ^ (seed >>> 15), 2246822507);
    seed = Math.imul(seed ^ (seed >>> 13), 3266489909);
    seed ^= seed >>> 16;
    return (seed >>> 0) / 4294967296;
  };
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

function buildMcqOptions(expected: string, allItems: VocabItem[], seedKey: string): string[] {
  const targetNorm = normalizeWordToken(expected);
  const targetLen = targetNorm.length;
  const candidateMap = new Map<string, string>();

  for (const it of allItems) {
    const words = it.en.split(/\s+/);
    for (const raw of words) {
      const cleaned = raw.replace(/^[^A-Za-z0-9']+|[^A-Za-z0-9']+$/g, '');
      const norm = normalizeWordToken(cleaned);
      if (norm.length >= 2 && norm !== targetNorm && !candidateMap.has(norm)) {
        candidateMap.set(norm, cleaned.toLowerCase());
      }
    }
  }

  for (const fb of FALLBACK_DISTRACTORS) {
    const norm = normalizeWordToken(fb);
    if (norm !== targetNorm && !candidateMap.has(norm)) {
      candidateMap.set(norm, fb);
    }
  }

  const allCandidates = Array.from(candidateMap.values());
  const ranked = [...allCandidates].sort((a, b) => {
    const da = Math.abs(a.length - targetLen);
    const db = Math.abs(b.length - targetLen);
    if (da !== db) return da - db;
    return hashString(`${seedKey}:${a}`) - hashString(`${seedKey}:${b}`);
  });

  const isCapitalized = /^[A-Z]/.test(expected);
  const formatWord = (w: string) =>
    isCapitalized ? w.charAt(0).toUpperCase() + w.slice(1) : w.toLowerCase();

  const chosen: string[] = [expected];
  for (const cand of ranked) {
    if (chosen.length >= 4) break;
    if (normalizeWordToken(cand) !== targetNorm) {
      chosen.push(formatWord(cand));
    }
  }

  return seededShuffle(chosen, seedKey);
}

interface CartoonClozeSentenceProps {
  item: VocabItem;
  allItems: VocabItem[];
  accent?: AccentCode;
  mode: CartoonClozeMode;
  onModeChange?: (mode: CartoonClozeMode) => void;
  solvedMap: Record<string, string>;
  onSolveBlank: (blankKey: string, answer: string) => void;
  onWrongAttempt?: (blankKey: string) => void;
  onHintUsed?: (blankKey: string) => void;
  onBlankInteract?: () => void;
  onReplayLine?: () => void;
  placement?: 'floating' | 'mobile';
  difficulty?: ClozeDifficulty;
}

export function CartoonClozeSentence({
  item,
  allItems,
  accent = 'en-GB',
  mode,
  onModeChange,
  solvedMap,
  onSolveBlank,
  onWrongAttempt,
  onHintUsed,
  onBlankInteract,
  onReplayLine,
  placement = 'floating',
  difficulty = 'medium',
}: CartoonClozeSentenceProps) {
  const [activeKey, setActiveKey] = useState<string | null>(null);
  const [localMode, setLocalMode] = useState<CartoonClozeMode>(mode);
  const [typedValue, setTypedValue] = useState<string>('');
  const [wrongState, setWrongState] = useState<boolean>(false);
  const [wrongOption, setWrongOption] = useState<string | null>(null);
  const [hintChars, setHintChars] = useState<number>(0);

  const rootRef = useRef<HTMLSpanElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setLocalMode(mode);
  }, [mode]);

  useEffect(() => {
    setActiveKey(null);
    setTypedValue('');
    setWrongState(false);
    setWrongOption(null);
    setHintChars(0);
  }, [item.id]);

  // Close open popover when clicking outside
  useEffect(() => {
    if (!activeKey) return;
    const handleOutside = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setActiveKey(null);
        setWrongState(false);
        setWrongOption(null);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [activeKey]);

  const clozeData = useMemo(() => buildClozeSegments(item, difficulty), [difficulty, item]);

  const handleOpenBlank = useCallback(
    (key: string, expected: string) => {
      onBlankInteract?.();
      if (activeKey === key) {
        setActiveKey(null);
        return;
      }
      setActiveKey(key);
      setLocalMode(mode);
      setWrongState(false);
      setWrongOption(null);
      setHintChars(0);
      setTypedValue('');
      if (mode === 'input') {
        setTimeout(() => inputRef.current?.focus(), 60);
      }
      // Subtle pronunciation hint is kept manual so student listens first
      void expected;
    },
    [activeKey, mode, onBlankInteract]
  );

  const handleSwitchMode = useCallback(
    (next: CartoonClozeMode) => {
      setLocalMode(next);
      onModeChange?.(next);
      setWrongState(false);
      setWrongOption(null);
      if (next === 'input') {
        setTimeout(() => inputRef.current?.focus(), 40);
      }
    },
    [onModeChange]
  );

  const submitTyped = useCallback(
    (key: string, expected: string) => {
      if (!typedValue.trim()) return;
      if (isSingleWordMatch(typedValue, expected)) {
        playHitLetterFx();
        onSolveBlank(key, expected);
        setWrongState(false);
        setTypedValue('');
        setHintChars(0);
        setActiveKey(null);
      } else {
        playMissLetterFx();
        setWrongState(true);
        onWrongAttempt?.(key);
      }
    },
    [onSolveBlank, onWrongAttempt, typedValue]
  );

  const handleHint = useCallback(
    (key: string, expected: string) => {
      onHintUsed?.(key);
      const nextCount = Math.min(expected.length, hintChars + 1);
      setHintChars(nextCount);
      const revealed = expected.slice(0, nextCount);
      setTypedValue(revealed);
      setWrongState(false);
      if (nextCount >= expected.length) {
        playHitLetterFx();
        onSolveBlank(key, expected);
        setActiveKey(null);
        setTypedValue('');
        setHintChars(0);
      } else {
        inputRef.current?.focus();
      }
    },
    [hintChars, onHintUsed, onSolveBlank]
  );

  const handlePickMcq = useCallback(
    (key: string, expected: string, picked: string) => {
      if (isSingleWordMatch(picked, expected)) {
        playHitLetterFx();
        onSolveBlank(key, expected);
        setWrongOption(null);
        setWrongState(false);
        setActiveKey(null);
      } else {
        playMissLetterFx();
        setWrongOption(picked);
        setWrongState(true);
        onWrongAttempt?.(key);
      }
    },
    [onSolveBlank, onWrongAttempt]
  );

  return (
    <span ref={rootRef} className="inline">
      {clozeData.segments.map((seg, i) => {
        if (seg.type !== 'blank' || !seg.expected) {
          return <span key={`t-${i}`}>{seg.content}</span>;
        }
        const blankIdx = seg.blankIndex ?? 0;
        const key = `${item.id}::${blankIdx}`;
        const expected = seg.expected;
        const solvedWord = solvedMap[key];
        const isOpen = activeKey === key && !solvedWord;
        const IconComp = COVER_ICONS[(hashString(key) + blankIdx) % COVER_ICONS.length];

        if (solvedWord) {
          return (
            <motion.button
              key={`s-${key}`}
              type="button"
              initial={{ rotateY: 90, scale: 0.85 }}
              animate={{ rotateY: 0, scale: 1 }}
              transition={{ type: 'spring', stiffness: 360, damping: 22 }}
              onClick={(e) => {
                e.stopPropagation();
                speakEnglish(solvedWord, { rate: 0.85, accent });
              }}
              title="Đã mở khóa — bấm để nghe phát âm"
              className="inline-flex items-center gap-0.5 mx-0.5 px-1.5 py-0.5 rounded-lg bg-emerald-100 border-2 border-emerald-700 text-emerald-950 font-extrabold text-[0.92em] leading-none shadow-2xs hover:bg-emerald-200 transition-colors align-baseline"
            >
              <Check className="w-3 h-3 text-emerald-700 shrink-0" />
              <span>{solvedWord}</span>
            </motion.button>
          );
        }

        const mcqOptions = isOpen ? buildMcqOptions(expected, allItems, key) : [];

        return (
          <span
            key={`b-${key}`}
            className="relative inline-flex items-center mx-0.5 align-middle"
          >
            {isOpen && localMode === 'input' ? (
              <motion.span
                key={`flip-in-${key}`}
                initial={{ rotateY: -90, scale: 0.85 }}
                animate={{
                  rotateY: 0,
                  scale: 1,
                  x: wrongState ? [0, -4, 4, -3, 3, 0] : 0,
                }}
                transition={{ duration: wrongState ? 0.28 : 0.24 }}
                onClick={(e) => e.stopPropagation()}
                className="inline-flex items-center gap-1"
              >
                <input
                  ref={inputRef}
                  type="text"
                  value={typedValue}
                  onChange={(e) => {
                    setTypedValue(e.target.value);
                    setWrongState(false);
                  }}
                  onKeyDown={(e) => {
                    e.stopPropagation();
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      submitTyped(key, expected);
                    } else if (e.key === 'Escape') {
                      e.preventDefault();
                      setActiveKey(null);
                    }
                  }}
                  placeholder={`${expected.length} chữ`}
                  style={{ width: `${Math.min(16, Math.max(7, expected.length + 2))}ch` }}
                  aria-label={`Nhập từ còn thiếu số ${blankIdx + 1}`}
                  autoComplete="off"
                  autoCapitalize="none"
                  spellCheck={false}
                  className={`px-2 py-0.5 rounded-lg border-2 text-center text-[0.9em] font-extrabold outline-none transition-colors shadow-xs ${
                    wrongState
                      ? 'bg-rose-50 border-rose-600 text-rose-900'
                      : 'bg-white border-[#1769AA] text-[#36241B] ring-2 ring-sky-300/60'
                  }`}
                />
                <button
                  type="button"
                  onClick={() => submitTyped(key, expected)}
                  title="Kiểm tra (Enter)"
                  className="inline-flex items-center justify-center w-6 h-6 rounded-md bg-emerald-600 hover:bg-emerald-500 text-white border border-emerald-800 shadow-xs shrink-0"
                >
                  <Check className="w-3.5 h-3.5" />
                </button>
              </motion.span>
            ) : (
              <motion.button
                key={`cover-${key}`}
                type="button"
                whileHover={{ scale: 1.07, y: -1 }}
                whileTap={{ scale: 0.94 }}
                onClick={(e) => {
                  e.stopPropagation();
                  handleOpenBlank(key, expected);
                }}
                aria-expanded={isOpen}
                aria-label={`Mở ô đục lỗ số ${blankIdx + 1}`}
                title="Bấm để mở: nhập từ hoặc chọn trắc nghiệm"
                className={`inline-flex items-center justify-center gap-1 px-2.5 py-0.5 rounded-lg border-2 text-xs font-extrabold leading-none shadow-[0_2px_0_#36241B] transition-colors cursor-pointer ${
                  isOpen
                    ? 'bg-sky-200 border-[#1769AA] text-[#07539b]'
                    : 'bg-gradient-to-b from-amber-200 to-amber-400 border-[#36241B] text-[#36241B] hover:from-amber-100 hover:to-amber-300'
                }`}
              >
                <IconComp className="w-3.5 h-3.5 shrink-0" />
                <span className="font-mono text-[10px] tracking-wider">
                  {'•'.repeat(Math.min(5, Math.max(2, Math.round(expected.length / 2))))}
                </span>
              </motion.button>
            )}

            {/* Flip/Pop quiz card (for MCQ options OR compact typing toolbar) */}
            <AnimatePresence>
              {isOpen && (
                <motion.div
                  key={`pop-${key}-${localMode}`}
                  initial={{ opacity: 0, y: placement === 'floating' ? -6 : 6, scale: 0.94, rotateX: -12 }}
                  animate={{ opacity: 1, y: 0, scale: 1, rotateX: 0 }}
                  exit={{ opacity: 0, y: placement === 'floating' ? -4 : 4, scale: 0.95 }}
                  transition={{ type: 'spring', stiffness: 360, damping: 24 }}
                  onClick={(e) => e.stopPropagation()}
                  className={`z-50 w-56 sm:w-64 rounded-xl bg-[#FFFDF8] border-2 border-[#36241B] shadow-[0_10px_24px_rgba(44,31,23,0.4)] p-2 text-left text-[#36241B] ${
                    placement === 'floating'
                      ? 'absolute left-1/2 -translate-x-1/2 top-full mt-2'
                      : 'fixed left-1/2 -translate-x-1/2 bottom-4 w-[min(92vw,300px)]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1 mb-1.5">
                    <div className="inline-flex items-center p-0.5 rounded-md bg-amber-100/80 border border-[#36241B]/20">
                      <button
                        type="button"
                        onClick={() => handleSwitchMode('input')}
                        className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-bold transition-colors ${
                          localMode === 'input'
                            ? 'bg-[#36241B] text-[#FFFDF8]'
                            : 'text-[#4F3629] hover:text-[#36241B]'
                        }`}
                      >
                        <Keyboard className="w-3 h-3" />
                        <span>Gõ</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSwitchMode('mcq')}
                        className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-bold transition-colors ${
                          localMode === 'mcq'
                            ? 'bg-[#36241B] text-[#FFFDF8]'
                            : 'text-[#4F3629] hover:text-[#36241B]'
                        }`}
                      >
                        <ListChecks className="w-3 h-3" />
                        <span>Chọn</span>
                      </button>
                    </div>

                    <div className="flex items-center gap-1">
                      {onReplayLine && (
                        <button
                          type="button"
                          onClick={onReplayLine}
                          title="Nghe lại câu này"
                          className="p-1 rounded-md bg-sky-100 hover:bg-sky-200 text-[#07539b] border border-sky-300/80"
                        >
                          <Volume2 className="w-3 h-3" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setActiveKey(null)}
                        aria-label="Đóng"
                        className="p-1 rounded-md hover:bg-amber-100 text-[#4F3629]"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  </div>

                  {localMode === 'mcq' ? (
                    <div className="grid grid-cols-2 gap-1.5">
                      {mcqOptions.map((opt, idx) => {
                        const isBadPick = wrongOption === opt;
                        const label = String.fromCharCode(65 + idx);
                        return (
                          <button
                            key={`${key}-opt-${idx}`}
                            type="button"
                            onClick={() => handlePickMcq(key, expected, opt)}
                            className={`flex items-center gap-1.5 px-2 py-1.5 rounded-lg border-2 text-xs font-extrabold transition-all text-left truncate ${
                              isBadPick
                                ? 'bg-rose-100 border-rose-500 text-rose-800'
                                : 'bg-white border-[#36241B]/25 text-[#36241B] hover:border-[#1769AA] hover:bg-sky-50'
                            }`}
                          >
                            <span className="font-mono text-[10px] text-[#9A4E1C] shrink-0">
                              {label}.
                            </span>
                            <span className="truncate">{opt}</span>
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="flex items-center justify-between gap-1.5 text-[10px]">
                      <span className={wrongState ? 'font-bold text-rose-600' : 'text-[#4F3629]'}>
                        {wrongState ? 'Chưa đúng, thử lại nhé!' : `${expected.length} ký tự · Enter kiểm tra`}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleHint(key, expected)}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-100 hover:bg-amber-200 border border-amber-400 text-[#78350F] font-bold whitespace-nowrap shrink-0"
                      >
                        <HelpCircle className="w-3 h-3" />
                        <span>Gợi ý</span>
                      </button>
                    </div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </span>
        );
      })}
    </span>
  );
}
