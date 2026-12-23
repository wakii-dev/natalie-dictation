import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Download,
  Eye,
  EyeOff,
  FileText,
  Pause,
  Play,
  Repeat,
  RotateCcw,
  Volume2,
  X,
} from 'lucide-react';
import type { AccentCode, VocabItem } from '../data/flyersDecks';
import type { CefrLevel } from '../data/cefrLevels';
import { formatSpokenReadAloudText } from '../data/readAloudDecks';
import { splitExampleHighlights } from '../utils/highlightExample';
import { formatPos, speakEnglishPromise, stopSpeaking } from '../utils/speech';
import {
  READ_ALOUD_EXAMPLE_VOICE,
  READ_ALOUD_WORD_VOICE,
  type ReadAloudPhase,
  exportReadAloudVideo,
  fetchReadAloudTtsBase64,
} from '../utils/readAloudVideoExporter';
import { VocabWorksheetModal } from './VocabWorksheetModal';

interface ReadAloudVideoPlayerProps {
  deckId: string;
  deckTitle: string;
  deckGrade?: string;
  deckCefrLevel?: CefrLevel;
  accent?: AccentCode;
  items: VocabItem[];
  prebuiltVideoUrl?: string;
  prebuiltVideoPoster?: string;
  currentIndex: number;
  onIndexChange: (index: number) => void;
  onProgress?: (watchedCount: number, completed: boolean) => void;
}

const SPEED_OPTIONS = [0.8, 0.9, 1.0];
const PAUSE_OPTIONS = [
  { value: 0, label: '0s' },
  { value: 1, label: '1s' },
  { value: 1.5, label: '1.5s' },
  { value: 2.5, label: '2.5s' },
];

const PHASE_BADGES: Record<ReadAloudPhase, { label: string; className: string }> = {
  word1: {
    label: 'Lần 1 · Giọng cô',
    className: 'bg-[#E4F5FF] text-[#07539B] border-[#9FD0F5]',
  },
  pause1: {
    label: 'Lặp lại theo nhé…',
    className: 'bg-[#FFF3CC] text-[#8A5A00] border-[#F4CF67]',
  },
  word2: {
    label: 'Lần 2 · Đọc chậm rõ',
    className: 'bg-[#DFF6F3] text-[#0B7A6F] border-[#8ED8CE]',
  },
  pause2: {
    label: 'Đọc lại lần nữa…',
    className: 'bg-[#FFF3CC] text-[#8A5A00] border-[#F4CF67]',
  },
  example: {
    label: 'Câu ví dụ · Giọng xen kẽ',
    className: 'bg-[#FFE8F0] text-[#B01E59] border-[#F5AFC9]',
  },
  gap: {
    label: 'Chuẩn bị từ tiếp theo…',
    className: 'bg-slate-100 text-slate-600 border-slate-300',
  },
};

