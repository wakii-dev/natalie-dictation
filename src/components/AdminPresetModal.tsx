import { useEffect, useMemo, useState } from 'react';
import { Check, Copy, ExternalLink, Link2, RotateCcw, SlidersHorizontal, X } from 'lucide-react';
import type { VocabDeck } from '../data/flyersDecks';
import {
  type DictationDisplayStyle,
  type PlayerPreset,
  appendPresetToUrl,
} from '../utils/playerPreset';
import { isAiStudioDevHost, toShareUrl } from '../utils/deckCodec';
import type { LoopMode, ShadowPauseSec, SubtitleMode } from '../utils/videoStudyStorage';
import type { CartoonClozeMode } from './CartoonClozeSentence';
import type { ClozeDifficulty } from '../utils/passageParser';
import type { SceneTransitionStyle } from './DictationCartoonStage';
import type { WeatherMode } from './SceneWeatherLayer';
import type { TimeOfDayMode } from './SceneTimeOfDayLayer';

interface AdminPresetModalProps {
  open: boolean;
  onClose: () => void;
  deck: VocabDeck | null;
  baseDeckUrl: string;
  initialPreset?: PlayerPreset;
  onOpenUrl?: (url: string) => void;
}

const DEFAULT_PRESET: PlayerPreset = {
  mode: 'video',
  style: 'cartoon',
  sub: 'both',
  loop: 'off',
  shadow: 0,
  role: '',
  amb: false,
  ambVol: 45,
  rate: 1,
  cmode: 'input',
  diff: 'medium',
  cam: 'dynamic',
  weather: 'auto',
  tod: 'auto',
  trans: 'auto',
  present: false,
};

