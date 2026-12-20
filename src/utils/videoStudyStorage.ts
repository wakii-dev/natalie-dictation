export type SubtitleMode = 'both' | 'en' | 'vi' | 'blind';
export type LoopMode = 'off' | 'single' | 'infinite';
export type ShadowPauseSec = 0 | 2 | 3 | 5 | -1; // 0 = off, -1 = manual hold ("Chờ bấm tiếp")
export type StoredCameraMode = 'dynamic' | 'wide';
export type StoredTransitionStyle = 'auto' | 'iris' | 'swipe' | 'fade' | 'none';
export type StoredWeatherMode = 'auto' | 'sunny' | 'rain' | 'autumn' | 'snow' | 'clear';
export type StoredTimeOfDayMode = 'auto' | 'day' | 'sunset' | 'night';

export interface VideoVisualPrefs {
  cameraMode: StoredCameraMode;
  transitionStyle: StoredTransitionStyle;
  weatherMode: StoredWeatherMode;
  timeOfDayMode: StoredTimeOfDayMode;
  ambientEnabled: boolean;
  ambientVolume: number; // 0..1
}

export interface VideoStudyPrefs {
  subtitleMode: SubtitleMode;
  playbackRate: number;
  shadowPauseSec: ShadowPauseSec;
  starredIds: string[];
  lastItemIndex?: number;
  lastTimeSec?: number;
  cameraMode?: StoredCameraMode;
  transitionStyle?: StoredTransitionStyle;
  weatherMode?: StoredWeatherMode;
  timeOfDayMode?: StoredTimeOfDayMode;
  ambientEnabled?: boolean;
  ambientVolume?: number;
}

const STORAGE_PREFIX = 'flyers_video_study_v1__';
const VISUAL_PREFS_KEY = 'flyers_video_visual_prefs_v1';

export const DEFAULT_VIDEO_VISUAL_PREFS: VideoVisualPrefs = {
  cameraMode: 'dynamic',
  transitionStyle: 'auto',
  weatherMode: 'auto',
  timeOfDayMode: 'auto',
  ambientEnabled: false,
  ambientVolume: 0.45,
};

export const DEFAULT_VIDEO_PREFS: VideoStudyPrefs = {
  subtitleMode: 'both',
  playbackRate: 1,
  shadowPauseSec: 0,
  starredIds: [],
  ...DEFAULT_VIDEO_VISUAL_PREFS,
};

function sanitizeCameraMode(v: unknown, fallback: StoredCameraMode): StoredCameraMode {
  return v === 'dynamic' || v === 'wide' ? v : fallback;
}

function sanitizeTransitionStyle(v: unknown, fallback: StoredTransitionStyle): StoredTransitionStyle {
  return v === 'auto' || v === 'iris' || v === 'swipe' || v === 'fade' || v === 'none' ? v : fallback;
}

function sanitizeWeatherMode(v: unknown, fallback: StoredWeatherMode): StoredWeatherMode {
  return v === 'auto' ||
    v === 'sunny' ||
    v === 'rain' ||
    v === 'autumn' ||
    v === 'snow' ||
    v === 'clear'
    ? v
    : fallback;
}

function sanitizeTimeOfDayMode(v: unknown, fallback: StoredTimeOfDayMode): StoredTimeOfDayMode {
  return v === 'auto' || v === 'day' || v === 'sunset' || v === 'night' ? v : fallback;
}

function sanitizeAmbientVolume(v: unknown, fallback: number): number {
  if (typeof v === 'number' && Number.isFinite(v)) {
    return Math.min(1, Math.max(0, Number(v.toFixed(2))));
  }
  return fallback;
}

export function loadVideoVisualPrefs(): VideoVisualPrefs {
  if (typeof window === 'undefined') return { ...DEFAULT_VIDEO_VISUAL_PREFS };
  try {
    const raw = window.localStorage.getItem(VISUAL_PREFS_KEY);
    if (!raw) return { ...DEFAULT_VIDEO_VISUAL_PREFS };
    const parsed = JSON.parse(raw) as Partial<VideoVisualPrefs>;
    return {
      cameraMode: sanitizeCameraMode(parsed.cameraMode, DEFAULT_VIDEO_VISUAL_PREFS.cameraMode),
      transitionStyle: sanitizeTransitionStyle(
        parsed.transitionStyle,
        DEFAULT_VIDEO_VISUAL_PREFS.transitionStyle
      ),
      weatherMode: sanitizeWeatherMode(parsed.weatherMode, DEFAULT_VIDEO_VISUAL_PREFS.weatherMode),
      timeOfDayMode: sanitizeTimeOfDayMode(
        parsed.timeOfDayMode,
        DEFAULT_VIDEO_VISUAL_PREFS.timeOfDayMode
      ),
      ambientEnabled:
        typeof parsed.ambientEnabled === 'boolean'
          ? parsed.ambientEnabled
          : DEFAULT_VIDEO_VISUAL_PREFS.ambientEnabled,
      ambientVolume: sanitizeAmbientVolume(
        parsed.ambientVolume,
        DEFAULT_VIDEO_VISUAL_PREFS.ambientVolume
      ),
    };
  } catch {
    return { ...DEFAULT_VIDEO_VISUAL_PREFS };
  }
}