function waitAbortable(ms: number, signal: AbortSignal): Promise<boolean> {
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

export function ReadAloudVideoPlayer({
  deckId,
  deckTitle,
  deckGrade,
  deckCefrLevel,
  accent = 'en-GB',
  items,
  prebuiltVideoUrl,
  prebuiltVideoPoster,
  currentIndex,
  onIndexChange,
  onProgress,
}: ReadAloudVideoPlayerProps) {
  const safeIndex = Math.max(0, Math.min(items.length - 1, currentIndex));
  const currentItem = items[safeIndex];

  const [showPrebuiltVideo, setShowPrebuiltVideo] = useState(Boolean(prebuiltVideoUrl));
  const [isPlaying, setIsPlaying] = useState(false);
  const [phase, setPhase] = useState<ReadAloudPhase>('word1');
  const [phaseProgress, setPhaseProgress] = useState(0);
  const [showVi, setShowVi] = useState(true);
  const [showIpa, setShowIpa] = useState(true);
  const [repeatTwice, setRepeatTwice] = useState(true);
  const [speed, setSpeed] = useState(0.95);
  const [repeatPauseSec, setRepeatPauseSec] = useState(1.5);
  const [watchedSet, setWatchedSet] = useState<Set<number>>(() => new Set([safeIndex]));
  const [showWorksheet, setShowWorksheet] = useState(false);

  // Video export modal state
  const [showExportModal, setShowExportModal] = useState(false);
  const [exportRangeKey, setExportRangeKey] = useState<string>('all');
  const [isExporting, setIsExporting] = useState(false);
  const [exportStatus, setExportStatus] = useState<{ label: string; done: number; total: number } | null>(null);
  const [exportError, setExportError] = useState('');

  const playAbortRef = useRef<AbortController | null>(null);
  const activeAudioRef = useRef<HTMLAudioElement | null>(null);
  const exportAbortRef = useRef<AbortController | null>(null);
  const rafRef = useRef<number | null>(null);
  const itemRowRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const stopLivePlayback = useCallback(() => {
    if (playAbortRef.current) {
      playAbortRef.current.abort();
      playAbortRef.current = null;
    }
    if (activeAudioRef.current) {
      try {
        activeAudioRef.current.pause();
        activeAudioRef.current.src = '';
      } catch {
        // ignore
      }
      activeAudioRef.current = null;
    }
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    stopSpeaking();
    setPhaseProgress(0);
  }, []);

  useEffect(() => {
    setShowPrebuiltVideo(Boolean(prebuiltVideoUrl));
    stopLivePlayback();
    setIsPlaying(false);
    setPhase('word1');
  }, [deckId, prebuiltVideoUrl, stopLivePlayback]);

  useEffect(() => {
    return () => {
      stopLivePlayback();
      exportAbortRef.current?.abort();
    };
  }, [stopLivePlayback]);

  // Reset watched tracking when deck changes
  useEffect(() => {
    stopLivePlayback();
    setIsPlaying(false);
    setPhase('word1');
    setWatchedSet(new Set([0]));
  }, [deckId, stopLivePlayback]);

  useEffect(() => {
    setWatchedSet((prev) => {
      if (prev.has(safeIndex)) return prev;
      const next = new Set(prev);
      next.add(safeIndex);
      onProgress?.(next.size, next.size >= items.length);
      return next;
    });
    const el = itemRowRefs.current[safeIndex];
    if (el) {
      el.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }
  }, [safeIndex, items.length, onProgress]);

  const animateProgress = useCallback((durationMs: number, signal: AbortSignal) => {
    if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    const start = performance.now();
    const tick = () => {
      if (signal.aborted) return;
      const pct = Math.min(1, (performance.now() - start) / Math.max(1, durationMs));
      setPhaseProgress(pct);
      if (pct < 1) {
        rafRef.current = requestAnimationFrame(tick);
      }
    };
    rafRef.current = requestAnimationFrame(tick);
  }, []);

  const playClipOrFallback = useCallback(
    async (
      text: string,
      voice: 'Kore' | 'Puck',
      style: string,
      rate: number,
      signal: AbortSignal
    ): Promise<boolean> => {
      const clean = text.trim();
      if (!clean || signal.aborted) return !signal.aborted;

      try {
        const b64 = await fetchReadAloudTtsBase64({
          text: clean,
          voice,
          language: accent,
          style,
          signal,
        });
        if (signal.aborted) return false;

        return await new Promise<boolean>((resolve) => {
          const audio = new Audio(`data:audio/wav;base64,${b64}`);
          audio.playbackRate = Math.max(0.75, Math.min(1.2, rate));
          activeAudioRef.current = audio;

          const finish = (ok: boolean) => {
            signal.removeEventListener('abort', onAbort);
            if (activeAudioRef.current === audio) {
              activeAudioRef.current = null;
            }
            resolve(ok);
          };

          const onAbort = () => {
            audio.pause();
            audio.src = '';
            finish(false);
          };

          audio.onloadedmetadata = () => {
            if (!signal.aborted && Number.isFinite(audio.duration) && audio.duration > 0) {
              animateProgress((audio.duration / audio.playbackRate) * 1000, signal);
            }
          };
          audio.onended = () => finish(!signal.aborted);
          audio.onerror = () => finish(false);
          signal.addEventListener('abort', onAbort, { once: true });

          audio.play().catch(() => finish(false));
        });
      } catch {
        if (signal.aborted) return false;
        // Seamless browser speech fallback when server TTS is unavailable
        animateProgress(Math.max(1000, clean.length * 75), signal);
        await speakEnglishPromise(clean, { rate: rate * 0.96, accent }, signal);
        return !signal.aborted;
      }
    },
    [accent, animateProgress]
  );

  const runSlideSequence = useCallback(
    async (idx: number, signal: AbortSignal, autoAdvance: boolean) => {
      const item = items[idx];
      if (!item || signal.aborted) return;

      const spokenWord = formatSpokenReadAloudText(item);

      // 1st read — warm teacher voice
      setPhase('word1');
      setPhaseProgress(0);
      const ok1 = await playClipOrFallback(
        spokenWord,
        READ_ALOUD_WORD_VOICE,
        'Clear, warm English teacher pronouncing carefully for young learners',
        speed,
        signal
      );
      if (!ok1 || signal.aborted) return;

      if (repeatPauseSec > 0) {
        setPhase('pause1');
        animateProgress(repeatPauseSec * 1000, signal);
        if (!(await waitAbortable(repeatPauseSec * 1000, signal))) return;
      }

      // 2nd read — slower & clearer emphasis
      if (repeatTwice) {
        setPhase('word2');
        setPhaseProgress(0);
        const ok2 = await playClipOrFallback(
          spokenWord,
          READ_ALOUD_WORD_VOICE,
          'Read very clearly and slowly, emphasizing every syllable for students to repeat',
          Math.max(0.75, speed - 0.1),
          signal
        );
        if (!ok2 || signal.aborted) return;

        if (repeatPauseSec > 0) {
          setPhase('pause2');
          animateProgress(repeatPauseSec * 1000, signal);
          if (!(await waitAbortable(repeatPauseSec * 1000, signal))) return;
        }
      }

      // Example sentence — alternating friendly voice
      if (item.example && item.example.trim()) {
        setPhase('example');
        setPhaseProgress(0);
        const okEx = await playClipOrFallback(
          item.example.trim(),
          READ_ALOUD_EXAMPLE_VOICE,
          'Friendly, natural young storyteller reading a short easy example sentence',
          speed,
          signal
        );
        if (!okEx || signal.aborted) return;
      }

      if (autoAdvance) {
        setPhase('gap');
        animateProgress(600, signal);
        if (!(await waitAbortable(600, signal))) return;
        if (idx + 1 < items.length) {
          onIndexChange(idx + 1);
        } else {
          setIsPlaying(false);
          setPhase('word1');
          setPhaseProgress(1);
          onProgress?.(items.length, true);
        }
      } else {
        setPhase('word1');
        setPhaseProgress(0);
      }
    },
    [items, speed, repeatPauseSec, repeatTwice, playClipOrFallback, animateProgress, onIndexChange, onProgress]
  );

  // Drive automatic sequence when playing
  useEffect(() => {
    if (!isPlaying) return;
    stopLivePlayback();
    const controller = new AbortController();
    playAbortRef.current = controller;
    void runSlideSequence(safeIndex, controller.signal, true);
    return () => {
      controller.abort();
    };
  }, [isPlaying, safeIndex, runSlideSequence, stopLivePlayback]);

  const handleTogglePlay = () => {
    if (isPlaying) {
      stopLivePlayback();
      setIsPlaying(false);
    } else {
      setIsPlaying(true);
    }
  };

  const handleReplayOne = () => {
    stopLivePlayback();
    setIsPlaying(false);
    const controller = new AbortController();
    playAbortRef.current = controller;
    void runSlideSequence(safeIndex, controller.signal, false);
  };

  const handleJumpTo = (idx: number) => {
    const clamped = Math.max(0, Math.min(items.length - 1, idx));
    stopLivePlayback();
    if (showPrebuiltVideo) {
      setShowPrebuiltVideo(false);
    }
    onIndexChange(clamped);
    if (!isPlaying) {
      setPhase('word1');
      setPhaseProgress(0);
    }
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (showPrebuiltVideo || showExportModal || showWorksheet) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }
      if (e.code === 'Space') {
        e.preventDefault();
        if (isPlaying) {
          stopLivePlayback();
          setIsPlaying(false);
        } else {
          setIsPlaying(true);
        }
      } else if (e.key === 'ArrowRight') {
        if (safeIndex < items.length - 1) handleJumpTo(safeIndex + 1);
      } else if (e.key === 'ArrowLeft') {
        if (safeIndex > 0) handleJumpTo(safeIndex - 1);
      } else if (e.key === 'r' || e.key === 'R') {
        stopLivePlayback();
        setIsPlaying(false);
        const controller = new AbortController();
        playAbortRef.current = controller;
        void runSlideSequence(safeIndex, controller.signal, false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  // Build clean export slice options (all, chunks of 10, current word)
  const exportRangeOptions = useMemo(() => {
    const opts: Array<{ key: string; label: string; start: number; end: number }> = [
      { key: 'all', label: `Toàn bộ (${items.length} từ)`, start: 0, end: items.length },
    ];
    if (items.length > 10) {
      for (let start = 0; start < items.length; start += 10) {
        const end = Math.min(items.length, start + 10);
        opts.push({
          key: `${start}-${end}`,
          label: `Từ ${start + 1} – ${end} (${end - start} từ)`,
          start,
          end,
        });
      }
    }
    opts.push({
      key: 'current',
      label: `Chỉ từ đang xem (#${safeIndex + 1}: ${currentItem?.en || ''})`,
      start: safeIndex,
      end: safeIndex + 1,
    });
    return opts;
  }, [items.length, safeIndex, currentItem?.en]);

  const selectedExportRange =
    exportRangeOptions.find((o) => o.key === exportRangeKey) || exportRangeOptions[0];

  const handleStartExportVideo = async () => {
    if (isExporting) return;
    stopLivePlayback();
    setIsPlaying(false);
    setExportError('');
    setIsExporting(true);
    const slice = items.slice(selectedExportRange.start, selectedExportRange.end);
    setExportStatus({ label: 'Đang chuẩn bị giọng đọc…', done: 0, total: slice.length * 2 });

    const controller = new AbortController();
    exportAbortRef.current = controller;

    try {
      const labelTitle =
        selectedExportRange.key === 'all'
          ? deckTitle
          : `${deckTitle} (${selectedExportRange.start + 1}–${selectedExportRange.end})`;
      const result = await exportReadAloudVideo({
        deckTitle: labelTitle,
        items: slice,
        accent,
        repeatTwice,
        repeatPauseSec,
        speed,
        showVi,
        showIpa,
        signal: controller.signal,
        onProgress: (info) => setExportStatus({ label: info.phaseLabel, done: info.done, total: info.total }),
      });

      const url = URL.createObjectURL(result.blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = result.filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.setTimeout(() => URL.revokeObjectURL(url), 5000);
      setShowExportModal(false);
    } catch (err) {
      if ((err as DOMException)?.name !== 'AbortError') {
        setExportError(
          err instanceof Error ? err.message : 'Không xuất được video lúc này. Vui lòng thử lại.'
        );
      }
    } finally {
      setIsExporting(false);
      setExportStatus(null);
      exportAbortRef.current = null;
    }
  };

  if (!currentItem) return null;

  const badge = PHASE_BADGES[phase];
  const exampleSegments = currentItem.example
    ? splitExampleHighlights(currentItem.example, currentItem)
    : [];
  const overallProgress = ((safeIndex + 1) / Math.max(1, items.length)) * 100;

  const downloadSlug = `${deckTitle
    .toLowerCase()
    .replace(/[^a-z0-9\u00C0-\u024F\u1E00-\u1EFF]+/gi, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48) || deckId}.mp4`;

  return (
    <div className="space-y-4">
      {/* Unified Header Action Bar (single source of truth for View / Print / Download) */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-[#EEF7FF] border border-[#1769AA]/20 px-3.5 sm:px-4 py-2.5">
        {prebuiltVideoUrl ? (
          <div className="inline-flex items-center gap-1 rounded-full bg-white p-1 border border-[#1A3A5C]/15">
            <button
              type="button"
              onClick={() => {
                stopLivePlayback();
                setIsPlaying(false);
                setShowPrebuiltVideo(true);
              }}
              className={`px-3 py-1 rounded-full text-xs font-extrabold transition-colors whitespace-nowrap ${
                showPrebuiltVideo
                  ? 'bg-[#1769AA] text-white'
                  : 'text-[#334E68] hover:bg-slate-100'
              }`}
            >
              Video MP4
            </button>
            <button
              type="button"
              onClick={() => setShowPrebuiltVideo(false)}
              className={`px-3 py-1 rounded-full text-xs font-extrabold transition-colors whitespace-nowrap ${
                !showPrebuiltVideo
                  ? 'bg-[#1769AA] text-white'
                  : 'text-[#334E68] hover:bg-slate-100'
              }`}
            >
              Slide tập đọc
            </button>
          </div>
        ) : (
          <span className="text-xs sm:text-sm font-extrabold text-[#1A3A5C] truncate">
            Bảng tập đọc · {items.length} từ
          </span>
        )}

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowWorksheet(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#DFF6F3] hover:bg-[#c5efe9] text-[#0B7A6F] border border-[#0B7A6F]/30 text-xs font-extrabold transition-colors whitespace-nowrap"
          >
            <FileText className="w-3.5 h-3.5" />
            In phiếu
          </button>
          {prebuiltVideoUrl ? (
            <a
              href={prebuiltVideoUrl}
              download={downloadSlug}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#1A3A5C] hover:bg-[#102A43] text-white text-xs font-extrabold transition-colors whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              Tải MP4
            </a>
          ) : (
            <button
              type="button"
              onClick={() => {
                setExportError('');
                setShowExportModal(true);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#1A3A5C] hover:bg-[#102A43] text-white text-xs font-extrabold transition-colors whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              Tải video
            </button>
          )}
        </div>
      </div>

      {prebuiltVideoUrl && showPrebuiltVideo ? (
        <div className="rounded-3xl bg-white border-[2.5px] border-[#1A3A5C]/15 shadow-sm overflow-hidden p-3 sm:p-4 space-y-3">
          <div className="aspect-video w-full rounded-2xl overflow-hidden bg-slate-900">
            <video
              controls
              playsInline
              preload="metadata"
              poster={prebuiltVideoPoster}
              src={prebuiltVideoUrl}
              className="w-full h-full object-contain"
              onEnded={() => onProgress?.(items.length, true)}
            />
          </div>
          <p className="text-xs text-[#5C7A99] text-center">
            Video HD 1280×720 trọn bộ {items.length} từ · Đọc 2 lần có khoảng nghỉ lặp lại + câu ví dụ giọng xen kẽ. Bấm <strong>Tải MP4</strong> để lưu về máy hoặc chuyển sang <strong>Slide tập đọc</strong> để luyện từng từ.
          </p>
        </div>
      ) : (
      /* Clean 16:9 Big-Text Slide Video Stage */
      <div className="relative rounded-3xl bg-gradient-to-br from-[#F8FBFF] to-[#EAF3FC] border-[2.5px] border-[#1A3A5C]/15 shadow-sm p-4 sm:p-6">
        <div className="mx-auto bg-white rounded-2xl border border-[#D7E5F5] shadow-xs px-5 sm:px-10 py-6 sm:py-8 flex flex-col justify-between min-h-[340px] sm:min-h-[410px]">
          {/* Slide Top Bar */}
          <div className="space-y-3">
            <div className="h-1.5 w-full rounded-full bg-[#E6EFF9] overflow-hidden">
              <div
                className="h-full rounded-full bg-[#1769AA] transition-all duration-300"
                style={{ width: `${overallProgress}%` }}
              />
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="text-xs sm:text-sm font-bold text-[#5C7A99] truncate">
                {deckTitle}
              </span>
              <span className="text-xs sm:text-sm font-mono font-bold text-[#1A3A5C] shrink-0">
                {safeIndex + 1} / {items.length}
              </span>
            </div>
          </div>

          {/* Center Big Word Focus */}
          <div className="py-5 text-center space-y-3">
            <span
              className={`inline-flex items-center px-3.5 py-1 rounded-full border text-xs font-extrabold tracking-wide transition-colors ${badge.className}`}
            >
              {badge.label}
            </span>

            <h2 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-[#102A43] leading-tight break-words">
              {currentItem.en}
            </h2>

            {(currentItem.pos || (showIpa && currentItem.ipa)) && (
              <p className="text-sm sm:text-lg font-mono font-semibold text-[#1769AA]">
                {currentItem.pos ? `(${formatPos(currentItem.pos)})` : ''}
                {currentItem.pos && showIpa && currentItem.ipa ? '   ' : ''}
                {showIpa && currentItem.ipa ? currentItem.ipa : ''}
              </p>
            )}

            {showVi && (
              <p className="text-lg sm:text-2xl font-bold text-[#334E68]">{currentItem.vi}</p>
            )}

            {/* Clean Example Box */}
            {currentItem.example && (
              <div
                className={`mt-4 mx-auto max-w-2xl rounded-2xl border-2 px-4 sm:px-6 py-3.5 transition-colors ${
                  phase === 'example'
                    ? 'bg-[#FFF5F8] border-[#ED2455]'
                    : 'bg-[#F4F8FC] border-[#D7E5F5]'
                }`}
              >
                <p className="text-base sm:text-xl font-semibold text-[#102A43] leading-relaxed">
                  {exampleSegments.map((seg, i) =>
                    seg.bold ? (
                      <strong key={i} className="font-extrabold text-[#C22568]">
                        {seg.text}
                      </strong>
                    ) : (
                      <span key={i}>{seg.text}</span>
                    )
                  )}
                </p>
                {showVi && currentItem.exampleVi && (
                  <p className="mt-1 text-xs sm:text-sm text-[#52606D] italic">
                    {currentItem.exampleVi}
                  </p>
                )}
              </div>
            )}
          </div>

          {/* Animated Phase Timing Bar */}
          <div className="space-y-1.5">
            <div className="h-2 w-full rounded-full bg-[#E6EFF9] overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-75 ${
                  phase === 'pause1' || phase === 'pause2'
                    ? 'bg-amber-400'
                    : phase === 'example'
                    ? 'bg-rose-500'
                    : 'bg-[#1769AA]'
                }`}
                style={{ width: `${Math.round(phaseProgress * 100)}%` }}
              />
            </div>
            <div className="flex items-center justify-between text-[11px] font-semibold text-[#5C7A99]">
              <span>
                Đã xem: {watchedSet.size}/{items.length} từ
              </span>
              <span>
                Nhịp: {repeatTwice ? 'Đọc 2 lần' : 'Đọc 1 lần'} + ví dụ ({accent === 'en-US' ? 'Anh-Mỹ' : 'Anh-Anh'})
              </span>
            </div>
          </div>
        </div>

        {/* Transport & Quick Actions Bar */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => handleJumpTo(safeIndex - 1)}
              disabled={safeIndex <= 0}
              aria-label="Từ trước"
              className="p-2.5 rounded-full bg-white border-2 border-[#1A3A5C]/20 text-[#1A3A5C] hover:border-[#1A3A5C] disabled:opacity-40 transition-colors"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={handleTogglePlay}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#1769AA] hover:bg-[#12558B] text-white font-extrabold text-sm shadow-xs transition-colors"
            >
              {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              <span>{isPlaying ? 'Tạm dừng' : 'Phát video'}</span>
            </button>
            <button
              type="button"
              onClick={() => handleJumpTo(safeIndex + 1)}
              disabled={safeIndex >= items.length - 1}
              aria-label="Từ tiếp theo"
              className="p-2.5 rounded-full bg-white border-2 border-[#1A3A5C]/20 text-[#1A3A5C] hover:border-[#1A3A5C] disabled:opacity-40 transition-colors"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={handleReplayOne}
              title="Nghe lại từ này"
              className="inline-flex items-center gap-1 px-3 py-2 rounded-full bg-white border border-[#1A3A5C]/20 text-[#1A3A5C] hover:bg-[#FFF3CC] text-xs font-bold transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Đọc lại từ này
            </button>
          </div>

          <span className="hidden sm:inline text-[11px] font-medium text-[#5C7A99]">
            Phím tắt: Space phát/dừng · ←/→ đổi từ · R nghe lại
          </span>
        </div>

        {/* Clean Settings Strip */}
        <div className="mt-3 pt-3 border-t border-[#1A3A5C]/10 flex flex-wrap items-center gap-2 text-xs">
          <div className="inline-flex items-center gap-1 bg-white rounded-full border border-[#1A3A5C]/15 px-1.5 py-1">
            <span className="text-[#5C7A99] font-semibold px-1.5">Tốc độ:</span>
            {SPEED_OPTIONS.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setSpeed(s)}
                className={`px-2 py-0.5 rounded-full font-bold transition-colors ${
                  Math.abs(speed - s) < 0.06
                    ? 'bg-[#1769AA] text-white'
                    : 'text-[#334E68] hover:bg-slate-100'
                }`}
              >
                {s}x
              </button>
            ))}
          </div>

          <div className="inline-flex items-center gap-1 bg-white rounded-full border border-[#1A3A5C]/15 px-1.5 py-1">
            <span className="text-[#5C7A99] font-semibold px-1.5">Nghỉ lặp lại:</span>
            {PAUSE_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => setRepeatPauseSec(opt.value)}
                className={`px-2 py-0.5 rounded-full font-bold transition-colors ${
                  repeatPauseSec === opt.value
                    ? 'bg-amber-400 text-slate-950'
                    : 'text-[#334E68] hover:bg-slate-100'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setRepeatTwice((v) => !v)}
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full border font-bold transition-colors ${
              repeatTwice
                ? 'bg-[#DFF6F3] text-[#0B7A6F] border-[#8ED8CE]'
                : 'bg-white text-slate-500 border-slate-200'
            }`}
          >
            <Repeat className="w-3 h-3" />
            {repeatTwice ? 'Đọc 2 lần' : 'Đọc 1 lần'}
          </button>

          <button
            type="button"
            onClick={() => setShowVi((v) => !v)}
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full border font-bold transition-colors ${
              showVi
                ? 'bg-white text-[#1A3A5C] border-[#1A3A5C]/25'
                : 'bg-slate-100 text-slate-500 border-slate-200'
            }`}
          >
            {showVi ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
            Nghĩa Việt
          </button>

          <button
            type="button"
            onClick={() => setShowIpa((v) => !v)}
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full border font-bold transition-colors ${
              showIpa
                ? 'bg-white text-[#1A3A5C] border-[#1A3A5C]/25'
                : 'bg-slate-100 text-slate-500 border-slate-200'
            }`}
          >
            IPA
          </button>
        </div>
      </div>
      )}

      {/* Scrollable Slide Index List */}
      <div className="rounded-2xl bg-white border border-slate-200 overflow-hidden">
        <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
          <span className="text-xs font-extrabold text-[#1A3A5C] uppercase tracking-wider">
            Danh sách từ trong video ({items.length})
          </span>
          <span className="text-[11px] text-[#5C7A99]">
            {prebuiltVideoUrl && showPrebuiltVideo
              ? 'Chạm vào từ để mở slide tương ứng'
              : 'Chạm vào từng dòng để nhảy tới slide'}
          </span>
        </div>
        <div className="max-h-64 overflow-y-auto divide-y divide-slate-100">
          {items.map((item, idx) => {
            const active = idx === safeIndex;
            return (
              <button
                key={item.id}
                ref={(el) => {
                  itemRowRefs.current[idx] = el;
                }}
                type="button"
                onClick={() => handleJumpTo(idx)}
                className={`w-full flex items-center gap-3 px-4 py-2.5 text-left transition-colors ${
                  active ? 'bg-[#E4F5FF]' : 'hover:bg-slate-50'
                }`}
              >
                <span
                  className={`w-6 text-center font-mono text-xs font-bold shrink-0 ${
                    active ? 'text-[#1769AA]' : 'text-slate-400'
                  }`}
                >
                  {idx + 1}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-baseline gap-1.5">
                    <span className="text-sm font-bold text-[#102A43]">{item.en}</span>
                    {item.pos && (
                      <span className="text-[11px] italic text-[#5C7A99]">
                        ({formatPos(item.pos)})
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-[#52606D] truncate">{item.vi}</p>
                </div>
                {active && <Volume2 className="w-4 h-4 text-[#1769AA] shrink-0" />}
              </button>
            );
          })}
        </div>
      </div>

      {/* Download Video Modal */}
      {showExportModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Tải video tập đọc"
          className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4"
          onClick={() => {
            if (!isExporting) setShowExportModal(false);
          }}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-white border border-slate-200 shadow-2xl p-5 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="text-base font-extrabold text-[#1A3A5C]">Tải video tập đọc (HD)</h3>
                <p className="text-xs text-[#5C7A99] mt-0.5">
                  Ghép slide chữ lớn với giọng đọc AI xen kẽ để gửi Zalo hoặc chiếu trên lớp.
                </p>
              </div>
              {!isExporting && (
                <button
                  type="button"
                  onClick={() => setShowExportModal(false)}
                  aria-label="Đóng"
                  className="p-1 rounded-lg text-slate-400 hover:text-slate-800 hover:bg-slate-100"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            {!isExporting ? (
              <div className="space-y-3">
                {prebuiltVideoUrl && (
                  <div className="rounded-2xl bg-[#EEF7FF] border border-[#1769AA]/25 p-3.5 space-y-2">
                    <p className="text-xs font-extrabold text-[#07539B]">
                      Đã có video HD dựng sẵn (trọn bộ {items.length} từ · 2 giọng đọc xen kẽ)
                    </p>
                    <p className="text-[11px] text-[#334E68]">
                      Tải ngay file MP4 chất lượng cao, không cần chờ tạo lại.
                    </p>
                    <a
                      href={prebuiltVideoUrl}
                      download={downloadSlug}
                      className="inline-flex items-center justify-center gap-1.5 w-full px-4 py-2 rounded-full bg-[#1769AA] hover:bg-[#12558B] text-white text-xs font-extrabold transition-colors"
                    >
                      <Download className="w-3.5 h-3.5" />
                      Tải ngay video MP4
                    </a>
                  </div>
                )}

                <div>
                  <p className="text-xs font-bold text-[#1A3A5C] mb-1.5">
                    {prebuiltVideoUrl ? 'Hoặc xuất tùy chỉnh theo cài đặt:' : 'Chọn phạm vi xuất video:'}
                  </p>
                  <div className="space-y-1.5">
                    {exportRangeOptions.map((opt) => (
                      <label
                        key={opt.key}
                        className={`flex items-center gap-2.5 px-3 py-2 rounded-xl border text-xs font-semibold cursor-pointer transition-colors ${
                          exportRangeKey === opt.key
                            ? 'bg-[#E4F5FF] border-[#1769AA] text-[#07539B]'
                            : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        <input
                          type="radio"
                          name="readaloud-export-range"
                          checked={exportRangeKey === opt.key}
                          onChange={() => setExportRangeKey(opt.key)}
                          className="accent-[#1769AA]"
                        />
                        <span>{opt.label}</span>
                      </label>
                    ))}
                  </div>
                </div>

                <div className="rounded-xl bg-slate-50 border border-slate-200 px-3 py-2 text-[11px] text-slate-600 space-y-0.5">
                  <p>
                    • Nhịp đọc: <strong>{repeatTwice ? 'Đọc 2 lần' : 'Đọc 1 lần'}</strong> + nghỉ{' '}
                    <strong>{repeatPauseSec}s</strong> + câu ví dụ (giọng xen kẽ)
                  </p>
                  <p>
                    • Tốc độ: <strong>{speed}x</strong> · Hiện nghĩa Việt:{' '}
                    <strong>{showVi ? 'Có' : 'Không'}</strong> · IPA:{' '}
                    <strong>{showIpa ? 'Có' : 'Không'}</strong>
                  </p>
                </div>

                {exportError && (
                  <p className="rounded-xl bg-rose-50 border border-rose-200 px-3 py-2 text-xs font-semibold text-rose-700">
                    {exportError}
                  </p>
                )}

                <div className="flex items-center justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setShowExportModal(false)}
                    className="px-3.5 py-2 rounded-full border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50"
                  >
                    Huỷ
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleStartExportVideo()}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#1769AA] hover:bg-[#12558B] text-white text-xs font-extrabold"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Bắt đầu xuất video
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-3 py-2">
                <p className="text-xs font-bold text-[#1A3A5C]">
                  {exportStatus?.label || 'Đang xử lý video…'}
                </p>
                <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#1769AA] transition-all duration-200"
                    style={{
                      width: `${
                        exportStatus && exportStatus.total > 0
                          ? Math.round((exportStatus.done / exportStatus.total) * 100)
                          : 8
                      }%`,
                    }}
                  />
                </div>
                <p className="text-[11px] text-slate-500">
                  Vui lòng giữ tab trình duyệt mở cho tới khi tải file xong.
                </p>
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => exportAbortRef.current?.abort()}
                    className="px-3.5 py-1.5 rounded-full border border-rose-200 text-xs font-bold text-rose-700 hover:bg-rose-50"
                  >
                    Huỷ xuất
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Printable A+B non-duplicate worksheet from the exact same word list */}
      <VocabWorksheetModal
        open={showWorksheet}
        onClose={() => setShowWorksheet(false)}
        deckId={deckId}
        deckTitle={deckTitle}
        deckGrade={deckGrade}
        deckCefrLevel={deckCefrLevel}
        items={items}
        starredIds={[]}
      />
    </div>
  );
}
