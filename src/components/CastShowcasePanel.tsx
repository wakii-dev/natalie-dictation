import { useEffect, useMemo, useState } from 'react';
import { motion, MotionConfig } from 'motion/react';
import {
  Bone,
  Clapperboard,
  Eye,
  Image as ImageIcon,
  Layers,
  Lock,
  Mic,
  MicOff,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import {
  ACTOR_GROUP_LABELS,
  type ActorDefinition,
  type ActorGroup,
  type ActorId,
  FIXED_CAST_LIST,
  GESTURE_OPTIONS,
  type GestureKind,
  MOOD_OPTIONS,
  type MoodKind,
  VISEME_OPTIONS,
  getVisemeAtProgress,
} from '../data/castActors';
import { SCENE_CATALOG, SCENE_LIST, type SceneId } from '../data/sceneDirector';
import { FullBodyCartoonCharacter } from './DictationCartoonStage';
import { SceneLibraryView } from './SceneLibraryView';
import { type TimeOfDayMode } from './SceneTimeOfDayLayer';
import { ScriptSandboxView } from './ScriptSandboxView';

interface CastShowcasePanelProps {
  open: boolean;
  onClose: () => void;
  initialActorId?: ActorId;
}

const DEFAULT_ACTOR_STAGE_SCENE: Record<ActorId, SceneId> = {
  msnhu: 'classroom',
  daniel: 'school',
  grace: 'hobbies',
  finn: 'library',
  emma: 'market',
  carter: 'classroom',
  leo: 'sports',
  maya: 'beach',
  oliver: 'bedroom',
  chloe: 'cafe',
  whitaker: 'auditorium',
  sam: 'school_gate',
  claire: 'hobbies',
  mason: 'sports',
  hana: 'science_lab',
  rose: 'canteen',
};

function ActorThumbnail({
  item,
  sizeClass = 'w-12 h-12',
}: {
  item: ActorDefinition;
  sizeClass?: string;
}) {
  if (item.sprites.portraitUrl) {
    return (
      <img
        src={item.sprites.portraitUrl}
        alt={item.name}
        className={`${sizeClass} rounded-xl object-cover object-top border border-slate-200 shrink-0 bg-slate-100`}
      />
    );
  }
  return (
    <div
      aria-label={item.name}
      className={`${sizeClass} relative rounded-xl overflow-hidden border border-slate-200 shrink-0 flex items-center justify-center`}
      style={{
        background: `linear-gradient(155deg, ${item.look.outfitAccent}44 0%, ${item.look.outfitPrimary}28 100%)`,
      }}
    >
      <div className="pointer-events-none scale-[0.58] origin-top translate-y-[42%]">
        <FullBodyCartoonCharacter
          look={item.look}
          slotIndex={0}
          turnKey={`thumb-${item.id}`}
          isActive={false}
          isTalking={false}
          isEntering={false}
          mood="happy"
          gesture="idle"
          facing="center"
          depthOffsetY={0}
          handProp="none"
          viseme="closed"
        />
      </div>
    </div>
  );
}

const LISTENER_LABELS: Record<'eager' | 'warm' | 'thoughtful', string> = {
  eager: 'Hưởng ứng nhanh',
  warm: 'Ấm áp, khích lệ',
  thoughtful: 'Chăm chú, ghi chép',
};

export function CastShowcasePanel({
  open,
  onClose,
  initialActorId = 'daniel',
}: CastShowcasePanelProps) {
  const [selectedId, setSelectedId] = useState<ActorId>(initialActorId);
  const [groupFilter, setGroupFilter] = useState<'all' | ActorGroup>('all');
  const [unlockedUpToEpisode, setUnlockedUpToEpisode] = useState<number>(6);
  const [mood, setMood] = useState<MoodKind>('happy');
  const [gesture, setGesture] = useState<GestureKind>('wave');
  const [isTalking, setIsTalking] = useState<boolean>(true);
  const [progress, setProgress] = useState<number>(0);
  const [previewFacing, setPreviewFacing] = useState<'left' | 'center' | 'right'>('center');
  const [showSkeleton, setShowSkeleton] = useState<boolean>(false);
  const [activeTab, setActiveTab] = useState<'actors' | 'scenes' | 'script'>('actors');
  const [sandboxSeed, setSandboxSeed] = useState<{
    sceneId: SceneId | null;
    timeOfDay: TimeOfDayMode;
  }>({ sceneId: null, timeOfDay: 'auto' });

  const actor = useMemo(
    () => FIXED_CAST_LIST.find((a) => a.id === selectedId) ?? FIXED_CAST_LIST[0],
    [selectedId]
  );

  const filteredCast = useMemo(() => {
    const base =
      groupFilter === 'all'
        ? FIXED_CAST_LIST
        : FIXED_CAST_LIST.filter((item) => item.group === groupFilter);
    return [...base].sort((a, b) => a.unlockEpisode - b.unlockEpisode);
  }, [groupFilter]);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [open]);

  useEffect(() => {
    if (!open || !isTalking) {
      setProgress(0);
      return;
    }
    const sample = actor.look.personality.sampleLine;
    const durationMs = Math.max(2600, sample.length * 72);
    const startAt = Date.now();
    const timer = window.setInterval(() => {
      const elapsed = (Date.now() - startAt) % durationMs;
      setProgress(elapsed / durationMs);
    }, 60);
    return () => window.clearInterval(timer);
  }, [open, isTalking, actor.look.personality.sampleLine]);

  if (!open) return null;

  const p = actor.look.personality;
  const activeViseme = getVisemeAtProgress(p.sampleLine, progress, isTalking);
  const activeVisemeInfo = VISEME_OPTIONS.find((v) => v.id === activeViseme) ?? VISEME_OPTIONS[0];
  const tempoPct = Math.round(Math.min(100, Math.max(30, (1.35 - p.tempoMultiplier) * 140)));
  const bouncePct = Math.round(Math.min(100, Math.max(30, p.bounceScale * 72)));
  const swingPct = Math.round(Math.min(100, Math.max(30, p.armSwingScale * 76)));
  const hasCustomSheet = Boolean(
    actor.sprites.spriteSheetUrl ||
      (actor.sprites.actionPoses && Object.keys(actor.sprites.actionPoses).length > 0)
  );

  const handleSelectActor = (id: ActorId) => {
    setSelectedId(id);
    const next = FIXED_CAST_LIST.find((a) => a.id === id);
    if (next) {
      setGesture(next.look.personality.signatureGestures[0] ?? 'wave');
      setMood(id === 'finn' ? 'thinking' : id === 'grace' ? 'excited' : 'happy');
    }
  };

  const previewSceneId = DEFAULT_ACTOR_STAGE_SCENE[actor.id] ?? 'school';
  const previewBackdropSrc = SCENE_CATALOG[previewSceneId].backdropSrc;

  return (
    <MotionConfig reducedMotion="user">
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Thư viện nhân vật & bối cảnh 2D"
        onClick={onClose}
        className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 backdrop-blur-xs p-3 sm:p-5 overflow-y-auto"
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.96, y: 12 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ duration: 0.22, ease: 'easeOut' }}
          onClick={(e) => e.stopPropagation()}
          className="relative w-full max-w-6xl max-h-[92vh] bg-white border border-slate-200 rounded-2xl shadow-2xl overflow-hidden flex flex-col"
        >
          {/* Header */}
          <div className="px-4 sm:px-6 py-3.5 border-b border-slate-100 flex items-center justify-between gap-3 shrink-0 bg-slate-50/70">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="w-9 h-9 rounded-xl bg-[#1769AA] text-white inline-flex items-center justify-center shrink-0">
                <Users className="w-4.5 h-4.5" />
              </span>
              <div className="min-w-0">
                <h2 className="text-base sm:text-lg font-bold text-slate-900 truncate">
                  Thư viện nhân vật &amp; bối cảnh 2D
                </h2>
                <p className="text-xs text-slate-500 truncate">
                  {FIXED_CAST_LIST.length} nhân vật tái sử dụng · {SCENE_LIST.length} bối cảnh màu nước · {MOOD_OPTIONS.length} biểu cảm · {GESTURE_OPTIONS.length} hành động
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Đóng"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-600 hover:text-slate-900 bg-white hover:bg-slate-100 border border-slate-200 transition-colors shrink-0 whitespace-nowrap"
            >
              <X className="w-4 h-4" />
              Đóng
            </button>
          </div>

          {/* Tab Switcher */}
          <div className="px-4 sm:px-6 pt-3 pb-0 border-b border-slate-100 flex items-center gap-1.5 sm:gap-2 shrink-0 bg-white overflow-x-auto">
            <button
              type="button"
              onClick={() => setActiveTab('actors')}
              className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs sm:text-sm font-bold border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'actors'
                  ? 'border-[#1769AA] text-[#1769AA]'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              <Users className="w-4 h-4" />
              Diễn viên ({FIXED_CAST_LIST.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('scenes')}
              className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs sm:text-sm font-bold border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'scenes'
                  ? 'border-[#1769AA] text-[#1769AA]'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              <ImageIcon className="w-4 h-4" />
              Bối cảnh ({SCENE_LIST.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('script')}
              className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs sm:text-sm font-bold border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'script'
                  ? 'border-[#1769AA] text-[#1769AA]'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              <Clapperboard className="w-4 h-4" />
              Thử kịch bản &amp; Ánh sáng
            </button>
          </div>

          {/* Scrollable Body */}
          <div className="overflow-y-auto p-4 sm:p-6 space-y-5">
            {activeTab === 'scenes' ? (
              <SceneLibraryView
                onTryScene={(sceneId, timeOfDay) => {
                  setSandboxSeed({ sceneId, timeOfDay });
                  setActiveTab('script');
                }}
              />
            ) : activeTab === 'script' ? (
              <ScriptSandboxView
                initialSceneId={sandboxSeed.sceneId}
                initialTimeOfDay={sandboxSeed.timeOfDay}
              />
            ) : (
            <>
            {/* Actor Group Filters & Progressive Episode Unlock Preview */}
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  {(['all', 'core', 'students', 'adults'] as const).map((grp) => {
                    const active = groupFilter === grp;
                    const count =
                      grp === 'all'
                        ? FIXED_CAST_LIST.length
                        : FIXED_CAST_LIST.filter((a) => a.group === grp).length;
                    return (
                      <button
                        key={grp}
                        type="button"
                        onClick={() => setGroupFilter(grp)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors whitespace-nowrap shrink-0 ${
                          active
                            ? 'bg-[#1769AA] text-white border-[#1769AA] shadow-xs'
                            : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        {ACTOR_GROUP_LABELS[grp]} ({count})
                      </button>
                    );
                  })}
                </div>
                <span className="text-[11px] text-slate-500">
                  {FIXED_CAST_LIST.length} nhân vật màu nước · Mở khoá dần từ Tập 1 → Tập 6
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-1.5 rounded-xl bg-slate-50 border border-slate-200 px-3 py-2">
                <span className="text-[11px] font-bold text-slate-600 mr-1">
                  Xem lộ trình mở khoá:
                </span>
                {[1, 2, 3, 4, 5, 6].map((ep) => {
                  const active = unlockedUpToEpisode === ep;
                  const unlockedCount = FIXED_CAST_LIST.filter((a) => a.unlockEpisode <= ep).length;
                  return (
                    <button
                      key={ep}
                      type="button"
                      onClick={() => setUnlockedUpToEpisode(ep)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-colors whitespace-nowrap shrink-0 ${
                        active
                          ? 'bg-slate-900 text-white border-slate-900'
                          : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      Tập {ep} ({unlockedCount}/{FIXED_CAST_LIST.length})
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Actor Selector Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {filteredCast.map((item) => {
                const isSelected = item.id === actor.id;
                const isLocked = item.unlockEpisode > unlockedUpToEpisode;
                const ip = item.look.personality;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelectActor(item.id)}
                    className={`text-left rounded-xl p-2.5 border transition-all flex items-center gap-3 ${
                      isLocked
                        ? isSelected
                          ? 'bg-slate-50 border-slate-300 ring-2 ring-slate-300'
                          : 'bg-slate-50/70 border-dashed border-slate-300 hover:border-slate-400'
                        : isSelected
                          ? `bg-slate-50 ring-2 ${ip.ringClass} shadow-xs`
                          : 'bg-white border-slate-200 hover:border-slate-300 hover:bg-slate-50/60'
                    }`}
                  >
                    <div className="relative shrink-0">
                      <div className={isLocked ? 'opacity-40 grayscale blur-[1.5px] transition-all' : 'transition-all'}>
                        <ActorThumbnail item={item} sizeClass="w-13 h-13" />
                      </div>
                      {isLocked && (
                        <span
                          aria-hidden="true"
                          className="absolute inset-0 flex items-center justify-center rounded-xl bg-slate-900/18 text-slate-800"
                        >
                          <Lock className="w-4 h-4" />
                        </span>
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span className={`text-sm font-bold truncate ${isLocked ? 'text-slate-500' : 'text-slate-900'}`}>
                          {isLocked ? `Nhân vật ẩn · Tập ${item.unlockEpisode}` : item.name}
                        </span>
                        <span
                          className={`px-1.5 py-0.5 rounded text-[10px] font-bold border shrink-0 whitespace-nowrap ${
                            isLocked
                              ? 'bg-slate-100 text-slate-500 border-slate-300'
                              : ip.badgeClass
                          }`}
                        >
                          {isLocked ? 'Sắp mở' : `Tập ${item.unlockEpisode}`}
                        </span>
                      </div>
                      <p className={`text-xs font-semibold mt-0.5 truncate ${isLocked ? 'text-slate-400' : 'text-slate-700'}`}>
                        {isLocked ? `Mở khoá ở Tập ${item.unlockEpisode}` : ip.archetype}
                      </p>
                      <p className="text-[11px] text-slate-500 mt-0.5 line-clamp-1">
                        {isLocked ? `Gợi ý bối cảnh: ${item.bestFor[0]}` : item.bestFor.join(' · ')}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Split Preview & Controls */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              {/* Left: Live Sprite Stage */}
              <div className="lg:col-span-5 space-y-3">
                <div className="relative rounded-2xl overflow-hidden border border-slate-200 bg-slate-900 shadow-sm min-h-[340px] flex flex-col justify-between">
                  <img
                    src={previewBackdropSrc}
                    alt={SCENE_CATALOG[previewSceneId].label}
                    className="absolute inset-0 w-full h-full object-cover opacity-82"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950/75 via-slate-950/15 to-slate-950/45"
                  />

                  <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 px-3.5 pt-3">
                    <span
                      className={`px-2 py-0.5 rounded-md text-[11px] font-bold border bg-white/95 ${p.badgeClass}`}
                    >
                      {actor.name} · {p.archetype}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setShowSkeleton((prev) => !prev)}
                        className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-bold transition-colors border ${
                          showSkeleton
                            ? 'bg-sky-400 text-slate-950 border-sky-300'
                            : 'bg-slate-900/75 text-white border-white/25 hover:bg-slate-800'
                        }`}
                      >
                        <Bone className="w-3.5 h-3.5" />
                        Khung xương
                      </button>
                      <button
                        type="button"
                        onClick={() => setIsTalking((prev) => !prev)}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-bold transition-colors border ${
                          isTalking
                            ? 'bg-amber-300 text-[#1A3A5C] border-amber-400'
                            : 'bg-slate-900/75 text-white border-white/25 hover:bg-slate-800'
                        }`}
                      >
                        {isTalking ? (
                          <Mic className="w-3.5 h-3.5" />
                        ) : (
                          <MicOff className="w-3.5 h-3.5" />
                        )}
                        {isTalking ? 'Đang nói' : 'Nói thử'}
                      </button>
                    </div>
                  </div>

                  <div className="relative z-10 flex items-end justify-center pt-4 pb-2">
                    <FullBodyCartoonCharacter
                      look={actor.look}
                      slotIndex={FIXED_CAST_LIST.findIndex((a) => a.id === actor.id)}
                      turnKey={`studio-${actor.id}-${mood}-${gesture}-${previewFacing}`}
                      isActive
                      isTalking={isTalking}
                      isEntering={false}
                      mood={mood}
                      gesture={gesture}
                      facing={previewFacing}
                      depthOffsetY={0}
                      handProp={
                        gesture === 'sport'
                          ? 'sports'
                          : gesture === 'dance'
                          ? 'music'
                          : actor.id === 'grace' && mood === 'excited'
                          ? 'art'
                          : 'none'
                      }
                      viseme={activeViseme}
                      showSkeleton={showSkeleton}
                    />
                  </div>

                  <div className="relative z-10 px-3.5 pb-3 space-y-2">
                    <div className="flex items-center justify-center gap-1.5">
                      <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-sky-100/90 mr-1">
                        <Eye className="w-3 h-3" />
                        Hướng nhìn:
                      </span>
                      {(
                        [
                          { id: 'left', label: 'Trái' },
                          { id: 'center', label: 'Giữa' },
                          { id: 'right', label: 'Phải' },
                        ] as const
                      ).map((dir) => (
                        <button
                          key={dir.id}
                          type="button"
                          onClick={() => setPreviewFacing(dir.id)}
                          className={`px-2 py-0.5 rounded-md text-[10px] font-bold transition-colors border ${
                            previewFacing === dir.id
                              ? 'bg-amber-300 text-[#1A3A5C] border-amber-400'
                              : 'bg-slate-900/70 text-white/85 border-white/20 hover:bg-slate-800'
                          }`}
                        >
                          {dir.label}
                        </button>
                      ))}
                    </div>
                    <div className="rounded-xl bg-[#FFFDF8]/95 border border-[#1A3A5C]/25 px-3 py-2 text-center shadow-md">
                      <p className="text-xs font-bold text-[#1A3A5C] leading-snug">
                        “{p.sampleLine}”
                      </p>
                      <p className="mt-1 text-[10px] font-semibold text-slate-500">
                        Khẩu hình hiện tại:{' '}
                        <span className="text-[#1769AA] font-bold">
                          {activeVisemeInfo.label}
                        </span>{' '}
                        ({activeVisemeInfo.sounds})
                      </p>
                    </div>
                  </div>
                </div>

                {/* Sprite Sheet Status & Matrix */}
                <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-800">
                      <Layers className="w-3.5 h-3.5 text-[#1769AA]" />
                      Cấu trúc bộ sprite của {actor.name}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                        hasCustomSheet
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : 'bg-sky-50 text-sky-700 border-sky-200'
                      }`}
                    >
                      {hasCustomSheet ? 'Đã gắn sprite PNG' : 'Sẵn sàng gắn sprite PNG'}
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-2 text-center">
                    <div className="rounded-lg bg-white border border-slate-200 py-1.5 px-2">
                      <p className="text-sm font-extrabold text-slate-900 tabular-nums">
                        {MOOD_OPTIONS.length}
                      </p>
                      <p className="text-[10px] text-slate-500 font-medium">Biểu cảm</p>
                    </div>
                    <div className="rounded-lg bg-white border border-slate-200 py-1.5 px-2">
                      <p className="text-sm font-extrabold text-slate-900 tabular-nums">
                        {GESTURE_OPTIONS.length}
                      </p>
                      <p className="text-[10px] text-slate-500 font-medium">Hành động</p>
                    </div>
                    <div className="rounded-lg bg-white border border-slate-200 py-1.5 px-2">
                      <p className="text-sm font-extrabold text-slate-900 tabular-nums">
                        {VISEME_OPTIONS.length}
                      </p>
                      <p className="text-[10px] text-slate-500 font-medium">Khẩu hình</p>
                    </div>
                  </div>
                  <p className="text-[11px] text-slate-500 leading-relaxed">
                    Hiện dùng nhân vật toàn thân động + ảnh chân dung anime. Khi bạn có bộ PNG tách nền theo từng hành động, chỉ cần gắn vào hồ sơ nhân vật là dùng chung cho mọi bài học.
                  </p>
                </div>
              </div>

              {/* Right: Personality Profile & Action Pickers */}
              <div className="lg:col-span-7 space-y-4">
                {/* Bio & Physics */}
                <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                        {actor.roleLabel}
                      </p>
                      <h3 className="text-base font-bold text-slate-900 mt-0.5">
                        {actor.name} — {p.archetype}
                      </h3>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {p.traits.map((trait) => (
                        <span
                          key={trait}
                          className={`px-2 py-0.5 rounded-md text-[11px] font-bold border ${p.badgeClass}`}
                        >
                          {trait}
                        </span>
                      ))}
                    </div>
                  </div>

                  <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">{p.bio}</p>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
                    <div>
                      <div className="flex items-center justify-between text-[11px] font-semibold text-slate-600 mb-1">
                        <span>Nhịp chuyển động</span>
                        <span className="font-mono tabular-nums">{tempoPct}%</span>
                      </div>
                      <div className="h-1.5 rounded-full bg-slate-100 overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-300"
                          style={{ width: `${tempoPct}%`, backgroundColor: p.accentColor }}
                        />
                      </div>
                    </div>
                    <div>
                      <div className="flex items-center justify-between text-[11px] font-semibold text-slate-600 mb-1">
                        <span>Độ bật nảy</span>
                        <span className="font-mono tabular-nums">{bouncePct}%</span>
                      </div>
                      <div className="h-1.5 rounded-full bg-slate-100 overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-300"
                          style={{ width: `${bouncePct}%`, backgroundColor: p.accentColor }}
                        />
                      </div>
                    </div>
                    <div>
                      <div className="flex items-center justify-between text-[11px] font-semibold text-slate-600 mb-1">
                        <span>Biên độ cử chỉ</span>
                        <span className="font-mono tabular-nums">{swingPct}%</span>
                      </div>
                      <div className="h-1.5 rounded-full bg-slate-100 overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-300"
                          style={{ width: `${swingPct}%`, backgroundColor: p.accentColor }}
                        />
                      </div>
                    </div>
                  </div>
                  <p className="text-[11px] text-slate-500">
                    Phong cách lắng nghe:{' '}
                    <span className="font-semibold text-slate-700">
                      {LISTENER_LABELS[p.listenerStyle]}
                    </span>
                    <span aria-hidden="true"> · </span>
                    Phù hợp:{' '}
                    <span className="font-semibold text-slate-700">
                      {actor.bestFor.join(', ')}
                    </span>
                  </p>
                  {actor.aliases.length > 0 && (
                    <p className="text-[11px] text-slate-500">
                      Tự động ghép tên trong kịch bản mới:{' '}
                      <span className="font-mono text-[10px] text-[#0B558F]">
                        {actor.aliases.slice(0, 8).join(' · ')}
                      </span>
                    </p>
                  )}
                </div>

                {/* 8 Moods */}
                <div className="space-y-2">
                  <p className="text-xs font-bold text-slate-800">
                    Chọn biểu cảm ({MOOD_OPTIONS.length})
                  </p>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                    {MOOD_OPTIONS.map((m) => {
                      const active = mood === m.id;
                      return (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => setMood(m.id)}
                          className={`px-2.5 py-2 rounded-lg text-xs font-semibold border transition-colors flex items-center justify-center gap-1.5 ${
                            active
                              ? 'bg-[#1769AA] text-white border-[#1769AA] shadow-xs'
                              : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                          }`}
                        >
                          <span aria-hidden="true">{m.glyph}</span>
                          <span>{m.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* 14 Actions */}
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs font-bold text-slate-800">
                      Chọn hành động ({GESTURE_OPTIONS.length})
                    </p>
                    <span className="inline-flex items-center gap-1 text-[11px] text-slate-500">
                      <Sparkles className="w-3 h-3 text-amber-500" />
                      Có dấu sao là động tác đặc trưng của {actor.name}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-1.5">
                    {GESTURE_OPTIONS.map((g) => {
                      const active = gesture === g.id;
                      const isSig = p.signatureGestures.includes(g.id);
                      return (
                        <button
                          key={g.id}
                          type="button"
                          onClick={() => setGesture(g.id)}
                          className={`px-2.5 py-2 rounded-lg text-xs font-semibold border transition-colors flex items-center justify-center gap-1 ${
                            active
                              ? 'bg-[#1A3A5C] text-white border-[#1A3A5C] shadow-xs'
                              : isSig
                              ? 'bg-amber-50/80 text-amber-900 border-amber-200 hover:bg-amber-100'
                              : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                          }`}
                        >
                          {isSig && (
                            <Sparkles
                              className={`w-3 h-3 shrink-0 ${
                                active ? 'text-amber-300' : 'text-amber-500'
                              }`}
                            />
                          )}
                          <span className="truncate">{g.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* 6 Visemes strip */}
                <div className="space-y-1.5">
                  <p className="text-xs font-bold text-slate-800">
                    6 khẩu hình nhép môi tự động
                  </p>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                    {VISEME_OPTIONS.map((v) => {
                      const active = isTalking && activeViseme === v.id;
                      return (
                        <div
                          key={v.id}
                          className={`px-2.5 py-1.5 rounded-lg border text-[11px] flex items-center justify-between gap-2 transition-colors ${
                            active
                              ? 'bg-sky-50 border-sky-300 text-[#0B558F] font-bold'
                              : 'bg-slate-50 border-slate-200 text-slate-600'
                          }`}
                        >
                          <span className="truncate">{v.label}</span>
                          <span className="font-mono text-[10px] opacity-75 shrink-0">
                            {v.sounds}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
            </>
            )}
          </div>
        </motion.div>
      </div>
    </MotionConfig>
  );
}