export function saveVideoVisualPrefs(prefs: VideoVisualPrefs): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(VISUAL_PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // ignore storage quota errors
  }
}

export function loadVideoStudyPrefs(deckId: string): VideoStudyPrefs {
  const globalVisual = loadVideoVisualPrefs();
  if (typeof window === 'undefined' || !deckId) {
    return { ...DEFAULT_VIDEO_PREFS, ...globalVisual };
  }
  try {
    const raw = window.localStorage.getItem(`${STORAGE_PREFIX}${deckId}`);
    if (!raw) return { ...DEFAULT_VIDEO_PREFS, ...globalVisual };
    const parsed = JSON.parse(raw) as Partial<VideoStudyPrefs>;
    const subtitleMode: SubtitleMode =
      parsed.subtitleMode === 'en' ||
      parsed.subtitleMode === 'vi' ||
      parsed.subtitleMode === 'blind' ||
      parsed.subtitleMode === 'both'
        ? parsed.subtitleMode
        : 'both';
    const playbackRate =
      typeof parsed.playbackRate === 'number' &&
      Number.isFinite(parsed.playbackRate) &&
      parsed.playbackRate >= 0.5 &&
      parsed.playbackRate <= 2
        ? parsed.playbackRate
        : 1;
    const shadowPauseSec: ShadowPauseSec =
      parsed.shadowPauseSec === 2 ||
      parsed.shadowPauseSec === 3 ||
      parsed.shadowPauseSec === 5 ||
      parsed.shadowPauseSec === -1
        ? parsed.shadowPauseSec
        : 0;
    const starredIds = Array.isArray(parsed.starredIds)
      ? parsed.starredIds
          .filter((id): id is string => typeof id === 'string' && id.length > 0)
          .slice(0, 500)
      : [];
    return {
      subtitleMode,
      playbackRate,
      shadowPauseSec,
      starredIds,
      lastItemIndex:
        typeof parsed.lastItemIndex === 'number' &&
        Number.isFinite(parsed.lastItemIndex) &&
        parsed.lastItemIndex >= 0
          ? Math.floor(parsed.lastItemIndex)
          : undefined,
      lastTimeSec:
        typeof parsed.lastTimeSec === 'number' &&
        Number.isFinite(parsed.lastTimeSec) &&
        parsed.lastTimeSec >= 0
          ? parsed.lastTimeSec
          : undefined,
      cameraMode: sanitizeCameraMode(parsed.cameraMode, globalVisual.cameraMode),
      transitionStyle: sanitizeTransitionStyle(
        parsed.transitionStyle,
        globalVisual.transitionStyle
      ),
      weatherMode: sanitizeWeatherMode(parsed.weatherMode, globalVisual.weatherMode),
      timeOfDayMode: sanitizeTimeOfDayMode(parsed.timeOfDayMode, globalVisual.timeOfDayMode),
      ambientEnabled:
        typeof parsed.ambientEnabled === 'boolean'
          ? parsed.ambientEnabled
          : globalVisual.ambientEnabled,
      ambientVolume: sanitizeAmbientVolume(parsed.ambientVolume, globalVisual.ambientVolume),
    };
  } catch {
    return { ...DEFAULT_VIDEO_PREFS, ...globalVisual };
  }
}

export function saveVideoStudyPrefs(deckId: string, prefs: VideoStudyPrefs): void {
  if (typeof window === 'undefined' || !deckId) return;
  try {
    window.localStorage.setItem(`${STORAGE_PREFIX}${deckId}`, JSON.stringify(prefs));
  } catch {
    // ignore storage quota errors
  }
}

export function toggleStarredId(list: string[], id: string): string[] {
  if (!id) return list;
  return list.includes(id) ? list.filter((x) => x !== id) : [...list, id];
}
