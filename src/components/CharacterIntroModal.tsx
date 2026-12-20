import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowRight,
  Bone,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Eye,
  Mic,
  MicOff,
  Sparkles,
  Square,
  Star,
  Volume2,
  X,
} from 'lucide-react';
import {
  type ActorId,
  FIXED_CAST_ACTORS,
  FIXED_CAST_LIST,
  GESTURE_OPTIONS,
  type GestureKind,
  MOOD_OPTIONS,
  type MoodKind,
  VISEME_OPTIONS,
  getVisemeAtProgress,
} from '../data/castActors';
import { SCENE_CATALOG, type SceneId } from '../data/sceneDirector';
import { CHARACTER_VOICE_PROFILES } from '../utils/characterVoices';
import { FullBodyCartoonCharacter } from './DictationCartoonStage';

export interface CharacterIntroSpec {
  id: ActorId;
  nickname: string;
  favoriteScene: SceneId;
  greetingEn: string;
  greetingVi: string;
  scriptLineIndex: number;
  nicknameColor: string;
}

interface CharacterIntroModalProps {
  open: boolean;
  characters: CharacterIntroSpec[];
  activeCharacterId: ActorId;
  isSpeakingGreeting: boolean;
  onClose: () => void;
  onSelectCharacter: (actorId: ActorId, autoSpeak?: boolean) => void;
  onPlayGreeting: (actorId: ActorId, greetingEn: string) => void;
  onStopGreeting: () => void;
  onSendToStage: (spec: CharacterIntroSpec) => void;
}

const MODAL_EASE = [0.16, 1, 0.3, 1] as const;

