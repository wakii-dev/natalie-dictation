export type SubtitleMode = 'both' | 'en' | 'vi' | 'blind';
export type LoopMode = 'off' | 'single' | 'infinite';
export type ShadowPauseSec = 0 | 2 | 3 | 5 | -1; // 0 = off, -1 = manual hold ("Chờ bấm tiếp")

export interface VideoStudyPrefs {
  subtitleMode: SubtitleMode;
  playbackRate: number;
  shadowPauseSec: ShadowPauseSec;
  starredIds: string[];
  lastItemIndex?: number;
  lastTimeSec?: number;
}

const STORAGE_PREFIX = 'flyers_video_study_v1__';

export const DEFAULT_VIDEO_PREFS: VideoStudyPrefs = {
  subtitleMode: 'both',
  playbackRate: 1,
  shadowPauseSec: 0,
  starredIds: [],
};

export function loadVideoStudyPrefs(deckId: string): VideoStudyPrefs {
  if (typeof window === 'undefined' || !deckId) return { ...DEFAULT_VIDEO_PREFS };
  try {
    const raw = window.localStorage.getItem(`${STORAGE_PREFIX}${deckId}`);
    if (!raw) return { ...DEFAULT_VIDEO_PREFS };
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
      ? parsed.starredIds.filter((id): id is string => typeof id === 'string' && id.length > 0).slice(0, 500)
      : [];
    return {
      subtitleMode,
      playbackRate,
      shadowPauseSec,
      starredIds,
      lastItemIndex:
        typeof parsed.lastItemIndex === 'number' && Number.isFinite(parsed.lastItemIndex) && parsed.lastItemIndex >= 0
          ? Math.floor(parsed.lastItemIndex)
          : undefined,
      lastTimeSec:
        typeof parsed.lastTimeSec === 'number' && Number.isFinite(parsed.lastTimeSec) && parsed.lastTimeSec >= 0
          ? parsed.lastTimeSec
          : undefined,
    };
  } catch {
    return { ...DEFAULT_VIDEO_PREFS };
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
