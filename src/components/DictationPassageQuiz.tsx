import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  HelpCircle,
  Repeat,
  RotateCcw,
  SkipForward,
  Sparkles,
  Trophy,
  Volume2,
  XCircle,
} from 'lucide-react';
import type { AccentCode, VocabItem } from '../data/flyersDecks';
import { playItemSegment, stopDictationAudio } from '../utils/audioPlayer';
import {
  analyzeAnswerDiff,
  buildClozeSegments,
  buildWordMask,
  type DiffWordToken,
  formatSecLabel,
  isSingleWordMatch,
} from '../utils/passageParser';
import { playCelebrationFanfareFx } from '../utils/soundFx';
import { FireworksOverlay } from './FireworksOverlay';

interface DictationPassageQuizProps {
  mode: 'dictation' | 'cloze';
  items: VocabItem[];
  deckTitle: string;
  accent?: AccentCode;
  audioUrl?: string | null;
  defaultRate?: number;
  currentIndex: number;
  autoSpeak: boolean;
  score: number;
  answeredIds: Record<string, 'correct' | 'wrong'>;
  onIndexChange: (index: number) => void;
  onResult: (itemId: string, isCorrect: boolean) => void;
  onMistake?: (itemId: string) => void;
  onRestart: () => void;
  onRetryMissed: (missedItems: VocabItem[]) => void;
}

