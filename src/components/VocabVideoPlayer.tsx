import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Camera,
  Captions,
  ChevronLeft,
  ChevronRight,
  Clapperboard,
  CloudRain,
  CloudSun,
  Eye,
  EyeOff,
  FileText,
  Flame,
  GraduationCap,
  Headphones,
  Keyboard,
  Leaf,
  Link2,
  ListChecks,
  Maximize2,
  Minimize2,
  Moon,
  Pause,
  PenLine,
  Play,
  RotateCcw,
  Search,
  Snowflake,
  Sparkles,
  Star,
  Sun,
  Sunrise,
  Trophy,
  Users,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type { AccentCode, DeckType, VocabItem } from '../data/flyersDecks';
import type { CefrLevel } from '../data/cefrLevels';
import { SITCOM_ENABLED } from '../data/sitcomEpisodes';
import { toShareUrl } from '../utils/deckCodec';
import {
  getSharedAudioAmplitude,
  getSharedAudioCurrentTime,
  playItemSegmentPromise,
  preloadDictationAudio,
  stopDictationAudio,
} from '../utils/audioPlayer';
import { splitExampleHighlights } from '../utils/highlightExample';
import {
  type ClozeDifficulty,
  buildClozeSegments,
  formatSecLabel,
} from '../utils/passageParser';
import { type PlayerPreset, parsePlayerPreset } from '../utils/playerPreset';
import { AdminPresetModal } from './AdminPresetModal';
import { WorksheetExportModal } from './WorksheetExportModal';
import { VocabWorksheetModal } from './VocabWorksheetModal';
import { playCelebrationFanfareFx } from '../utils/soundFx';
import { speakEnglishPromise, stopSpeaking, formatPos } from '../utils/speech';
import {
  setAmbientDucking,
  stopAmbientSound,
  updateAmbientSound,
} from '../utils/ambientSound';
import {
  type LoopMode,
  type ShadowPauseSec,
  type SubtitleMode,
  loadVideoStudyPrefs,
  saveVideoStudyPrefs,
  saveVideoVisualPrefs,
  toggleStarredId,
} from '../utils/videoStudyStorage';
import { CastShowcasePanel } from './CastShowcasePanel';
import {
  type ActiveListeningStep,
  DictationCartoonStage,
  type SceneTransitionStyle,
} from './DictationCartoonStage';
import { detectSceneContext, type SceneId } from '../data/sceneDirector';
import {
  type ResolvedWeather,
  SceneWeatherLayer,
  WEATHER_BADGES,
  WEATHER_LABELS,
  WEATHER_ORDER,
  type WeatherMode,
  isOutdoorWeatherEffect,
  isSceneIndoor,
  resolveWeather,
} from './SceneWeatherLayer';
import {
  SceneTimeOfDayLayer,
  TIME_OF_DAY_BADGES,
  TIME_OF_DAY_LABELS,
  TIME_OF_DAY_ORDER,
  type TimeOfDayMode,
  getTimeStageGradient,
  resolveTimeOfDay,
} from './SceneTimeOfDayLayer';
import { FireworksOverlay } from './FireworksOverlay';
import {
  ClickableSentence,
  LoopControlButton,
  RoleplaySelector,
  ShadowingControl,
  ShortcutHintsBar,
  SubtitleModeBar,
  VIDEO_SPEED_OPTIONS,
  isTypingTarget,
} from './VideoStudyControls';
import type { CartoonClozeMode } from './CartoonClozeSentence';

interface VocabVideoPlayerProps {
  deckId: string;
  items: VocabItem[];
  deckTitle: string;
  deckType?: DeckType;
  deckGrade?: string;
  deckCefrLevel?: CefrLevel;
  accent?: AccentCode;
  audioUrl?: string | null;
  sceneId?: SceneId | null;
  currentIndex: number;
  onIndexChange: (index: number) => void;
  onProgress?: (watchedCount: number, completed: boolean) => void;
  onPracticeLine?: (index: number) => void;
  onStarredIdsChange?: (starredIds: string[]) => void;
  onClozeProgressChange?: (map: Record<string, ClozeItemProgress>) => void;
}

export type ClozeItemProgress = { solved: number; total: number };

const TRANSITION_ORDER: SceneTransitionStyle[] = ['auto', 'iris', 'swipe', 'fade', 'none'];
const TRANSITION_LABELS: Record<SceneTransitionStyle, string> = {
  auto: 'Tự động',
  iris: 'Mở tròn',
  swipe: 'Trượt',
  fade: 'Mờ dần',
  none: 'Tắt',
};

