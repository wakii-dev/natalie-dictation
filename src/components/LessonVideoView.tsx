import { ReactNode, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Download,
  Eye,
  Film,
  Pause,
  PenLine,
  Play,
  RotateCcw,
  RotateCw,
  Search,
  Star,
  Users,
  VolumeX,
  X,
} from 'lucide-react';
import type { AccentCode, VocabItem } from '../data/flyersDecks';
import { SITCOM_ENABLED } from '../data/sitcomEpisodes';
import { formatSecLabel } from '../utils/passageParser';
import {
  type LoopMode,
  type ShadowPauseSec,
  type SubtitleMode,
  loadVideoStudyPrefs,
  saveVideoStudyPrefs,
  toggleStarredId,
} from '../utils/videoStudyStorage';
import { CastShowcasePanel } from './CastShowcasePanel';
import {
  ClickableSentence,
  LoopControlButton,
  RoleplaySelector,
  ShadowingControl,
  ShortcutHintsBar,
  SubtitleModeBar,
  TheaterToggleButton,
  VIDEO_SPEED_OPTIONS,
  isTypingTarget,
} from './VideoStudyControls';

interface LessonVideoViewProps {
  deckId: string;
  deckTitle: string;
  deckSubtitle?: string;
  accent?: AccentCode;
  videoUrl: string;
  videoPoster?: string;
  items: VocabItem[];
  belowVideoSlot?: ReactNode;
  onProgress?: (watchedCount: number, completed: boolean) => void;
  onPracticeLine?: (index: number) => void;
  onStarredIdsChange?: (starredIds: string[]) => void;
}

const SPEAKER_TEXT_CLASSES: Record<string, string> = {
  daniel: 'text-sky-700',
  grace: 'text-rose-700',
  finn: 'text-emerald-700',
};

function getLineBounds(items: VocabItem[], index: number, videoDuration: number): { start: number; end: number } | null {
  const item = items[index];
  if (!item || typeof item.startSec !== 'number') return null;
  const start = Math.max(0, item.startSec);
  const nextStart = index < items.length - 1 ? items[index + 1].startSec : undefined;
  let end: number;
  if (typeof item.endSec === 'number' && item.endSec > start) {
    end = item.endSec;
  } else if (typeof nextStart === 'number' && nextStart > start) {
    end = nextStart - 0.05;
  } else if (videoDuration > start) {
    end = videoDuration;
  } else {
    end = start + 4;
  }
  return { start, end };
}

