import { ReactNode, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Download, Film, Pause, Play, RotateCcw, Users } from 'lucide-react';
import type { VocabItem } from '../data/flyersDecks';
import { formatSecLabel } from '../utils/passageParser';
import { CastShowcasePanel } from './CastShowcasePanel';

interface LessonVideoViewProps {
  deckTitle: string;
  deckSubtitle?: string;
  videoUrl: string;
  videoPoster?: string;
  items: VocabItem[];
  belowVideoSlot?: ReactNode;
  onProgress?: (watchedCount: number, completed: boolean) => void;
}

const SPEED_OPTIONS = [0.75, 1, 1.25, 1.5] as const;

const SPEAKER_BADGE_CLASSES: Record<string, string> = {
  daniel: 'bg-sky-50 text-sky-700 border-sky-200',
  grace: 'bg-rose-50 text-rose-700 border-rose-200',
  finn: 'bg-emerald-50 text-emerald-700 border-emerald-200',
};

const DEFAULT_BADGE_CLASS = 'bg-slate-100 text-slate-700 border-slate-200';

export function LessonVideoView({
  deckTitle,
  deckSubtitle,
  videoUrl,
  videoPoster,
  items,
  belowVideoSlot,
  onProgress,
}: LessonVideoViewProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const listContainerRef = useRef<HTMLDivElement | null>(null);
  const activeRowRef = useRef<HTMLButtonElement | null>(null);
  const watchedIndicesRef = useRef<Set<number>>(new Set());
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [playbackRate, setPlaybackRate] = useState<number>(1);
  const [showVi, setShowVi] = useState(true);
  const [showCast, setShowCast] = useState(false);

  const activeIndex = useMemo(() => {
    if (items.length === 0) return -1;
    let found = -1;
    for (let i = 0; i < items.length; i += 1) {
      const start = items[i].startSec;
      const end = items[i].endSec;
      if (typeof start !== 'number') continue;
      const nextStart = i < items.length - 1 ? items[i + 1].startSec : undefined;
      const effectiveEnd =
        typeof end === 'number'
          ? Math.max(end, typeof nextStart === 'number' ? nextStart - 0.01 : end + 0.5)
          : typeof nextStart === 'number'
          ? nextStart - 0.01
          : start + 4;
      if (currentTime >= start && currentTime <= effectiveEnd) {
        found = i;
        break;
      }
      if (currentTime >= start) {
        found = i;
      }
    }
    return found;
  }, [items, currentTime]);

  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.playbackRate = playbackRate;
    }
  }, [playbackRate]);

  useEffect(() => {
    if (activeIndex >= 0 && !watchedIndicesRef.current.has(activeIndex)) {
      watchedIndicesRef.current.add(activeIndex);
      onProgress?.(
        watchedIndicesRef.current.size,
        items.length > 0 && watchedIndicesRef.current.size >= items.length
      );
    }
  }, [activeIndex, items.length, onProgress]);

  useEffect(() => {
    const container = listContainerRef.current;
    const row = activeRowRef.current;
    if (!container || !row) return;
    const rowTop = row.offsetTop;
    const rowBottom = rowTop + row.offsetHeight;
    const viewTop = container.scrollTop;
    const viewBottom = viewTop + container.clientHeight;
    if (rowTop < viewTop) {
      container.scrollTo({ top: Math.max(0, rowTop - 8), behavior: 'smooth' });
    } else if (rowBottom > viewBottom) {
      container.scrollTo({
        top: rowBottom - container.clientHeight + 8,
        behavior: 'smooth',
      });
    }
  }, [activeIndex]);

  const handleTimeUpdate = useCallback(() => {
    if (!videoRef.current) return;
    setCurrentTime(videoRef.current.currentTime || 0);
  }, []);

  const handleLoadedMetadata = useCallback(() => {
    if (!videoRef.current) return;
    const d = videoRef.current.duration;
    if (Number.isFinite(d) && d > 0) setDuration(d);
    videoRef.current.playbackRate = playbackRate;
  }, [playbackRate]);

  const handleSeekToItem = useCallback((item: VocabItem) => {
    const el = videoRef.current;
    if (!el) return;
    const target = typeof item.startSec === 'number' ? Math.max(0, item.startSec) : 0;
    el.currentTime = target;
    setCurrentTime(target);
    void el.play().catch(() => {});
  }, []);

  const handleTogglePlay = useCallback(() => {
    const el = videoRef.current;
    if (!el) return;
    if (el.paused || el.ended) {
      void el.play().catch(() => {});
    } else {
      el.pause();
    }
  }, []);

  const handleReplay = useCallback(() => {
    const el = videoRef.current;
    if (!el) return;
    el.currentTime = 0;
    setCurrentTime(0);
    void el.play().catch(() => {});
  }, []);

  const hasTimestamps = items.some((it) => typeof it.startSec === 'number');
  const activeItem = activeIndex >= 0 ? items[activeIndex] : null;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-6 items-start">
      <div className={`${hasTimestamps && items.length > 0 ? 'lg:col-span-8' : 'lg:col-span-12'} min-w-0 space-y-4 sm:space-y-5`}>
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs">
        <div className="px-4 sm:px-5 py-3.5 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-violet-50 text-violet-700 border border-violet-200 text-[11px] font-bold">
                <Film className="w-3.5 h-3.5" />
                Video bài học
              </span>
              {duration > 0 && (
                <span className="text-xs font-mono text-slate-500 tabular-nums">
                  {formatSecLabel(currentTime)} / {formatSecLabel(duration)}
                </span>
              )}
            </div>
            <h1 className="mt-1.5 text-base sm:text-lg font-bold text-slate-900 truncate">
              {deckTitle}
            </h1>
            {deckSubtitle && (
              <p className="text-xs text-slate-500 mt-0.5">{deckSubtitle}</p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setShowCast(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#1769AA] bg-sky-50 hover:bg-sky-100 border border-sky-200 rounded-lg transition-colors shrink-0"
            >
              <Users className="w-3.5 h-3.5" />
              Dàn diễn viên
            </button>
            <a
              href={videoUrl}
              download
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded-lg transition-colors shrink-0"
            >
              <Download className="w-3.5 h-3.5" />
              Tải video MP4
            </a>
          </div>
        </div>

        <div className="bg-slate-950">
          <video
            ref={videoRef}
            src={videoUrl.includes('?') ? videoUrl : `${videoUrl}?v=5`}
            poster={videoPoster ? (videoPoster.includes('?') ? videoPoster : `${videoPoster}?v=5`) : undefined}
            controls
            playsInline
            preload="metadata"
            onPlay={() => setIsPlaying(true)}
            onPause={() => setIsPlaying(false)}
            onEnded={() => {
              setIsPlaying(false);
              onProgress?.(items.length, true);
            }}
            onTimeUpdate={handleTimeUpdate}
            onLoadedMetadata={handleLoadedMetadata}
            className="w-full aspect-video block bg-slate-950"
          />
        </div>

        <div className="px-4 sm:px-5 py-3 bg-slate-50/80 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleTogglePlay}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#1769AA] hover:bg-[#12558B] rounded-lg transition-colors"
            >
              {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              {isPlaying ? 'Tạm dừng' : 'Phát video'}
            </button>
            <button
              type="button"
              onClick={handleReplay}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white hover:bg-slate-100 border border-slate-200 rounded-lg transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Xem lại từ đầu
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-medium text-slate-500">Tốc độ:</span>
            <div className="inline-flex items-center bg-white border border-slate-200 rounded-lg p-0.5">
              {SPEED_OPTIONS.map((rate) => {
                const active = playbackRate === rate;
                return (
                  <button
                    key={rate}
                    type="button"
                    onClick={() => setPlaybackRate(rate)}
                    className={`px-2 py-1 text-[11px] font-semibold rounded-md transition-colors tabular-nums ${
                      active
                        ? 'bg-[#1769AA] text-white'
                        : 'text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    {rate}x
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

        {belowVideoSlot && <div className="min-w-0">{belowVideoSlot}</div>}
      </div>

      {hasTimestamps && items.length > 0 && (
        <aside className="lg:col-span-4 min-w-0 bg-white border border-slate-200 rounded-xl overflow-hidden lg:sticky lg:top-4 flex flex-col">
          <div className="px-4 py-3 border-b border-slate-100 flex items-start justify-between gap-2 shrink-0">
            <div className="min-w-0">
              <h2 className="text-sm font-bold text-slate-900">
                Mốc thoại ({items.length} câu)
              </h2>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Bấm câu bất kỳ để tua video.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowVi((prev) => !prev)}
              className={`px-2 py-1 text-[11px] font-semibold rounded-lg border transition-colors shrink-0 whitespace-nowrap ${
                showVi
                  ? 'bg-sky-50 text-[#1769AA] border-sky-200'
                  : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
              }`}
            >
              {showVi ? 'Ẩn Việt' : 'Hiện Việt'}
            </button>
          </div>

          <div
            ref={listContainerRef}
            className="relative max-h-[380px] lg:max-h-[540px] overflow-y-auto divide-y divide-slate-100"
          >
            {items.map((item, idx) => {
              const isActive = activeItem?.id === item.id;
              const spKey = (item.speaker || '').trim().toLowerCase();
              const badgeCls = SPEAKER_BADGE_CLASSES[spKey] || DEFAULT_BADGE_CLASS;
              return (
                <button
                  key={item.id}
                  ref={isActive ? activeRowRef : null}
                  type="button"
                  onClick={() => handleSeekToItem(item)}
                  className={`w-full text-left px-4 sm:px-5 py-3 transition-colors flex items-start gap-3 ${
                    isActive
                      ? 'bg-[#e4f5ff]/70 border-l-4 border-l-[#1769AA]'
                      : 'hover:bg-slate-50 border-l-4 border-l-transparent'
                  }`}
                >
                  <div className="shrink-0 pt-0.5 flex flex-col items-center gap-1 min-w-[46px]">
                    <span className="text-[11px] font-mono font-bold text-slate-400 tabular-nums">
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    {typeof item.startSec === 'number' && (
                      <span className="text-[10px] font-mono text-slate-500 tabular-nums">
                        {formatSecLabel(item.startSec)}
                      </span>
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    {item.speaker && (
                      <span
                        className={`inline-block mb-1 px-1.5 py-0.5 rounded text-[10px] font-bold border ${badgeCls}`}
                      >
                        {item.speaker}
                      </span>
                    )}
                    <p
                      className={`text-sm leading-snug ${
                        isActive ? 'font-bold text-slate-900' : 'font-medium text-slate-800'
                      }`}
                    >
                      {item.en}
                    </p>
                    {showVi && item.vi && (
                      <p className="mt-1 text-xs text-slate-500 leading-snug">{item.vi}</p>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </aside>
      )}
      <CastShowcasePanel open={showCast} onClose={() => setShowCast(false)} />
    </div>
  );
}
