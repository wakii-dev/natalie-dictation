import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ChevronLeft,
  ChevronRight,
  Clapperboard,
  FileText,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Trophy,
  Users,
  Volume2,
} from 'lucide-react';
import type { AccentCode, DeckType, VocabItem } from '../data/flyersDecks';
import {
  getSharedAudioCurrentTime,
  playItemSegmentPromise,
  preloadDictationAudio,
  stopDictationAudio,
} from '../utils/audioPlayer';
import { splitExampleHighlights } from '../utils/highlightExample';
import { formatSecLabel } from '../utils/passageParser';
import { playCelebrationFanfareFx } from '../utils/soundFx';
import { speakEnglishPromise, stopSpeaking, formatPos } from '../utils/speech';
import { CastShowcasePanel } from './CastShowcasePanel';
import { DictationCartoonStage } from './DictationCartoonStage';
import { FireworksOverlay } from './FireworksOverlay';

interface VocabVideoPlayerProps {
  items: VocabItem[];
  deckTitle: string;
  deckType?: DeckType;
  accent?: AccentCode;
  audioUrl?: string | null;
  currentIndex: number;
  onIndexChange: (index: number) => void;
  onProgress?: (watchedCount: number, completed: boolean) => void;
}

function waitMs(ms: number, signal: AbortSignal): Promise<boolean> {
  return new Promise((resolve) => {
    if (signal.aborted) {
      resolve(false);
      return;
    }
    const timer = window.setTimeout(() => {
      signal.removeEventListener('abort', onAbort);
      resolve(true);
    }, ms);
    const onAbort = () => {
      window.clearTimeout(timer);
      resolve(false);
    };
    signal.addEventListener('abort', onAbort, { once: true });
  });
}

