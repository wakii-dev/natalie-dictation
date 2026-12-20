import { useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Bone,
  ChevronLeft,
  ChevronRight,
  Clapperboard,
  Moon,
  Pause,
  Play,
  Sun,
  Sunrise,
  Wand2,
} from 'lucide-react';
import { FIXED_CAST_LIST, getActorLook } from '../data/castActors';
import {
  SCENE_LIST,
  SCRIPT_PRESETS,
  type SceneId,
  directSceneLine,
  parseDialogueScript,
} from '../data/sceneDirector';
import { FullBodyCartoonCharacter } from './DictationCartoonStage';
import {
  SceneTimeOfDayLayer,
  TIME_OF_DAY_BADGES,
  TIME_OF_DAY_LABELS,
  TIME_OF_DAY_ORDER,
  type TimeOfDayMode,
  resolveTimeOfDay,
} from './SceneTimeOfDayLayer';

interface ScriptSandboxViewProps {
  initialSceneId?: SceneId | null;
  initialTimeOfDay?: TimeOfDayMode;
}

export function ScriptSandboxView({
  initialSceneId = null,
  initialTimeOfDay = 'auto',
}: ScriptSandboxViewProps) {
  const [selectedPresetId, setSelectedPresetId] = useState<string>(() => {
    if (initialSceneId) {
      const matched = SCRIPT_PRESETS.find((p) => p.sceneId === initialSceneId);
      if (matched) return matched.id;
    }
    return SCRIPT_PRESETS[0].id;
  });
  const [scriptText, setScriptText] = useState<string>(() => {
    if (initialSceneId) {
      const matched = SCRIPT_PRESETS.find((p) => p.sceneId === initialSceneId);
      if (matched) return matched.script;
    }
    return SCRIPT_PRESETS[0].script;
  });
  const [lockedSceneId, setLockedSceneId] = useState<SceneId | null>(initialSceneId);
  const [timeOfDayMode, setTimeOfDayMode] = useState<TimeOfDayMode>(initialTimeOfDay);
  const [lineIndex, setLineIndex] = useState<number>(0);
  const [isAutoPlaying, setIsAutoPlaying] = useState<boolean>(false);
  const [progress, setProgress] = useState<number>(0);
  const [showSkeleton, setShowSkeleton] = useState<boolean>(false);

  // Sync when launched directly from SceneLibraryView
  useEffect(() => {
    if (!initialSceneId) return;
    setLockedSceneId(initialSceneId);
    const matched = SCRIPT_PRESETS.find((p) => p.sceneId === initialSceneId);
    if (matched) {
      setSelectedPresetId(matched.id);
      setScriptText(matched.script);
      setLineIndex(0);
      setProgress(0);
    }
  }, [initialSceneId]);

  useEffect(() => {
    setTimeOfDayMode(initialTimeOfDay);
  }, [initialTimeOfDay]);

  const lines = useMemo(() => parseDialogueScript(scriptText), [scriptText]);
  const safeIdx = Math.min(Math.max(0, lineIndex), Math.max(0, lines.length - 1));
  const currentLine = lines[safeIdx] ?? { id: 'empty', speaker: 'Daniel', en: 'Hey everyone!' };

  const visibleCast = useMemo(() => {
    const names: string[] = [];
    for (const l of lines) {
      if (l.speaker && !names.some((n) => n.toLowerCase() === l.speaker.toLowerCase())) {
        names.push(l.speaker);
      }
      if (names.length >= 4) break;
    }
    if (names.length < 3) {
      for (const actor of FIXED_CAST_LIST) {
        if (!names.some((n) => n.toLowerCase() === actor.name.toLowerCase())) {
          names.push(actor.name);
        }
        if (names.length >= 3) break;
      }
    }
    return names.map((n, i) => getActorLook(n, i));
  }, [lines]);

  // Smooth lip-sync cycle + optional auto-advance across script lines
  useEffect(() => {
    const lineDurationMs = Math.max(2800, currentLine.en.length * 78);
    const startAt = Date.now();
    const timer = window.setInterval(() => {
      const elapsed = Date.now() - startAt;
      if (isAutoPlaying && elapsed >= lineDurationMs) {
        setLineIndex((prev) => (lines.length > 0 ? (prev + 1) % lines.length : 0));
        setProgress(0);
      } else {
        setProgress((elapsed % lineDurationMs) / lineDurationMs);
      }
    }, 65);
    return () => window.clearInterval(timer);
  }, [isAutoPlaying, safeIdx, currentLine.en, lines.length]);

  const directed = useMemo(
    () =>
      directSceneLine({
        lineText: currentLine.en,
        activeSpeakerName: currentLine.speaker,
        visibleCast,
        lineIndex: safeIdx,
        isSpeaking: true,
        segmentProgress: progress,
        revealAll: true,
        overrideSceneId: lockedSceneId,
      }),
    [currentLine.en, currentLine.speaker, visibleCast, safeIdx, progress, lockedSceneId]
  );

  const { sceneCtx, actors } = directed;
  const resolvedTimeOfDay = useMemo(
    () => resolveTimeOfDay(timeOfDayMode, currentLine.en, currentLine.vi, undefined, sceneCtx.scene),
    [timeOfDayMode, currentLine.en, currentLine.vi, sceneCtx.scene]
  );

  const handleSelectPreset = (presetId: string) => {
    const found = SCRIPT_PRESETS.find((p) => p.id === presetId);
    if (!found) return;
    setSelectedPresetId(presetId);
    setScriptText(found.script);
    setLockedSceneId(found.sceneId);
    setLineIndex(0);
    setProgress(0);
  };

  return (
    <div className="space-y-4">
      {/* Preset Scene Selector */}
      <div className="flex flex-wrap items-center gap-1.5">
        {SCRIPT_PRESETS.map((preset) => {
          const active = selectedPresetId === preset.id;
          return (
            <button
              key={preset.id}
              type="button"
              onClick={() => handleSelectPreset(preset.id)}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 ${
                active
                  ? 'bg-[#1769AA] text-white border-[#1769AA] shadow-xs'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
              }`}
            >
              {preset.settingLabel} · {preset.title}
            </button>
          );
        })}
      </div>

      {/* Manual Backdrop, Lighting & Rig Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-50 border border-slate-200 px-3 py-2">
        <div className="flex flex-wrap items-center gap-2">
          <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700">
            <span className="text-slate-500">Bối cảnh:</span>
            <select
              value={lockedSceneId ?? 'auto'}
              onChange={(e) => {
                const v = e.target.value;
                setLockedSceneId(v === 'auto' ? null : (v as SceneId));
              }}
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-800 outline-none focus:border-[#1769AA]"
            >
              <option value="auto">Tự động theo lời thoại</option>
              {SCENE_LIST.map((scene) => (
                <option key={scene.id} value={scene.id}>
                  {scene.ambientBadge} — {scene.label} ({scene.indoor ? 'Trong nhà' : 'Ngoài trời'})
                </option>
              ))}
            </select>
          </label>

          <div
            role="group"
            aria-label="Ánh sáng sân khấu"
            className="inline-flex items-center p-0.5 rounded-lg bg-white border border-slate-200"
          >
            {TIME_OF_DAY_ORDER.map((mode) => {
              const active = timeOfDayMode === mode;
              const Icon =
                mode === 'auto'
                  ? Wand2
                  : mode === 'day'
                  ? Sun
                  : mode === 'sunset'
                  ? Sunrise
                  : Moon;
              return (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setTimeOfDayMode(mode)}
                  className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-bold transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-[#1769AA] text-white'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                  }`}
                >
                  <Icon className="w-3 h-3 shrink-0" />
                  <span className="hidden sm:inline">{TIME_OF_DAY_LABELS[mode]}</span>
                </button>
              );
            })}
          </div>
        </div>

        <button
          type="button"
          onClick={() => setShowSkeleton((prev) => !prev)}
          className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-bold border transition-colors whitespace-nowrap shrink-0 ${
            showSkeleton
              ? 'bg-sky-400 text-slate-950 border-sky-500'
              : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
          }`}
        >
          <Bone className="w-3.5 h-3.5" />
          Khung xương
        </button>
      </div>

      {/* Live Multi-Actor Directed Stage */}
      <div className="relative rounded-2xl overflow-hidden border border-slate-200 bg-slate-900 min-h-[385px] sm:min-h-[415px] flex flex-col justify-between shadow-md">
        <AnimatePresence mode="sync">
          <motion.img
            key={sceneCtx.scene}
            src={sceneCtx.meta.backdropSrc}
            alt={sceneCtx.meta.label}
            initial={{ opacity: 0, scale: 1.05 }}
            animate={{ opacity: 1, scale: 1.01 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.45 }}
            className="absolute inset-0 w-full h-full object-cover"
          />
        </AnimatePresence>
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 bg-gradient-to-t transition-colors duration-500 ${sceneCtx.meta.tintClass}`}
        />
        <SceneTimeOfDayLayer
          timeOfDay={resolvedTimeOfDay}
          scene={sceneCtx.scene}
          indoor={sceneCtx.meta.indoor}
          variant="cartoon"
        />

        {/* Top Scene Context Strip */}
        <div className="relative z-20 flex flex-wrap items-center justify-between gap-2 px-4 pt-3">
          <span className="px-2.5 py-0.5 rounded-md bg-slate-900/78 backdrop-blur-xs text-[11px] font-semibold text-sky-100 border border-white/15">
            {sceneCtx.meta.ambientBadge} · {sceneCtx.meta.indoor ? 'Trong nhà' : 'Ngoài trời'}
            {resolvedTimeOfDay !== 'day' ? ` · ${TIME_OF_DAY_BADGES[resolvedTimeOfDay]}` : ''}
          </span>
          <span className="px-2 py-0.5 rounded-md bg-slate-900/78 text-[11px] font-mono text-amber-300 border border-white/15">
            Câu {safeIdx + 1}/{Math.max(1, lines.length)} · Trang phục:{' '}
            {sceneCtx.outfitTheme === 'sporty'
              ? 'Thể thao'
              : sceneCtx.outfitTheme === 'artistic'
              ? 'CLB / Mỹ thuật'
              : sceneCtx.outfitTheme === 'cozy'
              ? 'Dạo phố'
              : 'Trường học'}
          </span>
        </div>

        {/* Speech Bubble */}
        <div className="relative z-20 flex-1 flex flex-col justify-end px-3 sm:px-6 pt-3">
          <AnimatePresence mode="wait">
            <motion.div
              key={`${safeIdx}-${currentLine.en}`}
              initial={{ opacity: 0, y: 8, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.22 }}
              className="mx-auto w-full max-w-lg mb-2 rounded-2xl bg-[#FFFDF8]/96 border-2 border-[#1A3A5C] shadow-lg px-4 py-2 text-center"
            >
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#1769AA]">
                {currentLine.speaker}
              </span>
              <p className="text-sm sm:text-base font-extrabold text-[#1A3A5C] leading-snug">
                {currentLine.en}
              </p>
            </motion.div>
          </AnimatePresence>

          {/* Actors Performing Together (3 or 4 supported) */}
          <div className="relative flex items-end justify-center gap-0 sm:gap-2 pt-1 pb-2">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 w-[86%] max-w-[560px] h-6 rounded-full bg-slate-950/45 blur-md"
            />
            {actors.map((actorState) => (
              <div
                key={actorState.look.name}
                className={actors.length >= 4 ? 'scale-[0.86] -mx-3 sm:-mx-2 origin-bottom' : ''}
              >
                <FullBodyCartoonCharacter
                  look={actorState.look}
                  slotIndex={actorState.slotIndex}
                  turnKey={`sandbox-${safeIdx}-${actorState.look.name}`}
                  isActive={actorState.isActive}
                  isTalking={actorState.isTalking}
                  isEntering={false}
                  mood={actorState.mood}
                  gesture={actorState.gesture}
                  facing={actorState.facing}
                  gazeY={actorState.gazeY}
                  depthOffsetY={actorState.depthOffsetY}
                  handProp={actorState.handProp}
                  outfitTheme={actorState.outfitTheme}
                  viseme={actorState.viseme}
                  showSkeleton={showSkeleton}
                />
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Live Direction Notes per Actor */}
      <div
        className={`grid grid-cols-1 gap-2 ${
          actors.length >= 4 ? 'sm:grid-cols-2 lg:grid-cols-4' : 'sm:grid-cols-3'
        }`}
      >
        {actors.map((a) => (
          <div
            key={a.look.name}
            className={`rounded-xl px-3 py-2 border text-xs transition-colors ${
              a.isActive
                ? 'bg-amber-50 border-amber-300 text-amber-950'
                : 'bg-slate-50 border-slate-200 text-slate-700'
            }`}
          >
            <p className="font-bold flex items-center justify-between gap-2">
              <span className="truncate">{a.look.name}</span>
              <span
                className={`px-1.5 py-0.5 rounded text-[10px] font-bold border shrink-0 ${a.look.personality.badgeClass}`}
              >
                {a.isActive ? 'Đang nói' : 'Phản ứng'}
              </span>
            </p>
            <p className="mt-1 text-[11px] leading-snug opacity-90">{a.directionNote}</p>
          </div>
        ))}
      </div>

      {/* Playback Controls & Editable Script */}
      <div className="rounded-xl border border-slate-200 bg-white p-3.5 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-800">
            <Clapperboard className="w-4 h-4 text-[#1769AA]" />
            Tự nhập kịch bản thử (mỗi dòng: Tên: lời thoại tiếng Anh)
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                setIsAutoPlaying(false);
                setLineIndex((prev) => (prev - 1 + lines.length) % Math.max(1, lines.length));
              }}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 whitespace-nowrap"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              Trước
            </button>
            <button
              type="button"
              onClick={() => setIsAutoPlaying((prev) => !prev)}
              className="inline-flex items-center gap-1 px-3 py-1 rounded-lg text-xs font-bold bg-[#1769AA] hover:bg-[#12558B] text-white whitespace-nowrap"
            >
              {isAutoPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              {isAutoPlaying ? 'Tạm dừng' : 'Tự động diễn'}
            </button>
            <button
              type="button"
              onClick={() => {
                setIsAutoPlaying(false);
                setLineIndex((prev) => (prev + 1) % Math.max(1, lines.length));
              }}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 whitespace-nowrap"
            >
              Tiếp
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <textarea
          value={scriptText}
          onChange={(e) => {
            setSelectedPresetId('custom');
            setScriptText(e.target.value);
            setLineIndex(0);
          }}
          rows={4}
          placeholder="Mr. Carter: Good morning Emma and Leo! Open your books please."
          className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-mono text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#1769AA]/30 focus:border-[#1769AA]"
        />
      </div>
    </div>
  );
}

