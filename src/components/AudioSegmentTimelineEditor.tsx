import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Link2,
  Loader2,
  Pause,
  Play,
  RotateCcw,
  Scissors,
  Sparkles,
  Unlink2,
  Volume2,
} from 'lucide-react';
import type { VocabItem } from '../data/flyersDecks';
import { stopDictationAudio } from '../utils/audioPlayer';
import { formatSecPrecise, sliceAudioBlobToWavFile } from '../utils/passageParser';

interface AudioSegmentTimelineEditorProps {
  audioUrl: string;
  audioFile: File | null;
  durationSec?: number;
  items: VocabItem[];
  selectedIndex: number;
  canUndoTrim: boolean;
  onSelectIndex: (idx: number) => void;
  onCurrentTimeChange: (sec: number) => void;
  onUpdateItemTiming: (idx: number, startSec: number, endSec: number, linkAdjacent?: boolean) => void;
  onApplyTrim: (result: {
    file: File;
    durationSec: number;
    trimStartSec: number;
    trimEndSec: number;
  }) => void;
  onUndoTrim: () => void;
  onAutoAlignEqual: () => void;
  onAutoAlignSilence: () => Promise<void>;
}

const SPEED_CHOICES = [0.75, 1, 1.25] as const;
const MIN_SEG_LEN = 0.35;

type DragMode =
  | { kind: 'scrub' }
  | { kind: 'seg-start'; idx: number }
  | { kind: 'seg-end'; idx: number }
  | { kind: 'trim-start' }
  | { kind: 'trim-end' };

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