export function AdminPresetModal({
  open,
  onClose,
  deck,
  baseDeckUrl,
  initialPreset,
  onOpenUrl,
}: AdminPresetModalProps) {
  const [preset, setPreset] = useState<PlayerPreset>({ ...DEFAULT_PRESET, ...initialPreset });
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (open) {
      setPreset({ ...DEFAULT_PRESET, ...initialPreset, mode: 'video' });
      setCopied(false);
    }
  }, [initialPreset, open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose, open]);

  const speakers = useMemo(() => {
    if (!deck) return [] as string[];
    const seen = new Set<string>();
    const out: string[] = [];
    for (const it of deck.items) {
      const sp = it.speaker?.trim();
      if (sp && !seen.has(sp.toLowerCase())) {
        seen.add(sp.toLowerCase());
        out.push(sp);
      }
    }
    return out;
  }, [deck]);

  const generatedUrl = useMemo(() => {
    const clean: PlayerPreset = {
      mode: 'video',
      style: preset.style,
      sub: preset.sub,
      loop: preset.loop,
      shadow: preset.shadow,
      ...(preset.role?.trim() ? { role: preset.role.trim() } : {}),
      amb: Boolean(preset.amb),
      ...(preset.amb ? { ambVol: preset.ambVol ?? 45 } : {}),
      rate: preset.rate ?? 1,
      ...(preset.style === 'cloze' || preset.style === 'blind3'
        ? {
            cmode: preset.cmode ?? 'input',
            diff: preset.diff ?? 'medium',
          }
        : {}),
      cam: preset.cam,
      weather: preset.weather,
      tod: preset.tod,
      trans: preset.trans,
      ...(preset.present ? { present: true } : {}),
    };
    return toShareUrl(appendPresetToUrl(baseDeckUrl, clean));
  }, [baseDeckUrl, preset]);

  if (!open || !deck) return null;

  const update = <K extends keyof PlayerPreset>(key: K, value: PlayerPreset[K]) => {
    setPreset((prev) => ({ ...prev, [key]: value }));
    setCopied(false);
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(generatedUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore clipboard restrictions
    }
  };

  const isClozeStyle = preset.style === 'cloze' || preset.style === 'blind3';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Tạo link học setup sẵn thông số"
      className="fixed inset-0 z-[85] flex items-center justify-center bg-slate-950/65 backdrop-blur-xs p-3 sm:p-5"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl max-h-[92vh] flex flex-col rounded-2xl bg-white border border-slate-200 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-4 sm:px-5 py-3.5 border-b border-slate-200 bg-slate-50">
          <div className="flex items-center gap-2 min-w-0">
            <SlidersHorizontal className="w-4 h-4 text-[#1769AA] shrink-0" />
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-bold text-slate-900 truncate">
                Tạo link setup sẵn thông số
              </h2>
              <p className="text-xs text-slate-500 truncate">{deck.title}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-200/70 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form grid */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4 text-xs">
          {/* Display Style */}
          <div className="space-y-1.5">
            <label className="font-bold text-slate-700">Chế độ hiển thị</label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
              {(
                [
                  { id: 'subtitle', label: 'Phụ đề' },
                  { id: 'cartoon', label: 'Hoạt hình 2D' },
                  { id: 'cloze', label: 'Đục lỗ 2D' },
                  { id: 'blind3', label: '3 bước' },
                ] as Array<{ id: DictationDisplayStyle; label: string }>
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => update('style', opt.id)}
                  className={`px-3 py-2 rounded-lg border font-bold transition-colors ${
                    preset.style === opt.id
                      ? 'bg-[#1769AA] text-white border-[#1769AA]'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Cloze specific */}
          {isClozeStyle && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 rounded-xl bg-sky-50 border border-sky-200">
              <div className="space-y-1.5">
                <label className="font-bold text-sky-900">Kiểu mở ô đục lỗ</label>
                <div className="grid grid-cols-2 gap-1.5">
                  {(
                    [
                      { id: 'input', label: 'Gõ từ' },
                      { id: 'mcq', label: 'Trắc nghiệm' },
                    ] as Array<{ id: CartoonClozeMode; label: string }>
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => update('cmode', opt.id)}
                      className={`px-2.5 py-1.5 rounded-lg border font-bold transition-colors ${
                        preset.cmode === opt.id
                          ? 'bg-sky-600 text-white border-sky-700'
                          : 'bg-white text-slate-700 border-sky-200 hover:bg-sky-100'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
              <div className="space-y-1.5">
                <label className="font-bold text-sky-900">Độ khó đục lỗ</label>
                <div className="grid grid-cols-3 gap-1.5">
                  {(
                    [
                      { id: 'easy', label: 'Dễ' },
                      { id: 'medium', label: 'Vừa' },
                      { id: 'hard', label: 'Khó' },
                    ] as Array<{ id: ClozeDifficulty; label: string }>
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => update('diff', opt.id)}
                      className={`px-2 py-1.5 rounded-lg border font-bold transition-colors ${
                        preset.diff === opt.id
                          ? 'bg-sky-600 text-white border-sky-700'
                          : 'bg-white text-slate-700 border-sky-200 hover:bg-sky-100'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Subtitle & Loop */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="font-bold text-slate-700">Phụ đề</label>
              <div className="grid grid-cols-4 gap-1">
                {(
                  [
                    { id: 'both', label: 'EN+VI' },
                    { id: 'en', label: 'EN' },
                    { id: 'vi', label: 'VI' },
                    { id: 'blind', label: 'Ẩn' },
                  ] as Array<{ id: SubtitleMode; label: string }>
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => update('sub', opt.id)}
                    className={`px-2 py-1.5 rounded-lg border font-bold transition-colors ${
                      preset.sub === opt.id
                        ? 'bg-slate-900 text-white border-slate-900'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="font-bold text-slate-700">Lặp câu</label>
              <div className="grid grid-cols-3 gap-1">
                {(
                  [
                    { id: 'off', label: 'Tắt' },
                    { id: 'single', label: '1 lần' },
                    { id: 'infinite', label: 'Liên tục' },
                  ] as Array<{ id: LoopMode; label: string }>
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => update('loop', opt.id)}
                    className={`px-2 py-1.5 rounded-lg border font-bold transition-colors ${
                      preset.loop === opt.id
                        ? 'bg-slate-900 text-white border-slate-900'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Shadowing, Roleplay, Rate */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="space-y-1">
              <label htmlFor="preset-shadow" className="font-bold text-slate-700">
                Shadowing
              </label>
              <select
                id="preset-shadow"
                value={String(preset.shadow ?? 0)}
                onChange={(e) => update('shadow', Number(e.target.value) as ShadowPauseSec)}
                className="w-full px-2.5 py-2 rounded-lg border border-slate-300 bg-white text-slate-800 font-semibold"
              >
                <option value="0">Tắt</option>
                <option value="2">Nghỉ 2 giây</option>
                <option value="3">Nghỉ 3 giây</option>
                <option value="5">Nghỉ 5 giây</option>
                <option value="-1">Chờ bấm Tiếp tục</option>
              </select>
            </div>

            <div className="space-y-1">
              <label htmlFor="preset-role" className="font-bold text-slate-700">
                Đóng vai
              </label>
              <select
                id="preset-role"
                value={preset.role ?? ''}
                onChange={(e) => update('role', e.target.value)}
                className="w-full px-2.5 py-2 rounded-lg border border-slate-300 bg-white text-slate-800 font-semibold"
              >
                <option value="">Không đóng vai</option>
                {speakers.map((sp) => (
                  <option key={sp} value={sp}>
                    {sp}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label htmlFor="preset-rate" className="font-bold text-slate-700">
                Tốc độ đọc
              </label>
              <select
                id="preset-rate"
                value={String(preset.rate ?? 1)}
                onChange={(e) => update('rate', Number(e.target.value))}
                className="w-full px-2.5 py-2 rounded-lg border border-slate-300 bg-white text-slate-800 font-semibold font-mono"
              >
                {[0.65, 0.75, 0.85, 1, 1.15, 1.25, 1.5].map((r) => (
                  <option key={r} value={String(r)}>
                    {r}x
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Camera, Weather, Time of Day, Transition */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="space-y-1">
              <label htmlFor="preset-cam" className="font-bold text-slate-700">
                Góc máy
              </label>
              <select
                id="preset-cam"
                value={preset.cam ?? 'dynamic'}
                onChange={(e) => update('cam', e.target.value as 'dynamic' | 'wide')}
                className="w-full px-2.5 py-2 rounded-lg border border-slate-300 bg-white text-slate-800 font-semibold"
              >
                <option value="dynamic">Động</option>
                <option value="wide">Toàn cảnh</option>
              </select>
            </div>

            <div className="space-y-1">
              <label htmlFor="preset-weather" className="font-bold text-slate-700">
                Thời tiết
              </label>
              <select
                id="preset-weather"
                value={preset.weather ?? 'auto'}
                onChange={(e) => update('weather', e.target.value as WeatherMode)}
                className="w-full px-2.5 py-2 rounded-lg border border-slate-300 bg-white text-slate-800 font-semibold"
              >
                <option value="auto">Tự động</option>
                <option value="clear">Quang đãng</option>
                <option value="sunny">Nắng vàng</option>
                <option value="rain">Mưa rơi</option>
                <option value="autumn">Lá thu</option>
                <option value="snow">Tuyết nhẹ</option>
              </select>
            </div>

            <div className="space-y-1">
              <label htmlFor="preset-tod" className="font-bold text-slate-700">
                Ánh sáng
              </label>
              <select
                id="preset-tod"
                value={preset.tod ?? 'auto'}
                onChange={(e) => update('tod', e.target.value as TimeOfDayMode)}
                className="w-full px-2.5 py-2 rounded-lg border border-slate-300 bg-white text-slate-800 font-semibold"
              >
                <option value="auto">Tự động</option>
                <option value="day">Ban ngày</option>
                <option value="sunset">Hoàng hôn</option>
                <option value="night">Buổi tối</option>
              </select>
            </div>

            <div className="space-y-1">
              <label htmlFor="preset-trans" className="font-bold text-slate-700">
                Chuyển cảnh
              </label>
              <select
                id="preset-trans"
                value={preset.trans ?? 'auto'}
                onChange={(e) => update('trans', e.target.value as SceneTransitionStyle)}
                className="w-full px-2.5 py-2 rounded-lg border border-slate-300 bg-white text-slate-800 font-semibold"
              >
                <option value="auto">Tự động</option>
                <option value="iris">Mở tròn</option>
                <option value="swipe">Trượt</option>
                <option value="fade">Mờ dần</option>
                <option value="none">Tắt</option>
              </select>
            </div>
          </div>

          {/* Ambient & Presenter */}
          <div className="flex flex-wrap items-center gap-3 p-3 rounded-xl bg-slate-50 border border-slate-200">
            <label className="inline-flex items-center gap-2 font-bold text-slate-800 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={Boolean(preset.amb)}
                onChange={(e) => update('amb', e.target.checked)}
                className="accent-emerald-600"
              />
              Bật âm nền
            </label>

            {preset.amb && (
              <div className="flex items-center gap-2">
                <input
                  type="range"
                  min={0}
                  max={100}
                  step={5}
                  value={preset.ambVol ?? 45}
                  onChange={(e) => update('ambVol', Number(e.target.value))}
                  className="w-24 accent-emerald-600"
                />
                <span className="font-mono font-bold text-slate-700 tabular-nums w-9">
                  {preset.ambVol ?? 45}%
                </span>
              </div>
            )}

            <label className="inline-flex items-center gap-2 font-bold text-slate-800 cursor-pointer select-none ml-auto">
              <input
                type="checkbox"
                checked={Boolean(preset.present)}
                onChange={(e) => update('present', e.target.checked)}
                className="accent-[#1769AA]"
              />
              Trình chiếu chữ lớn
            </label>
          </div>

          {/* URL Preview */}
          <div className="space-y-1.5">
            <div className="flex items-center gap-1.5 font-bold text-slate-700">
              <Link2 className="w-3.5 h-3.5 text-[#1769AA]" />
              <span>Link học đã cấu hình</span>
            </div>
            <div className="p-2.5 rounded-lg bg-slate-900 text-sky-200 font-mono text-[11px] break-all select-all">
              {generatedUrl}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 sm:px-5 py-3 border-t border-slate-200 bg-slate-50">
          <button
            type="button"
            onClick={() => setPreset({ ...DEFAULT_PRESET })}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-xs font-semibold text-slate-700"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Mặc định</span>
          </button>

          <div className="flex items-center gap-2">
            {onOpenUrl &&
              (isAiStudioDevHost() ? (
                <a
                  href={generatedUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => onClose()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-xs font-bold text-slate-800"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>Mở thử</span>
                </a>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    onOpenUrl(generatedUrl);
                    onClose();
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-xs font-bold text-slate-800"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>Mở thử</span>
                </button>
              ))}
            <button
              type="button"
              onClick={() => void handleCopy()}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#1769AA] hover:bg-[#12558a] text-white text-xs font-bold transition-colors"
            >
              {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Đã copy link' : 'Copy link gửi học sinh'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
