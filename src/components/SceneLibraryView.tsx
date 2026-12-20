import { useMemo, useState } from 'react';
import { Clapperboard, Home, Moon, Search, Sun, Sunrise, Trees, X } from 'lucide-react';
import { SCENE_LIST, type SceneCategory, type SceneId } from '../data/sceneDirector';
import {
  type ResolvedTimeOfDay,
  SceneTimeOfDayLayer,
  TIME_OF_DAY_LABELS,
  type TimeOfDayMode,
} from './SceneTimeOfDayLayer';

interface SceneLibraryViewProps {
  onTryScene: (sceneId: SceneId, timeOfDay: TimeOfDayMode) => void;
}

const PREVIEW_TIMES: Array<{ id: ResolvedTimeOfDay; label: string; icon: typeof Sun }> = [
  { id: 'day', label: TIME_OF_DAY_LABELS.day, icon: Sun },
  { id: 'sunset', label: TIME_OF_DAY_LABELS.sunset, icon: Sunrise },
  { id: 'night', label: TIME_OF_DAY_LABELS.night, icon: Moon },
];

const OUTFIT_LABELS: Record<string, string> = {
  school: 'Trường học',
  sporty: 'Thể thao',
  artistic: 'CLB / Mỹ thuật',
  cozy: 'Dạo phố / Ở nhà',
};

export function SceneLibraryView({ onTryScene }: SceneLibraryViewProps) {
  const [categoryFilter, setCategoryFilter] = useState<'all' | SceneCategory>('all');
  const [query, setQuery] = useState('');
  const [previewTime, setPreviewTime] = useState<ResolvedTimeOfDay>('day');

  const counts = useMemo(() => {
    const indoor = SCENE_LIST.filter((s) => s.indoor).length;
    const outdoor = SCENE_LIST.length - indoor;
    return { all: SCENE_LIST.length, indoor, outdoor };
  }, []);

  const filteredScenes = useMemo(() => {
    const q = query.trim().toLowerCase();
    return SCENE_LIST.filter((scene) => {
      if (categoryFilter !== 'all' && scene.category !== categoryFilter) return false;
      if (!q) return true;
      const hay = `${scene.id} ${scene.label} ${scene.description} ${scene.triggerKeywords.join(' ')}`.toLowerCase();
      return hay.includes(q);
    });
  }, [categoryFilter, query]);

  return (
    <div className="space-y-4">
      {/* Filter, Search & Live Lighting Preview Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { id: 'all', label: `Tất cả (${counts.all})`, icon: null },
              { id: 'indoor', label: `Trong nhà (${counts.indoor})`, icon: Home },
              { id: 'outdoor', label: `Ngoài trời (${counts.outdoor})`, icon: Trees },
            ] as const
          ).map((tab) => {
            const active = categoryFilter === tab.id;
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setCategoryFilter(tab.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-[#1769AA] text-white border-[#1769AA] shadow-xs'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                }`}
              >
                {Icon && <Icon className="w-3.5 h-3.5 shrink-0" />}
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 sm:flex-initial sm:w-52">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Tìm bối cảnh, từ khóa..."
              className="w-full pl-8 pr-7 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg outline-none focus:bg-white focus:border-[#1769AA]"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Xóa tìm kiếm"
                className="p-0.5 text-slate-400 hover:text-slate-700 absolute right-2 top-1/2 -translate-y-1/2"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div
            role="group"
            aria-label="Xem thử ánh sáng theo giờ"
            className="inline-flex items-center p-0.5 rounded-lg bg-slate-100 border border-slate-200 shrink-0"
          >
            {PREVIEW_TIMES.map((opt) => {
              const Icon = opt.icon;
              const active = previewTime === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setPreviewTime(opt.id)}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-bold transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  <Icon className="w-3 h-3 shrink-0" />
                  <span className="hidden sm:inline">{opt.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Subtle Policy Note */}
      <p className="text-xs text-slate-500">
        Bối cảnh <span className="font-semibold text-slate-700">Trong nhà</span> tự động ẩn mưa, lá thu và tuyết rơi để giữ không gian tự nhiên. Chọn từ khóa gợi ý để bài nghe mới tự động chuyển cảnh đúng.
      </p>

      {/* Scene Cards Grid */}
      {filteredScenes.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 py-10 text-center space-y-2">
          <p className="text-sm text-slate-600">Không tìm thấy bối cảnh phù hợp.</p>
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setCategoryFilter('all');
            }}
            className="px-3 py-1.5 rounded-lg text-xs font-bold text-[#1769AA] bg-sky-50 hover:bg-sky-100 transition-colors"
          >
            Xem tất cả {SCENE_LIST.length} bối cảnh
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredScenes.map((scene) => (
            <article
              key={scene.id}
              className="group rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-xs hover:shadow-md hover:border-slate-300 transition-all flex flex-col"
            >
              <div className="relative aspect-video bg-slate-900 overflow-hidden">
                <img
                  src={scene.backdropSrc}
                  alt={scene.label}
                  className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500"
                />
                <SceneTimeOfDayLayer
                  timeOfDay={previewTime}
                  scene={scene.id}
                  indoor={scene.indoor}
                  variant="cartoon"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-slate-950/75 to-transparent"
                />
                <div className="absolute top-2.5 left-2.5 z-10 flex items-center gap-1.5">
                  <span
                    className={`px-2 py-0.5 rounded-md text-[10px] font-bold border shadow-xs ${
                      scene.indoor
                        ? 'bg-[#FFFDF8]/92 text-slate-800 border-slate-300/70'
                        : 'bg-emerald-950/82 text-emerald-100 border-emerald-400/35'
                    }`}
                  >
                    {scene.indoor ? 'Trong nhà' : 'Ngoài trời'}
                  </span>
                </div>
                <span className="absolute bottom-2 left-2.5 z-10 text-xs font-bold text-white drop-shadow-sm">
                  {scene.ambientBadge}
                </span>
                <span className="absolute bottom-2 right-2.5 z-10 font-mono text-[10px] font-semibold text-white/85">
                  {scene.id}
                </span>
              </div>

              <div className="p-3.5 flex-1 flex flex-col justify-between gap-3">
                <div className="space-y-1.5">
                  <h3 className="text-sm font-bold text-slate-900 leading-snug">{scene.label}</h3>
                  <p className="text-xs text-slate-600 leading-relaxed">{scene.description}</p>
                  <p className="text-[11px] text-slate-500 pt-0.5">
                    Trang phục:{' '}
                    <span className="font-semibold text-slate-700">
                      {OUTFIT_LABELS[scene.outfitTheme] ?? scene.outfitTheme}
                    </span>
                    <span aria-hidden="true"> · </span>
                    Ánh sáng gợi ý:{' '}
                    <span className="font-semibold text-slate-700">
                      {TIME_OF_DAY_LABELS[scene.suggestedTime]}
                    </span>
                  </p>
                  <p className="text-[11px] text-slate-500 leading-snug">
                    Từ khóa:{' '}
                    <span className="font-mono text-[10px] text-[#0B558F]">
                      {scene.triggerKeywords.slice(0, 6).join(' · ')}
                    </span>
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => onTryScene(scene.id, previewTime)}
                  className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold bg-slate-900 hover:bg-[#1769AA] text-white transition-colors whitespace-nowrap"
                >
                  <Clapperboard className="w-3.5 h-3.5 shrink-0" />
                  <span>Thử bối cảnh này</span>
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