export function AudioSegmentTimelineEditor({
  audioUrl,
  audioFile,
  durationSec: knownDurationSec,
  items,
  selectedIndex,
  canUndoTrim,
  onSelectIndex,
  onCurrentTimeChange,
  onUpdateItemTiming,
  onApplyTrim,
  onUndoTrim,
  onAutoAlignEqual,
  onAutoAlignSilence,
}: AudioSegmentTimelineEditorProps) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const playSliceStopRef = useRef<number | null>(null);
  const dragModeRef = useRef<DragMode | null>(null);

  const [duration, setDuration] = useState<number>(knownDurationSec && knownDurationSec > 0 ? knownDurationSec : 0);
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [playbackRate, setPlaybackRate] = useState<number>(1);
  const [linkAdjacent, setLinkAdjacent] = useState<boolean>(true);
  const [peaks, setPeaks] = useState<number[] | null>(null);
  const [waveformNote, setWaveformNote] = useState<string>('');
  const [trimMode, setTrimMode] = useState<boolean>(false);
  const [trimStart, setTrimStart] = useState<number>(0);
  const [trimEnd, setTrimEnd] = useState<number>(0);
  const [isTrimming, setIsTrimming] = useState<boolean>(false);
  const [isAligning, setIsAligning] = useState<boolean>(false);
  const [statusMsg, setStatusMsg] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string>('');

  // Keep local duration synced when parent updates (e.g. after audio trim)
  useEffect(() => {
    if (knownDurationSec && knownDurationSec > 0) {
      setDuration(knownDurationSec);
      setTrimStart(0);
      setTrimEnd(round2(knownDurationSec));
    }
  }, [knownDurationSec, audioUrl]);

  // Decode waveform peaks from File or same-origin URL
  useEffect(() => {
    let cancelled = false;
    setPeaks(null);
    setWaveformNote('');

    const loadPeaks = async () => {
      try {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtx) return;

        let arrayBuf: ArrayBuffer;
        if (audioFile) {
          arrayBuf = await audioFile.arrayBuffer();
        } else {
          const resp = await fetch(audioUrl);
          if (!resp.ok) throw new Error('fetch failed');
          arrayBuf = await resp.arrayBuffer();
        }

        const ctx = new AudioCtx();
        const decoded = await ctx.decodeAudioData(arrayBuf);
        void ctx.close().catch(() => {});
        if (cancelled) return;

        const ch = decoded.getChannelData(0);
        const bucketCount = 160;
        const step = Math.max(1, Math.floor(ch.length / bucketCount));
        const rawPeaks: number[] = [];
        let maxPeak = 0.001;
        for (let b = 0; b < bucketCount; b += 1) {
          const start = b * step;
          let peak = 0;
          for (let k = 0; k < step && start + k < ch.length; k += 2) {
            const amp = Math.abs(ch[start + k]);
            if (amp > peak) peak = amp;
          }
          rawPeaks.push(peak);
          if (peak > maxPeak) maxPeak = peak;
        }

        const normalized = rawPeaks.map((p) => Math.max(0.08, p / maxPeak));
        setPeaks(normalized);
        if (decoded.duration > 0) {
          setDuration(round2(decoded.duration));
          setTrimStart((prev) => Math.min(prev, Math.max(0, round2(decoded.duration - 0.5))));
          setTrimEnd((prev) =>
            prev > 0 && prev <= decoded.duration + 0.05 ? prev : round2(decoded.duration)
          );
        }
      } catch {
        if (!cancelled) {
          setWaveformNote('Không tải được sóng âm (link ngoài chặn CORS), vẫn kéo thả và cắt mốc thời gian bình thường.');
        }
      }
    };

    void loadPeaks();
    return () => {
      cancelled = true;
    };
  }, [audioFile, audioUrl]);

  // Draw crisp waveform canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const w = canvas.clientWidth || 320;
    const h = canvas.clientHeight || 72;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, w, h);

    const barCount = peaks ? peaks.length : 120;
    const gap = w / barCount;
    const barW = Math.max(1.5, gap * 0.62);
    const midY = h / 2;

    for (let i = 0; i < barCount; i += 1) {
      const ratio = i / barCount;
      const amp = peaks ? peaks[i] : 0.22 + 0.08 * Math.sin(i * 0.7);
      const barH = Math.max(4, amp * (h - 14));
      const x = i * gap;
      const secAtBar = ratio * duration;
      const isBeforeHead = duration > 0 && secAtBar <= currentTime;
      const isOutsideTrim = trimMode && duration > 0 && (secAtBar < trimStart || secAtBar > trimEnd);

      if (isOutsideTrim) {
        ctx.fillStyle = 'rgba(100, 116, 139, 0.26)';
      } else if (isBeforeHead) {
        ctx.fillStyle = '#1769AA';
      } else {
        ctx.fillStyle = 'rgba(26, 58, 92, 0.34)';
      }
      ctx.beginPath();
      ctx.roundRect(x, midY - barH / 2, barW, barH, 2);
      ctx.fill();
    }
  }, [peaks, currentTime, duration, trimMode, trimStart, trimEnd]);

  // Clear slice stop timer on unmount
  useEffect(() => {
    return () => {
      if (playSliceStopRef.current !== null) {
        window.clearTimeout(playSliceStopRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.playbackRate = playbackRate;
    }
  }, [playbackRate]);

  // Smooth playhead animation frame while playing
  useEffect(() => {
    if (!isPlaying) return;
    let rafId = 0;
    const tick = () => {
      const el = audioRef.current;
      if (el && !el.paused) {
        const t = el.currentTime;
        setCurrentTime(t);
        onCurrentTimeChange(t);
        if (playSliceStopRef.current !== null && t >= playSliceStopRef.current) {
          el.pause();
          playSliceStopRef.current = null;
          setIsPlaying(false);
        }
      }
      rafId = window.requestAnimationFrame(tick);
    };
    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [isPlaying, onCurrentTimeChange]);

  const seekTo = useCallback(
    (sec: number) => {
      const clamped = duration > 0 ? Math.max(0, Math.min(duration, sec)) : Math.max(0, sec);
      if (audioRef.current) {
        try {
          audioRef.current.currentTime = clamped;
        } catch {
          // ignore before metadata
        }
      }
      setCurrentTime(clamped);
      onCurrentTimeChange(clamped);
    },
    [duration, onCurrentTimeChange]
  );

  const togglePlay = () => {
    const el = audioRef.current;
    if (!el) return;
    stopDictationAudio();
    playSliceStopRef.current = null;
    if (el.paused) {
      if (trimMode && duration > 0 && (el.currentTime < trimStart || el.currentTime >= trimEnd - 0.1)) {
        el.currentTime = trimStart;
        setCurrentTime(trimStart);
      }
      void el.play().then(() => {
        if (trimMode && duration > 0) {
          playSliceStopRef.current = trimEnd;
        }
        setIsPlaying(true);
      });
    } else {
      el.pause();
      setIsPlaying(false);
    }
  };

  const playRange = (startSec: number, endSec: number) => {
    const el = audioRef.current;
    if (!el) return;
    stopDictationAudio();
    const s = Math.max(0, startSec);
    const e = Math.max(s + MIN_SEG_LEN, duration > 0 ? Math.min(duration, endSec) : endSec);
    try {
      el.currentTime = s;
    } catch {
      // ignore
    }
    setCurrentTime(s);
    onCurrentTimeChange(s);
    playSliceStopRef.current = e;
    void el.play().then(() => setIsPlaying(true));
  };

  const activeItem = items[selectedIndex];
  const pct = (sec: number) => (duration > 0 ? Math.min(100, Math.max(0, (sec / duration) * 100)) : 0);

  const secFromClientX = useCallback(
    (clientX: number) => {
      const rect = trackRef.current?.getBoundingClientRect();
      if (!rect || rect.width <= 0 || duration <= 0) return 0;
      const ratio = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
      return round2(ratio * duration);
    },
    [duration]
  );

  const handleTrackPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (duration <= 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragModeRef.current = { kind: 'scrub' };
    seekTo(secFromClientX(e.clientX));
  };

  const handleHandlePointerDown = (mode: DragMode) => (e: React.PointerEvent<HTMLElement>) => {
    e.stopPropagation();
    trackRef.current?.setPointerCapture(e.pointerId);
    dragModeRef.current = mode;
  };

  const handleTrackPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const mode = dragModeRef.current;
    if (!mode || duration <= 0) return;
    const sec = secFromClientX(e.clientX);

    if (mode.kind === 'scrub') {
      seekTo(sec);
      return;
    }
    if (mode.kind === 'trim-start') {
      const next = Math.max(0, Math.min(sec, trimEnd - 0.5));
      setTrimStart(round2(next));
      return;
    }
    if (mode.kind === 'trim-end') {
      const next = Math.min(duration, Math.max(sec, trimStart + 0.5));
      setTrimEnd(round2(next));
      return;
    }
    const target = items[mode.idx];
    if (!target) return;
    const curStart = target.startSec ?? 0;
    const curEnd = target.endSec ?? Math.min(duration, curStart + 2);
    if (mode.kind === 'seg-start') {
      const nextStart = Math.max(0, Math.min(sec, curEnd - MIN_SEG_LEN));
      onUpdateItemTiming(mode.idx, round2(nextStart), round2(curEnd), linkAdjacent);
      seekTo(nextStart);
    } else if (mode.kind === 'seg-end') {
      const nextEnd = Math.min(duration, Math.max(sec, curStart + MIN_SEG_LEN));
      onUpdateItemTiming(mode.idx, round2(curStart), round2(nextEnd), linkAdjacent);
      seekTo(nextEnd);
    }
  };

  const handleTrackPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragModeRef.current) {
      dragModeRef.current = null;
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        // ignore
      }
    }
  };

  const handleStampStart = () => {
    if (!activeItem) return;
    const s = round2(currentTime);
    const e = Math.max(s + MIN_SEG_LEN, activeItem.endSec ?? s + 2.5);
    onUpdateItemTiming(selectedIndex, s, round2(duration > 0 ? Math.min(duration, e) : e), linkAdjacent);
    setStatusMsg(`Đã đặt bắt đầu Câu #${selectedIndex + 1} = ${formatSecPrecise(s)}`);
  };

  const handleStampEnd = () => {
    if (!activeItem) return;
    const e = round2(currentTime);
    const s = Math.min(e - MIN_SEG_LEN, activeItem.startSec ?? 0);
    onUpdateItemTiming(selectedIndex, round2(Math.max(0, s)), round2(Math.max(MIN_SEG_LEN, e)), linkAdjacent);
    setStatusMsg(`Đã đặt kết thúc Câu #${selectedIndex + 1} = ${formatSecPrecise(e)}`);
  };

  const handleNudge = (which: 'start' | 'end', delta: number) => {
    if (!activeItem) return;
    const curS = activeItem.startSec ?? 0;
    const curE = activeItem.endSec ?? Math.min(duration || curS + 3, curS + 3);
    if (which === 'start') {
      const nextS = Math.max(0, Math.min(curE - MIN_SEG_LEN, round2(curS + delta)));
      onUpdateItemTiming(selectedIndex, nextS, round2(curE), linkAdjacent);
      seekTo(nextS);
    } else {
      const maxE = duration > 0 ? duration : curE + 5;
      const nextE = Math.min(maxE, Math.max(curS + MIN_SEG_LEN, round2(curE + delta)));
      onUpdateItemTiming(selectedIndex, round2(curS), nextE, linkAdjacent);
      seekTo(Math.max(curS, nextE - 0.6));
    }
  };

  const handleRunTrim = async () => {
    setErrorMsg('');
    setStatusMsg('');
    if (trimEnd - trimStart < 0.5) {
      setErrorMsg('Đoạn giữ lại phải dài ít nhất 0.5 giây.');
      return;
    }
    setIsTrimming(true);
    try {
      let sourceBlob: Blob | null = audioFile;
      if (!sourceBlob) {
        const resp = await fetch(audioUrl);
        if (!resp.ok) throw new Error('Không thể tải file audio để cắt.');
        sourceBlob = await resp.blob();
      }
      const result = await sliceAudioBlobToWavFile(
        sourceBlob,
        trimStart,
        trimEnd,
        audioFile?.name || 'lesson_audio'
      );
      onApplyTrim({
        ...result,
        trimStartSec: trimStart,
        trimEndSec: trimEnd,
      });
      setTrimMode(false);
      setCurrentTime(0);
      setStatusMsg(
        `Đã cắt audio còn ${formatSecPrecise(result.durationSec)} và tự dịch mốc thời gian các câu!`
      );
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Không cắt được file này (có thể do link ngoài chặn CORS). Hãy tải file MP3 về máy rồi chọn lại.'
      );
    } finally {
      setIsTrimming(false);
    }
  };

  const visibleSegments = useMemo(
    () =>
      items
        .map((it, idx) => ({ item: it, idx }))
        .filter(
          ({ item }) =>
            typeof item.startSec === 'number' &&
            typeof item.endSec === 'number' &&
            item.endSec > item.startSec
        ),
    [items]
  );

  const trimLen = Math.max(0, trimEnd - trimStart);

  return (
    <div className="rounded-xl bg-white border-2 border-[#1A3A5C]/25 p-3 space-y-2.5 shadow-xs">
      {/* Hidden controlled audio engine */}
      <audio
        ref={audioRef}
        src={audioUrl}
        preload="metadata"
        onLoadedMetadata={(e) => {
          const dur = e.currentTarget.duration;
          if (Number.isFinite(dur) && dur > 0) {
            setDuration(round2(dur));
            setTrimEnd((prev) => (prev > 0 && prev <= dur + 0.05 ? prev : round2(dur)));
          }
        }}
        onTimeUpdate={(e) => {
          const t = e.currentTarget.currentTime;
          setCurrentTime(t);
          onCurrentTimeChange(t);
        }}
        onEnded={() => {
          setIsPlaying(false);
          playSliceStopRef.current = null;
        }}
        onPause={() => setIsPlaying(false)}
        onPlay={() => setIsPlaying(true)}
      />

      {/* Top Transport Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={togglePlay}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#1769AA] hover:bg-[#12558B] text-white text-xs font-extrabold border-2 border-[#1A3A5C] shadow-[2px_2px_0_#1A3A5C] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none transition-all"
          >
            {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            {isPlaying ? 'Tạm dừng' : 'Phát'}
          </button>

          <span className="font-mono text-xs font-extrabold text-[#1A3A5C] tabular-nums">
            {formatSecPrecise(currentTime)}{' '}
            <span className="text-[#5C7A99] font-semibold">/ {formatSecPrecise(duration)}</span>
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {/* Speed Selector */}
          <div className="inline-flex rounded-full border border-[#1A3A5C]/25 bg-slate-50 p-0.5">
            {SPEED_CHOICES.map((spd) => (
              <button
                key={spd}
                type="button"
                onClick={() => setPlaybackRate(spd)}
                className={`px-2 py-0.5 rounded-full text-[11px] font-bold transition-colors ${
                  playbackRate === spd
                    ? 'bg-[#1A3A5C] text-white'
                    : 'text-[#5C7A99] hover:text-[#1A3A5C]'
                }`}
              >
                {spd}×
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => {
              setTrimMode((prev) => {
                const next = !prev;
                if (next && duration > 0 && trimEnd <= trimStart) {
                  setTrimStart(0);
                  setTrimEnd(round2(duration));
                }
                return next;
              });
              setErrorMsg('');
            }}
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-extrabold border-2 transition-colors ${
              trimMode
                ? 'bg-amber-300 text-[#1A3A5C] border-[#1A3A5C]'
                : 'bg-[#FFF9EC] text-[#1A3A5C] border-[#1A3A5C]/30 hover:border-[#1A3A5C]'
            }`}
          >
            <Scissors className="w-3.5 h-3.5" />
            {trimMode ? 'Đang cắt audio' : 'Cắt audio'}
          </button>

          {canUndoTrim && (
            <button
              type="button"
              onClick={() => {
                onUndoTrim();
                setStatusMsg('Đã khôi phục audio gốc và mốc thời gian ban đầu.');
              }}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-300"
            >
              <RotateCcw className="w-3 h-3" />
              Hoàn tác cắt
            </button>
          )}
        </div>
      </div>

      {/* Interactive Waveform Timeline with Draggable Segment & Trim Handles */}
      <div
        ref={trackRef}
        onPointerDown={handleTrackPointerDown}
        onPointerMove={handleTrackPointerMove}
        onPointerUp={handleTrackPointerUp}
        onPointerCancel={handleTrackPointerUp}
        className="relative h-[78px] rounded-xl bg-slate-50 border-2 border-[#1A3A5C]/25 overflow-hidden select-none touch-none cursor-crosshair"
      >
        <canvas ref={canvasRef} className="w-full h-full block pointer-events-none" />

        {/* Colored sentence segment bands */}
        {duration > 0 &&
          visibleSegments.map(({ item, idx }) => {
            const left = pct(item.startSec!);
            const width = Math.max(0.8, pct(item.endSec!) - left);
            const isSelected = idx === selectedIndex;
            const toneClass = isSelected
              ? 'bg-[#1769AA]/22 border-[#1769AA] z-20'
              : idx % 2 === 0
              ? 'bg-amber-300/18 border-amber-500/55 z-10'
              : 'bg-sky-300/16 border-sky-500/45 z-10';

            return (
              <div
                key={item.id}
                onPointerDown={(e) => {
                  e.stopPropagation();
                  onSelectIndex(idx);
                  seekTo(item.startSec!);
                }}
                style={{ left: `${left}%`, width: `${width}%` }}
                className={`absolute inset-y-0 border-x-2 transition-colors ${toneClass} cursor-pointer`}
                title={`Câu #${idx + 1}: ${formatSecPrecise(item.startSec)} – ${formatSecPrecise(item.endSec)}`}
              >
                <span
                  className={`absolute top-1 left-1 px-1 rounded text-[9px] font-extrabold leading-tight pointer-events-none ${
                    isSelected ? 'bg-[#1769AA] text-white' : 'bg-white/90 text-[#1A3A5C]'
                  }`}
                >
                  #{idx + 1}
                </span>

                {/* Drag handles strictly on the selected segment for clean touch/mouse accuracy */}
                {isSelected && !trimMode && (
                  <>
                    <div
                      onPointerDown={handleHandlePointerDown({ kind: 'seg-start', idx })}
                      className="absolute inset-y-0 -left-1.5 w-3 cursor-ew-resize bg-[#1769AA]/85 hover:bg-[#12558B] flex items-center justify-center rounded-l"
                      title="Kéo để chỉnh giờ bắt đầu"
                    >
                      <span className="w-0.5 h-5 rounded-full bg-white" />
                    </div>
                    <div
                      onPointerDown={handleHandlePointerDown({ kind: 'seg-end', idx })}
                      className="absolute inset-y-0 -right-1.5 w-3 cursor-ew-resize bg-[#1769AA]/85 hover:bg-[#12558B] flex items-center justify-center rounded-r"
                      title="Kéo để chỉnh giờ kết thúc"
                    >
                      <span className="w-0.5 h-5 rounded-full bg-white" />
                    </div>
                  </>
                )}
              </div>
            );
          })}

        {/* Trim In / Out Brackets */}
        {trimMode && duration > 0 && (
          <>
            <div
              aria-hidden="true"
              style={{ width: `${pct(trimStart)}%` }}
              className="pointer-events-none absolute inset-y-0 left-0 bg-slate-900/45 z-30"
            />
            <div
              aria-hidden="true"
              style={{ left: `${pct(trimEnd)}%`, right: 0 }}
              className="pointer-events-none absolute inset-y-0 bg-slate-900/45 z-30"
            />
            <div
              onPointerDown={handleHandlePointerDown({ kind: 'trim-start' })}
              style={{ left: `${pct(trimStart)}%` }}
              className="absolute inset-y-0 -translate-x-1/2 w-3.5 bg-amber-400 border-2 border-[#1A3A5C] cursor-ew-resize z-40 flex items-center justify-center rounded-sm shadow"
              title="Kéo để chọn điểm bắt đầu cắt"
            >
              <span className="w-0.5 h-6 bg-[#1A3A5C] rounded-full" />
            </div>
            <div
              onPointerDown={handleHandlePointerDown({ kind: 'trim-end' })}
              style={{ left: `${pct(trimEnd)}%` }}
              className="absolute inset-y-0 -translate-x-1/2 w-3.5 bg-amber-400 border-2 border-[#1A3A5C] cursor-ew-resize z-40 flex items-center justify-center rounded-sm shadow"
              title="Kéo để chọn điểm kết thúc cắt"
            >
              <span className="w-0.5 h-6 bg-[#1A3A5C] rounded-full" />
            </div>
          </>
        )}

        {/* Live Playhead Needle */}
        {duration > 0 && (
          <div
            aria-hidden="true"
            style={{ left: `${pct(currentTime)}%` }}
            className="pointer-events-none absolute inset-y-0 w-0.5 bg-rose-500 z-50"
          >
            <span className="block -ml-[5px] -mt-0.5 w-3 h-3 rotate-45 bg-rose-500 border border-white rounded-[2px]" />
          </div>
        )}
      </div>

      {/* Trim Mode Controls */}
      {trimMode && (
        <div className="rounded-lg bg-amber-50 border-2 border-amber-300 p-2.5 space-y-2 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-extrabold text-[#1A3A5C]">
              Giữ lại đoạn: {formatSecPrecise(trimStart)} → {formatSecPrecise(trimEnd)} ({formatSecPrecise(trimLen)})
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => playRange(trimStart, trimEnd)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white border border-[#1A3A5C]/30 text-[#1A3A5C] font-bold hover:bg-slate-50"
              >
                <Volume2 className="w-3.5 h-3.5" />
                Nghe đoạn giữ
              </button>
              <button
                type="button"
                disabled={isTrimming || duration <= 0}
                onClick={handleRunTrim}
                className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#1769AA] hover:bg-[#12558B] disabled:opacity-50 text-white font-extrabold"
              >
                {isTrimming ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
                Cắt &amp; Áp dụng
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <label className="flex items-center gap-1.5 text-[11px] font-bold text-[#1A3A5C]">
              <span className="shrink-0">Từ (s):</span>
              <input
                type="number"
                step="0.1"
                min="0"
                max={Math.max(0, trimEnd - 0.5)}
                value={trimStart}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  if (Number.isFinite(val)) {
                    setTrimStart(Math.max(0, Math.min(val, trimEnd - 0.5)));
                  }
                }}
                className="w-full px-2 py-1 rounded border border-[#1A3A5C]/25 bg-white font-mono tabular-nums"
              />
            </label>
            <label className="flex items-center gap-1.5 text-[11px] font-bold text-[#1A3A5C]">
              <span className="shrink-0">Đến (s):</span>
              <input
                type="number"
                step="0.1"
                min={trimStart + 0.5}
                max={duration || undefined}
                value={trimEnd}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  if (Number.isFinite(val)) {
                    setTrimEnd(Math.min(duration || val, Math.max(val, trimStart + 0.5)));
                  }
                }}
                className="w-full px-2 py-1 rounded border border-[#1A3A5C]/25 bg-white font-mono tabular-nums"
              />
            </label>
          </div>
          <p className="text-[10px] text-amber-900/80">
            Sau khi cắt, mốc bắt đầu/kết thúc của tất cả câu sẽ tự động dịch khớp với file audio mới.
          </p>
        </div>
      )}

      {/* Active Sentence Precision Alignment Bar */}
      {items.length > 0 && activeItem && !trimMode && (
        <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5 text-[11px]">
          <div className="flex flex-wrap items-center gap-1">
            <span className="font-extrabold text-[#1769AA] mr-0.5">Câu #{selectedIndex + 1}:</span>
            <button
              type="button"
              onClick={handleStampStart}
              className="px-2 py-1 rounded-md bg-[#E4F5FF] hover:bg-[#cce9ff] text-[#07539B] font-extrabold border border-[#1769AA]/30"
              title="Đặt giờ bắt đầu bằng đúng vị trí thanh đỏ hiện tại"
            >
              Đặt BĐ
            </button>
            <button
              type="button"
              onClick={handleStampEnd}
              className="px-2 py-1 rounded-md bg-[#E4F5FF] hover:bg-[#cce9ff] text-[#07539B] font-extrabold border border-[#1769AA]/30"
              title="Đặt giờ kết thúc bằng đúng vị trí thanh đỏ hiện tại"
            >
              Đặt KT
            </button>
            <button
              type="button"
              onClick={() => handleNudge('start', -0.1)}
              className="px-1.5 py-1 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-700 font-mono font-bold"
              title="Lùi điểm bắt đầu 0.1s"
            >
              BĐ−
            </button>
            <button
              type="button"
              onClick={() => handleNudge('start', 0.1)}
              className="px-1.5 py-1 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-700 font-mono font-bold"
              title="Tiến điểm bắt đầu 0.1s"
            >
              BĐ+
            </button>
            <button
              type="button"
              onClick={() => handleNudge('end', -0.1)}
              className="px-1.5 py-1 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-700 font-mono font-bold"
              title="Lùi điểm kết thúc 0.1s"
            >
              KT−
            </button>
            <button
              type="button"
              onClick={() => handleNudge('end', 0.1)}
              className="px-1.5 py-1 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-700 font-mono font-bold"
              title="Tiến điểm kết thúc 0.1s"
            >
              KT+
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-1">
            <button
              type="button"
              onClick={() => setLinkAdjacent((p) => !p)}
              className={`inline-flex items-center gap-1 px-2 py-1 rounded-md border font-bold ${
                linkAdjacent
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-300'
                  : 'bg-slate-50 text-slate-600 border-slate-200'
              }`}
              title="Khi chỉnh ranh giới, tự dính liền với câu liền kề"
            >
              {linkAdjacent ? <Link2 className="w-3 h-3" /> : <Unlink2 className="w-3 h-3" />}
              Dính liền
            </button>
            <button
              type="button"
              onClick={onAutoAlignEqual}
              className="px-2 py-1 rounded-md bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 font-bold"
            >
              Chia đều
            </button>
            {audioFile && (
              <button
                type="button"
                disabled={isAligning}
                onClick={async () => {
                  setIsAligning(true);
                  try {
                    await onAutoAlignSilence();
                    setStatusMsg('Đã căn lại mốc thời gian theo khoảng lặng audio.');
                  } finally {
                    setIsAligning(false);
                  }
                }}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300 font-bold disabled:opacity-50"
              >
                {isAligning ? <Loader2 className="w-3 h-3 animate-spin" /> : <Sparkles className="w-3 h-3" />}
                Khoảng lặng
              </button>
            )}
          </div>
        </div>
      )}

      {(waveformNote || statusMsg || errorMsg) && (
        <div className="space-y-0.5 text-[11px]">
          {errorMsg && <p className="text-rose-600 font-bold">{errorMsg}</p>}
          {statusMsg && <p className="text-emerald-700 font-semibold">{statusMsg}</p>}
          {waveformNote && <p className="text-slate-500">{waveformNote}</p>}
        </div>
      )}
    </div>
  );
}