export function CharacterIntroModal({
  open,
  characters,
  activeCharacterId,
  isSpeakingGreeting,
  onClose,
  onSelectCharacter,
  onPlayGreeting,
  onStopGreeting,
  onSendToStage,
}: CharacterIntroModalProps) {
  const currentIndex = Math.max(
    0,
    characters.findIndex((c) => c.id === activeCharacterId)
  );
  const spec = characters[currentIndex] ?? characters[0];
  const actor = FIXED_CAST_ACTORS[spec.id];
  const personality = actor.look.personality;

  const [mood, setMood] = useState<MoodKind>('happy');
  const [gesture, setGesture] = useState<GestureKind>(
    personality.signatureGestures[0] ?? 'wave'
  );
  const [facing, setFacing] = useState<'left' | 'center' | 'right'>('center');
  const [showSkeleton, setShowSkeleton] = useState(false);
  const [simulateTalk, setSimulateTalk] = useState(false);
  const [showAllGestures, setShowAllGestures] = useState(false);
  const [replayNonce, setReplayNonce] = useState(0);
  const [talkProgress, setTalkProgress] = useState(0);

  // Reset signature pose & mood whenever the active character changes
  useEffect(() => {
    const nextActor = FIXED_CAST_ACTORS[spec.id];
    const sig = nextActor.look.personality.signatureGestures[0] ?? 'wave';
    setGesture(sig);
    setMood(spec.id === 'finn' ? 'thinking' : spec.id === 'grace' ? 'excited' : 'happy');
    setFacing('center');
    setSimulateTalk(false);
    setReplayNonce((n) => n + 1);
  }, [spec.id]);

  // Lock page scroll while popup is open
  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [open]);

  // Keyboard shortcuts: Escape to close, Left/Right to switch character
  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowLeft') {
        const prevIdx = (currentIndex - 1 + characters.length) % characters.length;
        onSelectCharacter(characters[prevIdx].id, false);
      } else if (e.key === 'ArrowRight') {
        const nextIdx = (currentIndex + 1) % characters.length;
        onSelectCharacter(characters[nextIdx].id, false);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, currentIndex, characters, onClose, onSelectCharacter]);

  const isTalkingNow = isSpeakingGreeting || simulateTalk;

  // Drive live lip-sync visemes when speaking or demoing speech
  useEffect(() => {
    if (!open || !isTalkingNow) {
      setTalkProgress(0);
      return;
    }
    const line = spec.greetingEn;
    const durationMs = Math.max(2400, line.length * 64);
    const startAt = Date.now();
    const timer = window.setInterval(() => {
      const elapsed = (Date.now() - startAt) % durationMs;
      setTalkProgress(elapsed / durationMs);
    }, 55);
    return () => window.clearInterval(timer);
  }, [open, isTalkingNow, spec.greetingEn]);

  const activeViseme = getVisemeAtProgress(spec.greetingEn, talkProgress, isTalkingNow);
  const activeVisemeInfo =
    VISEME_OPTIONS.find((v) => v.id === activeViseme) ?? VISEME_OPTIONS[0];
  const activeGestureLabel =
    GESTURE_OPTIONS.find((g) => g.id === gesture)?.label ?? gesture;
  const activeMoodInfo =
    MOOD_OPTIONS.find((m) => m.id === mood) ?? MOOD_OPTIONS[0];

  const signatureGestureItems = useMemo(() => {
    const ids = Array.from(new Set(personality.signatureGestures));
    return ids
      .map((id) => GESTURE_OPTIONS.find((g) => g.id === id))
      .filter((item): item is { id: GestureKind; label: string } => Boolean(item));
  }, [personality.signatureGestures]);

  const otherGestureItems = useMemo(() => {
    const sigSet = new Set(personality.signatureGestures);
    return GESTURE_OPTIONS.filter((g) => !sigSet.has(g.id));
  }, [personality.signatureGestures]);

  const sceneInfo = SCENE_CATALOG[spec.favoriteScene];
  const slotIdx = Math.max(
    0,
    FIXED_CAST_LIST.findIndex((a) => a.id === actor.id)
  );

  const handProp =
    gesture === 'sport'
      ? 'sports'
      : gesture === 'dance'
      ? 'music'
      : actor.id === 'grace' &&
        mood === 'excited' &&
        (gesture === 'explain' || gesture === 'point' || gesture === 'talk')
      ? 'art'
      : 'none';

  const handleTriggerGesture = (nextGesture: GestureKind) => {
    setGesture(nextGesture);
    setReplayNonce((n) => n + 1);
  };

  const handlePrev = () => {
    const prevIdx = (currentIndex - 1 + characters.length) % characters.length;
    onSelectCharacter(characters[prevIdx].id, false);
  };

  const handleNext = () => {
    const nextIdx = (currentIndex + 1) % characters.length;
    onSelectCharacter(characters[nextIdx].id, false);
  };

  const initials = actor.name
    .split(' ')
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label={`Giới thiệu nhân vật ${actor.name}`}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#040B15]/82 backdrop-blur-sm p-3 sm:p-5 overflow-y-auto"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 12 }}
            transition={{ duration: 0.26, ease: MODAL_EASE }}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-5xl max-h-[92vh] bg-[#0B1829] border border-white/14 rounded-3xl shadow-[0_32px_90px_rgba(0,0,0,0.78)] overflow-hidden flex flex-col"
          >
            {/* Main Split Body */}
            <div className="grid grid-cols-1 lg:grid-cols-12 min-h-0 flex-1 overflow-y-auto lg:overflow-hidden">
              {/* LEFT: Live Animated Character Stage */}
              <div className="lg:col-span-5 relative min-h-[380px] sm:min-h-[430px] lg:min-h-0 flex flex-col justify-between bg-[#06111F] overflow-hidden border-b lg:border-b-0 lg:border-r border-white/10">
                <img
                  src={sceneInfo.backdropSrc}
                  alt={sceneInfo.label}
                  className="absolute inset-0 w-full h-full object-cover opacity-80"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0"
                  style={{
                    background:
                      'linear-gradient(180deg, rgba(6,17,31,0.68) 0%, rgba(6,17,31,0.12) 38%, rgba(6,17,31,0.32) 70%, rgba(6,17,31,0.88) 100%)',
                  }}
                />

                {/* Stage Top Controls */}
                <div className="relative z-10 flex items-center justify-between gap-2 px-4 pt-4">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#FFF9EC] drop-shadow-sm truncate">
                    <Sparkles className="w-3.5 h-3.5 text-[#FFC93C] shrink-0" aria-hidden="true" />
                    <span className="truncate">{sceneInfo.label}</span>
                  </span>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => setShowSkeleton((s) => !s)}
                      title="Bật/tắt khung xương animation"
                      aria-pressed={showSkeleton}
                      className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-bold transition-colors border ${
                        showSkeleton
                          ? 'bg-[#2EC4B6] text-[#06181B] border-[#2EC4B6]'
                          : 'bg-[#081524]/70 text-slate-200 border-white/15 hover:bg-[#081524]/90'
                      }`}
                    >
                      <Bone className="w-3.5 h-3.5" aria-hidden="true" />
                      <span className="hidden sm:inline">Khung xương</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setSimulateTalk((t) => !t)}
                      title="Chạy thử khẩu hình nói"
                      aria-pressed={simulateTalk}
                      className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-bold transition-colors border ${
                        simulateTalk
                          ? 'bg-[#FFC93C] text-[#0B1B2E] border-[#FFC93C]'
                          : 'bg-[#081524]/70 text-slate-200 border-white/15 hover:bg-[#081524]/90'
                      }`}
                    >
                      {simulateTalk ? (
                        <Mic className="w-3.5 h-3.5" aria-hidden="true" />
                      ) : (
                        <MicOff className="w-3.5 h-3.5" aria-hidden="true" />
                      )}
                      <span className="hidden sm:inline">
                        {simulateTalk ? 'Đang nói' : 'Nói thử'}
                      </span>
                    </button>
                  </div>
                </div>

                {/* Animated Full-Body 2D Character */}
                <div className="relative z-10 flex-1 flex items-end justify-center px-4 pt-6 pb-2">
                  <button
                    type="button"
                    onClick={handlePrev}
                    aria-label="Nhân vật trước"
                    className="absolute left-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full grid place-items-center bg-[#081524]/65 hover:bg-[#081524]/90 text-[#FFF9EC] border border-white/15 transition-colors"
                  >
                    <ChevronLeft className="w-4 h-4" aria-hidden="true" />
                  </button>

                  <div className="scale-[1.12] sm:scale-[1.2] origin-bottom pointer-events-none">
                    <FullBodyCartoonCharacter
                      look={actor.look}
                      slotIndex={slotIdx}
                      turnKey={`intro-${actor.id}-${mood}-${gesture}-${facing}-${replayNonce}`}
                      isActive
                      isTalking={isTalkingNow}
                      isEntering={false}
                      mood={mood}
                      gesture={gesture}
                      facing={facing}
                      depthOffsetY={0}
                      handProp={handProp}
                      viseme={activeViseme}
                      showSkeleton={showSkeleton}
                    />
                  </div>

                  <button
                    type="button"
                    onClick={handleNext}
                    aria-label="Nhân vật tiếp theo"
                    className="absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full grid place-items-center bg-[#081524]/65 hover:bg-[#081524]/90 text-[#FFF9EC] border border-white/15 transition-colors"
                  >
                    <ChevronRight className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>

                {/* Stage Bottom Readout & Facing Switcher */}
                <div className="relative z-10 px-4 pb-4 space-y-2.5">
                  <div className="flex items-center justify-between gap-2 text-[11px] font-semibold text-slate-200">
                    <div className="flex items-center gap-1.5 min-w-0 truncate">
                      <span className="truncate">
                        {activeMoodInfo.glyph} {activeMoodInfo.label}
                      </span>
                      <span aria-hidden="true" className="text-white/30">·</span>
                      <span className="text-[#FFC93C] truncate">{activeGestureLabel}</span>
                    </div>
                    <span className="text-slate-300/90 shrink-0 tabular-nums">
                      {isTalkingNow ? activeVisemeInfo.label : 'Sẵn sàng'}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-white/12">
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-300">
                      <Eye className="w-3.5 h-3.5 text-[#2EC4B6]" aria-hidden="true" />
                      Hướng nhìn
                    </span>
                    <div className="flex items-center gap-1">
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
                          onClick={() => {
                            setFacing(dir.id);
                            setReplayNonce((n) => n + 1);
                          }}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-colors ${
                            facing === dir.id
                              ? 'bg-[#FFC93C] text-[#0B1B2E]'
                              : 'bg-white/[0.08] text-slate-200 hover:bg-white/[0.16]'
                          }`}
                        >
                          {dir.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* RIGHT: Character Introduction & Animation Controls */}
              <div className="lg:col-span-7 flex flex-col min-h-0 lg:overflow-y-auto p-5 sm:p-6">
                {/* Header */}
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div
                      className="w-14 h-14 rounded-2xl overflow-hidden shrink-0 bg-[#152E4E]"
                      style={{ boxShadow: `0 0 0 2px ${spec.nicknameColor}` }}
                    >
                      {actor.sprites.portraitUrl ? (
                        <img
                          src={actor.sprites.portraitUrl}
                          alt={`Chân dung ${actor.name}`}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover object-top"
                        />
                      ) : (
                        <div
                          className="w-full h-full grid place-items-center text-lg font-extrabold"
                          style={{ color: spec.nicknameColor }}
                        >
                          {initials}
                        </div>
                      )}
                    </div>

                    <div className="min-w-0">
                      <p
                        className="text-xs font-bold truncate"
                        style={{ color: spec.nicknameColor }}
                      >
                        {spec.nickname} · {personality.archetype}
                      </p>
                      <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#FFF9EC] truncate">
                        {actor.name}
                      </h2>
                      <p className="mt-0.5 text-[11px] font-medium text-slate-400 truncate">
                        {CHARACTER_VOICE_PROFILES[spec.id].labelVi}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={onClose}
                    aria-label="Đóng cửa sổ"
                    className="w-9 h-9 rounded-xl grid place-items-center text-slate-300 hover:text-[#FFF9EC] bg-white/[0.06] hover:bg-white/[0.14] transition-colors shrink-0"
                  >
                    <X className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>

                {/* Bilingual Greeting Callout */}
                <div
                  className="mt-5 rounded-2xl bg-[#0F223A]/85 p-4 border-l-4"
                  style={{ borderLeftColor: spec.nicknameColor }}
                >
                  <p className="text-sm sm:text-base font-bold text-[#FFF9EC] leading-snug">
                    “{spec.greetingEn}”
                  </p>
                  <p className="mt-1.5 text-xs sm:text-sm text-slate-300 leading-relaxed">
                    {spec.greetingVi}
                  </p>

                  <div className="mt-3.5 flex flex-wrap items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => {
                        if (isSpeakingGreeting) {
                          onStopGreeting();
                        } else {
                          onPlayGreeting(spec.id, spec.greetingEn);
                        }
                      }}
                      className="h-9 px-4 inline-flex items-center gap-2 text-xs sm:text-sm font-extrabold text-[#0B1B2E] bg-[#FFC93C] hover:bg-[#FFD76B] rounded-xl transition-colors whitespace-nowrap"
                    >
                      {isSpeakingGreeting ? (
                        <>
                          <Square className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                          Dừng chào
                        </>
                      ) : (
                        <>
                          <Volume2 className="w-4 h-4" aria-hidden="true" />
                          Nghe {actor.name} giới thiệu
                        </>
                      )}
                    </button>

                    {isSpeakingGreeting && (
                      <span
                        aria-hidden="true"
                        className="inline-flex items-end gap-0.5 h-4 px-1"
                      >
                        {[0, 0.14, 0.28, 0.1].map((d, i) => (
                          <motion.span
                            key={i}
                            animate={{ height: ['28%', '100%', '32%'] }}
                            transition={{
                              duration: 0.52,
                              delay: d,
                              repeat: Infinity,
                              ease: 'easeInOut',
                            }}
                            className="w-[3px] rounded-full"
                            style={{ backgroundColor: spec.nicknameColor }}
                          />
                        ))}
                      </span>
                    )}
                  </div>
                </div>

                {/* Short Personality Bio */}
                <p className="mt-4 text-xs sm:text-sm text-slate-300/95 leading-relaxed">
                  {personality.bio}
                </p>
                <p className="mt-1.5 text-[11px] sm:text-xs font-semibold text-[#FFC93C]/85">
                  Tính cách: {personality.traits.join(' · ')}
                </p>

                {/* Signature Animations */}
                <div className="mt-5 pt-4 border-t border-white/[0.08]">
                  <div className="flex items-center justify-between gap-2 mb-2.5">
                    <h3 className="text-xs sm:text-sm font-extrabold text-[#FFF9EC] inline-flex items-center gap-1.5">
                      <Star className="w-3.5 h-3.5 text-[#FFC93C]" aria-hidden="true" />
                      Động tác đặc trưng của {actor.name}
                    </h3>
                    <span className="text-[11px] text-slate-400">Bấm để xem animation</span>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {signatureGestureItems.map((item) => {
                      const active = gesture === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => handleTriggerGesture(item.id)}
                          aria-pressed={active}
                          className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors border whitespace-nowrap ${
                            active
                              ? 'bg-[#FFC93C] text-[#0B1B2E] border-[#FFC93C]'
                              : 'bg-[#0F223A] text-slate-200 border-white/12 hover:border-[#FFC93C]/50 hover:text-[#FFF9EC]'
                          }`}
                        >
                          {item.label}
                        </button>
                      );
                    })}
                  </div>

                  <button
                    type="button"
                    onClick={() => setShowAllGestures((v) => !v)}
                    className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-[#2EC4B6] hover:text-[#5EEAD4] transition-colors"
                  >
                    {showAllGestures ? (
                      <>
                        <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
                        Thu gọn động tác khác
                      </>
                    ) : (
                      <>
                        <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
                        Xem thêm {otherGestureItems.length} động tác khác
                      </>
                    )}
                  </button>

                  <AnimatePresence initial={false}>
                    {showAllGestures && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.22, ease: MODAL_EASE }}
                        className="overflow-hidden"
                      >
                        <div className="pt-2.5 flex flex-wrap gap-1.5">
                          {otherGestureItems.map((item) => {
                            const active = gesture === item.id;
                            return (
                              <button
                                key={item.id}
                                type="button"
                                onClick={() => handleTriggerGesture(item.id)}
                                aria-pressed={active}
                                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors border whitespace-nowrap ${
                                  active
                                    ? 'bg-[#2EC4B6] text-[#06181B] border-[#2EC4B6]'
                                    : 'bg-white/[0.04] text-slate-300 border-white/10 hover:bg-white/[0.1] hover:text-[#FFF9EC]'
                                }`}
                              >
                                {item.label}
                              </button>
                            );
                          })}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                {/* Facial Expressions (Moods) */}
                <div className="mt-5 pt-4 border-t border-white/[0.08]">
                  <h3 className="text-xs sm:text-sm font-extrabold text-[#FFF9EC] mb-2.5">
                    Biểu cảm khuôn mặt ({MOOD_OPTIONS.length})
                  </h3>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {MOOD_OPTIONS.map((m) => {
                      const active = mood === m.id;
                      return (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => {
                            setMood(m.id);
                            setReplayNonce((n) => n + 1);
                          }}
                          aria-pressed={active}
                          className={`px-2.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors border ${
                            active
                              ? 'bg-[#2EC4B6]/20 text-[#5EEAD4] border-[#2EC4B6]/60'
                              : 'bg-white/[0.04] text-slate-200 border-white/10 hover:bg-white/[0.09]'
                          }`}
                        >
                          <span aria-hidden="true">{m.glyph}</span>
                          <span className="truncate">{m.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>

            {/* Bottom Character Switcher Bar + Stage CTA */}
            <div className="px-4 sm:px-6 py-3 border-t border-white/10 bg-[#081322] flex flex-col sm:flex-row sm:items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-1.5 overflow-x-auto py-1">
                {characters.map((ch) => {
                  const chActor = FIXED_CAST_ACTORS[ch.id];
                  const active = ch.id === spec.id;
                  return (
                    <button
                      key={ch.id}
                      type="button"
                      onClick={() => onSelectCharacter(ch.id, false)}
                      title={chActor.name}
                      aria-label={`Chọn ${chActor.name}`}
                      aria-pressed={active}
                      className={`relative w-9 h-9 rounded-full overflow-hidden shrink-0 transition-transform duration-150 ${
                        active ? 'scale-105' : 'opacity-65 hover:opacity-100 hover:scale-105'
                      }`}
                      style={{
                        boxShadow: active
                          ? `0 0 0 2px ${ch.nicknameColor}`
                          : '0 0 0 1px rgba(255,255,255,0.16)',
                      }}
                    >
                      {chActor.sprites.portraitUrl ? (
                        <img
                          src={chActor.sprites.portraitUrl}
                          alt={chActor.name}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover object-top"
                        />
                      ) : (
                        <span className="grid place-items-center w-full h-full text-[11px] font-bold text-[#FFF9EC] bg-[#152E4E]">
                          {chActor.name.slice(0, 2).toUpperCase()}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => onSendToStage(spec)}
                className="h-10 px-5 inline-flex items-center justify-center gap-2 text-xs sm:text-sm font-extrabold text-[#0B1B2E] bg-[#FFC93C] hover:bg-[#FFD76B] rounded-xl transition-colors whitespace-nowrap shrink-0"
              >
                Đưa {actor.name} lên sân khấu
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