export function LessonVideoView({
  deckId,
  deckTitle,
  deckSubtitle,
  accent = 'en-GB',
  videoUrl,
  videoPoster,
  items,
  belowVideoSlot,
  onProgress,
  onPracticeLine,
  onStarredIdsChange,
}: LessonVideoViewProps) {
  const initialPrefs = useMemo(() => loadVideoStudyPrefs(deckId), [deckId]);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const listContainerRef = useRef<HTMLDivElement | null>(null);
  const activeRowRef = useRef<HTMLDivElement | null>(null);
  const watchedIndicesRef = useRef<Set<number>>(new Set());
  const baseMutedRef = useRef<boolean>(false);
  const roleplayAutoMutedRef = useRef<boolean>(false);
  const singleLoopPendingRef = useRef<boolean>(false);
  const lastHandledEndIdxRef = useRef<number>(-1);
  const shadowTimerRef = useRef<number | null>(null);

  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [playbackRate, setPlaybackRate] = useState<number>(initialPrefs.playbackRate);
  const [subtitleMode, setSubtitleMode] = useState<SubtitleMode>(initialPrefs.subtitleMode);
  const [loopMode, setLoopMode] = useState<LoopMode>('off');
  const [shadowPauseSec, setShadowPauseSec] = useState<ShadowPauseSec>(initialPrefs.shadowPauseSec);
  const [starredIds, setStarredIds] = useState<string[]>(initialPrefs.starredIds);
  const [roleplaySpeaker, setRoleplaySpeaker] = useState<string | null>(null);
  const [revealRoleplayLine, setRevealRoleplayLine] = useState<boolean>(false);
  const [theaterMode, setTheaterMode] = useState<boolean>(false);
  const [showCast, setShowCast] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [speakerFilter, setSpeakerFilter] = useState<string>('all');
  const [onlyStarred, setOnlyStarred] = useState<boolean>(false);
  const [hoveredMarkerIdx, setHoveredMarkerIdx] = useState<number | null>(null);
  const [shadowCountdown, setShadowCountdown] = useState<number | null>(null);
  const [shadowHolding, setShadowHolding] = useState<boolean>(false);

  // Sync prefs when switching deck
  useEffect(() => {
    const p = loadVideoStudyPrefs(deckId);
    setPlaybackRate(p.playbackRate);
    setSubtitleMode(p.subtitleMode);
    setShadowPauseSec(p.shadowPauseSec);
    setStarredIds(p.starredIds);
    setLoopMode('off');
    setRoleplaySpeaker(null);
    setSpeakerFilter('all');
    setOnlyStarred(false);
    setSearchQuery('');
    setShadowCountdown(null);
    setShadowHolding(false);
    watchedIndicesRef.current = new Set();
    lastHandledEndIdxRef.current = -1;
  }, [deckId]);

  // Persist user video study prefs
  useEffect(() => {
    saveVideoStudyPrefs(deckId, {
      subtitleMode,
      playbackRate,
      shadowPauseSec,
      starredIds,
      lastTimeSec: currentTime > 1 ? Math.round(currentTime * 10) / 10 : undefined,
    });
  }, [deckId, subtitleMode, playbackRate, shadowPauseSec, starredIds, Math.floor(currentTime / 5)]);

  const clearShadowTimers = useCallback(() => {
    if (shadowTimerRef.current !== null) {
      window.clearInterval(shadowTimerRef.current);
      shadowTimerRef.current = null;
    }
    setShadowCountdown(null);
    setShadowHolding(false);
  }, []);

  useEffect(() => {
    return () => {
      if (shadowTimerRef.current !== null) {
        window.clearInterval(shadowTimerRef.current);
      }
    };
  }, []);

  const hasTimestamps = useMemo(
    () => items.some((it) => typeof it.startSec === 'number'),
    [items]
  );

  const uniqueSpeakers = useMemo(() => {
    const list: string[] = [];
    for (const it of items) {
      const sp = it.speaker?.trim();
      if (sp && !list.some((x) => x.toLowerCase() === sp.toLowerCase())) {
        list.push(sp);
      }
    }
    return list;
  }, [items]);

  const activeIndex = useMemo(() => {
    if (items.length === 0 || !hasTimestamps) return -1;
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
  }, [items, currentTime, hasTimestamps]);

  const activeItem = activeIndex >= 0 ? items[activeIndex] : null;
  const isRoleplayTurn = Boolean(
    roleplaySpeaker &&
      activeItem?.speaker &&
      activeItem.speaker.trim().toLowerCase() === roleplaySpeaker.trim().toLowerCase()
  );

  // Reset peek state whenever switching active line
  useEffect(() => {
    setRevealRoleplayLine(false);
  }, [activeItem?.id, roleplaySpeaker]);

  // Apply playbackRate to <video>
  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.playbackRate = playbackRate;
    }
  }, [playbackRate]);

  // Auto-mute video during the roleplay character's turn
  useEffect(() => {
    const el = videoRef.current;
    if (!el) return;
    if (isRoleplayTurn) {
      if (!roleplayAutoMutedRef.current) {
        baseMutedRef.current = el.muted;
        roleplayAutoMutedRef.current = true;
      }
      el.muted = true;
    } else if (roleplayAutoMutedRef.current) {
      roleplayAutoMutedRef.current = false;
      el.muted = baseMutedRef.current;
    }
  }, [isRoleplayTurn]);

  // Track watched progress
  useEffect(() => {
    if (activeIndex >= 0 && !watchedIndicesRef.current.has(activeIndex)) {
      watchedIndicesRef.current.add(activeIndex);
      onProgress?.(
        watchedIndicesRef.current.size,
        items.length > 0 && watchedIndicesRef.current.size >= items.length
      );
    }
  }, [activeIndex, items.length, onProgress]);

  // Smoothly auto-scroll transcript list to active sentence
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

  const seekToTime = useCallback(
    (sec: number, autoPlay = false) => {
      const el = videoRef.current;
      if (!el) return;
      clearShadowTimers();
      const clamped = Math.max(0, duration > 0 ? Math.min(duration, sec) : sec);
      el.currentTime = clamped;
      setCurrentTime(clamped);
      lastHandledEndIdxRef.current = -1;
      if (autoPlay) {
        void el.play().catch(() => {});
      }
    },
    [clearShadowTimers, duration]
  );

  const handleSeekToIndex = useCallback(
    (idx: number, autoPlay = true) => {
      const safeIdx = Math.min(Math.max(0, idx), Math.max(0, items.length - 1));
      const item = items[safeIdx];
      if (!item) return;
      singleLoopPendingRef.current = loopMode === 'single';
      const target = typeof item.startSec === 'number' ? Math.max(0, item.startSec) : 0;
      seekToTime(target, autoPlay);
    },
    [items, loopMode, seekToTime]
  );

  const handleTogglePlay = useCallback(() => {
    const el = videoRef.current;
    if (!el) return;
    if (shadowHolding || shadowCountdown !== null) {
      clearShadowTimers();
      if (activeIndex >= 0 && activeIndex + 1 < items.length) {
        handleSeekToIndex(activeIndex + 1, true);
      } else {
        void el.play().catch(() => {});
      }
      return;
    }
    if (el.paused || el.ended) {
      void el.play().catch(() => {});
    } else {
      el.pause();
    }
  }, [activeIndex, clearShadowTimers, handleSeekToIndex, items.length, shadowCountdown, shadowHolding]);

  const handleReplayLine = useCallback(() => {
    if (activeIndex >= 0) {
      handleSeekToIndex(activeIndex, true);
    } else {
      seekToTime(0, true);
    }
  }, [activeIndex, handleSeekToIndex, seekToTime]);

  const handleCycleLoop = useCallback(() => {
    setLoopMode((prev) => {
      const next: LoopMode = prev === 'off' ? 'single' : prev === 'single' ? 'infinite' : 'off';
      singleLoopPendingRef.current = next === 'single';
      return next;
    });
  }, []);

  const handleToggleStar = useCallback(
    (id: string) => {
      const next = toggleStarredId(starredIds, id);
      setStarredIds(next);
      onStarredIdsChange?.(next);
    },
    [onStarredIdsChange, starredIds]
  );

  const handleContinueAfterShadow = useCallback(() => {
    clearShadowTimers();
    const el = videoRef.current;
    if (!el) return;
    if (activeIndex >= 0 && activeIndex + 1 < items.length) {
      handleSeekToIndex(activeIndex + 1, true);
    } else {
      void el.play().catch(() => {});
    }
  }, [activeIndex, clearShadowTimers, handleSeekToIndex, items.length]);

  const handleTimeUpdate = useCallback(() => {
    const el = videoRef.current;
    if (!el) return;
    const t = el.currentTime || 0;
    setCurrentTime(t);

    if (el.paused || !hasTimestamps || items.length === 0) return;

    // Determine which sentence we're in using strict end bounds for looping & shadowing
    let curIdx = -1;
    for (let i = 0; i < items.length; i += 1) {
      const bounds = getLineBounds(items, i, duration);
      if (!bounds) continue;
      if (t >= bounds.start - 0.05) {
        curIdx = i;
      }
    }
    if (curIdx < 0) return;
    const bounds = getLineBounds(items, curIdx, duration);
    if (!bounds) return;

    const reachedEnd = t >= bounds.end - 0.06;
    if (!reachedEnd) {
      if (lastHandledEndIdxRef.current === curIdx && t < bounds.start + 0.4) {
        lastHandledEndIdxRef.current = -1;
      }
      return;
    }

    if (loopMode === 'infinite') {
      el.currentTime = bounds.start;
      setCurrentTime(bounds.start);
      return;
    }

    if (loopMode === 'single' && singleLoopPendingRef.current && lastHandledEndIdxRef.current !== curIdx) {
      singleLoopPendingRef.current = false;
      lastHandledEndIdxRef.current = curIdx;
      el.currentTime = bounds.start;
      setCurrentTime(bounds.start);
      return;
    }

    if (shadowPauseSec !== 0 && lastHandledEndIdxRef.current !== curIdx) {
      lastHandledEndIdxRef.current = curIdx;
      el.pause();
      if (shadowPauseSec === -1) {
        setShadowHolding(true);
        setShadowCountdown(null);
      } else {
        setShadowHolding(false);
        setShadowCountdown(shadowPauseSec);
        let remaining = shadowPauseSec;
        if (shadowTimerRef.current !== null) {
          window.clearInterval(shadowTimerRef.current);
        }
        shadowTimerRef.current = window.setInterval(() => {
          remaining -= 1;
          if (remaining <= 0) {
            clearShadowTimers();
            const nextIdx = curIdx + 1;
            if (nextIdx < items.length) {
              const nextStart = items[nextIdx].startSec ?? t + 0.1;
              el.currentTime = Math.max(0, nextStart);
              setCurrentTime(Math.max(0, nextStart));
              singleLoopPendingRef.current = loopMode === 'single';
              void el.play().catch(() => {});
            }
          } else {
            setShadowCountdown(remaining);
          }
        }, 1000);
      }
    }
  }, [clearShadowTimers, duration, hasTimestamps, items, loopMode, shadowPauseSec]);

  const handleLoadedMetadata = useCallback(() => {
    if (!videoRef.current) return;
    const d = videoRef.current.duration;
    if (Number.isFinite(d) && d > 0) setDuration(d);
    videoRef.current.playbackRate = playbackRate;
  }, [playbackRate]);

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (isTypingTarget(e.target) || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.code === 'Space') {
        e.preventDefault();
        handleTogglePlay();
      } else if (e.code === 'ArrowLeft') {
        e.preventDefault();
        if (hasTimestamps && activeIndex > 0) {
          handleSeekToIndex(activeIndex - 1, isPlaying);
        } else {
          seekToTime(currentTime - 5, false);
        }
      } else if (e.code === 'ArrowRight') {
        e.preventDefault();
        if (hasTimestamps && activeIndex >= 0 && activeIndex < items.length - 1) {
          handleSeekToIndex(activeIndex + 1, isPlaying);
        } else {
          seekToTime(currentTime + 5, false);
        }
      } else if (e.code === 'KeyR') {
        e.preventDefault();
        handleReplayLine();
      } else if (e.code === 'KeyL') {
        e.preventDefault();
        handleCycleLoop();
      } else if (e.code === 'KeyE') {
        e.preventDefault();
        setSubtitleMode((m) =>
          m === 'both' ? 'vi' : m === 'vi' ? 'both' : m === 'en' ? 'blind' : 'en'
        );
      } else if (e.code === 'KeyV') {
        e.preventDefault();
        setSubtitleMode((m) =>
          m === 'both' ? 'en' : m === 'en' ? 'both' : m === 'vi' ? 'blind' : 'vi'
        );
      } else if (e.code === 'KeyT') {
        e.preventDefault();
        setTheaterMode((t) => !t);
      } else if (e.code === 'KeyM' && activeItem) {
        e.preventDefault();
        handleToggleStar(activeItem.id);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    activeIndex,
    activeItem,
    currentTime,
    handleCycleLoop,
    handleReplayLine,
    handleSeekToIndex,
    handleTogglePlay,
    handleToggleStar,
    hasTimestamps,
    isPlaying,
    items.length,
    seekToTime,
  ]);

  // Filtered transcript items (preserving original index for seek/practice)
  const filteredEntries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return items
      .map((item, idx) => ({ item, idx }))
      .filter(({ item }) => {
        if (onlyStarred && !starredIds.includes(item.id)) return false;
        if (
          speakerFilter !== 'all' &&
          (item.speaker || '').trim().toLowerCase() !== speakerFilter.toLowerCase()
        ) {
          return false;
        }
        if (q) {
          const hay = `${item.en} ${item.vi} ${item.speaker || ''}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });
  }, [items, onlyStarred, searchQuery, speakerFilter, starredIds]);

  const showEnSub = subtitleMode === 'both' || subtitleMode === 'en';
  const showViSub = subtitleMode === 'both' || subtitleMode === 'vi';
  const shouldBlurRoleplay = isRoleplayTurn && !revealRoleplayLine;
  const starredSet = useMemo(() => new Set(starredIds), [starredIds]);
  const hoveredItem = hoveredMarkerIdx !== null ? items[hoveredMarkerIdx] : null;
  const progressPct = duration > 0 ? Math.min(100, Math.max(0, (currentTime / duration) * 100)) : 0;
  const showSidebar = hasTimestamps && items.length > 0 && !theaterMode;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-6 items-start">
      <div className={`${showSidebar ? 'lg:col-span-8' : 'lg:col-span-12'} min-w-0 space-y-4 sm:space-y-5`}>
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          {/* Header Row — clean unboxed metadata */}
          <div className="px-4 sm:px-5 py-3.5 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2.5">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500">
                <span className="inline-flex items-center gap-1 font-semibold text-[#1769AA]">
                  <Film className="w-3.5 h-3.5" />
                  Video bài học
                </span>
                {duration > 0 && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">
                      {formatSecLabel(currentTime)} / {formatSecLabel(duration)}
                    </span>
                  </>
                )}
                {activeIndex >= 0 && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">
                      Câu {activeIndex + 1}/{items.length}
                    </span>
                  </>
                )}
              </div>
              <h1 className="mt-1 text-base sm:text-lg font-bold text-slate-900 truncate">
                {deckTitle}
              </h1>
              {deckSubtitle && (
                <p className="text-xs text-slate-500 mt-0.5 truncate">{deckSubtitle}</p>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {SITCOM_ENABLED && uniqueSpeakers.length > 0 && (
                <button
                  type="button"
                  onClick={() => setShowCast(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#1769AA] bg-sky-50 hover:bg-sky-100 border border-sky-200 rounded-lg transition-colors whitespace-nowrap shrink-0"
                >
                  <Users className="w-3.5 h-3.5" />
                  Dàn diễn viên
                </button>
              )}
              <TheaterToggleButton
                active={theaterMode}
                onToggle={() => setTheaterMode((t) => !t)}
              />
              <a
                href={videoUrl}
                download
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                <Download className="w-3.5 h-3.5" />
                Tải MP4
              </a>
            </div>
          </div>

          {/* Video Viewport with Floating Interactive Subtitle Scrim */}
          <div className="relative bg-slate-950 overflow-hidden">
            <video
              ref={videoRef}
              src={videoUrl.includes('?') ? videoUrl : `${videoUrl}?v=5`}
              poster={videoPoster ? (videoPoster.includes('?') ? videoPoster : `${videoPoster}?v=5`) : undefined}
              controls
              playsInline
              preload="metadata"
              onPlay={() => {
                setIsPlaying(true);
                clearShadowTimers();
              }}
              onPause={() => setIsPlaying(false)}
              onVolumeChange={(e) => {
                if (!roleplayAutoMutedRef.current) {
                  baseMutedRef.current = e.currentTarget.muted;
                }
              }}
              onEnded={() => {
                setIsPlaying(false);
                clearShadowTimers();
                onProgress?.(items.length, true);
              }}
              onTimeUpdate={handleTimeUpdate}
              onLoadedMetadata={handleLoadedMetadata}
              className="w-full aspect-video block bg-slate-950"
            />

            {/* Roleplay Mute Notice */}
            {isRoleplayTurn && (
              <div className="pointer-events-none absolute top-3 left-3 z-20 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-violet-950/85 text-violet-100 border border-violet-400/40 text-xs font-semibold backdrop-blur-xs">
                <VolumeX className="w-3.5 h-3.5 shrink-0" />
                <span>Lượt của {roleplaySpeaker} — Đã tắt tiếng để em đọc</span>
              </div>
            )}

            {/* Shadowing Auto-Pause Overlay */}
            {(shadowCountdown !== null || shadowHolding) && (
              <div className="absolute top-3 right-3 z-20 flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-950/90 border border-emerald-400/50 text-white shadow-md backdrop-blur-xs">
                <div className="text-xs font-semibold">
                  {shadowHolding ? (
                    <span>Đọc to câu vừa nghe rồi bấm tiếp</span>
                  ) : (
                    <span>
                      Shadowing: tự phát tiếp sau{' '}
                      <span className="font-mono font-bold text-emerald-300 tabular-nums">
                        {shadowCountdown}s
                      </span>
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={handleContinueAfterShadow}
                  className="px-2.5 py-1 rounded-md bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-[11px] font-bold transition-colors whitespace-nowrap"
                >
                  Tiếp tục
                </button>
              </div>
            )}

            {/* Floating Bilingual Subtitle Overlay (above native controls) */}
            {activeItem && subtitleMode !== 'blind' && (
              <div className="pointer-events-none absolute inset-x-0 bottom-11 sm:bottom-12 z-10 px-3 sm:px-6 pt-8 pb-2 bg-gradient-to-t from-black/80 via-black/45 to-transparent flex flex-col items-center text-center">
                <div className="pointer-events-auto max-w-3xl space-y-1">
                  {activeItem.speaker && (
                    <p className="text-[11px] font-semibold tracking-wide text-amber-300 drop-shadow-xs">
                      {activeItem.speaker}
                      {starredSet.has(activeItem.id) ? ' · Đã lưu' : ''}
                    </p>
                  )}

                  {showEnSub && (
                    <div
                      onClick={() => {
                        if (shouldBlurRoleplay) setRevealRoleplayLine(true);
                      }}
                      className={
                        shouldBlurRoleplay
                          ? 'cursor-pointer select-none px-2 py-0.5 rounded bg-black/30'
                          : ''
                      }
                    >
                      <p
                        className={`text-sm sm:text-lg font-bold text-white leading-snug drop-shadow-sm transition-[filter] duration-150 ${
                          shouldBlurRoleplay ? 'blur-sm opacity-75' : ''
                        }`}
                      >
                        {shouldBlurRoleplay ? (
                          activeItem.en
                        ) : (
                          <ClickableSentence
                            text={activeItem.en}
                            accent={accent}
                            wordClassName="hover:bg-amber-300/35 hover:text-amber-100"
                            activeWordClassName="bg-amber-300 text-slate-950"
                          />
                        )}
                      </p>
                      {shouldBlurRoleplay && (
                        <span className="inline-flex items-center gap-1 mt-0.5 text-[10px] font-semibold text-violet-200">
                          <Eye className="w-3 h-3" />
                          Chạm để xem gợi ý
                        </span>
                      )}
                    </div>
                  )}

                  {showViSub && activeItem.vi && (
                    <p
                      className={`text-xs sm:text-sm font-medium text-amber-200 leading-snug drop-shadow-xs ${
                        shouldBlurRoleplay && !showEnSub ? 'blur-sm opacity-75 cursor-pointer' : ''
                      }`}
                      onClick={() => {
                        if (shouldBlurRoleplay) setRevealRoleplayLine(true);
                      }}
                    >
                      {activeItem.vi}
                    </p>
                  )}
                </div>
              </div>
            )}

            {/* Blind Mode Subtle Hint */}
            {activeItem && subtitleMode === 'blind' && (
              <div className="pointer-events-none absolute inset-x-0 bottom-12 z-10 flex justify-center">
                <span className="px-2.5 py-1 rounded-md bg-black/65 text-slate-200 text-[11px] font-medium backdrop-blur-xs">
                  Chế độ nghe mù — Bấm E hoặc V để mở phụ đề
                </span>
              </div>
            )}
          </div>

          {/* Interactive Chapter / Sentence-Marker Timeline */}
          {hasTimestamps && duration > 0 && (
            <div className="relative px-4 sm:px-5 pt-3 pb-1 bg-slate-50/70 border-t border-slate-100">
              <div className="flex items-center justify-between text-[11px] text-slate-500 mb-1.5">
                <span className="font-medium">
                  Mốc câu trên video
                  {starredIds.length > 0 && (
                    <span className="ml-1.5 text-amber-700 font-semibold">
                      · {starredIds.length} câu sao
                    </span>
                  )}
                </span>
                <span className="font-mono tabular-nums truncate max-w-[60%] text-right">
                  {hoveredItem
                    ? `Câu ${(hoveredMarkerIdx ?? 0) + 1} · ${formatSecLabel(hoveredItem.startSec ?? 0)}`
                    : activeItem
                    ? `Đang xem câu ${activeIndex + 1}/${items.length}`
                    : `${formatSecLabel(currentTime)}`}
                </span>
              </div>

              <div
                className="relative h-6 flex items-center cursor-pointer select-none group"
                onClick={(e) => {
                  const rect = e.currentTarget.getBoundingClientRect();
                  if (rect.width <= 0) return;
                  const ratio = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
                  seekToTime(ratio * duration, false);
                }}
              >
                <div className="w-full h-2 bg-slate-200 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-[#1769AA] rounded-full transition-[width] duration-100"
                    style={{ width: `${progressPct}%` }}
                  />
                </div>

                {items.map((it, idx) => {
                  if (typeof it.startSec !== 'number') return null;
                  const pct = Math.min(100, Math.max(0, (it.startSec / duration) * 100));
                  const isStar = starredSet.has(it.id);
                  const isAct = idx === activeIndex;
                  return (
                    <button
                      key={`mk-${it.id}`}
                      type="button"
                      aria-label={`Tua tới câu ${idx + 1}`}
                      onMouseEnter={() => setHoveredMarkerIdx(idx)}
                      onMouseLeave={() => setHoveredMarkerIdx(null)}
                      onFocus={() => setHoveredMarkerIdx(idx)}
                      onBlur={() => setHoveredMarkerIdx(null)}
                      onClick={(e) => {
                        e.stopPropagation();
                        handleSeekToIndex(idx, true);
                      }}
                      style={{ left: `${pct}%` }}
                      className={`absolute -translate-x-1/2 rounded-full transition-transform hover:scale-125 focus-visible:scale-125 ${
                        isStar
                          ? 'w-2.5 h-3.5 bg-amber-500 border border-white shadow-xs z-20'
                          : isAct
                          ? 'w-1.5 h-4 bg-[#0B4A7E] z-10'
                          : 'w-1 h-2.5 bg-slate-400/80 hover:bg-[#1769AA]'
                      }`}
                    />
                  );
                })}
              </div>
            </div>
          )}

          {/* Streamlined Language-Learning Toolbar */}
          <div className="px-4 sm:px-5 py-3 bg-slate-50 border-t border-slate-100 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => handleSeekToIndex(Math.max(0, activeIndex - 1), isPlaying)}
                  disabled={!hasTimestamps || activeIndex <= 0}
                  title="Câu trước (←)"
                  aria-label="Câu trước"
                  className="p-1.5 rounded-lg bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 disabled:opacity-40 transition-colors"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={handleTogglePlay}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#1769AA] hover:bg-[#12558B] rounded-lg transition-colors whitespace-nowrap"
                >
                  {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                  {isPlaying ? 'Tạm dừng' : 'Phát'}
                </button>
                <button
                  type="button"
                  onClick={() => handleSeekToIndex(Math.min(items.length - 1, activeIndex + 1), isPlaying)}
                  disabled={!hasTimestamps || activeIndex >= items.length - 1}
                  title="Câu tiếp theo (→)"
                  aria-label="Câu tiếp theo"
                  className="p-1.5 rounded-lg bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 disabled:opacity-40 transition-colors"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={() => seekToTime(currentTime - 5, false)}
                  title="Lùi 5 giây"
                  className="inline-flex items-center gap-1 px-2 py-1.5 text-xs font-mono font-medium text-slate-700 bg-white hover:bg-slate-100 border border-slate-200 rounded-lg transition-colors"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  5s
                </button>
                <button
                  type="button"
                  onClick={() => seekToTime(currentTime + 5, false)}
                  title="Tua tới 5 giây"
                  className="inline-flex items-center gap-1 px-2 py-1.5 text-xs font-mono font-medium text-slate-700 bg-white hover:bg-slate-100 border border-slate-200 rounded-lg transition-colors"
                >
                  5s
                  <RotateCw className="w-3.5 h-3.5" />
                </button>

                {hasTimestamps && (
                  <button
                    type="button"
                    onClick={handleReplayLine}
                    title="Nghe lại câu hiện tại (Phím R)"
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-100 border border-slate-200 rounded-lg transition-colors whitespace-nowrap"
                  >
                    <RotateCcw className="w-3.5 h-3.5 text-[#1769AA]" />
                    Nghe lại câu
                  </button>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <div className="inline-flex items-center bg-white border border-slate-200 rounded-lg p-0.5">
                  {VIDEO_SPEED_OPTIONS.map((rate) => {
                    const active = playbackRate === rate;
                    return (
                      <button
                        key={rate}
                        type="button"
                        onClick={() => setPlaybackRate(rate)}
                        className={`px-2 py-1 text-[11px] font-mono font-semibold rounded-md transition-colors tabular-nums ${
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

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200/70">
              <div className="flex flex-wrap items-center gap-2">
                <SubtitleModeBar mode={subtitleMode} onChange={setSubtitleMode} />
                {hasTimestamps && (
                  <>
                    <LoopControlButton loopMode={loopMode} onCycle={handleCycleLoop} />
                    <ShadowingControl value={shadowPauseSec} onChange={(v) => {
                      clearShadowTimers();
                      setShadowPauseSec(v);
                    }} />
                  </>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <RoleplaySelector
                  speakers={uniqueSpeakers}
                  selectedSpeaker={roleplaySpeaker}
                  onChange={setRoleplaySpeaker}
                />
                {activeItem && onPracticeLine && (
                  <button
                    type="button"
                    onClick={() => onPracticeLine(activeIndex)}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-white bg-slate-800 hover:bg-slate-900 transition-colors whitespace-nowrap"
                  >
                    <PenLine className="w-3.5 h-3.5" />
                    Chép câu này
                  </button>
                )}
              </div>
            </div>

            <ShortcutHintsBar includeRoleplay />
          </div>
        </div>

        {/* Theater Mode Compact Inline Transcript Drawer */}
        {theaterMode && hasTimestamps && items.length > 0 && (
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-slate-900">
                Mốc thoại nhanh ({filteredEntries.length}/{items.length} câu)
              </h2>
              <button
                type="button"
                onClick={() => setTheaterMode(false)}
                className="text-xs font-semibold text-[#1769AA] hover:underline"
              >
                Hiện cột bên phải
              </button>
            </div>
            <div className="max-h-64 overflow-y-auto grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:gap-px md:bg-slate-100">
              {filteredEntries.map(({ item, idx }) => {
                const isActive = activeItem?.id === item.id;
                const isStar = starredSet.has(item.id);
                return (
                  <div
                    key={item.id}
                    onClick={() => handleSeekToIndex(idx, true)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        handleSeekToIndex(idx, true);
                      }
                    }}
                    className={`px-4 py-2.5 bg-white cursor-pointer transition-colors ${
                      isActive ? 'bg-[#e4f5ff]' : 'hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500 font-mono tabular-nums">
                      <span>
                        {String(idx + 1).padStart(2, '0')} · {formatSecLabel(item.startSec ?? 0)}
                        {item.speaker ? ` · ${item.speaker}` : ''}
                      </span>
                      <button
                        type="button"
                        aria-label={isStar ? 'Bỏ đánh dấu sao' : 'Đánh dấu sao'}
                        onClick={(e) => {
                          e.stopPropagation();
                          handleToggleStar(item.id);
                        }}
                        className="p-0.5 text-slate-400 hover:text-amber-500"
                      >
                        <Star className={`w-3.5 h-3.5 ${isStar ? 'fill-amber-400 text-amber-500' : ''}`} />
                      </button>
                    </div>
                    <p className={`mt-0.5 text-xs leading-snug ${isActive ? 'font-bold text-slate-900' : 'text-slate-700'}`}>
                      {item.en}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {belowVideoSlot && <div className="min-w-0">{belowVideoSlot}</div>}
      </div>

      {/* Interactive Transcript Sidebar */}
      {showSidebar && (
        <aside className="lg:col-span-4 min-w-0 bg-white border border-slate-200 rounded-xl overflow-hidden lg:sticky lg:top-4 flex flex-col">
          <div className="px-4 py-3 border-b border-slate-100 space-y-2.5 shrink-0">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <h2 className="text-sm font-bold text-slate-900">
                  Mốc thoại ({filteredEntries.length}/{items.length})
                </h2>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Bấm dòng để tua · Bấm từ để nghe phát âm.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOnlyStarred((v) => !v)}
                aria-pressed={onlyStarred}
                className={`inline-flex items-center gap-1 px-2 py-1 text-[11px] font-semibold rounded-lg border transition-colors shrink-0 whitespace-nowrap ${
                  onlyStarred
                    ? 'bg-amber-50 text-amber-800 border-amber-300'
                    : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                }`}
              >
                <Star className={`w-3 h-3 ${onlyStarred ? 'fill-amber-400 text-amber-500' : ''}`} />
                <span className="tabular-nums">{starredIds.length}</span>
              </button>
            </div>

            {/* Keyword Search */}
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Tìm từ hoặc câu thoại..."
                aria-label="Tìm trong lời thoại"
                className="w-full pl-8 pr-7 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg outline-none focus:bg-white focus:border-[#1769AA] transition-colors"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Xóa từ khóa tìm kiếm"
                  className="p-0.5 text-slate-400 hover:text-slate-700 absolute right-2 top-1/2 -translate-y-1/2"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Speaker Filter Buttons */}
            {uniqueSpeakers.length > 1 && (
              <div className="flex flex-wrap items-center gap-1">
                <button
                  type="button"
                  onClick={() => setSpeakerFilter('all')}
                  className={`px-2 py-1 rounded-md text-[11px] font-semibold transition-colors ${
                    speakerFilter === 'all'
                      ? 'bg-slate-900 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  Tất cả
                </button>
                {uniqueSpeakers.map((sp) => {
                  const active = speakerFilter.toLowerCase() === sp.toLowerCase();
                  return (
                    <button
                      key={sp}
                      type="button"
                      onClick={() => setSpeakerFilter(active ? 'all' : sp)}
                      className={`px-2 py-1 rounded-md text-[11px] font-semibold transition-colors ${
                        active
                          ? 'bg-[#1769AA] text-white'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      {sp}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div
            ref={listContainerRef}
            className="relative max-h-[420px] lg:max-h-[560px] overflow-y-auto p-2 space-y-1.5"
          >
            {filteredEntries.length === 0 ? (
              <div className="py-10 px-4 text-center space-y-2">
                <p className="text-xs font-medium text-slate-600">
                  Không có câu thoại nào khớp bộ lọc hiện tại.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setSpeakerFilter('all');
                    setOnlyStarred(false);
                  }}
                  className="px-3 py-1.5 text-xs font-semibold text-[#1769AA] bg-sky-50 hover:bg-sky-100 rounded-lg transition-colors"
                >
                  Xóa bộ lọc
                </button>
              </div>
            ) : (
              filteredEntries.map(({ item, idx }) => {
                const isActive = activeItem?.id === item.id;
                const isStar = starredSet.has(item.id);
                const spKey = (item.speaker || '').trim().toLowerCase();
                const spColor = SPEAKER_TEXT_CLASSES[spKey] || 'text-slate-700';
                const hideEnInList = subtitleMode === 'blind' || subtitleMode === 'vi';
                const hideViInList = subtitleMode === 'blind' || subtitleMode === 'en';
                const isRoleTurnRow = Boolean(
                  roleplaySpeaker &&
                    item.speaker &&
                    item.speaker.trim().toLowerCase() === roleplaySpeaker.toLowerCase()
                );

                return (
                  <div
                    key={item.id}
                    ref={isActive ? activeRowRef : null}
                    onClick={() => handleSeekToIndex(idx, true)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        handleSeekToIndex(idx, true);
                      }
                    }}
                    className={`w-full text-left px-3 py-2.5 rounded-lg border transition-colors cursor-pointer ${
                      isActive
                        ? 'bg-[#e4f5ff] border-[#1769AA]/45'
                        : 'bg-white border-transparent hover:bg-slate-50 hover:border-slate-200'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 text-[11px] font-mono text-slate-500 tabular-nums min-w-0">
                        <span className={isActive ? 'font-bold text-[#1769AA]' : 'font-semibold'}>
                          {String(idx + 1).padStart(2, '0')}
                        </span>
                        {typeof item.startSec === 'number' && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>{formatSecLabel(item.startSec)}</span>
                          </>
                        )}
                        {item.speaker && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className={`font-sans font-semibold truncate ${spColor}`}>
                              {item.speaker}
                            </span>
                          </>
                        )}
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        {onPracticeLine && (
                          <button
                            type="button"
                            title="Chuyển sang Nghe chính tả đúng câu này"
                            aria-label={`Chép chính tả câu ${idx + 1}`}
                            onClick={(e) => {
                              e.stopPropagation();
                              onPracticeLine(idx);
                            }}
                            className="p-1 rounded text-slate-400 hover:text-[#1769AA] hover:bg-white/80 transition-colors"
                          >
                            <PenLine className="w-3.5 h-3.5" />
                          </button>
                        )}
                        <button
                          type="button"
                          title={isStar ? 'Bỏ đánh dấu câu khó' : 'Đánh dấu câu khó (Phím M)'}
                          aria-label={isStar ? `Bỏ lưu câu ${idx + 1}` : `Lưu câu ${idx + 1}`}
                          onClick={(e) => {
                            e.stopPropagation();
                            handleToggleStar(item.id);
                          }}
                          className="p-1 rounded text-slate-400 hover:text-amber-500 hover:bg-white/80 transition-colors"
                        >
                          <Star className={`w-3.5 h-3.5 ${isStar ? 'fill-amber-400 text-amber-500' : ''}`} />
                        </button>
                      </div>
                    </div>

                    {hideEnInList ? (
                      <p className="mt-1 text-xs italic text-slate-400">
                        (Đã ẩn tiếng Anh ở chế độ hiện tại)
                      </p>
                    ) : (
                      <p
                        className={`mt-1 text-[13.5px] leading-snug ${
                          isActive ? 'font-bold text-slate-900' : 'font-medium text-slate-800'
                        } ${isRoleTurnRow && !isActive ? 'opacity-80' : ''}`}
                      >
                        <ClickableSentence
                          text={item.en}
                          accent={accent}
                          wordClassName="hover:bg-sky-200/70 hover:text-[#0B4A7E]"
                          activeWordClassName="bg-amber-300 text-slate-950"
                        />
                      </p>
                    )}

                    {!hideViInList && item.vi && (
                      <p className="mt-1 text-xs text-slate-500 leading-snug">{item.vi}</p>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </aside>
      )}

      {SITCOM_ENABLED && (
        <CastShowcasePanel open={showCast} onClose={() => setShowCast(false)} />
      )}
    </div>
  );
}
