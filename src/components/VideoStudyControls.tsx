import { useCallback, useState } from 'react';
import {
  Captions,
  Eye,
  EyeOff,
  Maximize2,
  Minimize2,
  PauseCircle,
  Repeat,
  Repeat1,
  UserRoundCheck,
} from 'lucide-react';
import type { AccentCode } from '../data/flyersDecks';
import { speakEnglish } from '../utils/speech';
import type { LoopMode, ShadowPauseSec, SubtitleMode } from '../utils/videoStudyStorage';

export const VIDEO_SPEED_OPTIONS = [0.5, 0.75, 1, 1.25, 1.5] as const;

export const SUBTITLE_MODE_OPTIONS: Array<{
  id: SubtitleMode;
  label: string;
  shortLabel: string;
  hint: string;
}> = [
  { id: 'both', label: 'Song ngữ', shortLabel: 'EN+VI', hint: 'Hiện cả tiếng Anh và tiếng Việt' },
  { id: 'en', label: 'Chỉ Anh', shortLabel: 'EN', hint: 'Chỉ hiện phụ đề tiếng Anh' },
  { id: 'vi', label: 'Chỉ Việt', shortLabel: 'VI', hint: 'Chỉ hiện gợi ý nghĩa tiếng Việt' },
  { id: 'blind', label: 'Nghe mù', shortLabel: 'Ẩn', hint: 'Ẩn toàn bộ phụ đề để luyện nghe thuần' },
];

export const SHADOW_PAUSE_OPTIONS: Array<{ value: ShadowPauseSec; label: string }> = [
  { value: 0, label: 'Tắt' },
  { value: 2, label: '2s' },
  { value: 3, label: '3s' },
  { value: 5, label: '5s' },
  { value: -1, label: 'Chờ bấm' },
];

export function cleanWordForSpeech(raw: string): string {
  return raw.replace(/^[^a-zA-Z0-9']+|[^a-zA-Z0-9']+$/g, '').trim();
}

interface ClickableSentenceProps {
  text: string;
  accent?: AccentCode;
  activeWordIndex?: number;
  isSpeaking?: boolean;
  onWordSpeak?: (word: string) => void;
  className?: string;
  wordClassName?: string;
  activeWordClassName?: string;
  spokenWordClassName?: string;
  upcomingWordClassName?: string;
}

export function ClickableSentence({
  text,
  accent = 'en-GB',
  activeWordIndex = -1,
  isSpeaking = false,
  onWordSpeak,
  className = '',
  wordClassName = 'hover:bg-sky-200/70 hover:text-[#0B4A7E]',
  activeWordClassName = 'bg-amber-300/90 text-[#36241B]',
  spokenWordClassName = '',
  upcomingWordClassName = '',
}: ClickableSentenceProps) {
  const [flashIdx, setFlashIdx] = useState<number | null>(null);
  const tokens = text.split(/(\s+)/);
  let wordCounter = -1;

  const handleClick = useCallback(
    (e: React.MouseEvent<HTMLButtonElement>, rawToken: string, idx: number) => {
      e.stopPropagation();
      const cleaned = cleanWordForSpeech(rawToken);
      if (!cleaned) return;
      setFlashIdx(idx);
      window.setTimeout(() => {
        setFlashIdx((cur) => (cur === idx ? null : cur));
      }, 450);
      speakEnglish(cleaned, { rate: 0.85, accent });
      onWordSpeak?.(cleaned);
    },
    [accent, onWordSpeak]
  );

  return (
    <span className={className}>
      {tokens.map((tok, i) => {
        if (!tok) return null;
        if (/^\s+$/.test(tok)) {
          return <span key={`ws-${i}`}>{tok}</span>;
        }
        wordCounter += 1;
        const wIdx = wordCounter;
        const isCurrent = isSpeaking && activeWordIndex >= 0 && wIdx === activeWordIndex;
        const isSpoken = isSpeaking && activeWordIndex >= 0 && wIdx < activeWordIndex;
        const isFlashed = flashIdx === i;
        return (
          <button
            key={`w-${i}`}
            type="button"
            title={`Bấm để nghe phát âm từ "${cleanWordForSpeech(tok) || tok}"`}
            onClick={(e) => handleClick(e, tok, i)}
            className={`inline p-0 m-0 bg-transparent border-0 font-inherit text-inherit leading-inherit rounded px-0.5 -mx-0.5 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-sky-400 ${
              isFlashed || isCurrent
                ? activeWordClassName
                : isSpoken
                ? spokenWordClassName
                : isSpeaking
                ? upcomingWordClassName
                : wordClassName
            }`}
          >
            {tok}
          </button>
        );
      })}
    </span>
  );
}

