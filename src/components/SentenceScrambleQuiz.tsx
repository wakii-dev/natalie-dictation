import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  HelpCircle,
  RotateCcw,
  SkipForward,
  Sparkles,
  Trophy,
  Undo2,
  Volume2,
  XCircle,
} from 'lucide-react';
import type { AccentCode, VocabItem } from '../data/flyersDecks';
import { playItemSegment, stopDictationAudio } from '../utils/audioPlayer';
import { normalizeForDictation } from '../utils/passageParser';
import { playCelebrationFanfareFx } from '../utils/soundFx';
import { FireworksOverlay } from './FireworksOverlay';

interface SentenceScrambleQuizProps {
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

interface WordChip {
  idx: number;
  text: string;
}

function buildShuffledChips(sentence: string): WordChip[] {
  const words = sentence.split(/\s+/).filter(Boolean);
  const chips: WordChip[] = words.map((text, idx) => ({ idx, text }));
  if (chips.length <= 1) return chips;

  for (let i = chips.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [chips[i], chips[j]] = [chips[j], chips[i]];
  }

  // Ensure it is not accidentally identical to original order when >= 2 distinct words
  const sameOrder = chips.every((c, i) => c.idx === i);
  if (sameOrder && chips.length >= 2) {
    [chips[0], chips[1]] = [chips[1], chips[0]];
  }
  return chips;
}

export function SentenceScrambleQuiz({
  items,
  deckTitle,
  accent = 'en-GB',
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
}: SentenceScrambleQuizProps) {
  const [placedIndices, setPlacedIndices] = useState<number[]>([]);
  const [showMeaning, setShowMeaning] = useState(false);
  const [feedback, setFeedback] = useState<{
    status: 'correct' | 'wrong' | 'skipped';
    message: string;
  } | null>(null);

  const stopAudioRef = useRef<(() => void) | null>(null);
  const nextBtnRef = useRef<HTMLButtonElement>(null);
  const celebratedRef = useRef(false);
  const [celebrationKey, setCelebrationKey] = useState(0);

  const isCompleted = currentIndex >= items.length;
  const currentItem = !isCompleted ? items[currentIndex] : null;
  const isLocked = feedback?.status === 'correct' || feedback?.status === 'skipped';

  const expectedWords = useMemo(
    () => (currentItem ? currentItem.en.split(/\s+/).filter(Boolean) : []),
    [currentItem]
  );

  const poolChips = useMemo(
    () => (currentItem ? buildShuffledChips(currentItem.en) : []),
    [currentItem]
  );

  const completionAccuracy =
    items.length > 0 ? Math.round((score / items.length) * 100) : 0;
  const isExcellentCompletion =
    isCompleted && items.length > 0 && completionAccuracy >= 75;

  const slowRate = Math.max(0.65, Number((defaultRate * 0.74).toFixed(2)));

  const playAudio = (rate = defaultRate) => {
    if (!currentItem) return;
    stopAudioRef.current?.();
    stopAudioRef.current = playItemSegment({
      item: currentItem,
      audioUrl,
      accent,
      rate,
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
    setPlacedIndices([]);
    setShowMeaning(false);
    setFeedback(null);

    if (currentItem && autoSpeak) {
      const timer = window.setTimeout(() => playAudio(defaultRate), 90);
      return () => {
        window.clearTimeout(timer);
        stopAudioRef.current?.();
      };
    }
    return () => {
      stopAudioRef.current?.();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentIndex, items]);

  useEffect(() => {
    return () => {
      stopAudioRef.current?.();
      stopDictationAudio();
    };
  }, []);

  if (items.length === 0) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-8 text-center">
        <h2 className="text-xl font-semibold text-slate-900">Bài nghe chưa có câu nào</h2>
      </div>
    );
  }

  if (isCompleted) {
    const missedItems = items.filter((item) => answeredIds[item.id] !== 'correct');
    return (
      <>
        <FireworksOverlay active={isExcellentCompletion} triggerKey={celebrationKey} />
        <section className="bg-white border border-slate-200 rounded-xl p-6 sm:p-10 text-center">
          <div className="max-w-lg mx-auto">
            {isExcellentCompletion && (
              <div className="mb-4 inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-amber-50 border border-amber-200 text-amber-700 text-xs font-bold">
                <Trophy className="w-4 h-4 text-amber-500" />
                Xuất sắc! Hoàn thành ghép câu!
              </div>
            )}
            <p className="text-sm font-medium text-[#1769AA]">{deckTitle}</p>
            <h1 className="mt-2 text-3xl font-bold text-slate-900">
              {isExcellentCompletion ? 'Hoàn thành xuất sắc!' : 'Hoàn thành lượt ghép câu'}
            </h1>
            <div className="mt-8 grid grid-cols-3 gap-4 border-y border-slate-200 py-6">
              <div>
                <p className="text-xs font-medium text-slate-500">Điểm số</p>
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
                <p className="text-xs font-medium text-slate-500">Cần ôn lại</p>
                <p className="mt-1 text-2xl font-bold text-slate-900 tabular-nums">
                  {missedItems.length}
                </p>
              </div>
            </div>

            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              {isExcellentCompletion && (
                <button
                  type="button"
                  onClick={() => {
                    setCelebrationKey((k) => k + 1);
                    playCelebrationFanfareFx();
                  }}
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-amber-900 bg-amber-100 hover:bg-amber-200 rounded-lg transition-colors whitespace-nowrap shrink-0"
                >
                  <Sparkles className="w-4 h-4 text-amber-600" />
                  Pháo hoa
                </button>
              )}
              {missedItems.length > 0 && (
                <button
                  type="button"
                  onClick={() => onRetryMissed(missedItems)}
                  className="px-5 py-2.5 text-sm font-semibold text-white bg-[#1769AA] rounded-lg hover:bg-[#12558B] transition-colors whitespace-nowrap shrink-0"
                >
                  Ôn lại {missedItems.length} câu chưa đúng
                </button>
              )}
              <button
                type="button"
                onClick={onRestart}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-slate-700 bg-slate-100 rounded-lg hover:bg-slate-200 transition-colors whitespace-nowrap shrink-0"
              >
                <RotateCcw className="w-4 h-4" />
                Làm lại toàn bộ
              </button>
            </div>
          </div>
        </section>
      </>
    );
  }

  const placedSet = new Set(placedIndices);
  const assembledSentence = placedIndices
    .map((origIdx) => expectedWords[origIdx] || '')
    .filter(Boolean)
    .join(' ');
  const progressPercent = Math.round(((currentIndex + 1) / items.length) * 100);

  const handleCheck = () => {
    if (!currentItem || isLocked) return;
    if (placedIndices.length === 0) return;

    const correct =
      normalizeForDictation(assembledSentence) === normalizeForDictation(currentItem.en);

    if (correct) {
      if (answeredIds[currentItem.id] === undefined) {
        onResult(currentItem.id, true);
      }
      setFeedback({
        status: 'correct',
        message: 'Chính xác! Bạn đã ghép đúng thứ tự cả câu.',
      });
      window.setTimeout(() => nextBtnRef.current?.focus(), 20);
    } else {
      if (answeredIds[currentItem.id] === undefined) {
        onResult(currentItem.id, false);
      }
      onMistake?.(currentItem.id);
      setFeedback({
        status: 'wrong',
        message: 'Thứ tự chưa khớp với câu nghe được. Hãy nhấn vào thẻ để điều chỉnh lại.',
      });
    }
  };

  const handleHintNextWord = () => {
    if (!currentItem || isLocked) return;
    let firstMismatch = 0;
    while (
      firstMismatch < placedIndices.length &&
      placedIndices[firstMismatch] === firstMismatch
    ) {
      firstMismatch += 1;
    }
    if (firstMismatch < expectedWords.length) {
      const prefix = placedIndices.slice(0, firstMismatch);
      setPlacedIndices([...prefix, firstMismatch]);
      setFeedback(null);
    }
  };

  const handleSkip = () => {
    if (!currentItem || isLocked) return;
    if (answeredIds[currentItem.id] === undefined) {
      onResult(currentItem.id, false);
    }
    onMistake?.(currentItem.id);
    setPlacedIndices(expectedWords.map((_, idx) => idx));
    setFeedback({
      status: 'skipped',
      message: 'Đã xếp đáp án đúng.',
    });
    window.setTimeout(() => nextBtnRef.current?.focus(), 20);
  };

  return (
    <section className="bg-white border border-slate-200 rounded-xl p-4 sm:p-8">
      <div className="flex items-center justify-between gap-2.5 sm:gap-4">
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
          <span>Nghe ghép câu</span>
        </div>
      </div>

      <div className="mt-3 w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
        <div
          className="h-full bg-[#25bd42] transition-all duration-200"
          style={{ width: `${progressPercent}%` }}
        />
      </div>

      <div className="mt-5 mb-5 text-center">
        <p className="text-xs font-medium text-slate-500">
          Nghe audio và nhấn vào các thẻ từ theo đúng thứ tự câu
        </p>
        <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
          <button
            type="button"
            onClick={() => playAudio(defaultRate)}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#1769AA] hover:bg-[#12558B] rounded-xl transition-colors whitespace-nowrap shrink-0"
          >
            <Volume2 className="w-5 h-5" />
            Nghe câu (1.0x)
          </button>
          <button
            type="button"
            onClick={() => playAudio(slowRate)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs sm:text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors whitespace-nowrap shrink-0"
          >
            <Volume2 className="w-4 h-4 text-[#1769AA]" />
            Nghe chậm (0.7x)
          </button>
          {currentItem?.vi && (
            <button
              type="button"
              onClick={() => setShowMeaning((p) => !p)}
              className="inline-flex items-center px-3.5 py-2.5 text-xs sm:text-sm font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-xl transition-colors whitespace-nowrap shrink-0"
            >
              {showMeaning ? 'Ẩn nghĩa' : 'Xem nghĩa Việt'}
            </button>
          )}
        </div>
        {showMeaning && currentItem?.vi && (
          <p className="mt-3 text-sm font-medium text-slate-700 bg-amber-50/70 border border-amber-200 rounded-lg px-3.5 py-2 inline-block">
            Nghĩa: {currentItem.vi}
          </p>
        )}
      </div>

      {/* Drop / answer zone */}
      <div className="max-w-2xl mx-auto">
        <div className="min-h-[82px] p-3.5 sm:p-4 rounded-xl border-2 border-dashed border-slate-300 bg-slate-50/70 flex flex-wrap items-center gap-2">
          {placedIndices.length === 0 ? (
            <span className="text-xs sm:text-sm text-slate-400 mx-auto">
              Nhấn các thẻ từ bên dưới để ghép câu tại đây...
            </span>
          ) : (
            placedIndices.map((origIdx, pos) => (
              <button
                key={`${origIdx}-${pos}`}
                type="button"
                disabled={isLocked}
                onClick={() => {
                  setPlacedIndices((prev) => prev.filter((_, p) => p !== pos));
                  setFeedback(null);
                }}
                className="px-3 py-1.5 rounded-lg bg-white border border-[#1769AA]/40 text-slate-900 font-semibold text-sm shadow-2xs hover:bg-rose-50 hover:border-rose-300 transition-colors disabled:opacity-80"
              >
                {expectedWords[origIdx]}
              </button>
            ))
          )}
        </div>

        {/* Pool of shuffled chips */}
        <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
          {poolChips.map((chip) => {
            const used = placedSet.has(chip.idx);
            return (
              <button
                key={chip.idx}
                type="button"
                disabled={used || isLocked}
                onClick={() => {
                  setPlacedIndices((prev) => [...prev, chip.idx]);
                  setFeedback(null);
                }}
                className={`px-3 py-1.5 rounded-lg border text-sm font-medium transition-all ${
                  used
                    ? 'bg-slate-100 border-slate-200 text-transparent select-none cursor-default'
                    : 'bg-white border-slate-300 text-slate-800 hover:border-[#1769AA] hover:text-[#1769AA] hover:-translate-y-0.5 shadow-2xs'
                }`}
              >
                {chip.text}
              </button>
            );
          })}
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
          <button
            type="button"
            disabled={isLocked || placedIndices.length === 0}
            onClick={handleCheck}
            className="px-6 py-2.5 text-sm font-semibold text-white bg-[#1769AA] rounded-lg hover:bg-[#12558B] disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
          >
            Kiểm tra
          </button>
          <button
            type="button"
            disabled={isLocked || placedIndices.length === 0}
            onClick={() => {
              setPlacedIndices([]);
              setFeedback(null);
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 text-sm font-medium text-slate-700 bg-slate-100 rounded-lg hover:bg-slate-200 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
          >
            <Undo2 className="w-4 h-4" />
            Xếp lại
          </button>
          <button
            type="button"
            disabled={isLocked}
            onClick={handleHintNextWord}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 text-sm font-medium text-slate-700 bg-slate-100 rounded-lg hover:bg-slate-200 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
          >
            <HelpCircle className="w-4 h-4" />
            Gợi ý 1 từ
          </button>
          <button
            type="button"
            disabled={isLocked}
            onClick={handleSkip}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 text-sm font-medium text-slate-700 bg-slate-100 rounded-lg hover:bg-slate-200 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
          >
            <SkipForward className="w-4 h-4" />
            Bỏ qua
          </button>
        </div>

        <div className="mt-5 min-h-[76px]">
          {feedback && (
            <div
              role="status"
              className={`p-4 rounded-xl border ${
                feedback.status === 'correct'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                  : feedback.status === 'wrong'
                  ? 'bg-rose-50 border-rose-200 text-rose-900'
                  : 'bg-slate-50 border-slate-200 text-slate-800'
              }`}
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-start gap-2.5">
                  {feedback.status === 'correct' ? (
                    <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                  ) : (
                    <XCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
                  )}
                  <div className="text-sm">
                    <p className="font-semibold">{feedback.message}</p>
                    {(feedback.status === 'correct' || feedback.status === 'skipped') && currentItem && (
                      <>
                        <p className="mt-1 font-bold text-slate-900">{currentItem.en}</p>
                        {currentItem.vi && (
                          <p className="mt-0.5 text-xs font-medium">Nghĩa: {currentItem.vi}</p>
                        )}
                      </>
                    )}
                  </div>
                </div>

                {isLocked && (
                  <button
                    ref={nextBtnRef}
                    type="button"
                    onClick={() => onIndexChange(currentIndex + 1)}
                    className={`inline-flex items-center justify-center gap-1.5 px-4 py-2 text-sm sm:text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                      feedback.status === 'correct'
                        ? 'text-white bg-emerald-600 hover:bg-emerald-700'
                        : 'text-slate-700 bg-white border border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    Câu tiếp
                    <ArrowRight className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
