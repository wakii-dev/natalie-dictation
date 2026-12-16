import { useEffect, useRef, useState } from 'react';
import { Check, ChevronLeft, ChevronRight, RotateCw, Sparkles, Trophy, Volume2, X } from 'lucide-react';
import { VocabItem } from '../data/flyersDecks';
import { speakEnglish, formatPos } from '../utils/speech';
import { playCelebrationFanfareFx } from '../utils/soundFx';
import { Direction } from './TypingQuiz';
import { ExampleSentence } from './ExampleSentence';
import { FireworksOverlay } from './FireworksOverlay';

interface FlashcardDeckProps {
  items: VocabItem[];
  currentIndex: number;
  direction: Direction;
  autoSpeak: boolean;
  masteryMap: Record<string, boolean>;
  onIndexChange: (index: number) => void;
  onMarkMastery: (itemId: string, mastered: boolean) => void;
  onInteract?: (itemId: string) => void;
}

export function FlashcardDeck({
  items,
  currentIndex,
  direction,
  autoSpeak,
  masteryMap,
  onIndexChange,
  onMarkMastery,
  onInteract,
}: FlashcardDeckProps) {
  const [flipped, setFlipped] = useState(false);
  const [showCelebration, setShowCelebration] = useState(false);
  const [celebrationKey, setCelebrationKey] = useState(0);

  const masteredCount = items.filter((item) => Boolean(masteryMap[item.id])).length;
  const prevDeckRef = useRef<VocabItem[]>(items);
  const prevMasteredRef = useRef<number>(masteredCount);

  useEffect(() => {
    if (prevDeckRef.current !== items) {
      prevDeckRef.current = items;
      prevMasteredRef.current = masteredCount;
      setShowCelebration(false);
      return;
    }
    if (items.length > 0 && prevMasteredRef.current < items.length && masteredCount === items.length) {
      setShowCelebration(true);
      setCelebrationKey((k) => k + 1);
      playCelebrationFanfareFx();
    } else if (masteredCount < items.length) {
      setShowCelebration(false);
    }
    prevMasteredRef.current = masteredCount;
  }, [items, masteredCount]);

  const safeIndex = Math.min(Math.max(0, currentIndex), Math.max(0, items.length - 1));
  const currentItem = items[safeIndex];

  useEffect(() => {
    setFlipped(false);
    if (currentItem && autoSpeak && direction === 'en-to-vi') {
      speakEnglish(currentItem.en);
    }
  }, [safeIndex, currentItem?.id, autoSpeak, direction]);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }
      if (e.code === 'Space') {
        e.preventDefault();
        setFlipped((prev) => {
          const next = !prev;
          if (next && currentItem && autoSpeak) {
            speakEnglish(currentItem.en);
          }
          return next;
        });
      } else if (e.key === 'ArrowRight') {
        onIndexChange((safeIndex + 1) % items.length);
      } else if (e.key === 'ArrowLeft') {
        onIndexChange((safeIndex - 1 + items.length) % items.length);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [safeIndex, items.length, currentItem, autoSpeak, onIndexChange]);

  if (!currentItem) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-8 text-center">
        <p className="text-sm text-slate-600">Chưa có thẻ ghi nhớ nào.</p>
      </div>
    );
  }

  const isMastered = Boolean(masteryMap[currentItem.id]);
  const frontText = direction === 'vi-to-en' ? currentItem.vi : currentItem.en;
  const backText = direction === 'vi-to-en' ? currentItem.en : currentItem.vi;

  const toggleFlip = () => {
    const next = !flipped;
    setFlipped(next);
    onInteract?.(currentItem.id);
    if (next && autoSpeak) {
      speakEnglish(currentItem.en);
    }
  };

  return (
    <>
      <FireworksOverlay active={showCelebration} triggerKey={celebrationKey} />
      <section className="bg-white border border-slate-200 rounded-xl p-4 sm:p-8">
        {showCelebration && (
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-amber-900">
            <div className="flex items-center gap-2 text-xs sm:text-sm font-bold">
              <Trophy className="w-4 h-4 text-amber-500 shrink-0" />
              <span>Tuyệt vời! Bạn đã thuộc toàn bộ {items.length} từ trong bộ này!</span>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setCelebrationKey((k) => k + 1);
                  playCelebrationFanfareFx();
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-200/80 hover:bg-amber-200 text-xs font-semibold text-amber-950 transition-colors"
              >
                <Sparkles className="w-3.5 h-3.5" />
                Pháo hoa
              </button>
              <button
                type="button"
                onClick={() => setShowCelebration(false)}
                aria-label="Đóng thông báo chúc mừng"
                className="p-1 rounded-md text-amber-700 hover:bg-amber-200/60 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
        <div className="flex items-center justify-between gap-2.5 sm:gap-4">
        <div className="text-xs sm:text-sm text-slate-500 flex items-center gap-2">
          <span className="font-semibold text-slate-700 tabular-nums">
            Thẻ {safeIndex + 1}/{items.length}
          </span>
          {currentItem.pos && (
            <>
              <span aria-hidden="true">·</span>
              <span>{formatPos(currentItem.pos)}</span>
            </>
          )}
          <span aria-hidden="true">·</span>
          <span className={isMastered ? 'text-emerald-700 font-medium' : 'text-slate-500'}>
            {isMastered ? 'Đã thuộc' : 'Đang học'}
          </span>
        </div>

        <button
          type="button"
          onClick={() => {
            onInteract?.(currentItem.id);
            speakEnglish(currentItem.en);
          }}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0"
        >
          <Volume2 className="w-4 h-4 text-[#1769AA]" />
          Phát âm
        </button>
      </div>

      <div
        role="button"
        tabIndex={0}
        onClick={toggleFlip}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            toggleFlip();
          }
        }}
        className={`mt-4 sm:mt-6 min-h-[210px] sm:min-h-[260px] flex flex-col items-center justify-center p-5 sm:p-8 rounded-xl border transition-colors text-center select-none ${
          flipped
            ? 'bg-slate-50 border-[#1769AA]/40'
            : 'bg-white border-slate-200 hover:border-slate-300'
        }`}
      >
        <p className="text-xs font-medium text-slate-500">
          {flipped
            ? direction === 'vi-to-en'
              ? 'Tiếng Anh'
              : 'Nghĩa tiếng Việt'
            : direction === 'vi-to-en'
            ? 'Nghĩa tiếng Việt (nhấn để lật)'
            : 'Tiếng Anh (nhấn để lật)'}
        </p>

        <h2 className="mt-3 text-2xl sm:text-4xl font-bold text-slate-900 [text-wrap:balance]">
          {flipped ? backText : frontText}
        </h2>

        {currentItem.image && (direction === 'vi-to-en' || flipped) && (
          <img
            src={currentItem.image}
            alt={currentItem.vi}
            className="mt-3.5 w-28 h-28 sm:w-36 sm:h-36 object-contain rounded-xl border border-slate-200 bg-white p-1.5"
          />
        )}

        {flipped && currentItem.ipa && (
          <p className="mt-2.5 text-sm font-mono text-[#1769AA]">{currentItem.ipa}</p>
        )}

        {flipped && (
          <ExampleSentence
            item={currentItem}
            centered
            className="mt-4 max-w-md text-slate-600"
          />
        )}

        <div className="mt-5 sm:mt-6 inline-flex items-center gap-1.5 text-xs text-slate-400">
          <RotateCw className="w-3.5 h-3.5" />
          <span className="sm:hidden">Nhấn vào thẻ để lật</span>
          <span className="hidden sm:inline">Nhấn thẻ hoặc phím Space để lật</span>
        </div>
      </div>

      <div className="mt-4 sm:mt-6 grid grid-cols-2 sm:flex sm:flex-wrap items-center justify-between gap-2 sm:gap-3">
        <button
          type="button"
          onClick={() => onIndexChange((safeIndex - 1 + items.length) % items.length)}
          className="order-3 sm:order-1 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0"
        >
          <ChevronLeft className="w-4 h-4" />
          Thẻ trước
        </button>

        <button
          type="button"
          onClick={() => {
            onMarkMastery(currentItem.id, false);
            onIndexChange((safeIndex + 1) % items.length);
          }}
          className="order-1 sm:order-2 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-sm font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 rounded-lg transition-colors whitespace-nowrap shrink-0"
        >
          <X className="w-4 h-4" />
          Cần ôn lại
        </button>

        <button
          type="button"
          onClick={() => {
            onMarkMastery(currentItem.id, true);
            onIndexChange((safeIndex + 1) % items.length);
          }}
          className="order-2 sm:order-3 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-sm font-semibold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 rounded-lg transition-colors whitespace-nowrap shrink-0"
        >
          <Check className="w-4 h-4" />
          Đã thuộc
        </button>

        <button
          type="button"
          onClick={() => onIndexChange((safeIndex + 1) % items.length)}
          className="order-4 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0"
        >
          Thẻ tiếp
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>
    </section>
    </>
  );
}