export function DictationPassageQuiz({
  mode,
  items,
  deckTitle,
  accent: defaultAccent = 'en-GB',
  audioUrl,
  defaultRate = 0.95,
  currentIndex,
  autoSpeak,
  score,
  answeredIds,
  onIndexChange,
  onResult,
  onMistake,
  onRestart,
  onRetryMissed,
}: DictationPassageQuizProps) {
  const [answer, setAnswer] = useState('');
  const [clozeValues, setClozeValues] = useState<string[]>([]);
  const [clozeChecks, setClozeChecks] = useState<Array<'correct' | 'wrong' | null>>([]);
  const [revealedWordCount, setRevealedWordCount] = useState(0);
  const [showMask, setShowMask] = useState(false);
  const [showMeaning, setShowMeaning] = useState(false);
  const [loopActive, setLoopActive] = useState(false);
  const [activeAccent, setActiveAccent] = useState<AccentCode>(defaultAccent);
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);
  const [diffTokens, setDiffTokens] = useState<DiffWordToken[] | null>(null);
  const [feedback, setFeedback] = useState<{
    status: 'correct' | 'wrong' | 'skipped';
    message: string;
    accuracy?: number;
  } | null>(null);

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const clozeInputRefs = useRef<Array<HTMLInputElement | null>>([]);
  const nextBtnRef = useRef<HTMLButtonElement>(null);
  const stopAudioRef = useRef<(() => void) | null>(null);
  const celebratedRef = useRef(false);
  const [celebrationKey, setCelebrationKey] = useState(0);

  useEffect(() => {
    setActiveAccent(defaultAccent);
  }, [defaultAccent]);

  const isCompleted = currentIndex >= items.length;
  const currentItem = !isCompleted ? items[currentIndex] : null;
  const previousItem = currentIndex > 0 && currentIndex <= items.length ? items[currentIndex - 1] : null;
  const isLocked = feedback?.status === 'correct' || feedback?.status === 'skipped';

  const clozeData = useMemo(
    () => (currentItem && mode === 'cloze' ? buildClozeSegments(currentItem) : null),
    [currentItem, mode]
  );

  const hasSyncedAudio = Boolean(
    audioUrl &&
      currentItem &&
      typeof currentItem.startSec === 'number' &&
      typeof currentItem.endSec === 'number' &&
      currentItem.endSec > currentItem.startSec
  );

  const completionAccuracy =
    items.length > 0 ? Math.round((score / items.length) * 100) : 0;
  const isExcellentCompletion =
    isCompleted && items.length > 0 && completionAccuracy >= 75;

  const slowRate = Math.max(0.65, Number((defaultRate * 0.74).toFixed(2)));

  const triggerPlayAudio = (
    rate = defaultRate,
    loop = loopActive,
    targetItem: VocabItem | null = currentItem
  ) => {
    if (!targetItem) return;
    stopAudioRef.current?.();
    stopAudioRef.current = playItemSegment({
      item: targetItem,
      audioUrl,
      accent: activeAccent,
      rate,
      loop,
      onStart: () => setIsPlayingAudio(true),
      onEnd: () => setIsPlayingAudio(false),
    });
  };

  useEffect(() => {
    if (isExcellentCompletion && !celebratedRef.current) {
      celebratedRef.current = true;
      setCelebrationKey((k) => k + 1);
      playCelebrationFanfareFx();
    } else if (!isCompleted) {
      celebratedRef.current = false;
    }
  }, [isExcellentCompletion, isCompleted]);

  useEffect(() => {
    stopAudioRef.current?.();
    stopDictationAudio();
    setIsPlayingAudio(false);
    setAnswer('');
    setRevealedWordCount(0);
    setShowMeaning(false);
    setDiffTokens(null);
    setFeedback(null);
    setLoopActive(false);

    if (mode === 'cloze' && currentItem) {
      const built = buildClozeSegments(currentItem);
      setClozeValues(new Array(built.answers.length).fill(''));
      setClozeChecks(new Array(built.answers.length).fill(null));
    } else {
      setClozeValues([]);
      setClozeChecks([]);
    }

    if (currentItem && autoSpeak) {
      const timer = window.setTimeout(() => {
        triggerPlayAudio(defaultRate, false, currentItem);
      }, 90);
      return () => {
        window.clearTimeout(timer);
        stopAudioRef.current?.();
      };
    }

    const focusTimer = window.setTimeout(() => {
      if (mode === 'cloze') {
        clozeInputRefs.current[0]?.focus();
      } else {
        textareaRef.current?.focus();
      }
    }, 40);

    return () => {
      window.clearTimeout(focusTimer);
      stopAudioRef.current?.();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentIndex, items, mode]);

  useEffect(() => {
    return () => {
      stopAudioRef.current?.();
      stopDictationAudio();
    };
  }, []);

  useEffect(() => {
    const onWindowKeyDown = (e: KeyboardEvent) => {
      if (isCompleted) return;
      if (e.key === 'F2' || (e.altKey && e.code === 'Space')) {
        e.preventDefault();
        triggerPlayAudio(defaultRate, loopActive);
        return;
      }

      if (e.key !== 'Enter' || e.repeat || e.shiftKey) return;
      const target = e.target as HTMLElement | null;
      if (target instanceof HTMLSelectElement) return;

      if (isLocked) {
        if (target instanceof HTMLButtonElement && target !== nextBtnRef.current) {
          return;
        }
        e.preventDefault();
        onIndexChange(currentIndex + 1);
      } else if (target === document.body || target instanceof HTMLTextAreaElement || target instanceof HTMLInputElement) {
        if (target instanceof HTMLButtonElement) return;
        e.preventDefault();
        handleCheck();
      }
    };

    window.addEventListener('keydown', onWindowKeyDown);
    return () => window.removeEventListener('keydown', onWindowKeyDown);
  });

  const advanceToNext = () => {
    onIndexChange(currentIndex + 1);
  };

  const handleCheck = () => {
    if (!currentItem) return;
    if (isLocked) {
      advanceToNext();
      return;
    }

    if (mode === 'cloze' && clozeData) {
      if (clozeValues.every((v) => !v.trim())) {
        clozeInputRefs.current[0]?.focus();
        return;
      }
      const nextChecks = clozeData.answers.map((expected, idx) =>
        isSingleWordMatch(clozeValues[idx] || '', expected) ? 'correct' : 'wrong'
      );
      setClozeChecks(nextChecks);
      const allCorrect = nextChecks.every((c) => c === 'correct');

      if (allCorrect) {
        if (answeredIds[currentItem.id] === undefined) {
          onResult(currentItem.id, true);
        }
        setFeedback({
          status: 'correct',
          message: 'Tuyệt vời! Bạn đã điền đúng tất cả chỗ trống.',
          accuracy: 100,
        });
        window.setTimeout(() => nextBtnRef.current?.focus(), 20);
      } else {
        if (answeredIds[currentItem.id] === undefined) {
          onResult(currentItem.id, false);
        }
        onMistake?.(currentItem.id);
        const rightCount = nextChecks.filter((c) => c === 'correct').length;
        setFeedback({
          status: 'wrong',
          message: `Đúng ${rightCount}/${nextChecks.length} chỗ trống. Sửa lại các ô màu đỏ nhé!`,
          accuracy: Math.round((rightCount / Math.max(1, nextChecks.length)) * 100),
        });
        const firstWrongIdx = nextChecks.findIndex((c) => c === 'wrong');
        window.setTimeout(() => {
          clozeInputRefs.current[Math.max(0, firstWrongIdx)]?.focus();
        }, 20);
      }
      return;
    }

    if (!answer.trim()) {
      textareaRef.current?.focus();
      return;
    }

    const diff = analyzeAnswerDiff(answer, currentItem.en);
    setDiffTokens(diff.tokens);

    if (diff.isMatch) {
      if (answeredIds[currentItem.id] === undefined) {
        onResult(currentItem.id, true);
      }
      setFeedback({
        status: 'correct',
        message: 'Chính xác tuyệt đối!',
        accuracy: 100,
      });
      window.setTimeout(() => nextBtnRef.current?.focus(), 20);
    } else {
      if (answeredIds[currentItem.id] === undefined) {
        onResult(currentItem.id, false);
      }
      onMistake?.(currentItem.id);
      setFeedback({
        status: 'wrong',
        message: 'Gần đúng rồi! Xem màu chữ bên dưới để sửa trực tiếp trong ô nhé.',
        accuracy: diff.accuracy,
      });
      window.setTimeout(() => textareaRef.current?.focus(), 20);
    }
  };

  const handleSkip = () => {
    if (!currentItem || isLocked) return;
    if (answeredIds[currentItem.id] === undefined) {
      onResult(currentItem.id, false);
    }
    onMistake?.(currentItem.id);
    if (mode === 'cloze' && clozeData) {
      setClozeValues(clozeData.answers);
      setClozeChecks(new Array(clozeData.answers.length).fill('correct'));
    } else {
      setDiffTokens(analyzeAnswerDiff(currentItem.en, currentItem.en).tokens);
    }
    setFeedback({
      status: 'skipped',
      message: 'Đã mở đáp án câu này.',
    });
    window.setTimeout(() => nextBtnRef.current?.focus(), 20);
  };

  const handleWordHint = () => {
    if (!currentItem || isLocked) return;
    if (mode === 'cloze' && clozeData) {
      const nextIdx = clozeData.answers.findIndex(
        (exp, idx) => !isSingleWordMatch(clozeValues[idx] || '', exp)
      );
      if (nextIdx !== -1) {
        setClozeValues((prev) => {
          const copy = [...prev];
          copy[nextIdx] = clozeData.answers[nextIdx];
          return copy;
        });
        setClozeChecks((prev) => {
          const copy = [...prev];
          copy[nextIdx] = 'correct';
          return copy;
        });
      }
      return;
    }

    const words = currentItem.en.split(/\s+/).filter(Boolean);
    const nextCount = Math.min(words.length, revealedWordCount + 1);
    setRevealedWordCount(nextCount);
    textareaRef.current?.focus();
  };

  if (items.length === 0) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-8 text-center">
        <h2 className="text-xl font-semibold text-slate-900">Bài nghe chưa có câu nào</h2>
        <p className="mt-2 text-sm text-slate-600">
          Hãy vào trang Quản trị để thêm câu hoặc upload audio cho bài này.
        </p>
      </div>
    );
  }

  if (isCompleted) {
    const missedItems = items.filter((item) => answeredIds[item.id] !== 'correct');

    return (
      <>
        <FireworksOverlay active={isExcellentCompletion} triggerKey={celebrationKey} />
        <section className="bg-white border border-slate-200 rounded-xl p-5 sm:p-8 space-y-6">
          <div className="max-w-lg mx-auto text-center">
            {isExcellentCompletion && (
              <div className="mb-3 inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-amber-50 border border-amber-200 text-amber-700 text-xs font-bold">
                <Trophy className="w-4 h-4 text-amber-500" />
                Xuất sắc! Hoàn thành bài nghe!
              </div>
            )}
            <p className="text-sm font-medium text-[#1769AA]">{deckTitle}</p>
            <h1 className="mt-1.5 text-2xl sm:text-3xl font-bold text-slate-900">
              {isExcellentCompletion ? 'Hoàn thành xuất sắc!' : 'Hoàn thành bài nghe Dictation'}
            </h1>
            <p className="mt-1.5 text-sm text-slate-600">
              {mode === 'cloze'
                ? 'Bạn đã hoàn thành toàn bộ câu hỏi nghe điền từ.'
                : 'Bạn đã chép chính tả hết toàn bộ đoạn văn. Bấm vào từng câu bên dưới để nghe lại.'}
            </p>

            <div className="mt-6 grid grid-cols-3 gap-4 border-y border-slate-200 py-5">
              <div>
                <p className="text-xs font-medium text-slate-500">Số câu đúng</p>
                <p className="mt-1 text-2xl font-bold text-slate-900 tabular-nums">
                  {score}/{items.length}
                </p>
              </div>
              <div>
                <p className="text-xs font-medium text-slate-500">Độ chính xác</p>
                <p className="mt-1 text-2xl font-bold text-[#1769AA] tabular-nums">
                  {completionAccuracy}%
                </p>
              </div>
              <div>
                <p className="text-xs font-medium text-slate-500">Cần luyện lại</p>
                <p className="mt-1 text-2xl font-bold text-slate-900 tabular-nums">
                  {missedItems.length}
                </p>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
              {isExcellentCompletion && (
                <button
                  type="button"
                  onClick={() => {
                    setCelebrationKey((k) => k + 1);
                    playCelebrationFanfareFx();
                  }}
                  className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-amber-900 bg-amber-100 hover:bg-amber-200 rounded-lg transition-colors whitespace-nowrap shrink-0"
                >
                  <Sparkles className="w-4 h-4 text-amber-600" />
                  Pháo hoa
                </button>
              )}
              {missedItems.length > 0 && (
                <button
                  type="button"
                  onClick={() => onRetryMissed(missedItems)}
                  className="px-4 py-2.5 text-sm font-semibold text-white bg-[#1769AA] rounded-lg hover:bg-[#12558B] transition-colors whitespace-nowrap shrink-0"
                >
                  Nghe lại {missedItems.length} câu chưa đúng
                </button>
              )}
              <button
                type="button"
                onClick={onRestart}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-slate-700 bg-slate-100 rounded-lg hover:bg-slate-200 transition-colors whitespace-nowrap shrink-0"
              >
                <RotateCcw className="w-4 h-4" />
                Làm lại toàn bộ
              </button>
            </div>
          </div>

          <div className="border-t border-slate-200 pt-5">
            <h2 className="text-sm font-bold text-slate-800 mb-3">
              Toàn bộ Transcript bài nghe (bấm nút loa để nghe lại từng câu)
            </h2>
            <div className="space-y-2 max-h-[360px] overflow-y-auto pr-1">
              {items.map((item, idx) => {
                const status = answeredIds[item.id];
                return (
                  <div
                    key={item.id}
                    className={`rounded-xl border p-3 flex items-start justify-between gap-3 ${
                      status === 'correct'
                        ? 'bg-emerald-50/50 border-emerald-200'
                        : 'bg-slate-50 border-slate-200'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900 leading-relaxed">
                        <span className="font-mono text-xs text-slate-400 mr-2 tabular-nums">
                          #{idx + 1}
                        </span>
                        {item.speaker && (
                          <span className="inline-block mr-1.5 px-1.5 py-0.5 rounded bg-slate-200/80 text-slate-700 text-[11px] font-bold">
                            {item.speaker}:
                          </span>
                        )}
                        {item.en}
                      </p>
                      {item.vi && (
                        <p className="mt-1 text-xs text-slate-600">{item.vi}</p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => triggerPlayAudio(defaultRate, false, item)}
                      aria-label={`Nghe câu ${idx + 1}`}
                      className="p-2 rounded-lg bg-white border border-slate-200 text-[#1769AA] hover:bg-slate-100 transition-colors shrink-0"
                    >
                      <Volume2 className="w-4 h-4" />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      </>
    );
  }

  const progressPercent = Math.round(((currentIndex + 1) / items.length) * 100);
  const revealedWordsPreview =
    revealedWordCount > 0 && currentItem
      ? currentItem.en.split(/\s+/).filter(Boolean).slice(0, revealedWordCount).join(' ')
      : '';

  return (
    <section className="bg-white border border-slate-200 rounded-xl p-4 sm:p-8">
      {/* Header status row */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 sm:gap-4">
        <div className="text-xs sm:text-sm text-slate-500 flex flex-wrap items-center gap-2">
          <span className="font-semibold text-slate-700 tabular-nums">
            Câu {currentIndex + 1}/{items.length}
          </span>
          {currentItem?.speaker && (
            <>
              <span aria-hidden="true">·</span>
              <span className="px-2 py-0.5 rounded-md bg-sky-50 border border-sky-200 text-[#1769AA] font-semibold text-xs">
                {currentItem.speaker}
              </span>
            </>
          )}
          <span aria-hidden="true">·</span>
          <span>{mode === 'cloze' ? 'Nghe điền từ' : 'Nghe chính tả'}</span>
          {hasSyncedAudio && currentItem && (
            <>
              <span aria-hidden="true">·</span>
              <span className="font-mono text-xs text-slate-500 tabular-nums">
                {formatSecLabel(currentItem.startSec)} – {formatSecLabel(currentItem.endSec)}
              </span>
            </>
          )}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {!hasSyncedAudio && (
            <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5">
              {(['en-GB', 'en-US'] as AccentCode[]).map((code) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => setActiveAccent(code)}
                  className={`px-2 py-1 text-[11px] font-bold rounded-md transition-colors whitespace-nowrap ${
                    activeAccent === code
                      ? 'bg-white text-[#1769AA] shadow-xs'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  {code === 'en-GB' ? 'UK' : 'US'}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Linear progress bar */}
      <div className="mt-3 w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
        <div
          className="h-full bg-[#1769AA] transition-all duration-200"
          style={{ width: `${progressPercent}%` }}
        />
      </div>

      {/* Previous-sentence context strip for narrative flow */}
      {previousItem && (
        <div className="mt-4 px-3.5 py-2 rounded-lg bg-slate-50 border border-slate-200/80 flex items-center justify-between gap-2 text-xs text-slate-600">
          <p className="truncate">
            <span className="font-semibold text-slate-500 mr-1.5">Câu trước:</span>
            {previousItem.speaker && (
              <strong className="text-slate-700 mr-1">{previousItem.speaker}:</strong>
            )}
            <span>{previousItem.en}</span>
          </p>
          <button
            type="button"
            onClick={() => triggerPlayAudio(defaultRate, false, previousItem)}
            title="Nghe lại câu trước"
            className="text-[#1769AA] hover:underline font-medium shrink-0 whitespace-nowrap"
          >
            Nghe lại
          </button>
        </div>
      )}

      {/* Audio controls */}
      <div className="mt-5 mb-5 text-center">
        <p className="text-xs font-medium text-slate-500">
          {mode === 'cloze'
            ? 'Nghe và điền từ còn thiếu vào chỗ trống'
            : 'Nghe kỹ câu tiếng Anh rồi gõ lại chính xác'}
        </p>

        <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
          <button
            type="button"
            onClick={() => triggerPlayAudio(defaultRate, loopActive)}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#1769AA] hover:bg-[#12558B] rounded-xl transition-colors whitespace-nowrap shrink-0"
          >
            <Volume2 className="w-5 h-5" />
            {isPlayingAudio ? 'Đang phát...' : 'Nghe câu này (1.0x)'}
          </button>

          <button
            type="button"
            onClick={() => triggerPlayAudio(slowRate, false)}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 text-xs sm:text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors whitespace-nowrap shrink-0"
          >
            <Volume2 className="w-4 h-4 text-[#1769AA]" />
            Nghe chậm (0.7x)
          </button>

          <button
            type="button"
            aria-pressed={loopActive}
            onClick={() => {
              const next = !loopActive;
              setLoopActive(next);
              if (next) {
                triggerPlayAudio(defaultRate, true);
              } else {
                stopAudioRef.current?.();
                setIsPlayingAudio(false);
              }
            }}
            className={`inline-flex items-center justify-center gap-1.5 px-3 py-2.5 text-xs sm:text-sm font-medium rounded-xl border transition-colors whitespace-nowrap shrink-0 ${
              loopActive
                ? 'bg-[#1769AA]/10 border-[#1769AA]/40 text-[#1769AA]'
                : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
          >
            <Repeat className="w-4 h-4" />
            {loopActive ? 'Đang lặp' : 'Lặp lại'}
          </button>

          {mode === 'dictation' && (
            <button
              type="button"
              onClick={() => setShowMask((prev) => !prev)}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 text-xs sm:text-sm font-medium rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
            >
              {showMask ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              {showMask ? 'Ẩn khung từ' : 'Hiện khung số từ'}
            </button>
          )}

          {currentItem?.vi && (
            <button
              type="button"
              onClick={() => setShowMeaning((prev) => !prev)}
              className="inline-flex items-center justify-center px-3 py-2.5 text-xs sm:text-sm font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-xl transition-colors whitespace-nowrap shrink-0"
            >
              {showMeaning ? 'Ẩn nghĩa Việt' : 'Xem nghĩa Việt'}
            </button>
          )}
        </div>

        {showMeaning && currentItem?.vi && (
          <p className="mt-3 text-sm font-medium text-slate-700 bg-amber-50/70 border border-amber-200 rounded-lg px-3.5 py-2 inline-block">
            Nghĩa: {currentItem.vi}
          </p>
        )}

        {showMask && mode === 'dictation' && currentItem && (
          <div className="mt-3 px-3.5 py-2 rounded-lg bg-slate-50 border border-slate-200 text-xs sm:text-sm font-mono tracking-wider text-slate-700">
            {buildWordMask(currentItem.en)}
          </div>
        )}

        {revealedWordsPreview && mode === 'dictation' && (
          <div className="mt-3 text-xs sm:text-sm text-[#1769AA] font-medium">
            Gợi ý mở đầu: <span className="font-bold">{revealedWordsPreview} ...</span>
          </div>
        )}
      </div>

      {/* Input workspace */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleCheck();
        }}
        className="max-w-2xl mx-auto"
      >
        {mode === 'cloze' && clozeData ? (
          <div className="p-4 sm:p-6 bg-slate-50 border border-slate-200 rounded-xl text-base sm:text-lg leading-loose text-slate-900">
            {clozeData.segments.map((seg, i) => {
              if (seg.type === 'text') {
                return <span key={i}>{seg.content}</span>;
              }
              const idx = seg.blankIndex ?? 0;
              const status = clozeChecks[idx];
              const expectedLen = (seg.expected || '').length;
              const widthCh = Math.min(18, Math.max(6, expectedLen + 2));

              return (
                <span key={i} className="inline-flex items-center mx-1 align-baseline">
                  <input
                    ref={(el) => {
                      clozeInputRefs.current[idx] = el;
                    }}
                    type="text"
                    disabled={isLocked}
                    value={clozeValues[idx] ?? ''}
                    onChange={(e) => {
                      const val = e.target.value;
                      setClozeValues((prev) => {
                        const copy = [...prev];
                        copy[idx] = val;
                        return copy;
                      });
                      setClozeChecks((prev) => {
                        const copy = [...prev];
                        copy[idx] = null;
                        return copy;
                      });
                    }}
                    style={{ width: `${widthCh}ch` }}
                    aria-label={`Chỗ trống ${idx + 1}`}
                    autoComplete="off"
                    autoCapitalize="none"
                    spellCheck={false}
                    className={`px-2 py-0.5 text-center font-semibold rounded-lg border-2 outline-none transition-colors ${
                      status === 'correct'
                        ? 'bg-emerald-50 border-emerald-500 text-emerald-900'
                        : status === 'wrong'
                        ? 'bg-rose-50 border-rose-500 text-rose-900'
                        : 'bg-white border-slate-300 focus:border-[#1769AA] text-slate-900'
                    }`}
                  />
                </span>
              );
            })}
          </div>
        ) : (
          <>
            <label htmlFor="dictation-sentence-input" className="sr-only">
              Gõ câu tiếng Anh bạn nghe được
            </label>
            <textarea
              id="dictation-sentence-input"
              ref={textareaRef}
              rows={2}
              value={answer}
              disabled={isLocked}
              onChange={(e) => setAnswer(e.target.value)}
              placeholder="Gõ lại câu bạn vừa nghe (nhấn Enter để kiểm tra, F2 để nghe lại)..."
              autoComplete="off"
              autoCapitalize="none"
              spellCheck={false}
              className="w-full px-4 py-3 text-base sm:text-lg font-medium text-slate-900 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:border-[#1769AA] focus:ring-2 focus:ring-[#1769AA]/20 outline-none transition-colors resize-none"
            />
          </>
        )}

        <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
          <button
            type="submit"
            disabled={isLocked}
            className="px-6 py-2.5 text-sm font-semibold text-white bg-[#1769AA] rounded-lg hover:bg-[#12558B] disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
          >
            Kiểm tra
          </button>

          <button
            type="button"
            disabled={isLocked}
            onClick={handleWordHint}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-sm font-medium text-slate-700 bg-slate-100 rounded-lg hover:bg-slate-200 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
          >
            <HelpCircle className="w-4 h-4" />
            {mode === 'cloze' ? 'Gợi ý 1 ô' : 'Gợi ý từng từ'}
          </button>

          <button
            type="button"
            disabled={isLocked}
            onClick={handleSkip}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-sm font-medium text-slate-700 bg-slate-100 rounded-lg hover:bg-slate-200 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
          >
            <SkipForward className="w-4 h-4" />
            Bỏ qua
          </button>
        </div>
      </form>

      {/* Word-by-word diff & feedback */}
      <div className="mt-5 min-h-[84px]">
        {feedback && (
          <div
            role="status"
            className={`max-w-2xl mx-auto p-4 rounded-xl border ${
              feedback.status === 'correct'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                : feedback.status === 'wrong'
                ? 'bg-rose-50 border-rose-200 text-rose-900'
                : 'bg-slate-50 border-slate-200 text-slate-800'
            }`}
          >
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
              <div className="flex items-start gap-2.5 min-w-0 flex-1">
                {feedback.status === 'correct' ? (
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                ) : (
                  <XCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
                )}
                <div className="text-sm min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-semibold">{feedback.message}</p>
                    {typeof feedback.accuracy === 'number' && feedback.status === 'wrong' && (
                      <span className="text-xs font-mono px-2 py-0.5 rounded bg-white/80 text-rose-800 tabular-nums">
                        Khớp {feedback.accuracy}%
                      </span>
                    )}
                  </div>

                  {mode === 'dictation' && diffTokens && (
                    <div className="mt-2.5 flex flex-wrap gap-1.5">
                      {diffTokens.map((tok, i) => {
                        if (tok.status === 'correct') {
                          return (
                            <span
                              key={i}
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-900 font-semibold text-xs border border-emerald-300"
                            >
                              {tok.word}
                            </span>
                          );
                        }
                        if (tok.status === 'wrong') {
                          return (
                            <span
                              key={i}
                              className="inline-flex items-center px-2 py-0.5 rounded-md bg-rose-100 text-rose-900 font-semibold text-xs border border-rose-300"
                              title="Từ này chưa khớp"
                            >
                              {`${tok.word[0]}${'*'.repeat(Math.max(1, tok.normalized.length - 1))}`}
                            </span>
                          );
                        }
                        return (
                          <span
                            key={i}
                            className="inline-flex items-center px-2 py-0.5 rounded-md bg-white text-slate-500 font-mono text-xs border border-dashed border-slate-400"
                            title="Còn thiếu từ ở vị trí này"
                          >
                            {'_'.repeat(Math.max(3, tok.normalized.length))}
                          </span>
                        );
                      })}
                    </div>
                  )}

                  {(feedback.status === 'correct' || feedback.status === 'skipped') && currentItem && (
                    <div className="mt-2 space-y-1">
                      <p className="font-bold text-slate-900">{currentItem.en}</p>
                      {currentItem.vi && (
                        <p className="text-xs font-medium opacity-90">Nghĩa: {currentItem.vi}</p>
                      )}
                    </div>
                  )}
                </div>
              </div>

              <button
                ref={nextBtnRef}
                type="button"
                onClick={advanceToNext}
                className={`w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2 text-sm sm:text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                  feedback.status === 'correct'
                    ? 'text-white bg-emerald-600 hover:bg-emerald-700'
                    : 'text-slate-700 bg-white border border-slate-300 hover:bg-slate-50'
                }`}
              >
                Câu tiếp
                <ArrowRight className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>

      <p className="hidden sm:block mt-4 text-center text-xs text-slate-400">
        Phím tắt: <kbd className="font-mono px-1.5 py-0.5 bg-slate-100 text-slate-600 rounded">F2</kbd> hoặc{' '}
        <kbd className="font-mono px-1.5 py-0.5 bg-slate-100 text-slate-600 rounded">Alt + Space</kbd> để nghe lại ·{' '}
        <kbd className="font-mono px-1.5 py-0.5 bg-slate-100 text-slate-600 rounded">Enter</kbd> để kiểm tra
      </p>
    </section>
  );
}