interface SubtitleModeBarProps {
  mode: SubtitleMode;
  onChange: (mode: SubtitleMode) => void;
  tone?: 'light' | 'dark';
  compact?: boolean;
}

export function SubtitleModeBar({
  mode,
  onChange,
  tone = 'light',
  compact = false,
}: SubtitleModeBarProps) {
  const wrapClass =
    tone === 'dark'
      ? 'bg-slate-800/90 border border-slate-700'
      : 'bg-slate-100 border border-slate-200';
  return (
    <div
      role="group"
      aria-label="Chế độ phụ đề"
      className={`inline-flex items-center p-0.5 rounded-lg ${wrapClass}`}
    >
      {SUBTITLE_MODE_OPTIONS.map((opt) => {
        const active = mode === opt.id;
        return (
          <button
            key={opt.id}
            type="button"
            title={opt.hint}
            aria-pressed={active}
            onClick={() => onChange(opt.id)}
            className={`inline-flex items-center gap-1 px-2 sm:px-2.5 py-1 text-[11px] font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
              active
                ? tone === 'dark'
                  ? 'bg-[#1769AA] text-white'
                  : 'bg-white text-slate-900 shadow-xs'
                : tone === 'dark'
                ? 'text-slate-300 hover:text-white'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {opt.id === 'blind' ? (
              <EyeOff className="w-3 h-3 shrink-0" />
            ) : opt.id === 'both' ? (
              <Captions className="w-3 h-3 shrink-0" />
            ) : (
              <Eye className="w-3 h-3 shrink-0" />
            )}
            <span>{compact ? opt.shortLabel : opt.label}</span>
          </button>
        );
      })}
    </div>
  );
}

interface LoopControlButtonProps {
  loopMode: LoopMode;
  onCycle: () => void;
  tone?: 'light' | 'dark';
}

export function LoopControlButton({
  loopMode,
  onCycle,
  tone = 'light',
}: LoopControlButtonProps) {
  const isActive = loopMode !== 'off';
  const label =
    loopMode === 'single' ? 'Lặp 1 lần' : loopMode === 'infinite' ? 'Lặp vô hạn' : 'Lặp câu';
  return (
    <button
      type="button"
      onClick={onCycle}
      aria-pressed={isActive}
      title="Đổi chế độ lặp câu hiện tại (Phím L): Tắt → Lặp 1 lần → Lặp vô hạn"
      className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 ${
        isActive
          ? tone === 'dark'
            ? 'bg-amber-400/20 border-amber-300/60 text-amber-200'
            : 'bg-amber-50 border-amber-300 text-amber-800'
          : tone === 'dark'
          ? 'bg-slate-800 border-slate-700 text-slate-200 hover:bg-slate-700'
          : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
      }`}
    >
      {loopMode === 'single' ? (
        <Repeat1 className="w-3.5 h-3.5 shrink-0" />
      ) : (
        <Repeat className="w-3.5 h-3.5 shrink-0" />
      )}
      <span>{label}</span>
    </button>
  );
}

interface ShadowingControlProps {
  value: ShadowPauseSec;
  onChange: (value: ShadowPauseSec) => void;
  tone?: 'light' | 'dark';
}

export function ShadowingControl({ value, onChange, tone = 'light' }: ShadowingControlProps) {
  const active = value !== 0;
  return (
    <label
      title="Tự tạm dừng sau mỗi câu để em lặp lại theo (Shadowing)"
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
        active
          ? tone === 'dark'
            ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-200'
            : 'bg-emerald-50 border-emerald-300 text-emerald-800'
          : tone === 'dark'
          ? 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700'
          : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
      }`}
    >
      <PauseCircle className="w-3.5 h-3.5 shrink-0" />
      <span>Shadowing:</span>
      <select
        value={String(value)}
        onChange={(e) => onChange(Number(e.target.value) as ShadowPauseSec)}
        aria-label="Thời gian dừng Shadowing sau mỗi câu"
        className={`bg-transparent text-xs font-mono font-bold outline-none cursor-pointer ${
          tone === 'dark' ? 'text-white' : 'text-slate-900'
        }`}
      >
        {SHADOW_PAUSE_OPTIONS.map((opt) => (
          <option
            key={opt.value}
            value={String(opt.value)}
            className="text-slate-900 bg-white"
          >
            {opt.label}
          </option>
        ))}
      </select>
    </label>
  );
}

interface RoleplaySelectorProps {
  speakers: string[];
  selectedSpeaker: string | null;
  onChange: (speaker: string | null) => void;
  tone?: 'light' | 'dark';
}

export function RoleplaySelector({
  speakers,
  selectedSpeaker,
  onChange,
  tone = 'light',
}: RoleplaySelectorProps) {
  if (speakers.length < 2) return null;
  const active = Boolean(selectedSpeaker);
  return (
    <label
      title="Chọn một nhân vật để tắt tiếng & làm mờ câu thoại của nhân vật đó khi đến lượt em đọc"
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
        active
          ? tone === 'dark'
            ? 'bg-violet-500/25 border-violet-300/60 text-violet-100'
            : 'bg-violet-50 border-violet-300 text-violet-800'
          : tone === 'dark'
          ? 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700'
          : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
      }`}
    >
      <UserRoundCheck className="w-3.5 h-3.5 shrink-0" />
      <span>Đóng vai:</span>
      <select
        value={selectedSpeaker || ''}
        onChange={(e) => onChange(e.target.value || null)}
        aria-label="Chọn nhân vật đóng vai"
        className={`bg-transparent text-xs font-bold outline-none cursor-pointer ${
          tone === 'dark' ? 'text-white' : 'text-slate-900'
        }`}
      >
        <option value="" className="text-slate-900 bg-white">
          Không
        </option>
        {speakers.map((sp) => (
          <option key={sp} value={sp} className="text-slate-900 bg-white">
            {sp}
          </option>
        ))}
      </select>
    </label>
  );
}

interface TheaterToggleButtonProps {
  active: boolean;
  onToggle: () => void;
  tone?: 'light' | 'dark';
}

export function TheaterToggleButton({
  active,
  onToggle,
  tone = 'light',
}: TheaterToggleButtonProps) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-pressed={active}
      title="Bật/tắt chế độ rạp phim mở rộng khung video (Phím T)"
      className={`hidden lg:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
        active
          ? tone === 'dark'
            ? 'bg-[#1769AA] border-sky-400/60 text-white'
            : 'bg-[#1769AA]/10 border-[#1769AA]/40 text-[#1769AA]'
          : tone === 'dark'
          ? 'bg-slate-800 border-slate-700 text-slate-200 hover:bg-slate-700'
          : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
      }`}
    >
      {active ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
      <span>{active ? 'Thu gọn' : 'Mở rộng'}</span>
    </button>
  );
}

export function ShortcutHintsBar({ includeRoleplay = false }: { includeRoleplay?: boolean }) {
  const hints: Array<[string, string]> = [
    ['Space', 'Phát/Dừng'],
    ['← →', 'Đổi câu'],
    ['R', 'Nghe lại'],
    ['L', 'Lặp câu'],
    ['E', 'Ẩn/Hiện EN'],
    ['V', 'Ẩn/Hiện VI'],
    ['M', 'Lưu sao'],
    ['F', 'Toàn màn hình'],
    ['T', 'Rạp phim'],
  ];
  if (includeRoleplay) {
    hints.push(['Bấm từ', 'Nghe phát âm']);
  }
  return (
    <div className="hidden sm:flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500">
      <span className="font-semibold text-slate-600">Phím tắt:</span>
      {hints.map(([key, label]) => (
        <span key={key} className="inline-flex items-center gap-1">
          <kbd className="px-1.5 py-0.5 rounded bg-slate-100 border border-slate-200 font-mono text-[10px] font-semibold text-slate-700">
            {key}
          </kbd>
          <span>{label}</span>
        </span>
      ))}
    </div>
  );
}

export function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName.toLowerCase();
  return tag === 'input' || tag === 'textarea' || tag === 'select' || target.isContentEditable;
}