export function VocabVideoPlayer({
  items,
  deckTitle,
  deckType = 'vocab',
  accent = 'en-GB',
  audioUrl,
  currentIndex,
  onIndexChange,
  onProgress,
}: VocabVideoPlayerProps) {
  const isDictation = deckType === 'dictation';
  const [isPlaying, setIsPlaying] = useState(false);
  const [isReplayingSingle, setIsReplayingSingle] = useState(false);
  const [dictationStyle, setDictationStyle] = useState<'cartoon' | 'subtitle'>('cartoon');
  const [rate, setRate] = useState<number>(0.92);
  const [readExample, setReadExample] = useState<boolean>(true);
  const [showViSub, setShowViSub] = useState<boolean>(true);
  const [stagePhase, setStagePhase] = useState<'idle' | 'word' | 'example' | 'ended'>('idle');
  const [maxWatchedCount, setMaxWatchedCount] = useState<number>(0);
  const [hasInteracted, setHasInteracted] = useState<boolean>(false);
  const [celebrationKey, setCelebrationKey] = useState<number>(0);
  const [segmentProgress, setSegmentProgress] = useState<number>(0);
  const [showCast, setShowCast] = useState<boolean>(false);
  const prevPhaseRef = useRef<'idle' | 'word' | 'example' | 'ended'>('idle');
  const singleReplayCtrlRef = useRef<AbortController | null>(null);

  const safeIndex = Math.min(Math.max(0, currentIndex), Math.max(0, items.length - 1));
  const currentItem = items[safeIndex];
  const isActivelySpeaking = (isPlaying && stagePhase === 'word') || isReplayingSingle;

  useEffect(() => {
    if (stagePhase === 'ended' && prevPhaseRef.current !== 'ended') {
      setCelebrationKey((k) => k + 1);
      playCelebrationFanfareFx();
    }
    prevPhaseRef.current = stagePhase;
  }, [stagePhase]);

  useEffect(() => {
    if (!hasInteracted && !isPlaying && stagePhase !== 'ended') return;
    const nextWatched = Math.max(maxWatchedCount, safeIndex + 1);
    if (nextWatched !== maxWatchedCount) {
      setMaxWatchedCount(nextWatched);
    }
    const isCompleted = stagePhase === 'ended' || (items.length > 0 && nextWatched >= items.length);
    onProgress?.(nextWatched, isCompleted);
  }, [hasInteracted, isPlaying, stagePhase, safeIndex, maxWatchedCount, items.length, onProgress]);

  useEffect(() => {
    if (!isPlaying || !currentItem) {
      setStagePhase((prev) => (prev === 'ended' ? 'ended' : 'idle'));
      return;
    }

    const controller = new AbortController();
    const { signal } = controller;

    const runSlide = async () => {
      setStagePhase('word');
      if (isDictation) {
        await playItemSegmentPromise({
          item: currentItem,
          audioUrl,
          accent,
          rate,
          signal,
        });
        if (signal.aborted) return;
        const okPause = await waitMs(110, signal);
        if (!okPause || signal.aborted) return;
      } else {
        await speakEnglishPromise(currentItem.en, rate, signal);
        if (signal.aborted) return;

        const okAfterWord = await waitMs(550, signal);
        if (!okAfterWord || signal.aborted) return;

        if (readExample && currentItem.example) {
          setStagePhase('example');
          await speakEnglishPromise(currentItem.example, rate, signal);
          if (signal.aborted) return;

          const okAfterEx = await waitMs(850, signal);
          if (!okAfterEx || signal.aborted) return;
        } else {
          const okShort = await waitMs(1100, signal);
          if (!okShort || signal.aborted) return;
        }
      }

      if (safeIndex + 1 < items.length) {
        onIndexChange(safeIndex + 1);
      } else {
        setIsPlaying(false);
        setStagePhase('ended');
      }
    };

    runSlide();

    return () => {
      controller.abort();
      stopDictationAudio();
    };
  }, [
    isPlaying,
    safeIndex,
    currentItem?.id,
    rate,
    readExample,
    items.length,
    onIndexChange,
    isDictation,
    audioUrl,
    accent,
  ]);

  useEffect(() => {
    if (isDictation && audioUrl) {
      preloadDictationAudio(audioUrl);
    }
  }, [isDictation, audioUrl]);

  useEffect(() => {
    if (!isDictation || !isActivelySpeaking || !currentItem) {
      setSegmentProgress(0);
      return;
    }

    setSegmentProgress(0);
    const startedAt = Date.now();
    const hasAudioSlice =
      Boolean(audioUrl) &&
      typeof currentItem.startSec === 'number' &&
      typeof currentItem.endSec === 'number' &&
      currentItem.endSec > currentItem.startSec;

    const startSec = currentItem.startSec ?? 0;
    const endSec = currentItem.endSec ?? startSec;
    const sliceSpan = Math.max(0.35, endSec - startSec);
    const estDurationMs = hasAudioSlice
      ? (sliceSpan * 1000) / Math.max(rate, 0.5)
      : Math.max(1200, (currentItem.en.length * 80) / Math.max(rate, 0.5));

    const timer = window.setInterval(() => {
      if (hasAudioSlice) {
        const cur = getSharedAudioCurrentTime();
        if (cur !== null) {
          const ratio = Math.min(1, Math.max(0, (cur - startSec) / sliceSpan));
          setSegmentProgress(ratio);
          return;
        }
      }
      const elapsed = Date.now() - startedAt;
      setSegmentProgress(Math.min(0.98, Math.max(0, elapsed / estDurationMs)));
    }, 60);

    return () => {
      window.clearInterval(timer);
    };
  }, [
    isDictation,
    isActivelySpeaking,
    currentItem?.id,
    currentItem?.startSec,
    currentItem?.endSec,
    currentItem?.en,
    audioUrl,
    rate,
  ]);

  useEffect(() => {
    return () => {
      singleReplayCtrlRef.current?.abort();
      stopDictationAudio();
      stopSpeaking();
    };
  }, []);

  if (!currentItem) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-8 text-center">
        <p className="text-sm text-slate-600">Chưa có nội dung để phát.</p>
      </div>
    );
  }

  const progressPercent = Math.round(((safeIndex + 1) / items.length) * 100);
  const exampleSegments = currentItem.example
    ? splitExampleHighlights(currentItem.example, currentItem)
    : [];
  const isCartoonStage = isDictation && dictationStyle === 'cartoon';

  const handleTogglePlay = () => {
    setHasInteracted(true);
    singleReplayCtrlRef.current?.abort();
    setIsReplayingSingle(false);
    if (stagePhase === 'ended') {
      onIndexChange(0);
      setStagePhase('word');
      setIsPlaying(true);
      return;
    }
    if (isPlaying) {
      stopDictationAudio();
      setIsPlaying(false);
    } else {
      setIsPlaying(true);
    }
  };

  const handleJump = (nextIdx: number) => {
    setHasInteracted(true);
    singleReplayCtrlRef.current?.abort();
    setIsReplayingSingle(false);
    stopDictationAudio();
    setStagePhase('idle');
    onIndexChange(Math.min(Math.max(0, nextIdx), items.length - 1));
  };

  const handleReplaySlide = () => {
    setHasInteracted(true);
    singleReplayCtrlRef.current?.abort();
    stopDictationAudio();
    setStagePhase('word');
    if (isPlaying) {
      setIsPlaying(false);
      window.setTimeout(() => setIsPlaying(true), 30);
    } else if (isDictation) {
      const ctrl = new AbortController();
      singleReplayCtrlRef.current = ctrl;
      setIsReplayingSingle(true);
      void playItemSegmentPromise({
        item: currentItem,
        audioUrl,
        accent,
        rate,
        signal: ctrl.signal,
      }).finally(() => {
        if (singleReplayCtrlRef.current === ctrl) {
          setIsReplayingSingle(false);
          setStagePhase('idle');
        }
      });
    } else {
      speakEnglishPromise(currentItem.en, rate);
    }
  };

  return (
    <>
      <FireworksOverlay active={stagePhase === 'ended'} triggerKey={celebrationKey} />
      <section className="bg-white border border-slate-200 rounded-xl p-3 sm:p-5 space-y-3.5">
        <div
          className={`relative w-full rounded-2xl overflow-hidden shadow-md flex flex-col justify-between ${
            isCartoonStage
              ? 'bg-[#2D2118] text-white border border-amber-950/20'
              : 'min-h-[360px] sm:aspect-video bg-gradient-to-br from-[#0B2545] via-[#133C68] to-[#1769AA] text-white'
          }`}
        >
        {!isCartoonStage && (
          <>
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-20 -right-20 w-72 h-72 rounded-full bg-sky-400/15 blur-3xl"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-24 -left-20 w-72 h-72 rounded-full bg-indigo-400/15 blur-3xl"
            />
          </>
        )}

        {/* Top video overlay header */}
        <div
          className={`${
            isCartoonStage ? 'absolute top-0 inset-x-0' : 'relative'
          } z-30 px-3.5 sm:px-6 pt-3 sm:pt-4 flex flex-wrap items-center justify-between gap-2`}
        >
          <div className="flex items-center gap-2 min-w-0">
            <span
              className={`px-2.5 py-1 rounded-md text-[11px] sm:text-xs font-semibold truncate ${
                isCartoonStage
                  ? 'bg-[#FFFDF8]/92 text-[#36241B] border border-[#36241B]/20 shadow-xs'
                  : 'bg-[#0B1220]/75 backdrop-blur-xs text-white border border-white/20'
              }`}
            >
              {deckTitle}
            </span>
            <span
              className={`text-[11px] sm:text-xs font-mono font-bold tabular-nums shrink-0 ${
                isCartoonStage
                  ? 'px-2 py-0.5 rounded-md bg-[#FFFDF8]/88 text-[#36241B] border border-[#36241B]/15'
                  : 'px-2 py-0.5 rounded-md bg-[#0B1220]/75 text-white border border-white/20'
              }`}
            >
              {safeIndex + 1}/{items.length}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 shrink-0">
            {isDictation && (
              <button
                type="button"
                onClick={() => setShowCast(true)}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-bold transition-colors whitespace-nowrap border ${
                  isCartoonStage
                    ? 'bg-[#FFFDF8]/92 text-[#36241B] border-[#36241B]/20 hover:bg-white shadow-xs'
                    : 'bg-[#0B1220]/75 text-sky-100 border-white/25 hover:bg-[#0B1220]/90'
                }`}
              >
                <Users className="w-3 h-3" />
                <span className="hidden sm:inline">Dàn diễn viên</span>
                <span className="sm:hidden">Diễn viên</span>
              </button>
            )}
            {isDictation && (
              <div
                role="group"
                aria-label="Chế độ hiển thị"
                className={`inline-flex items-center p-0.5 rounded-lg border ${
                  isCartoonStage
                    ? 'bg-[#FFFDF8]/92 border-[#36241B]/20 shadow-xs'
                    : 'bg-[#0B1220]/75 border-white/20 backdrop-blur-xs'
                }`}
              >
                <button
                  type="button"
                  onClick={() => setDictationStyle('subtitle')}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-bold transition-colors whitespace-nowrap ${
                    dictationStyle === 'subtitle'
                      ? isCartoonStage
                        ? 'bg-[#36241B] text-[#FFFDF8]'
                        : 'bg-white text-[#1A3A5C]'
                      : isCartoonStage
                      ? 'text-[#36241B]/75 hover:text-[#36241B]'
                      : 'text-sky-100/85 hover:text-white'
                  }`}
                >
                  <FileText className="w-3 h-3" />
                  Phụ đề
                </button>
                <button
                  type="button"
                  onClick={() => setDictationStyle('cartoon')}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-bold transition-colors whitespace-nowrap ${
                    dictationStyle === 'cartoon'
                      ? 'bg-[#FBBF24] text-[#36241B]'
                      : isCartoonStage
                      ? 'text-[#36241B]/75 hover:text-[#36241B]'
                      : 'text-sky-100/85 hover:text-white'
                  }`}
                >
                  <Clapperboard className="w-3 h-3" />
                  2D
                </button>
              </div>
            )}

            {isDictation ? (
              <button
                type="button"
                onClick={() => setShowViSub((prev) => !prev)}
                className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors whitespace-nowrap border ${
                  isCartoonStage
                    ? showViSub
                      ? 'bg-[#FEF3C7]/95 text-[#78350F] border-[#B45309]/30 shadow-xs'
                      : 'bg-[#FFFDF8]/88 text-[#36241B]/70 border-[#36241B]/20'
                    : showViSub
                    ? 'bg-emerald-400/20 text-emerald-100 border-emerald-300/30'
                    : 'bg-white/10 text-sky-100/80 border-white/15'
                }`}
              >
                {showViSub ? 'Phụ đề Việt: Bật' : 'Phụ đề Việt: Tắt'}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setReadExample((prev) => !prev)}
                className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors whitespace-nowrap ${
                  readExample
                    ? 'bg-emerald-400/20 text-emerald-100 border border-emerald-300/30'
                    : 'bg-white/10 text-sky-100/80 border border-white/15'
                }`}
              >
                {readExample ? 'Đọc ví dụ: Bật' : 'Đọc ví dụ: Tắt'}
              </button>
            )}
          </div>
        </div>

        {/* Center animated stage */}
        {isCartoonStage ? (
          <div className="relative flex-1 flex flex-col">
            <DictationCartoonStage
              items={items}
              currentIndex={safeIndex}
              isSpeaking={isActivelySpeaking}
              segmentProgress={segmentProgress}
              showViSub={showViSub}
              deckTitle={deckTitle}
            />
          </div>
        ) : (
        <div className="relative z-10 flex-1 flex items-center justify-center px-4 sm:px-10 py-4 sm:py-6">
          <AnimatePresence mode="wait">
            {isDictation ? (
              <motion.div
                key={currentItem.id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -12 }}
                transition={{ duration: 0.28, ease: 'easeOut' }}
                className="w-full max-w-2xl text-center space-y-3"
              >
                {safeIndex > 0 && (
                  <p className="text-xs sm:text-sm text-sky-200/55 line-clamp-1">
                    {items[safeIndex - 1]?.en}
                  </p>
                )}

                <div className="flex items-center justify-center gap-2">
                  {currentItem.speaker && (
                    <span className="px-2.5 py-0.5 rounded-full bg-amber-400/20 border border-amber-300/40 text-amber-200 text-xs font-bold">
                      {currentItem.speaker}
                    </span>
                  )}
                  {typeof currentItem.startSec === 'number' &&
                    typeof currentItem.endSec === 'number' &&
                    currentItem.endSec > currentItem.startSec && (
                      <span className="font-mono text-xs text-sky-200/80 tabular-nums">
                        {formatSecLabel(currentItem.startSec)} – {formatSecLabel(currentItem.endSec)}
                      </span>
                    )}
                </div>

                <h2 className="text-xl sm:text-3xl font-extrabold leading-snug tracking-tight text-white [text-wrap:balance]">
                  {currentItem.en}
                </h2>

                {showViSub && currentItem.vi && (
                  <p className="text-sm sm:text-lg font-semibold text-amber-300 leading-relaxed [text-wrap:balance]">
                    {currentItem.vi}
                  </p>
                )}

                {safeIndex + 1 < items.length && (
                  <p className="pt-2 text-xs sm:text-sm text-sky-200/45 line-clamp-1">
                    Tiếp theo: {items[safeIndex + 1]?.en}
                  </p>
                )}
              </motion.div>
            ) : (
              <motion.div
                key={currentItem.id}
                initial={{ opacity: 0, y: 18, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -14, scale: 0.97 }}
                transition={{ duration: 0.35, ease: 'easeOut' }}
                className={`w-full max-w-2xl flex flex-col ${
                  currentItem.image ? 'sm:flex-row sm:text-left text-center' : 'text-center'
                } items-center justify-center gap-4 sm:gap-7`}
              >
                {currentItem.image && (
                  <motion.div
                    initial={{ scale: 0.82, rotate: -3 }}
                    animate={{
                      scale: 1,
                      rotate: 0,
                      y: isPlaying ? [0, -5, 0] : 0,
                    }}
                    transition={{
                      scale: { type: 'spring', stiffness: 260, damping: 20 },
                      y: isPlaying
                        ? { repeat: Infinity, duration: 2.6, ease: 'easeInOut' }
                        : { duration: 0.2 },
                    }}
                    className="w-28 h-28 sm:w-44 sm:h-44 rounded-2xl bg-white p-2 sm:p-3 shadow-xl shrink-0 flex items-center justify-center"
                  >
                    <img
                      src={currentItem.image}
                      alt={currentItem.en}
                      className="w-full h-full object-contain"
                    />
                  </motion.div>
                )}

                <div className="min-w-0 flex-1">
                  {currentItem.pos && (
                    <motion.span
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ delay: 0.08 }}
                      className="inline-block px-2 py-0.5 rounded-md bg-white/15 text-[11px] font-mono text-sky-100 mb-1.5"
                    >
                      {formatPos(currentItem.pos)}
                    </motion.span>
                  )}

                  <motion.h2
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.06, duration: 0.3 }}
                    className={`text-2xl sm:text-4xl font-extrabold tracking-tight [text-wrap:balance] ${
                      stagePhase === 'word' ? 'text-sky-100' : 'text-white'
                    }`}
                  >
                    {currentItem.en}
                  </motion.h2>

                  {currentItem.ipa && (
                    <motion.p
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ delay: 0.14 }}
                      className="mt-1 font-mono text-xs sm:text-sm text-sky-200"
                    >
                      {currentItem.ipa}
                    </motion.p>
                  )}

                  <motion.p
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.2, duration: 0.3 }}
                    className="mt-2 sm:mt-2.5 text-lg sm:text-2xl font-bold text-amber-300 [text-wrap:balance]"
                  >
                    {currentItem.vi}
                  </motion.p>

                  {currentItem.example && (
                    <motion.div
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.32, duration: 0.35 }}
                      className={`mt-3 rounded-xl px-3.5 py-2.5 transition-colors ${
                        stagePhase === 'example'
                          ? 'bg-white/18 border border-amber-300/40'
                          : 'bg-white/10 border border-white/10'
                      }`}
                    >
                      <p className="text-xs sm:text-sm leading-relaxed text-sky-50">
                        {exampleSegments.map((seg, i) =>
                          seg.bold ? (
                            <strong key={i} className="font-bold text-amber-200">
                              {seg.text}
                            </strong>
                          ) : (
                            <span key={i}>{seg.text}</span>
                          )
                        )}
                      </p>
                      {currentItem.exampleVi && (
                        <p className="mt-1 text-[11px] sm:text-xs text-sky-200/90">
                          {currentItem.exampleVi}
                        </p>
                      )}
                    </motion.div>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
        )}

        {/* Bottom stage progress bar */}
        <div
          className={`${
            isCartoonStage
              ? 'relative z-30 bg-[#2C1F17]/95 text-[#FFF8EE] px-4 sm:px-6 py-2.5 border-t border-amber-100/10'
              : 'relative z-10 px-4 sm:px-6 pb-3.5'
          }`}
        >
          <div className="flex items-center justify-between gap-2 text-[11px] text-amber-100/90 mb-1.5">
            <div className="flex items-center gap-2 min-w-0">
              <span>
                {stagePhase === 'word'
                  ? isDictation
                    ? `Đang phát câu ${safeIndex + 1}/${items.length}...`
                    : 'Đang đọc từ vựng...'
                  : stagePhase === 'example'
                  ? 'Đang đọc câu ví dụ...'
                  : stagePhase === 'ended'
                  ? 'Hoàn thành xuất sắc bài nghe!'
                  : isDictation
                  ? isCartoonStage
                    ? 'Bấm Phát video để xem hoạt hình 2D kèm giọng đọc gốc'
                    : 'Bấm Phát video để nghe cả bài kèm phụ đề từng câu'
                  : 'Bấm Phát video để tự động trình chiếu & đọc bài'}
              </span>
              {stagePhase === 'ended' && (
                <button
                  type="button"
                  onClick={() => {
                    setCelebrationKey((k) => k + 1);
                    playCelebrationFanfareFx();
                  }}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-400/25 border border-amber-300/40 text-amber-200 font-semibold hover:bg-amber-400/35 transition-colors shrink-0"
                >
                  <Trophy className="w-3 h-3 text-amber-300" />
                  <span>Pháo hoa</span>
                  <Sparkles className="w-3 h-3 text-amber-300" />
                </button>
              )}
            </div>
            <span className="font-mono tabular-nums shrink-0">{progressPercent}%</span>
          </div>
          <div
            role="slider"
            tabIndex={0}
            aria-label="Thanh tiến độ bài nghe"
            aria-valuemin={1}
            aria-valuemax={items.length}
            aria-valuenow={safeIndex + 1}
            title="Bấm để nhảy tới câu tương ứng"
            onClick={(e) => {
              const rect = e.currentTarget.getBoundingClientRect();
              if (rect.width <= 0) return;
              const ratio = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
              const targetIdx = Math.min(items.length - 1, Math.floor(ratio * items.length));
              handleJump(targetIdx);
            }}
            onKeyDown={(e) => {
              if (e.key === 'ArrowRight') {
                e.preventDefault();
                handleJump(safeIndex + 1);
              } else if (e.key === 'ArrowLeft') {
                e.preventDefault();
                handleJump(safeIndex - 1);
              }
            }}
            className="w-full h-2 py-0.5 cursor-pointer group focus:outline-none"
          >
            <div className="w-full h-1.5 bg-white/20 rounded-full overflow-hidden group-hover:h-2 transition-[height]">
              <motion.div
                className="w-full h-full bg-amber-400 rounded-full will-change-transform"
                style={{ transformOrigin: 'left' }}
                initial={false}
                animate={{ scaleX: progressPercent / 100 }}
                transition={{ duration: 0.25, ease: 'easeOut' }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Transport Controls */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5 bg-slate-900 text-white rounded-xl px-3.5 py-2.5">
        <div className="flex items-center justify-center sm:justify-start gap-2">
          <button
            type="button"
            onClick={() => handleJump(safeIndex - 1)}
            disabled={safeIndex === 0}
            aria-label="Từ trước"
            className="p-2 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800 disabled:opacity-35 transition-colors"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>

          <button
            type="button"
            onClick={handleTogglePlay}
            className="inline-flex items-center justify-center gap-2 px-4 py-2 text-xs sm:text-sm font-bold text-slate-950 bg-amber-400 hover:bg-amber-300 rounded-lg transition-colors whitespace-nowrap"
          >
            {isPlaying ? (
              <>
                <Pause className="w-4 h-4 fill-current" />
                Tạm dừng
              </>
            ) : stagePhase === 'ended' ? (
              <>
                <RotateCcw className="w-4 h-4" />
                Phát lại từ đầu
              </>
            ) : (
              <>
                <Play className="w-4 h-4 fill-current" />
                Phát video
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => handleJump(safeIndex + 1)}
            disabled={safeIndex >= items.length - 1}
            aria-label="Từ tiếp theo"
            className="p-2 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800 disabled:opacity-35 transition-colors"
          >
            <ChevronRight className="w-5 h-5" />
          </button>

          <button
            type="button"
            onClick={handleReplaySlide}
            title="Nghe lại từ này"
            className="inline-flex items-center gap-1 px-2.5 py-2 rounded-lg text-xs font-medium text-slate-200 hover:text-white hover:bg-slate-800 transition-colors whitespace-nowrap"
          >
            <Volume2 className="w-4 h-4 text-sky-400" />
            <span className="hidden xs:inline">Nghe lại</span>
          </button>
        </div>

        <div className="flex items-center justify-center sm:justify-end gap-1.5">
          <span className="text-[11px] text-slate-400 mr-1">Tốc độ:</span>
          {[0.75, 0.92, 1.15].map((speedOpt) => {
            const label =
              speedOpt === 0.75 ? '0.8x' : speedOpt === 0.92 ? '1.0x' : '1.2x';
            const selected = rate === speedOpt;
            return (
              <button
                key={speedOpt}
                type="button"
                onClick={() => setRate(speedOpt)}
                className={`px-2.5 py-1 rounded-md text-xs font-mono font-semibold transition-colors ${
                  selected
                    ? 'bg-[#1769AA] text-white'
                    : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                }`}
              >
                {label}
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => {
              singleReplayCtrlRef.current?.abort();
              setIsReplayingSingle(false);
              stopDictationAudio();
              stopSpeaking();
              setIsPlaying(false);
              setStagePhase('idle');
              onIndexChange(0);
            }}
            title="Về câu đầu tiên"
            aria-label="Về câu đầu tiên"
            className="ml-1 p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>
      </div>
      <CastShowcasePanel open={showCast} onClose={() => setShowCast(false)} />
    </section>
    </>
  );
}