function waitMs(ms: number, signal: AbortSignal): Promise<boolean> {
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

export function VocabVideoPlayer({
  deckId,
  items,
  deckTitle,
  deckType = 'vocab',
  deckGrade,
  deckCefrLevel,
  accent = 'en-GB',
  audioUrl,
  sceneId = null,
  currentIndex,
  onIndexChange,
  onProgress,
  onPracticeLine,
  onStarredIdsChange,
  onClozeProgressChange,
}: VocabVideoPlayerProps) {
  const isDictation = deckType === 'dictation';
  const initialPrefs = useMemo(() => loadVideoStudyPrefs(deckId), [deckId]);
  const initialPreset = useMemo(
    () => (typeof window !== 'undefined' ? parsePlayerPreset(window.location.search) : {}),
    [deckId]
  );

  const [isPlaying, setIsPlaying] = useState(false);
  const [isReplayingSingle, setIsReplayingSingle] = useState(false);
  const [dictationStyle, setDictationStyle] = useState<'cartoon' | 'subtitle' | 'cloze' | 'blind3'>(
    SITCOM_ENABLED ? (initialPreset.style ?? 'cartoon') : 'subtitle'
  );
  const [blind3Step, setBlind3Step] = useState<ActiveListeningStep>('listen');
  const [cartoonClozeMode, setCartoonClozeMode] = useState<CartoonClozeMode>(
    initialPreset.cmode ?? 'input'
  );
  const [clozeDifficulty, setClozeDifficulty] = useState<ClozeDifficulty>(
    initialPreset.diff ?? 'medium'
  );
  const [cartoonClozeSolved, setCartoonClozeSolved] = useState<Record<string, string>>({});
  const [clozeFlowStatus, setClozeFlowStatus] = useState<'idle' | 'waiting' | 'replaying'>('idle');
  const [clozeCombo, setClozeCombo] = useState<number>(0);
  const [presenterMode, setPresenterMode] = useState<boolean>(Boolean(initialPreset.present));
  const [teacherRevealAll, setTeacherRevealAll] = useState<boolean>(false);
  const [showTeacherBar, setShowTeacherBar] = useState<boolean>(false);
  const [showWorksheetModal, setShowWorksheetModal] = useState<boolean>(false);
  const [showPresetModal, setShowPresetModal] = useState<boolean>(false);
  const isClozeMode = isDictation && dictationStyle === 'cloze';
  const isBlind3 = isDictation && dictationStyle === 'blind3';
  const isCartoonCloze = isClozeMode || isBlind3;
  const [rate, setRate] = useState<number>(initialPreset.rate ?? initialPrefs.playbackRate);
  const [subtitleMode, setSubtitleMode] = useState<SubtitleMode>(
    initialPreset.sub ?? initialPrefs.subtitleMode
  );
  const [loopMode, setLoopMode] = useState<LoopMode>(initialPreset.loop ?? 'off');
  const [shadowPauseSec, setShadowPauseSec] = useState<ShadowPauseSec>(
    initialPreset.shadow ?? initialPrefs.shadowPauseSec
  );
  const [starredIds, setStarredIds] = useState<string[]>(initialPrefs.starredIds);
  const [roleplaySpeaker, setRoleplaySpeaker] = useState<string | null>(
    initialPreset.role ?? null
  );
  const [revealRoleplayText, setRevealRoleplayText] = useState<boolean>(false);
  const [readExample, setReadExample] = useState<boolean>(true);
  const [stagePhase, setStagePhase] = useState<'idle' | 'word' | 'example' | 'shadow' | 'ended'>('idle');
  const [shadowCountdown, setShadowCountdown] = useState<number | null>(null);
  const [maxWatchedCount, setMaxWatchedCount] = useState<number>(0);
  const [hasInteracted, setHasInteracted] = useState<boolean>(false);
  const [celebrationKey, setCelebrationKey] = useState<number>(0);
  const [segmentProgress, setSegmentProgress] = useState<number>(0);
  const [audioAmplitude, setAudioAmplitude] = useState<number | null>(null);
  const [cameraMode, setCameraMode] = useState<'dynamic' | 'wide'>(
    initialPrefs.cameraMode ?? 'dynamic'
  );
  const [transitionStyle, setTransitionStyle] = useState<SceneTransitionStyle>(
    initialPrefs.transitionStyle ?? 'auto'
  );
  const [weatherMode, setWeatherMode] = useState<WeatherMode>(
    initialPrefs.weatherMode ?? 'auto'
  );
  const [timeOfDayMode, setTimeOfDayMode] = useState<TimeOfDayMode>(
    initialPrefs.timeOfDayMode ?? 'auto'
  );
  const [ambientEnabled, setAmbientEnabled] = useState<boolean>(
    initialPrefs.ambientEnabled ?? false
  );
  const [ambientVolume, setAmbientVolume] = useState<number>(
    initialPrefs.ambientVolume ?? 0.45
  );
  const handleCycleTransition = useCallback(() => {
    setTransitionStyle((prev) => {
      const idx = TRANSITION_ORDER.indexOf(prev);
      return TRANSITION_ORDER[(idx + 1) % TRANSITION_ORDER.length];
    });
  }, []);
  const handleCycleWeather = useCallback(() => {
    setWeatherMode((prev) => {
      const idx = WEATHER_ORDER.indexOf(prev);
      return WEATHER_ORDER[(idx + 1) % WEATHER_ORDER.length];
    });
  }, []);
  const handleCycleTimeOfDay = useCallback(() => {
    setTimeOfDayMode((prev) => {
      const idx = TIME_OF_DAY_ORDER.indexOf(prev);
      return TIME_OF_DAY_ORDER[(idx + 1) % TIME_OF_DAY_ORDER.length];
    });
  }, []);
  const [isNativeFullscreen, setIsNativeFullscreen] = useState<boolean>(false);
  const [isCssFullscreen, setIsCssFullscreen] = useState<boolean>(false);
  const [showCast, setShowCast] = useState<boolean>(false);
  const [showList, setShowList] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [speakerFilter, setSpeakerFilter] = useState<string>('all');
  const [onlyStarred, setOnlyStarred] = useState<boolean>(false);

  const stageWrapperRef = useRef<HTMLDivElement | null>(null);
  const prevPhaseRef = useRef<'idle' | 'word' | 'example' | 'shadow' | 'ended'>('idle');
  const singleReplayCtrlRef = useRef<AbortController | null>(null);
  const clozeAdvanceCtrlRef = useRef<AbortController | null>(null);
  const cartoonClozeSolvedRef = useRef<Record<string, string>>({});
  const clozeDoneOnceRef = useRef<boolean>(false);
  const taintedBlanksRef = useRef<Set<string>>(new Set());
  const singleLoopPendingRef = useRef<boolean>(false);
  const shadowContinueRef = useRef<(() => void) | null>(null);
  const isFullscreen = isNativeFullscreen || isCssFullscreen;

  const safeIndex = Math.min(Math.max(0, currentIndex), Math.max(0, items.length - 1));
  const currentItem = items[safeIndex];
  const isActivelySpeaking = (isPlaying && stagePhase === 'word') || isReplayingSingle;
  const currentSceneId = useMemo(
    () =>
      sceneId ??
      detectSceneContext(`${currentItem?.en ?? ''} ${currentItem?.vi ?? ''} ${deckTitle}`).scene,
    [sceneId, currentItem?.en, currentItem?.vi, deckTitle]
  );
  const currentSceneIsIndoor = isSceneIndoor(currentSceneId);
  const resolvedVideoWeather = useMemo<ResolvedWeather>(
    () => resolveWeather(weatherMode, currentItem?.en ?? '', currentItem?.vi, currentSceneId, deckTitle),
    [weatherMode, currentItem?.en, currentItem?.vi, currentSceneId, deckTitle]
  );
  const resolvedTimeOfDay = useMemo(
    () => resolveTimeOfDay(timeOfDayMode, currentItem?.en ?? '', currentItem?.vi, deckTitle, currentSceneId),
    [timeOfDayMode, currentItem?.en, currentItem?.vi, deckTitle, currentSceneId]
  );
  const weatherHiddenIndoors =
    currentSceneIsIndoor &&
    weatherMode !== 'auto' &&
    weatherMode !== 'clear' &&
    isOutdoorWeatherEffect(weatherMode);
  const WeatherIcon =
    resolvedVideoWeather === 'rain'
      ? CloudRain
      : resolvedVideoWeather === 'autumn'
      ? Leaf
      : resolvedVideoWeather === 'snow'
      ? Snowflake
      : resolvedVideoWeather === 'sunny'
      ? Sun
      : CloudSun;
  const TimeIcon =
    resolvedTimeOfDay === 'night'
      ? Moon
      : resolvedTimeOfDay === 'sunset'
      ? Sunrise
      : Sun;
  const getVideoSlideMotion = (style: SceneTransitionStyle) => {
    if (style === 'none') {
      return { initial: { opacity: 1 }, animate: { opacity: 1 }, exit: { opacity: 0 }, transition: { duration: 0.01 } };
    }
    if (style === 'iris') {
      return {
        initial: { opacity: 0, clipPath: 'circle(10% at 50% 50%)', scale: 0.94 },
        animate: { opacity: 1, clipPath: 'circle(100% at 50% 50%)', scale: 1 },
        exit: { opacity: 0, scale: 1.03 },
        transition: { duration: 0.52, ease: [0.22, 1, 0.36, 1] as const },
      };
    }
    if (style === 'swipe') {
      return {
        initial: { opacity: 0, x: 46 },
        animate: { opacity: 1, x: 0 },
        exit: { opacity: 0, x: -46 },
        transition: { duration: 0.38, ease: [0.22, 1, 0.36, 1] as const },
      };
    }
    if (style === 'auto') {
      return safeIndex % 2 === 0
        ? {
            initial: { opacity: 0, y: 14, scale: 0.97 },
            animate: { opacity: 1, y: 0, scale: 1 },
            exit: { opacity: 0, y: -14, scale: 0.98 },
            transition: { duration: 0.36, ease: [0.22, 1, 0.36, 1] as const },
          }
        : {
            initial: { opacity: 0, x: 32 },
            animate: { opacity: 1, x: 0 },
            exit: { opacity: 0, x: -32 },
            transition: { duration: 0.36, ease: [0.22, 1, 0.36, 1] as const },
          };
    }
    return {
      initial: { opacity: 0, scale: 0.985 },
      animate: { opacity: 1, scale: 1 },
      exit: { opacity: 0, scale: 0.99 },
      transition: { duration: 0.36, ease: 'easeOut' as const },
    };
  };
  const videoSlideMotion = getVideoSlideMotion(transitionStyle);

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

  const isRoleplayTurn = Boolean(
    isDictation &&
      roleplaySpeaker &&
      currentItem?.speaker &&
      currentItem.speaker.trim().toLowerCase() === roleplaySpeaker.trim().toLowerCase()
  );

  // Sync prefs when switching deck (URL preset params override saved local defaults)
  useEffect(() => {
    const p = loadVideoStudyPrefs(deckId);
    const urlPreset = typeof window !== 'undefined' ? parsePlayerPreset(window.location.search) : {};
    setRate(urlPreset.rate ?? p.playbackRate);
    setSubtitleMode(urlPreset.sub ?? p.subtitleMode);
    setShadowPauseSec(urlPreset.shadow ?? p.shadowPauseSec);
    setStarredIds(p.starredIds);
    setCameraMode(urlPreset.cam ?? p.cameraMode ?? 'dynamic');
    setTransitionStyle(urlPreset.trans ?? p.transitionStyle ?? 'auto');
    setWeatherMode(urlPreset.weather ?? p.weatherMode ?? 'auto');
    setTimeOfDayMode(urlPreset.tod ?? p.timeOfDayMode ?? 'auto');
    setAmbientEnabled(urlPreset.amb ?? p.ambientEnabled ?? false);
    setAmbientVolume(
      typeof urlPreset.ambVol === 'number'
        ? Math.min(1, Math.max(0, urlPreset.ambVol / 100))
        : p.ambientVolume ?? 0.45
    );
    setLoopMode(urlPreset.loop ?? 'off');
    setRoleplaySpeaker(urlPreset.role ?? null);
    if (urlPreset.style) setDictationStyle(urlPreset.style);
    if (urlPreset.cmode) setCartoonClozeMode(urlPreset.cmode);
    if (urlPreset.diff) setClozeDifficulty(urlPreset.diff);
    setPresenterMode(Boolean(urlPreset.present));
    setTeacherRevealAll(false);
    setSpeakerFilter('all');
    setOnlyStarred(false);
    setSearchQuery('');
    clozeAdvanceCtrlRef.current?.abort();
    clozeAdvanceCtrlRef.current = null;
    cartoonClozeSolvedRef.current = {};
    clozeDoneOnceRef.current = false;
    taintedBlanksRef.current = new Set();
    setCartoonClozeSolved({});
    setClozeCombo(0);
    setBlind3Step('listen');
    setClozeFlowStatus('idle');

    if (urlPreset.autoplay && items.length > 0) {
      singleLoopPendingRef.current = (urlPreset.loop ?? 'off') === 'single';
      setHasInteracted(true);
      setStagePhase('word');
      setIsPlaying(true);
      if (typeof window !== 'undefined') {
        const cleanUrl = new URL(window.location.href);
        cleanUrl.searchParams.delete('autoplay');
        window.history.replaceState({}, '', `${cleanUrl.pathname}${cleanUrl.search}${cleanUrl.hash}`);
      }
    } else {
      stopDictationAudio();
      stopSpeaking();
      setIsPlaying(false);
      setStagePhase('idle');
    }
  }, [deckId]);

  useEffect(() => {
    cartoonClozeSolvedRef.current = cartoonClozeSolved;
  }, [cartoonClozeSolved]);

  useEffect(() => {
    setClozeFlowStatus('idle');
    if (clozeAdvanceCtrlRef.current) {
      clozeAdvanceCtrlRef.current.abort();
      clozeAdvanceCtrlRef.current = null;
    }
  }, [currentItem?.id, isCartoonCloze]);

  const abortClozeAdvance = useCallback(() => {
    if (clozeAdvanceCtrlRef.current) {
      clozeAdvanceCtrlRef.current.abort();
      clozeAdvanceCtrlRef.current = null;
    }
    setClozeFlowStatus('idle');
  }, []);

  const totalCartoonClozeBlanks = useMemo(() => {
    if (!isDictation) return 0;
    return items.reduce((sum, it) => sum + buildClozeSegments(it, clozeDifficulty).answers.length, 0);
  }, [clozeDifficulty, isDictation, items]);

  const clozeProgressMap = useMemo<Record<string, ClozeItemProgress>>(() => {
    if (!isDictation) return {};
    const out: Record<string, ClozeItemProgress> = {};
    for (const it of items) {
      const total = buildClozeSegments(it, clozeDifficulty).answers.length;
      if (total <= 0) continue;
      let solved = 0;
      for (let i = 0; i < total; i += 1) {
        if (cartoonClozeSolved[`${it.id}::${i}`]) solved += 1;
      }
      if (solved > 0) {
        out[it.id] = { solved, total };
      }
    }
    return out;
  }, [cartoonClozeSolved, clozeDifficulty, isDictation, items]);

  useEffect(() => {
    onClozeProgressChange?.(clozeProgressMap);
  }, [clozeProgressMap, onClozeProgressChange]);

  const currentClozeBlankKeys = useMemo(() => {
    if (!isDictation || !currentItem) return [] as string[];
    const answers = buildClozeSegments(currentItem, clozeDifficulty).answers;
    return answers.map((_, idx) => `${currentItem.id}::${idx}`);
  }, [clozeDifficulty, isDictation, currentItem]);

  useEffect(() => {
    setTeacherRevealAll(false);
    if (!isBlind3 || !currentItem) return;
    const answers = buildClozeSegments(currentItem, clozeDifficulty).answers;
    const allSolved =
      answers.length > 0 &&
      answers.every((_, idx) => Boolean(cartoonClozeSolvedRef.current[`${currentItem.id}::${idx}`]));
    setBlind3Step(allSolved ? 'reveal' : 'listen');
  }, [clozeDifficulty, currentItem?.id, isBlind3]);

  const handleChangeClozeDifficulty = useCallback(
    (next: ClozeDifficulty) => {
      if (next === clozeDifficulty) return;
      abortClozeAdvance();
      cartoonClozeSolvedRef.current = {};
      clozeDoneOnceRef.current = false;
      taintedBlanksRef.current = new Set();
      setCartoonClozeSolved({});
      setClozeCombo(0);
      setTeacherRevealAll(false);
      setClozeDifficulty(next);
      if (isBlind3) setBlind3Step('listen');
    },
    [abortClozeAdvance, clozeDifficulty, isBlind3]
  );

  const currentLivePreset = useMemo<PlayerPreset>(
    () => ({
      mode: 'video',
      style: dictationStyle,
      sub: subtitleMode,
      loop: loopMode,
      shadow: shadowPauseSec,
      role: roleplaySpeaker ?? '',
      amb: ambientEnabled,
      ambVol: Math.round(ambientVolume * 100),
      rate,
      cmode: cartoonClozeMode,
      diff: clozeDifficulty,
      cam: cameraMode,
      weather: weatherMode,
      tod: timeOfDayMode,
      trans: transitionStyle,
      present: presenterMode,
    }),
    [
      ambientEnabled,
      ambientVolume,
      cameraMode,
      cartoonClozeMode,
      clozeDifficulty,
      dictationStyle,
      loopMode,
      presenterMode,
      rate,
      roleplaySpeaker,
      shadowPauseSec,
      subtitleMode,
      timeOfDayMode,
      transitionStyle,
      weatherMode,
    ]
  );

  const currentClozeSolvedCount = useMemo(
    () => currentClozeBlankKeys.filter((k) => Boolean(cartoonClozeSolved[k])).length,
    [cartoonClozeSolved, currentClozeBlankKeys]
  );

  const isCurrentClozeComplete =
    currentClozeBlankKeys.length === 0 || currentClozeSolvedCount >= currentClozeBlankKeys.length;

  const solvedCartoonClozeCount = useMemo(
    () => Object.keys(cartoonClozeSolved).length,
    [cartoonClozeSolved]
  );

  const handleClozeWrongAttempt = useCallback((blankKey: string) => {
    taintedBlanksRef.current.add(blankKey);
    setClozeCombo(0);
  }, []);

  const handleClozeHintUsed = useCallback((blankKey: string) => {
    taintedBlanksRef.current.add(blankKey);
    setClozeCombo(0);
  }, []);

  const handleSolveCartoonBlank = useCallback(
    (blankKey: string, answer: string) => {
      const prev = cartoonClozeSolvedRef.current;
      if (prev[blankKey]) return;
      const next = { ...prev, [blankKey]: answer };
      cartoonClozeSolvedRef.current = next;
      setCartoonClozeSolved(next);

      if (!taintedBlanksRef.current.has(blankKey)) {
        setClozeCombo((c) => {
          const nextCombo = c + 1;
          if (nextCombo >= 5 && nextCombo % 5 === 0) {
            playCelebrationFanfareFx();
          }
          return nextCombo;
        });
      }

      const nextCount = Object.keys(next).length;
      const allDeckSolved =
        totalCartoonClozeBlanks > 0 &&
        nextCount >= totalCartoonClozeBlanks &&
        !clozeDoneOnceRef.current;

      const currentNowComplete =
        isCartoonCloze &&
        Boolean(currentItem) &&
        currentClozeBlankKeys.length > 0 &&
        currentClozeBlankKeys.every((k) => Boolean(next[k]));

      if (currentNowComplete && currentItem) {
        singleReplayCtrlRef.current?.abort();
        clozeAdvanceCtrlRef.current?.abort();
        stopDictationAudio();
        setIsPlaying(false);
        setIsReplayingSingle(false);

        if (isBlind3) {
          setBlind3Step('reveal');
        }

        const ctrl = new AbortController();
        clozeAdvanceCtrlRef.current = ctrl;
        singleReplayCtrlRef.current = ctrl;
        const targetItem = currentItem;
        const targetIdx = safeIndex;
        const hasNext = targetIdx + 1 < items.length;

        setClozeFlowStatus('replaying');
        setHasInteracted(true);

        void (async () => {
          const okPre = await waitMs(480, ctrl.signal);
          if (!okPre || ctrl.signal.aborted) return;

          setStagePhase('word');
          setIsReplayingSingle(true);
          try {
            await playItemSegmentPromise({
              item: targetItem,
              audioUrl,
              accent,
              rate,
              signal: ctrl.signal,
            });
          } finally {
            if (singleReplayCtrlRef.current === ctrl) {
              setIsReplayingSingle(false);
            }
          }
          if (ctrl.signal.aborted) return;

          const okPost = await waitMs(420, ctrl.signal);
          if (!okPost || ctrl.signal.aborted) return;

          if (clozeAdvanceCtrlRef.current === ctrl) {
            clozeAdvanceCtrlRef.current = null;
          }
          setClozeFlowStatus('idle');

          if (allDeckSolved) {
            clozeDoneOnceRef.current = true;
            onProgress?.(items.length, true);
            if (hasNext) {
              setCelebrationKey((k) => k + 1);
              playCelebrationFanfareFx();
            }
          }

          if (hasNext) {
            onIndexChange(targetIdx + 1);
            setIsPlaying(true);
          } else {
            setIsPlaying(false);
            setStagePhase('ended');
          }
        })();
        return;
      }

      if (allDeckSolved) {
        clozeDoneOnceRef.current = true;
        setCelebrationKey((k) => k + 1);
        playCelebrationFanfareFx();
        onProgress?.(items.length, true);
      }
    },
    [
      accent,
      audioUrl,
      currentClozeBlankKeys,
      currentItem,
      isBlind3,
      isCartoonCloze,
      items.length,
      onIndexChange,
      onProgress,
      rate,
      safeIndex,
      totalCartoonClozeBlanks,
    ]
  );

  const handleCartoonClozeInteract = useCallback(() => {
    abortClozeAdvance();
    if (isPlaying) {
      singleReplayCtrlRef.current?.abort();
      stopDictationAudio();
      setIsPlaying(false);
    }
  }, [abortClozeAdvance, isPlaying]);

  useEffect(() => {
    saveVideoStudyPrefs(deckId, {
      subtitleMode,
      playbackRate: rate,
      shadowPauseSec,
      starredIds,
      lastItemIndex: safeIndex,
      cameraMode,
      transitionStyle,
      weatherMode,
      timeOfDayMode,
      ambientEnabled,
      ambientVolume,
    });
    saveVideoVisualPrefs({
      cameraMode,
      transitionStyle,
      weatherMode,
      timeOfDayMode,
      ambientEnabled,
      ambientVolume,
    });
  }, [
    deckId,
    subtitleMode,
    rate,
    shadowPauseSec,
    starredIds,
    safeIndex,
    cameraMode,
    transitionStyle,
    weatherMode,
    timeOfDayMode,
    ambientEnabled,
    ambientVolume,
  ]);

  // Ambient weather & nature soundscape with auto-ducking during speech
  useEffect(() => {
    updateAmbientSound({
      enabled: ambientEnabled,
      weather: resolvedVideoWeather,
      volume: ambientVolume,
      ducking: isActivelySpeaking && !isRoleplayTurn,
    });
  }, [ambientEnabled, resolvedVideoWeather, ambientVolume, isActivelySpeaking, isRoleplayTurn]);

  useEffect(() => {
    setAmbientDucking(isActivelySpeaking && !isRoleplayTurn);
  }, [isActivelySpeaking, isRoleplayTurn]);

  useEffect(() => {
    return () => {
      stopAmbientSound();
    };
  }, []);

  const handleToggleAmbient = useCallback(() => {
    setAmbientEnabled((prev) => {
      const next = !prev;
      // Trigger directly inside user click so browser unlocks Web Audio cleanly
      updateAmbientSound({
        enabled: next,
        weather: resolvedVideoWeather,
        volume: ambientVolume,
        ducking: isActivelySpeaking && !isRoleplayTurn,
      });
      return next;
    });
  }, [ambientVolume, isActivelySpeaking, isRoleplayTurn, resolvedVideoWeather]);

  useEffect(() => {
    setRevealRoleplayText(false);
  }, [currentItem?.id, roleplaySpeaker]);

  useEffect(() => {
    if (stagePhase === 'ended' && prevPhaseRef.current !== 'ended') {
      setCelebrationKey((k) => k + 1);
      playCelebrationFanfareFx();
    }
    prevPhaseRef.current = stagePhase;
  }, [stagePhase]);

  useEffect(() => {
    if (!hasInteracted && !isPlaying && stagePhase !== 'ended') return;
    const nextWatched = Math.max(maxWatchedCount, safeIndex + 1);
    if (nextWatched !== maxWatchedCount) {
      setMaxWatchedCount(nextWatched);
    }
    const isCompleted = stagePhase === 'ended' || (items.length > 0 && nextWatched >= items.length);
    onProgress?.(nextWatched, isCompleted);
  }, [hasInteracted, isPlaying, stagePhase, safeIndex, maxWatchedCount, items.length, onProgress]);

  useEffect(() => {
    if (!isPlaying || !currentItem) {
      setShadowCountdown(null);
      shadowContinueRef.current = null;
      setStagePhase((prev) => (prev === 'ended' ? 'ended' : 'idle'));
      return;
    }

    const controller = new AbortController();
    const { signal } = controller;

    const runSlide = async () => {
      setShadowCountdown(null);
      shadowContinueRef.current = null;
      setStagePhase('word');

      const roleplayTurnNow = Boolean(
        isDictation &&
          roleplaySpeaker &&
          currentItem.speaker &&
          currentItem.speaker.trim().toLowerCase() === roleplaySpeaker.trim().toLowerCase()
      );

      if (isDictation) {
        if (roleplayTurnNow) {
          // Silent pause matching natural sentence duration so student reads aloud
          const spanSec =
            typeof currentItem.startSec === 'number' &&
            typeof currentItem.endSec === 'number' &&
            currentItem.endSec > currentItem.startSec
              ? currentItem.endSec - currentItem.startSec
              : Math.max(2, currentItem.en.length * 0.085);
          const ok = await waitMs(Math.round((spanSec * 1000) / Math.max(rate, 0.5)), signal);
          if (!ok || signal.aborted) return;
        } else {
          await playItemSegmentPromise({
            item: currentItem,
            audioUrl,
            accent,
            rate,
            signal,
          });
          if (signal.aborted) return;
          const okPause = await waitMs(110, signal);
          if (!okPause || signal.aborted) return;
        }
      } else {
        await speakEnglishPromise(currentItem.en, rate, signal);
        if (signal.aborted) return;

        const okAfterWord = await waitMs(550, signal);
        if (!okAfterWord || signal.aborted) return;

        if (readExample && currentItem.example) {
          setStagePhase('example');
          await speakEnglishPromise(currentItem.example, rate, signal);
          if (signal.aborted) return;

          const okAfterEx = await waitMs(850, signal);
          if (!okAfterEx || signal.aborted) return;
        } else {
          const okShort = await waitMs(1100, signal);
          if (!okShort || signal.aborted) return;
        }
      }

      // In 2D cloze / 3-step mode, never auto-advance until blind-listen finishes and every blank is filled
      if (isBlind3 && blind3Step === 'listen') {
        setClozeFlowStatus('waiting');
        setIsPlaying(false);
        setStagePhase('idle');
        return;
      }
      if (isClozeMode || (isBlind3 && blind3Step === 'cloze')) {
        const hasUnsolvedInCurrent = currentClozeBlankKeys.some(
          (k) => !cartoonClozeSolvedRef.current[k]
        );
        if (hasUnsolvedInCurrent) {
          setClozeFlowStatus('waiting');
          setIsPlaying(false);
          setStagePhase('idle');
          return;
        }
      }

      // Loop handling
      if (loopMode === 'infinite') {
        await waitMs(220, signal);
        if (signal.aborted) return;
        runSlide();
        return;
      }
      if (loopMode === 'single' && singleLoopPendingRef.current) {
        singleLoopPendingRef.current = false;
        await waitMs(220, signal);
        if (signal.aborted) return;
        runSlide();
        return;
      }

      // Shadowing pause handling
      if (shadowPauseSec !== 0) {
        setStagePhase('shadow');
        if (shadowPauseSec === -1) {
          setShadowCountdown(null);
          await new Promise<void>((resolve) => {
            const onAbort = () => {
              shadowContinueRef.current = null;
              resolve();
            };
            signal.addEventListener('abort', onAbort, { once: true });
            shadowContinueRef.current = () => {
              signal.removeEventListener('abort', onAbort);
              shadowContinueRef.current = null;
              resolve();
            };
          });
          if (signal.aborted) return;
        } else {
          let skipped = false;
          for (let s = shadowPauseSec; s > 0; s -= 1) {
            if (signal.aborted || skipped) break;
            setShadowCountdown(s);
            const ok = await new Promise<boolean>((resolve) => {
              const timer = window.setTimeout(() => {
                signal.removeEventListener('abort', onAbort);
                shadowContinueRef.current = null;
                resolve(true);
              }, 1000);
              const onAbort = () => {
                window.clearTimeout(timer);
                shadowContinueRef.current = null;
                resolve(false);
              };
              signal.addEventListener('abort', onAbort, { once: true });
              shadowContinueRef.current = () => {
                window.clearTimeout(timer);
                signal.removeEventListener('abort', onAbort);
                shadowContinueRef.current = null;
                skipped = true;
                resolve(true);
              };
            });
            if (!ok || signal.aborted) return;
          }
          setShadowCountdown(null);
        }
      }

      singleLoopPendingRef.current = loopMode === 'single';
      if (safeIndex + 1 < items.length) {
        onIndexChange(safeIndex + 1);
      } else {
        setIsPlaying(false);
        setStagePhase('ended');
      }
    };

    void runSlide();

    return () => {
      controller.abort();
      shadowContinueRef.current = null;
      stopDictationAudio();
    };
  }, [
    isPlaying,
    safeIndex,
    currentItem?.id,
    rate,
    readExample,
    items.length,
    onIndexChange,
    isDictation,
    audioUrl,
    accent,
    loopMode,
    shadowPauseSec,
    roleplaySpeaker,
    isClozeMode,
    isBlind3,
    blind3Step,
    currentClozeBlankKeys,
  ]);

  useEffect(() => {
    if (isDictation && audioUrl) {
      preloadDictationAudio(audioUrl);
    }
  }, [isDictation, audioUrl]);

  useEffect(() => {
    if (!isDictation || !isActivelySpeaking || !currentItem || isRoleplayTurn) {
      setSegmentProgress(0);
      setAudioAmplitude(null);
      return;
    }

    setSegmentProgress(0);
    setAudioAmplitude(null);
    const startedAt = Date.now();
    const hasAudioSlice =
      Boolean(audioUrl) &&
      typeof currentItem.startSec === 'number' &&
      typeof currentItem.endSec === 'number' &&
      currentItem.endSec > currentItem.startSec;

    const startSec = currentItem.startSec ?? 0;
    const endSec = currentItem.endSec ?? startSec;
    const sliceSpan = Math.max(0.35, endSec - startSec);
    const estDurationMs = hasAudioSlice
      ? (sliceSpan * 1000) / Math.max(rate, 0.5)
      : Math.max(1200, (currentItem.en.length * 80) / Math.max(rate, 0.5));

    let rafId = 0;
    let lastTick = 0;
    const tick = (now: number) => {
      if (now - lastTick >= 35) {
        lastTick = now;
        if (hasAudioSlice) {
          const cur = getSharedAudioCurrentTime();
          if (cur !== null) {
            const ratio = Math.min(1, Math.max(0, (cur - startSec) / sliceSpan));
            setSegmentProgress(ratio);
            setAudioAmplitude(getSharedAudioAmplitude());
            rafId = window.requestAnimationFrame(tick);
            return;
          }
        }
        const elapsed = Date.now() - startedAt;
        setSegmentProgress(Math.min(0.98, Math.max(0, elapsed / estDurationMs)));
        setAudioAmplitude(null);
      }
      rafId = window.requestAnimationFrame(tick);
    };
    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
    };
  }, [
    isDictation,
    isActivelySpeaking,
    isRoleplayTurn,
    currentItem?.id,
    currentItem?.startSec,
    currentItem?.endSec,
    currentItem?.en,
    audioUrl,
    rate,
  ]);

  useEffect(() => {
    return () => {
      clozeAdvanceCtrlRef.current?.abort();
      singleReplayCtrlRef.current?.abort();
      stopDictationAudio();
      stopSpeaking();
    };
  }, []);

  const handleTogglePlay = useCallback(() => {
    setHasInteracted(true);
    abortClozeAdvance();
    singleReplayCtrlRef.current?.abort();
    setIsReplayingSingle(false);
    if (stagePhase === 'shadow' && shadowContinueRef.current) {
      shadowContinueRef.current();
      return;
    }
    if (stagePhase === 'ended') {
      singleLoopPendingRef.current = loopMode === 'single';
      onIndexChange(0);
      setStagePhase('word');
      setIsPlaying(true);
      return;
    }
    if (isPlaying) {
      stopDictationAudio();
      setIsPlaying(false);
    } else {
      if (ambientEnabled) {
        updateAmbientSound({
          enabled: true,
          weather: resolvedVideoWeather,
          volume: ambientVolume,
          ducking: !isRoleplayTurn,
        });
      }
      singleLoopPendingRef.current = loopMode === 'single';
      setIsPlaying(true);
    }
  }, [abortClozeAdvance, ambientEnabled, ambientVolume, isPlaying, isRoleplayTurn, loopMode, onIndexChange, resolvedVideoWeather, stagePhase]);

  const handleJump = useCallback(
    (nextIdx: number) => {
      setHasInteracted(true);
      abortClozeAdvance();
      singleReplayCtrlRef.current?.abort();
      setIsReplayingSingle(false);
      stopDictationAudio();
      setShadowCountdown(null);
      shadowContinueRef.current = null;
      singleLoopPendingRef.current = loopMode === 'single';
      setStagePhase('idle');
      onIndexChange(Math.min(Math.max(0, nextIdx), items.length - 1));
    },
    [abortClozeAdvance, items.length, loopMode, onIndexChange]
  );

  const handleReplaySlide = useCallback(() => {
    if (!currentItem) return;
    setHasInteracted(true);
    abortClozeAdvance();
    singleReplayCtrlRef.current?.abort();
    stopDictationAudio();
    setStagePhase('word');
    if (isPlaying) {
      setIsPlaying(false);
      window.setTimeout(() => setIsPlaying(true), 30);
    } else if (isDictation) {
      const ctrl = new AbortController();
      singleReplayCtrlRef.current = ctrl;
      setIsReplayingSingle(true);
      void playItemSegmentPromise({
        item: currentItem,
        audioUrl,
        accent,
        rate,
        signal: ctrl.signal,
      }).finally(() => {
        if (singleReplayCtrlRef.current === ctrl) {
          setIsReplayingSingle(false);
          setStagePhase('idle');
        }
      });
    } else {
      void speakEnglishPromise(currentItem.en, rate);
    }
  }, [abortClozeAdvance, accent, audioUrl, currentItem, isDictation, isPlaying, rate]);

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

  const handleToggleFullscreen = useCallback(async () => {
    if (document.fullscreenElement) {
      try {
        await document.exitFullscreen();
      } catch {
        setIsNativeFullscreen(false);
      }
      setIsCssFullscreen(false);
      return;
    }
    if (isCssFullscreen) {
      setIsCssFullscreen(false);
      return;
    }
    const target = stageWrapperRef.current;
    if (target && typeof target.requestFullscreen === 'function') {
      try {
        await target.requestFullscreen();
        return;
      } catch {
        // Fallback cleanly to CSS viewport overlay when iframe blocks native fullscreen
      }
    }
    setIsCssFullscreen(true);
  }, [isCssFullscreen]);

  useEffect(() => {
    const onFullscreenChange = () => {
      const active = Boolean(document.fullscreenElement && document.fullscreenElement === stageWrapperRef.current);
      setIsNativeFullscreen(active);
      if (active) setIsCssFullscreen(false);
    };
    document.addEventListener('fullscreenchange', onFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', onFullscreenChange);
  }, []);

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (isTypingTarget(e.target) || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.code === 'Escape' && isCssFullscreen) {
        e.preventDefault();
        setIsCssFullscreen(false);
        return;
      }
      if (e.code === 'Space') {
        e.preventDefault();
        handleTogglePlay();
      } else if (e.code === 'ArrowLeft') {
        e.preventDefault();
        if (safeIndex > 0) handleJump(safeIndex - 1);
      } else if (e.code === 'ArrowRight') {
        e.preventDefault();
        if (safeIndex < items.length - 1) handleJump(safeIndex + 1);
      } else if (e.code === 'KeyR') {
        e.preventDefault();
        handleReplaySlide();
      } else if (e.code === 'KeyL') {
        e.preventDefault();
        handleCycleLoop();
      } else if (e.code === 'KeyF') {
        e.preventDefault();
        void handleToggleFullscreen();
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
      } else if (e.code === 'KeyM' && currentItem) {
        e.preventDefault();
        handleToggleStar(currentItem.id);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    currentItem,
    handleCycleLoop,
    handleJump,
    handleReplaySlide,
    handleToggleFullscreen,
    handleTogglePlay,
    handleToggleStar,
    isCssFullscreen,
    items.length,
    safeIndex,
  ]);

  const starredSet = useMemo(() => new Set(starredIds), [starredIds]);
  const filteredEntries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return items
      .map((item, idx) => ({ item, idx }))
      .filter(({ item }) => {
        if (onlyStarred && !starredSet.has(item.id)) return false;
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
  }, [items, onlyStarred, searchQuery, speakerFilter, starredSet]);

  if (!currentItem) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-8 text-center">
        <p className="text-sm text-slate-600">Chưa có nội dung để phát.</p>
      </div>
    );
  }

  const progressPercent = Math.round(((safeIndex + 1) / items.length) * 100);
  const exampleSegments = currentItem.example
    ? splitExampleHighlights(currentItem.example, currentItem)
    : [];
  const isCartoonStage =
    SITCOM_ENABLED &&
    isDictation &&
    (dictationStyle === 'cartoon' || dictationStyle === 'cloze' || dictationStyle === 'blind3');
  const showEnSub = subtitleMode === 'both' || subtitleMode === 'en';
  const showViSub = subtitleMode === 'both' || subtitleMode === 'vi';
  const isCurrentStarred = starredSet.has(currentItem.id);
  const shouldBlurRoleplay = isRoleplayTurn && !revealRoleplayText;

  return (
    <>
      <FireworksOverlay active={stagePhase === 'ended' || celebrationKey > 0} triggerKey={celebrationKey} />
      <section className="bg-white border border-slate-200 rounded-xl p-3 sm:p-5 space-y-3.5">
        <div
          ref={stageWrapperRef}
          className={`relative flex flex-col overflow-hidden ${
            isFullscreen
              ? 'fixed inset-0 z-50 bg-[#1B140F] text-white justify-between p-2 sm:p-4 rounded-none'
              : `w-full rounded-2xl shadow-md justify-between ${
                  isCartoonStage
                    ? 'bg-[#2D2118] text-white border border-amber-950/20'
                    : 'min-h-[360px] sm:aspect-video bg-gradient-to-br from-[#0B2545] via-[#133C68] to-[#1769AA] text-white'
                }`
          }`}
        >
          <div
            style={
              !isCartoonStage
                ? { background: getTimeStageGradient(resolvedTimeOfDay, resolvedVideoWeather) }
                : undefined
            }
            className={`relative flex flex-col justify-between overflow-hidden transition-[background] duration-700 ${
              isFullscreen
                ? isCartoonStage
                  ? 'w-full max-w-[min(100%,calc((100vh-118px)*1376/768))] mx-auto my-auto rounded-2xl bg-[#2D2118] shadow-2xl border border-amber-100/15'
                  : 'flex-1 min-h-0 w-full max-w-6xl mx-auto rounded-2xl shadow-2xl'
                : 'w-full flex-1'
            }`}
          >
          {!isCartoonStage && (
            <>
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-20 -right-20 w-72 h-72 rounded-full bg-sky-400/15 blur-3xl"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-24 -left-20 w-72 h-72 rounded-full bg-indigo-400/15 blur-3xl"
              />
              <div className="pointer-events-none absolute inset-0 z-0">
                <SceneTimeOfDayLayer
                  timeOfDay={resolvedTimeOfDay}
                  scene={currentSceneId}
                  indoor={currentSceneIsIndoor}
                  variant="video"
                />
              </div>
              <div className="pointer-events-none absolute inset-0 z-0">
                <SceneWeatherLayer
                  weather={resolvedVideoWeather}
                  variant="video"
                  indoor={currentSceneIsIndoor}
                  scene={currentSceneId}
                />
              </div>
              {(resolvedVideoWeather !== 'clear' || resolvedTimeOfDay !== 'day') && (
                <div className="pointer-events-none absolute top-14 left-4 z-20 hidden sm:flex items-center gap-1.5">
                  {resolvedTimeOfDay !== 'day' && (
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-md bg-[#0B1220]/55 backdrop-blur-xs border border-white/15 text-[11px] font-semibold text-amber-100">
                      {TIME_OF_DAY_BADGES[resolvedTimeOfDay]}
                    </span>
                  )}
                  {resolvedVideoWeather !== 'clear' && (
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-md bg-[#0B1220]/55 backdrop-blur-xs border border-white/15 text-[11px] font-semibold text-amber-100">
                      {WEATHER_BADGES[resolvedVideoWeather]}
                    </span>
                  )}
                </div>
              )}
            </>
          )}

          {/* Top video overlay header */}
          <div
            className={`${
              isCartoonStage ? 'absolute top-0 inset-x-0' : 'relative'
            } z-30 px-3.5 sm:px-6 pt-3 sm:pt-4 flex flex-wrap items-center justify-between gap-2`}
          >
            <div className="flex items-center gap-2 min-w-0">
              <span
                className={`px-2.5 py-1 rounded-md text-[11px] sm:text-xs font-semibold truncate ${
                  isCartoonStage
                    ? 'bg-[#FFFDF8]/92 text-[#36241B] border border-[#36241B]/20 shadow-xs'
                    : 'bg-[#0B1220]/75 backdrop-blur-xs text-white border border-white/20'
                }`}
              >
                {deckTitle}
              </span>
              <span
                className={`text-[11px] sm:text-xs font-mono font-bold tabular-nums shrink-0 ${
                  isCartoonStage
                    ? 'px-2 py-0.5 rounded-md bg-[#FFFDF8]/88 text-[#36241B] border border-[#36241B]/15'
                    : 'px-2 py-0.5 rounded-md bg-[#0B1220]/75 text-white border border-white/20'
                }`}
              >
                {safeIndex + 1}/{items.length}
              </span>
              {isCartoonCloze && totalCartoonClozeBlanks > 0 && (
                <span className="px-2 py-0.5 rounded-md bg-amber-300/95 text-[#36241B] border border-[#36241B]/25 text-[11px] sm:text-xs font-mono font-bold tabular-nums shrink-0 shadow-xs">
                  Đục lỗ {solvedCartoonClozeCount}/{totalCartoonClozeBlanks}
                </span>
              )}
            </div>

            <div className="flex items-center shrink-0">
              <button
                type="button"
                onClick={() => void handleToggleFullscreen()}
                aria-pressed={isFullscreen}
                title={isFullscreen ? 'Thoát toàn màn hình (F hoặc Esc)' : 'Phóng to toàn màn hình (F)'}
                className={`inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1 rounded-md text-[11px] font-extrabold transition-colors whitespace-nowrap shrink-0 border shadow-xs ${
                  isFullscreen
                    ? 'bg-amber-400 text-slate-950 border-amber-500 hover:bg-amber-300'
                    : isCartoonStage
                    ? 'bg-[#36241B]/92 text-[#FFFDF8] border-[#36241B] hover:bg-[#4F3629]'
                    : 'bg-amber-400 text-slate-950 border-amber-300 hover:bg-amber-300'
                }`}
              >
                {isFullscreen ? (
                  <Minimize2 className="w-3.5 h-3.5 shrink-0" />
                ) : (
                  <Maximize2 className="w-3.5 h-3.5 shrink-0" />
                )}
                <span>{isFullscreen ? 'Thoát phóng to' : 'Toàn màn hình'}</span>
              </button>
            </div>
          </div>

          {/* Roleplay Mute Notice Banner */}
          {isRoleplayTurn && (
            <div className="pointer-events-none absolute top-14 left-4 z-30 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-violet-950/88 text-violet-100 border border-violet-400/40 text-xs font-semibold backdrop-blur-xs">
              <VolumeX className="w-3.5 h-3.5 shrink-0" />
              <span>Lượt của {roleplaySpeaker} — Đã tắt tiếng để em đọc</span>
            </div>
          )}

          {/* Shadowing Pause Overlay */}
          {stagePhase === 'shadow' && (
            <div className="absolute top-14 right-4 z-30 flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-950/90 border border-emerald-400/50 text-white shadow-md backdrop-blur-xs">
              <span className="text-xs font-semibold">
                {shadowCountdown !== null ? (
                  <>
                    Shadowing: lặp lại trong{' '}
                    <span className="font-mono font-bold text-emerald-300 tabular-nums">
                      {shadowCountdown}s
                    </span>
                  </>
                ) : (
                  'Đọc to xong bấm Tiếp tục'
                )}
              </span>
              <button
                type="button"
                onClick={() => shadowContinueRef.current?.()}
                className="px-2.5 py-1 rounded-md bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-[11px] font-bold transition-colors whitespace-nowrap"
              >
                Tiếp tục
              </button>
            </div>
          )}

          {/* 2D Cloze Flow Status Pill */}
          {isCartoonCloze && stagePhase !== 'shadow' && clozeFlowStatus !== 'idle' && (
            <div
              className={`pointer-events-none absolute top-14 right-4 z-30 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-bold shadow-md backdrop-blur-xs ${
                clozeFlowStatus === 'replaying'
                  ? 'bg-emerald-950/90 text-emerald-100 border-emerald-400/50'
                  : 'bg-amber-950/88 text-amber-100 border-amber-400/45'
              }`}
            >
              {clozeFlowStatus === 'replaying' ? (
                <>
                  <Volume2 className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
                  <span>Đã điền hết — đang đọc lại rồi chuyển câu...</span>
                </>
              ) : isBlind3 && blind3Step === 'listen' ? (
                <>
                  <Headphones className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                  <span>Bước 1: Nghe mù — bấm &ldquo;Điền từ&rdquo; khi sẵn sàng</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                  <span>
                    Điền hết {currentClozeSolvedCount}/{currentClozeBlankKeys.length} ô để nghe lại &amp; chuyển câu
                  </span>
                </>
              )}
            </div>
          )}

          {/* Clean-solve Combo Badge on 2D Stage */}
          <AnimatePresence>
            {isCartoonStage && isCartoonCloze && clozeCombo >= 2 && (
              <motion.div
                key={`combo-${clozeCombo}`}
                initial={{ opacity: 0, scale: 0.72, y: 8 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.85, y: 6 }}
                transition={{ type: 'spring', stiffness: 420, damping: 20 }}
                className="pointer-events-none absolute bottom-3 left-3 z-30 inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-gradient-to-r from-amber-400 to-orange-400 border-2 border-[#36241B] text-[#36241B] text-xs font-extrabold shadow-[0_3px_0_#36241B]"
              >
                <Flame className="w-3.5 h-3.5 fill-rose-600 text-rose-700 shrink-0" />
                <span>Combo ×{clozeCombo}</span>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Center animated stage */}
          {isCartoonStage ? (
            <div className="relative flex-1 flex flex-col">
              <DictationCartoonStage
                items={items}
                currentIndex={safeIndex}
                isSpeaking={isActivelySpeaking}
                segmentProgress={segmentProgress}
                audioAmplitude={audioAmplitude}
                cameraMode={cameraMode}
                transitionStyle={transitionStyle}
                weatherMode={weatherMode}
                timeOfDayMode={timeOfDayMode}
                showViSub={showViSub}
                showEnSub={showEnSub}
                isRoleplayTurn={isRoleplayTurn}
                accent={accent}
                deckTitle={deckTitle}
                clozeEnabled={isCartoonCloze}
                clozeMode={cartoonClozeMode}
                onClozeModeChange={setCartoonClozeMode}
                clozeSolvedMap={cartoonClozeSolved}
                onSolveClozeBlank={handleSolveCartoonBlank}
                onClozeWrongAttempt={handleClozeWrongAttempt}
                onClozeHintUsed={handleClozeHintUsed}
                onClozeInteract={handleCartoonClozeInteract}
                onReplayLine={handleReplaySlide}
                hideViUntilSolved={isCartoonCloze}
                clozeComplete={isCurrentClozeComplete}
                activeStep={isBlind3 ? blind3Step : null}
                onActiveStepChange={(st) => {
                  abortClozeAdvance();
                  setBlind3Step(st);
                  if (st === 'reveal') {
                    handleReplaySlide();
                  }
                }}
                clozeDifficulty={clozeDifficulty}
                presenterMode={presenterMode}
                teacherRevealAll={teacherRevealAll}
                overrideSceneId={sceneId}
              />
            </div>
          ) : (
            <div className="relative z-10 flex-1 flex items-center justify-center px-4 sm:px-10 py-6 sm:py-8">
              <AnimatePresence mode="wait">
                {isDictation ? (
                  <motion.div
                    key={currentItem.id}
                    initial={videoSlideMotion.initial}
                    animate={videoSlideMotion.animate}
                    exit={videoSlideMotion.exit}
                    transition={videoSlideMotion.transition}
                    className="w-full max-w-2xl text-center space-y-3"
                  >
                    {safeIndex > 0 && showEnSub && (
                      <p className="text-xs sm:text-sm text-sky-200/55 line-clamp-1">
                        {items[safeIndex - 1]?.en}
                      </p>
                    )}

                    <div className="flex items-center justify-center gap-2 text-xs text-sky-200/85">
                      {currentItem.speaker && (
                        <span className="font-bold text-amber-200">{currentItem.speaker}</span>
                      )}
                      {currentItem.speaker &&
                        typeof currentItem.startSec === 'number' &&
                        typeof currentItem.endSec === 'number' &&
                        currentItem.endSec > currentItem.startSec && <span aria-hidden="true">·</span>}
                      {typeof currentItem.startSec === 'number' &&
                        typeof currentItem.endSec === 'number' &&
                        currentItem.endSec > currentItem.startSec && (
                          <span className="font-mono tabular-nums">
                            {formatSecLabel(currentItem.startSec)} – {formatSecLabel(currentItem.endSec)}
                          </span>
                        )}
                    </div>

                    {subtitleMode === 'blind' ? (
                      <div className="py-6 space-y-2">
                        <p className="text-lg sm:text-2xl font-bold text-white/90">
                          Chế độ nghe mù
                        </p>
                        <p className="text-xs sm:text-sm text-sky-200/80">
                          Lắng nghe câu thoại và đoán nghĩa trước khi bấm E hoặc V để mở phụ đề.
                        </p>
                      </div>
                    ) : (
                      <>
                        {showEnSub && (
                          <div
                            onClick={() => {
                              if (shouldBlurRoleplay) setRevealRoleplayText(true);
                            }}
                            className={shouldBlurRoleplay ? 'cursor-pointer select-none' : ''}
                          >
                            <h2
                              className={`text-xl sm:text-3xl font-extrabold leading-snug tracking-tight text-white [text-wrap:balance] transition-[filter] duration-150 ${
                                shouldBlurRoleplay ? 'blur-md opacity-70' : ''
                              }`}
                            >
                              {shouldBlurRoleplay ? (
                                currentItem.en
                              ) : (
                                <ClickableSentence
                                  text={currentItem.en}
                                  accent={accent}
                                  wordClassName="hover:bg-amber-300/30 hover:text-amber-100"
                                  activeWordClassName="bg-amber-300 text-slate-950"
                                />
                              )}
                            </h2>
                            {shouldBlurRoleplay && (
                              <span className="inline-flex items-center gap-1 mt-1.5 text-xs font-semibold text-violet-200">
                                <Eye className="w-3.5 h-3.5" />
                                Bấm để xem gợi ý
                              </span>
                            )}
                          </div>
                        )}

                        {showViSub && currentItem.vi && (
                          <p className="text-sm sm:text-lg font-semibold text-amber-300 leading-relaxed [text-wrap:balance]">
                            {currentItem.vi}
                          </p>
                        )}
                      </>
                    )}

                    {safeIndex + 1 < items.length && showEnSub && (
                      <p className="pt-2 text-xs sm:text-sm text-sky-200/45 line-clamp-1">
                        Tiếp theo: {items[safeIndex + 1]?.en}
                      </p>
                    )}
                  </motion.div>
                ) : (
                  <motion.div
                    key={currentItem.id}
                    initial={videoSlideMotion.initial}
                    animate={videoSlideMotion.animate}
                    exit={videoSlideMotion.exit}
                    transition={videoSlideMotion.transition}
                    className={`w-full max-w-2xl flex flex-col ${
                      currentItem.image ? 'sm:flex-row sm:text-left text-center' : 'text-center'
                    } items-center justify-center gap-4 sm:gap-7`}
                  >
                    {currentItem.image && showEnSub && (
                      <motion.div
                        initial={{ scale: 0.82, rotate: -3 }}
                        animate={{
                          scale: 1,
                          rotate: 0,
                          y: isPlaying ? [0, -5, 0] : 0,
                        }}
                        transition={{
                          scale: { type: 'spring', stiffness: 260, damping: 20 },
                          y: isPlaying
                            ? { repeat: Infinity, duration: 2.6, ease: 'easeInOut' }
                            : { duration: 0.2 },
                        }}
                        className="w-28 h-28 sm:w-44 sm:h-44 rounded-2xl bg-white p-2 sm:p-3 shadow-xl shrink-0 flex items-center justify-center"
                      >
                        <img
                          src={currentItem.image}
                          alt={currentItem.en}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-contain"
                        />
                      </motion.div>
                    )}

                    <div className="min-w-0 flex-1">
                      {subtitleMode === 'blind' ? (
                        <div className="py-4 space-y-2 text-center">
                          <p className="text-xl sm:text-2xl font-bold text-white/95">
                            Chế độ nghe mù
                          </p>
                          <p className="text-xs sm:text-sm text-sky-200/80">
                            Nghe từ phát âm và đoán nghĩa trước khi bật lại chữ.
                          </p>
                        </div>
                      ) : (
                        <>
                          {showEnSub && currentItem.pos && (
                            <motion.p
                              initial={{ opacity: 0 }}
                              animate={{ opacity: 1 }}
                              transition={{ delay: 0.08 }}
                              className="text-[11px] font-mono text-sky-200/90 mb-1"
                            >
                              {formatPos(currentItem.pos)}
                            </motion.p>
                          )}

                          {showEnSub && (
                            <motion.h2
                              initial={{ opacity: 0, y: 8 }}
                              animate={{ opacity: 1, y: 0 }}
                              transition={{ delay: 0.06, duration: 0.3 }}
                              className={`text-2xl sm:text-4xl font-extrabold tracking-tight [text-wrap:balance] ${
                                stagePhase === 'word' ? 'text-sky-100' : 'text-white'
                              }`}
                            >
                              <ClickableSentence
                                text={currentItem.en}
                                accent={accent}
                                wordClassName="hover:bg-amber-300/30 hover:text-amber-100"
                                activeWordClassName="bg-amber-300 text-slate-950"
                              />
                            </motion.h2>
                          )}

                          {showEnSub && currentItem.ipa && (
                            <motion.p
                              initial={{ opacity: 0 }}
                              animate={{ opacity: 1 }}
                              transition={{ delay: 0.14 }}
                              className="mt-1 font-mono text-xs sm:text-sm text-sky-200"
                            >
                              {currentItem.ipa}
                            </motion.p>
                          )}

                          {showViSub && (
                            <motion.p
                              initial={{ opacity: 0, y: 6 }}
                              animate={{ opacity: 1, y: 0 }}
                              transition={{ delay: 0.2, duration: 0.3 }}
                              className="mt-2 sm:mt-2.5 text-lg sm:text-2xl font-bold text-amber-300 [text-wrap:balance]"
                            >
                              {currentItem.vi}
                            </motion.p>
                          )}

                          {showEnSub && currentItem.example && (
                            <motion.div
                              initial={{ opacity: 0, y: 6 }}
                              animate={{ opacity: 1, y: 0 }}
                              transition={{ delay: 0.32, duration: 0.35 }}
                              className={`mt-3 rounded-xl px-3.5 py-2.5 transition-colors ${
                                stagePhase === 'example'
                                  ? 'bg-white/18 border border-amber-300/40'
                                  : 'bg-white/10 border border-white/10'
                              }`}
                            >
                              <p className="text-xs sm:text-sm leading-relaxed text-sky-50">
                                {exampleSegments.map((seg, i) =>
                                  seg.bold ? (
                                    <strong key={i} className="font-bold text-amber-200">
                                      {seg.text}
                                    </strong>
                                  ) : (
                                    <span key={i}>{seg.text}</span>
                                  )
                                )}
                              </p>
                              {showViSub && currentItem.exampleVi && (
                                <p className="mt-1 text-[11px] sm:text-xs text-sky-200/90">
                                  {currentItem.exampleVi}
                                </p>
                              )}
                            </motion.div>
                          )}
                        </>
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          )}

          {/* Bottom stage progress bar */}
          <div
            className={`${
              isCartoonStage
                ? 'relative z-30 bg-[#2C1F17]/95 text-[#FFF8EE] px-4 sm:px-6 py-2.5 border-t border-amber-100/10'
                : 'relative z-10 px-4 sm:px-6 pb-3.5'
            }`}
          >
            <div className="flex items-center justify-between gap-2 text-[11px] text-amber-100/90 mb-1.5">
              <div className="flex items-center gap-2 min-w-0">
                <span className="truncate">
                  {clozeFlowStatus === 'replaying'
                    ? 'Đã điền hết câu này! Đang đọc lại cả câu rồi chuyển sang câu tiếp...'
                    : stagePhase === 'word'
                    ? isRoleplayTurn
                      ? `Lượt của ${roleplaySpeaker} — em tự đọc to nhé...`
                      : isDictation
                      ? `Đang phát câu ${safeIndex + 1}/${items.length}...`
                      : 'Đang đọc từ vựng...'
                    : stagePhase === 'example'
                    ? 'Đang đọc câu ví dụ...'
                    : stagePhase === 'shadow'
                    ? shadowCountdown !== null
                      ? `Tạm dừng Shadowing (${shadowCountdown}s)...`
                      : 'Tạm dừng Shadowing — bấm Tiếp tục khi đọc xong'
                    : stagePhase === 'ended'
                    ? 'Hoàn thành xuất sắc bài nghe!'
                    : isDictation
                    ? isCartoonStage
                      ? isCartoonCloze
                        ? clozeFlowStatus === 'waiting' && isBlind3 && blind3Step === 'listen'
                          ? 'Bước 1: Nghe mù xong — bấm Điền từ trong bong bóng thoại để tiếp tục'
                          : clozeFlowStatus === 'waiting' && !isCurrentClozeComplete
                          ? `Đã dừng · Hãy điền hết ${currentClozeSolvedCount}/${currentClozeBlankKeys.length} ô của câu này để nghe lại & chuyển câu`
                          : `${isBlind3 ? '3 bước 2D' : 'Đục lỗ 2D'}: câu này ${currentClozeSolvedCount}/${currentClozeBlankKeys.length} ô · cả bài ${solvedCartoonClozeCount}/${totalCartoonClozeBlanks}${clozeCombo >= 2 ? ` · Combo ×${clozeCombo}` : ''}`
                        : 'Bấm Phát để xem hoạt hình 2D · Bấm vào từng từ để nghe phát âm'
                      : 'Bấm Phát để nghe cả bài kèm phụ đề từng câu'
                    : 'Bấm Phát để tự động trình chiếu & đọc bài'}
                </span>
                {stagePhase === 'ended' && (
                  <button
                    type="button"
                    onClick={() => {
                      setCelebrationKey((k) => k + 1);
                      playCelebrationFanfareFx();
                    }}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-400/25 border border-amber-300/40 text-amber-200 font-semibold hover:bg-amber-400/35 transition-colors shrink-0"
                  >
                    <Trophy className="w-3 h-3 text-amber-300" />
                    <span>Pháo hoa</span>
                    <Sparkles className="w-3 h-3 text-amber-300" />
                  </button>
                )}
              </div>
              <span className="font-mono tabular-nums shrink-0">{progressPercent}%</span>
            </div>
            <div
              role="slider"
              tabIndex={0}
              aria-label="Thanh tiến độ bài nghe"
              aria-valuemin={1}
              aria-valuemax={items.length}
              aria-valuenow={safeIndex + 1}
              title="Bấm để nhảy tới câu tương ứng"
              onClick={(e) => {
                const rect = e.currentTarget.getBoundingClientRect();
                if (rect.width <= 0) return;
                const ratio = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
                const targetIdx = Math.min(items.length - 1, Math.floor(ratio * items.length));
                handleJump(targetIdx);
              }}
              onKeyDown={(e) => {
                if (e.key === 'ArrowRight') {
                  e.preventDefault();
                  handleJump(safeIndex + 1);
                } else if (e.key === 'ArrowLeft') {
                  e.preventDefault();
                  handleJump(safeIndex - 1);
                }
              }}
              className="relative w-full h-3 py-0.5 cursor-pointer group focus:outline-none flex items-center"
            >
              <div className="w-full h-1.5 bg-white/20 rounded-full overflow-hidden group-hover:h-2 transition-[height]">
                <motion.div
                  className="w-full h-full bg-amber-400 rounded-full will-change-transform"
                  style={{ transformOrigin: 'left' }}
                  initial={false}
                  animate={{ scaleX: progressPercent / 100 }}
                  transition={{ duration: 0.25, ease: 'easeOut' }}
                />
              </div>
              {items.map((it, idx) =>
                starredSet.has(it.id) ? (
                  <span
                    key={`smk-${it.id}`}
                    aria-hidden="true"
                    style={{ left: `${((idx + 0.5) / items.length) * 100}%` }}
                    className="pointer-events-none absolute -translate-x-1/2 w-1.5 h-3 rounded-full bg-amber-300 border border-[#2C1F17]"
                  />
                ) : null
              )}
            </div>
          </div>
          </div>

          {/* Floating compact controls inside fullscreen so teachers/students never need to exit fullscreen */}
          {isFullscreen && (
            <div className="mt-2.5 mx-auto w-full max-w-4xl flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-xl bg-slate-900/92 backdrop-blur-sm border border-white/15 text-white shadow-xl">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => handleJump(safeIndex - 1)}
                  disabled={safeIndex === 0}
                  aria-label="Câu trước"
                  className="p-2 rounded-lg text-slate-200 hover:text-white hover:bg-slate-800 disabled:opacity-35 transition-colors"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <button
                  type="button"
                  onClick={handleTogglePlay}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs sm:text-sm font-bold text-slate-950 bg-amber-400 hover:bg-amber-300 transition-colors whitespace-nowrap"
                >
                  {stagePhase === 'shadow' ? (
                    <>
                      <Play className="w-4 h-4 fill-current" />
                      Tiếp tục
                    </>
                  ) : isPlaying ? (
                    <>
                      <Pause className="w-4 h-4 fill-current" />
                      Tạm dừng
                    </>
                  ) : (
                    <>
                      <Play className="w-4 h-4 fill-current" />
                      Phát
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => handleJump(safeIndex + 1)}
                  disabled={safeIndex >= items.length - 1}
                  aria-label="Câu tiếp theo"
                  className="p-2 rounded-lg text-slate-200 hover:text-white hover:bg-slate-800 disabled:opacity-35 transition-colors"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
                <button
                  type="button"
                  onClick={handleReplaySlide}
                  title="Nghe lại câu này (R)"
                  className="inline-flex items-center gap-1 px-2.5 py-2 rounded-lg text-xs font-semibold text-slate-200 hover:text-white hover:bg-slate-800 transition-colors whitespace-nowrap"
                >
                  <Volume2 className="w-4 h-4 text-sky-400" />
                  <span className="hidden sm:inline">Nghe lại</span>
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    setSubtitleMode((m) =>
                      m === 'both' ? 'en' : m === 'en' ? 'vi' : m === 'vi' ? 'blind' : 'both'
                    )
                  }
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-slate-800 hover:bg-slate-700 border border-slate-700 whitespace-nowrap"
                >
                  <Captions className="w-3.5 h-3.5 text-amber-300" />
                  <span>
                    {subtitleMode === 'both'
                      ? 'EN+VI'
                      : subtitleMode === 'en'
                      ? 'Chỉ EN'
                      : subtitleMode === 'vi'
                      ? 'Chỉ VI'
                      : 'Nghe mù'}
                  </span>
                </button>
                {isCartoonStage && (
                  <>
                    <button
                      type="button"
                      onClick={() => setCameraMode((m) => (m === 'dynamic' ? 'wide' : 'dynamic'))}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-slate-800 hover:bg-slate-700 border border-slate-700 whitespace-nowrap shrink-0"
                    >
                      <Camera className="w-3.5 h-3.5 text-sky-300" />
                      <span>{cameraMode === 'dynamic' ? 'Góc động' : 'Toàn cảnh'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (isClozeMode) {
                          setDictationStyle('cartoon');
                        } else {
                          setDictationStyle('cloze');
                          if (subtitleMode === 'blind' || subtitleMode === 'vi') {
                            setSubtitleMode('both');
                          }
                        }
                      }}
                      aria-pressed={isClozeMode}
                      className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold border whitespace-nowrap shrink-0 transition-colors ${
                        isClozeMode
                          ? 'bg-amber-400 text-slate-950 border-amber-300'
                          : 'bg-slate-800 hover:bg-slate-700 border-slate-700 text-slate-200'
                      }`}
                    >
                      <Sparkles className="w-3.5 h-3.5 shrink-0" />
                      <span>Đục lỗ</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (isBlind3) {
                          setDictationStyle('cartoon');
                        } else {
                          setDictationStyle('blind3');
                        }
                      }}
                      aria-pressed={isBlind3}
                      className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold border whitespace-nowrap shrink-0 transition-colors ${
                        isBlind3
                          ? 'bg-emerald-400 text-slate-950 border-emerald-300'
                          : 'bg-slate-800 hover:bg-slate-700 border-slate-700 text-slate-200'
                      }`}
                    >
                      <Headphones className="w-3.5 h-3.5 shrink-0" />
                      <span>3 bước</span>
                    </button>
                    {isCartoonCloze && (
                      <div className="inline-flex items-center p-0.5 rounded-lg bg-slate-800 border border-amber-400/35 shrink-0">
                        <button
                          type="button"
                          onClick={() => setCartoonClozeMode('input')}
                          aria-pressed={cartoonClozeMode === 'input'}
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-bold transition-colors whitespace-nowrap ${
                            cartoonClozeMode === 'input'
                              ? 'bg-white text-slate-950'
                              : 'text-slate-300 hover:text-white'
                          }`}
                        >
                          <Keyboard className="w-3 h-3 shrink-0" />
                          <span>Gõ</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setCartoonClozeMode('mcq')}
                          aria-pressed={cartoonClozeMode === 'mcq'}
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-bold transition-colors whitespace-nowrap ${
                            cartoonClozeMode === 'mcq'
                              ? 'bg-white text-slate-950'
                              : 'text-slate-300 hover:text-white'
                          }`}
                        >
                          <ListChecks className="w-3 h-3 shrink-0" />
                          <span>Chọn</span>
                        </button>
                      </div>
                    )}
                  </>
                )}
                <button
                  type="button"
                  onClick={handleCycleWeather}
                  title="Đổi thời tiết"
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-slate-800 hover:bg-slate-700 border border-slate-700 whitespace-nowrap shrink-0"
                >
                  <WeatherIcon className="w-3.5 h-3.5 text-amber-300" />
                  <span>{WEATHER_LABELS[weatherMode]}</span>
                </button>
                <button
                  type="button"
                  onClick={handleCycleTimeOfDay}
                  title="Đổi ánh sáng theo giờ"
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-slate-800 hover:bg-slate-700 border border-slate-700 whitespace-nowrap shrink-0"
                >
                  <TimeIcon className="w-3.5 h-3.5 text-indigo-300" />
                  <span>{TIME_OF_DAY_LABELS[timeOfDayMode]}</span>
                </button>
                <button
                  type="button"
                  onClick={handleCycleTransition}
                  title="Đổi hiệu ứng chuyển cảnh"
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-slate-800 hover:bg-slate-700 border border-slate-700 whitespace-nowrap shrink-0"
                >
                  <Sparkles className="w-3.5 h-3.5 text-sky-300" />
                  <span>{TRANSITION_LABELS[transitionStyle]}</span>
                </button>
                <div className="inline-flex items-center gap-1.5 px-2 py-1 rounded-lg bg-slate-800 border border-slate-700 shrink-0">
                  <button
                    type="button"
                    onClick={handleToggleAmbient}
                    aria-pressed={ambientEnabled}
                    title={ambientEnabled ? 'Tắt âm thanh nền' : 'Bật âm thanh nền (mưa, chim hót, gió)'}
                    className={`inline-flex items-center gap-1 text-xs font-semibold whitespace-nowrap transition-colors ${
                      ambientEnabled ? 'text-emerald-300' : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    <Headphones className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Nền</span>
                  </button>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={Math.round(ambientVolume * 100)}
                    onChange={(e) => {
                      const nextVol = Number(e.target.value) / 100;
                      setAmbientVolume(nextVol);
                      if (nextVol > 0 && !ambientEnabled) setAmbientEnabled(true);
                    }}
                    aria-label="Âm lượng âm thanh nền"
                    className="w-14 h-1 accent-emerald-400 cursor-pointer"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => void handleToggleFullscreen()}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold bg-white/10 hover:bg-white/20 border border-white/20 text-white whitespace-nowrap"
                >
                  <Minimize2 className="w-3.5 h-3.5" />
                  <span>Thoát</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Transport & Study Controls */}
        <div className="bg-slate-900 text-white rounded-xl px-3.5 py-2.5 space-y-2.5">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5">
            <div className="flex items-center justify-center sm:justify-start gap-2">
              <button
                type="button"
                onClick={() => handleJump(safeIndex - 1)}
                disabled={safeIndex === 0}
                aria-label="Câu trước"
                className="p-2 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800 disabled:opacity-35 transition-colors"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>

              <button
                type="button"
                onClick={handleTogglePlay}
                className="inline-flex items-center justify-center gap-2 px-4 py-2 text-xs sm:text-sm font-bold text-slate-950 bg-amber-400 hover:bg-amber-300 rounded-lg transition-colors whitespace-nowrap"
              >
                {stagePhase === 'shadow' ? (
                  <>
                    <Play className="w-4 h-4 fill-current" />
                    Tiếp tục
                  </>
                ) : isPlaying ? (
                  <>
                    <Pause className="w-4 h-4 fill-current" />
                    Tạm dừng
                  </>
                ) : stagePhase === 'ended' ? (
                  <>
                    <RotateCcw className="w-4 h-4" />
                    Phát lại từ đầu
                  </>
                ) : (
                  <>
                    <Play className="w-4 h-4 fill-current" />
                    Phát video
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => handleJump(safeIndex + 1)}
                disabled={safeIndex >= items.length - 1}
                aria-label="Câu tiếp theo"
                className="p-2 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800 disabled:opacity-35 transition-colors"
              >
                <ChevronRight className="w-5 h-5" />
              </button>

              <button
                type="button"
                onClick={handleReplaySlide}
                title="Nghe lại câu này (Phím R)"
                className="inline-flex items-center gap-1 px-2.5 py-2 rounded-lg text-xs font-medium text-slate-200 hover:text-white hover:bg-slate-800 transition-colors whitespace-nowrap"
              >
                <Volume2 className="w-4 h-4 text-sky-400" />
                <span>Nghe lại</span>
              </button>
            </div>

            <div className="flex items-center justify-center sm:justify-end gap-1">
              <span className="text-[11px] text-slate-400 mr-1 hidden sm:inline">Tốc độ:</span>
              {VIDEO_SPEED_OPTIONS.map((speedOpt) => {
                const selected = rate === speedOpt;
                return (
                  <button
                    key={speedOpt}
                    type="button"
                    onClick={() => setRate(speedOpt)}
                    className={`px-2 py-1 rounded-md text-[11px] font-mono font-semibold transition-colors tabular-nums ${
                      selected
                        ? 'bg-[#1769AA] text-white'
                        : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                    }`}
                  >
                    {speedOpt}x
                  </button>
                );
              })}
              <button
                type="button"
                onClick={() => {
                  abortClozeAdvance();
                  singleReplayCtrlRef.current?.abort();
                  setIsReplayingSingle(false);
                  stopDictationAudio();
                  stopSpeaking();
                  setIsPlaying(false);
                  setStagePhase('idle');
                  onIndexChange(0);
                }}
                title="Về câu đầu tiên"
                aria-label="Về câu đầu tiên"
                className="ml-1 p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-800">
            <div className="flex flex-wrap items-center gap-2">
              <SubtitleModeBar mode={subtitleMode} onChange={setSubtitleMode} tone="dark" compact />
              <LoopControlButton loopMode={loopMode} onCycle={handleCycleLoop} tone="dark" />
              <ShadowingControl value={shadowPauseSec} onChange={setShadowPauseSec} tone="dark" />
              {isDictation && (
                <RoleplaySelector
                  speakers={uniqueSpeakers}
                  selectedSpeaker={roleplaySpeaker}
                  onChange={setRoleplaySpeaker}
                  tone="dark"
                />
              )}
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-800 border border-slate-700 shrink-0">
                <button
                  type="button"
                  onClick={handleToggleAmbient}
                  aria-pressed={ambientEnabled}
                  title={
                    ambientEnabled
                      ? 'Tắt âm thanh môi trường (mưa, chim hót, gió)'
                      : 'Bật âm thanh môi trường dịu nhẹ theo thời tiết'
                  }
                  className={`inline-flex items-center gap-1 text-[11px] font-semibold whitespace-nowrap transition-colors ${
                    ambientEnabled ? 'text-emerald-300' : 'text-slate-300 hover:text-white'
                  }`}
                >
                  <Headphones className="w-3.5 h-3.5" />
                  <span>{ambientEnabled ? 'Âm nền: Bật' : 'Âm nền'}</span>
                </button>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={Math.round(ambientVolume * 100)}
                  onChange={(e) => {
                    const nextVol = Number(e.target.value) / 100;
                    setAmbientVolume(nextVol);
                    if (nextVol > 0 && !ambientEnabled) {
                      setAmbientEnabled(true);
                      updateAmbientSound({
                        enabled: true,
                        weather: resolvedVideoWeather,
                        volume: nextVol,
                        ducking: isActivelySpeaking && !isRoleplayTurn,
                      });
                    }
                  }}
                  aria-label="Âm lượng âm thanh môi trường"
                  className="w-16 sm:w-20 h-1 accent-emerald-400 cursor-pointer"
                />
                <span className="text-[10px] font-mono text-slate-400 tabular-nums w-7 text-right">
                  {ambientEnabled ? `${Math.round(ambientVolume * 100)}%` : '0%'}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {onPracticeLine && (
                <button
                  type="button"
                  onClick={() => onPracticeLine(safeIndex)}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white transition-colors whitespace-nowrap"
                >
                  <PenLine className="w-3.5 h-3.5 text-amber-300" />
                  <span>{isDictation ? 'Chép câu này' : 'Gõ từ này'}</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setShowList((v) => !v)}
                aria-expanded={showList}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-slate-800 hover:bg-slate-700 border border-slate-700 text-sky-200 transition-colors whitespace-nowrap"
              >
                <span>{showList ? 'Ẩn danh sách' : `Danh sách (${items.length})`}</span>
              </button>
            </div>
          </div>

          {/* Moved out of the video frame: Display, Scene, Camera, Weather, Lighting, Transition & Library controls */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-800">
            <div className="flex flex-wrap items-center gap-1.5">
              {SITCOM_ENABLED && isDictation && (
                <div
                  role="group"
                  aria-label="Chế độ hiển thị"
                  className="inline-flex items-center p-0.5 rounded-lg bg-slate-800 border border-slate-700 shrink-0"
                >
                  <button
                    type="button"
                    onClick={() => setDictationStyle('subtitle')}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-bold transition-colors whitespace-nowrap shrink-0 ${
                      dictationStyle === 'subtitle'
                        ? 'bg-white text-[#1A3A5C]'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    <FileText className="w-3 h-3 shrink-0" />
                    <span>Phụ đề</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setDictationStyle('cartoon')}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-bold transition-colors whitespace-nowrap shrink-0 ${
                      dictationStyle === 'cartoon'
                        ? 'bg-amber-400 text-slate-950'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    <Clapperboard className="w-3 h-3 shrink-0" />
                    <span>2D</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setDictationStyle('cloze');
                      if (subtitleMode === 'blind' || subtitleMode === 'vi') {
                        setSubtitleMode('both');
                      }
                    }}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-bold transition-colors whitespace-nowrap shrink-0 ${
                      dictationStyle === 'cloze'
                        ? 'bg-sky-400 text-slate-950'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    <Sparkles className="w-3 h-3 shrink-0" />
                    <span>Đục lỗ 2D</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setDictationStyle('blind3');
                    }}
                    title="Nghe mù 3 bước: Nghe mù → Điền từ → Mở full EN+VI"
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-bold transition-colors whitespace-nowrap shrink-0 ${
                      dictationStyle === 'blind3'
                        ? 'bg-emerald-400 text-slate-950'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    <Headphones className="w-3 h-3 shrink-0" />
                    <span>3 bước</span>
                  </button>
                </div>
              )}

              {!isDictation && (
                <button
                  type="button"
                  onClick={() => setReadExample((prev) => !prev)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 border ${
                    readExample
                      ? 'bg-emerald-500/20 text-emerald-200 border-emerald-400/35'
                      : 'bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-700'
                  }`}
                >
                  {readExample ? 'Đọc ví dụ: Bật' : 'Đọc ví dụ: Tắt'}
                </button>
              )}

              {isCartoonStage && (
                <>
                  {isCartoonCloze && (
                    <div
                      role="group"
                      aria-label="Kiểu mở ô đục lỗ trên 2D"
                      className="inline-flex items-center p-0.5 rounded-lg bg-slate-800 border border-sky-400/40 shrink-0"
                    >
                      <button
                        type="button"
                        onClick={() => setCartoonClozeMode('input')}
                        aria-pressed={cartoonClozeMode === 'input'}
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-bold transition-colors whitespace-nowrap ${
                          cartoonClozeMode === 'input'
                            ? 'bg-white text-slate-950'
                            : 'text-slate-300 hover:text-white'
                        }`}
                      >
                        <Keyboard className="w-3 h-3 shrink-0" />
                        <span>Gõ từ</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setCartoonClozeMode('mcq')}
                        aria-pressed={cartoonClozeMode === 'mcq'}
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-bold transition-colors whitespace-nowrap ${
                          cartoonClozeMode === 'mcq'
                            ? 'bg-white text-slate-950'
                            : 'text-slate-300 hover:text-white'
                        }`}
                      >
                        <ListChecks className="w-3 h-3 shrink-0" />
                        <span>Trắc nghiệm</span>
                      </button>
                      {solvedCartoonClozeCount > 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            abortClozeAdvance();
                            cartoonClozeSolvedRef.current = {};
                            clozeDoneOnceRef.current = false;
                            taintedBlanksRef.current = new Set();
                            setCartoonClozeSolved({});
                            setClozeCombo(0);
                            if (isBlind3) setBlind3Step('listen');
                          }}
                          title="Che lại tất cả các ô đục lỗ 2D"
                          className="ml-0.5 p-1 rounded text-slate-300 hover:text-white hover:bg-slate-700"
                        >
                          <RotateCcw className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={() => setCameraMode((m) => (m === 'dynamic' ? 'wide' : 'dynamic'))}
                    title="Chuyển góc máy zoom theo người nói hoặc toàn cảnh"
                    aria-pressed={cameraMode === 'dynamic'}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 border ${
                      cameraMode === 'dynamic'
                        ? 'bg-amber-400/20 text-amber-200 border-amber-400/40 hover:bg-amber-400/30'
                        : 'bg-slate-800 text-slate-200 border-slate-700 hover:bg-slate-700'
                    }`}
                  >
                    <Camera className="w-3.5 h-3.5 shrink-0" />
                    <span>{cameraMode === 'dynamic' ? 'Góc máy: Động' : 'Góc máy: Toàn cảnh'}</span>
                  </button>
                </>
              )}

              <button
                    type="button"
                    onClick={handleCycleWeather}
                    title={
                      weatherHiddenIndoors
                        ? 'Bối cảnh trong nhà — hiệu ứng mưa/lá thu/tuyết tự động ẩn'
                        : 'Đổi thời tiết (Tự động / Nắng vàng / Mưa rơi / Lá thu / Tuyết nhẹ / Quang đãng)'
                    }
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 border ${
                      weatherMode !== 'clear' && !weatherHiddenIndoors
                        ? 'bg-sky-500/20 text-sky-200 border-sky-400/35 hover:bg-sky-500/30'
                        : 'bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-700'
                    }`}
                  >
                    <WeatherIcon className="w-3.5 h-3.5 shrink-0 text-amber-300" />
                    <span>{weatherHiddenIndoors ? 'Trong nhà' : WEATHER_LABELS[weatherMode]}</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleCycleTimeOfDay}
                    title="Đổi ánh sáng theo giờ (Tự động / Ban ngày / Hoàng hôn / Buổi tối)"
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 border ${
                      resolvedTimeOfDay !== 'day'
                        ? 'bg-indigo-500/25 text-indigo-100 border-indigo-400/40 hover:bg-indigo-500/35'
                        : 'bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-700'
                    }`}
                  >
                    <TimeIcon className="w-3.5 h-3.5 shrink-0 text-indigo-300" />
                    <span>{TIME_OF_DAY_LABELS[timeOfDayMode]}</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleCycleTransition}
                    title="Đổi hiệu ứng chuyển cảnh (Tự động / Mở tròn / Trượt / Mờ dần / Tắt)"
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 border ${
                      transitionStyle !== 'none'
                        ? 'bg-slate-800 text-sky-200 border-slate-700 hover:bg-slate-700'
                        : 'bg-slate-800 text-slate-400 border-slate-700 hover:bg-slate-700'
                    }`}
                  >
                    <Sparkles className="w-3.5 h-3.5 shrink-0 text-sky-300" />
                    <span>Chuyển: {TRANSITION_LABELS[transitionStyle]}</span>
                  </button>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => handleToggleStar(currentItem.id)}
                title={isCurrentStarred ? 'Bỏ đánh dấu câu khó (M)' : 'Đánh dấu câu khó (M)'}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors border whitespace-nowrap shrink-0 ${
                  isCurrentStarred
                    ? 'bg-amber-400 text-slate-950 border-amber-500'
                    : 'bg-slate-800 text-slate-200 border-slate-700 hover:bg-slate-700'
                }`}
              >
                <Star className={`w-3.5 h-3.5 shrink-0 ${isCurrentStarred ? 'fill-slate-950' : ''}`} />
                <span>{isCurrentStarred ? 'Đã lưu' : 'Lưu câu'}</span>
              </button>

              {isDictation ? (
                <>
                  <button
                    type="button"
                    onClick={() => setShowTeacherBar((v) => !v)}
                    aria-pressed={showTeacherBar}
                    title="Mở công cụ giáo viên: trình chiếu chữ lớn, đáp án, độ khó, in phiếu & link setup sẵn"
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-colors whitespace-nowrap shrink-0 ${
                      showTeacherBar || presenterMode || teacherRevealAll
                        ? 'bg-emerald-500 text-slate-950 border-emerald-400'
                        : 'bg-slate-800 text-emerald-200 border-emerald-500/35 hover:bg-slate-700'
                    }`}
                  >
                    <GraduationCap className="w-3.5 h-3.5 shrink-0" />
                    <span>Giáo viên</span>
                  </button>
                  {SITCOM_ENABLED && (
                    <button
                      type="button"
                      onClick={() => setShowCast(true)}
                      title="Mở thư viện 9 nhân vật và 11 bối cảnh 2D"
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-bold bg-[#1769AA] hover:bg-[#1E7CC6] text-white border border-sky-400/30 transition-colors whitespace-nowrap shrink-0"
                    >
                      <Users className="w-3.5 h-3.5 shrink-0" />
                      <span>Thư viện 2D</span>
                    </button>
                  )}
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => setShowWorksheetModal(true)}
                  title="Xuất phiếu bài tập từ vựng (Phần A: Chính tả, Phần B: Vận dụng)"
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-bold bg-slate-800 text-emerald-200 border border-emerald-500/35 hover:bg-slate-700 transition-colors whitespace-nowrap shrink-0"
                >
                  <FileText className="w-3.5 h-3.5 shrink-0" />
                  <span>In phiếu</span>
                </button>
              )}
            </div>
          </div>

          {/* Collapsible Teacher Classroom Toolkit Bar */}
          {isDictation && showTeacherBar && (
            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-emerald-500/25">
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setPresenterMode((v) => !v)}
                  aria-pressed={presenterMode}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-colors whitespace-nowrap shrink-0 ${
                    presenterMode
                      ? 'bg-amber-400 text-slate-950 border-amber-300'
                      : 'bg-slate-800 text-slate-200 border-slate-700 hover:bg-slate-700'
                  }`}
                >
                  <Maximize2 className="w-3 h-3 shrink-0" />
                  <span>Trình chiếu chữ lớn</span>
                </button>

                <button
                  type="button"
                  onClick={() => setTeacherRevealAll((v) => !v)}
                  aria-pressed={teacherRevealAll}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-colors whitespace-nowrap shrink-0 ${
                    teacherRevealAll
                      ? 'bg-emerald-400 text-slate-950 border-emerald-300'
                      : 'bg-slate-800 text-slate-200 border-slate-700 hover:bg-slate-700'
                  }`}
                >
                  {teacherRevealAll ? (
                    <EyeOff className="w-3 h-3 shrink-0" />
                  ) : (
                    <Eye className="w-3 h-3 shrink-0" />
                  )}
                  <span>{teacherRevealAll ? 'Ẩn đáp án' : 'Hiện đáp án'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setRate((r) => (Math.abs(r - 0.75) < 0.01 ? 1 : 0.75))}
                  aria-pressed={Math.abs(rate - 0.75) < 0.01}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-mono font-bold border transition-colors whitespace-nowrap shrink-0 ${
                    Math.abs(rate - 0.75) < 0.01
                      ? 'bg-sky-400 text-slate-950 border-sky-300'
                      : 'bg-slate-800 text-slate-200 border-slate-700 hover:bg-slate-700'
                  }`}
                >
                  <Volume2 className="w-3 h-3 shrink-0" />
                  <span>Chậm 0.75x</span>
                </button>

                <div
                  role="group"
                  aria-label="Độ khó đục lỗ"
                  className="inline-flex items-center p-0.5 rounded-lg bg-slate-800 border border-slate-700 shrink-0"
                >
                  {(
                    [
                      { id: 'easy', label: 'Dễ' },
                      { id: 'medium', label: 'Vừa' },
                      { id: 'hard', label: 'Khó' },
                    ] as Array<{ id: ClozeDifficulty; label: string }>
                  ).map((d) => (
                    <button
                      key={d.id}
                      type="button"
                      onClick={() => handleChangeClozeDifficulty(d.id)}
                      className={`px-2 py-0.5 rounded-md text-[11px] font-bold transition-colors whitespace-nowrap ${
                        clozeDifficulty === d.id
                          ? 'bg-white text-slate-950'
                          : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      {d.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setShowWorksheetModal(true)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold bg-slate-800 hover:bg-slate-700 text-amber-200 border border-amber-400/35 transition-colors whitespace-nowrap shrink-0"
                >
                  <FileText className="w-3 h-3 shrink-0" />
                  <span>In phiếu bài tập</span>
                </button>

                <button
                  type="button"
                  onClick={() => setShowPresetModal(true)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold bg-sky-500 hover:bg-sky-400 text-slate-950 transition-colors whitespace-nowrap shrink-0"
                >
                  <Link2 className="w-3 h-3 shrink-0" />
                  <span>Tạo link setup sẵn</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Collapsible Quick Transcript / Word List */}
        {showList && (
          <div className="border border-slate-200 rounded-xl overflow-hidden bg-white">
            <div className="px-3.5 py-2.5 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
              <div className="relative flex-1 min-w-[180px]">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Tìm câu hoặc từ vựng..."
                  className="w-full pl-8 pr-7 py-1.5 text-xs bg-white border border-slate-200 rounded-lg outline-none focus:border-[#1769AA]"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label="Xóa tìm kiếm"
                    className="p-0.5 text-slate-400 hover:text-slate-700 absolute right-2 top-1/2 -translate-y-1/2"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-1">
                <button
                  type="button"
                  onClick={() => setOnlyStarred((v) => !v)}
                  className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-semibold border ${
                    onlyStarred
                      ? 'bg-amber-50 text-amber-800 border-amber-300'
                      : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  <Star className={`w-3 h-3 ${onlyStarred ? 'fill-amber-400 text-amber-500' : ''}`} />
                  <span className="tabular-nums">{starredIds.length}</span>
                </button>
                {uniqueSpeakers.length > 1 &&
                  uniqueSpeakers.map((sp) => {
                    const active = speakerFilter.toLowerCase() === sp.toLowerCase();
                    return (
                      <button
                        key={sp}
                        type="button"
                        onClick={() => setSpeakerFilter(active ? 'all' : sp)}
                        className={`px-2 py-1 rounded-md text-[11px] font-semibold ${
                          active
                            ? 'bg-[#1769AA] text-white'
                            : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-100'
                        }`}
                      >
                        {sp}
                      </button>
                    );
                  })}
              </div>
            </div>

            <div className="max-h-64 overflow-y-auto divide-y divide-slate-100">
              {filteredEntries.length === 0 ? (
                <div className="py-8 text-center space-y-2">
                  <p className="text-xs text-slate-500">Không có dòng nào khớp bộ lọc.</p>
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      setSpeakerFilter('all');
                      setOnlyStarred(false);
                    }}
                    className="px-3 py-1.5 text-xs font-semibold text-[#1769AA] bg-sky-50 hover:bg-sky-100 rounded-lg"
                  >
                    Xóa bộ lọc
                  </button>
                </div>
              ) : (
                filteredEntries.map(({ item, idx }) => {
                  const isActive = idx === safeIndex;
                  const isStar = starredSet.has(item.id);
                  return (
                    <div
                      key={item.id}
                      role="button"
                      tabIndex={0}
                      onClick={() => handleJump(idx)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          handleJump(idx);
                        }
                      }}
                      className={`px-3.5 py-2.5 flex items-start justify-between gap-2 cursor-pointer transition-colors ${
                        isActive ? 'bg-[#e4f5ff]' : 'hover:bg-slate-50'
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        <p className="text-[11px] font-mono text-slate-500 tabular-nums">
                          {String(idx + 1).padStart(2, '0')}
                          {item.speaker ? ` · ${item.speaker}` : ''}
                          {typeof item.startSec === 'number' ? ` · ${formatSecLabel(item.startSec)}` : ''}
                        </p>
                        {subtitleMode !== 'blind' && showEnSub && (
                          <p className={`text-xs sm:text-sm leading-snug mt-0.5 ${isActive ? 'font-bold text-slate-900' : 'text-slate-800'}`}>
                            <ClickableSentence text={item.en} accent={accent} />
                          </p>
                        )}
                        {subtitleMode !== 'blind' && showViSub && item.vi && (
                          <p className="text-xs text-slate-500 mt-0.5">{item.vi}</p>
                        )}
                        {subtitleMode === 'blind' && (
                          <p className="text-xs italic text-slate-400 mt-0.5">(Đang ẩn ở chế độ nghe mù)</p>
                        )}
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        {onPracticeLine && (
                          <button
                            type="button"
                            aria-label={`Luyện viết câu ${idx + 1}`}
                            onClick={(e) => {
                              e.stopPropagation();
                              onPracticeLine(idx);
                            }}
                            className="p-1 text-slate-400 hover:text-[#1769AA]"
                          >
                            <PenLine className="w-3.5 h-3.5" />
                          </button>
                        )}
                        <button
                          type="button"
                          aria-label={isStar ? 'Bỏ lưu sao' : 'Lưu sao'}
                          onClick={(e) => {
                            e.stopPropagation();
                            handleToggleStar(item.id);
                          }}
                          className="p-1 text-slate-400 hover:text-amber-500"
                        >
                          <Star className={`w-3.5 h-3.5 ${isStar ? 'fill-amber-400 text-amber-500' : ''}`} />
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}

        <ShortcutHintsBar includeRoleplay />
        {SITCOM_ENABLED && (
          <CastShowcasePanel open={showCast} onClose={() => setShowCast(false)} />
        )}
        {isDictation ? (
          <WorksheetExportModal
            open={showWorksheetModal}
            onClose={() => setShowWorksheetModal(false)}
            deckId={deckId}
            deckTitle={deckTitle}
            items={items}
            starredIds={starredIds}
            initialDifficulty={clozeDifficulty}
          />
        ) : (
          <VocabWorksheetModal
            open={showWorksheetModal}
            onClose={() => setShowWorksheetModal(false)}
            deckId={deckId}
            deckTitle={deckTitle}
            deckGrade={deckGrade}
            deckCefrLevel={deckCefrLevel}
            items={items}
            starredIds={starredIds}
          />
        )}
        <AdminPresetModal
          open={showPresetModal}
          onClose={() => setShowPresetModal(false)}
          deck={{ id: deckId, title: deckTitle, subtitle: '', deckType, accent, items }}
          baseDeckUrl={
            typeof window !== 'undefined'
              ? toShareUrl(window.location.href)
              : `/deck/${deckId}`
          }
          initialPreset={currentLivePreset}
        />
      </section>
    </>
  );
}
