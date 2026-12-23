import type { ClozeDifficulty } from './passageParser';
import type { LoopMode, ShadowPauseSec, SubtitleMode } from './videoStudyStorage';
import type { CartoonClozeMode } from '../components/CartoonClozeSentence';
import type { SceneTransitionStyle } from '../components/DictationCartoonStage';
import type { WeatherMode } from '../components/SceneWeatherLayer';
import type { TimeOfDayMode } from '../components/SceneTimeOfDayLayer';

export type DictationDisplayStyle = 'subtitle' | 'cartoon' | 'cloze' | 'blind3';

export interface PlayerPreset {
  mode?: 'video' | 'grammar';
  style?: DictationDisplayStyle;
  sub?: SubtitleMode;
  loop?: LoopMode;
  shadow?: ShadowPauseSec;
  role?: string;
  amb?: boolean;
  ambVol?: number; // 0..100
  rate?: number; // 0.5..2
  cmode?: CartoonClozeMode;
  diff?: ClozeDifficulty;
  cam?: 'dynamic' | 'wide';
  weather?: WeatherMode;
  tod?: TimeOfDayMode;
  trans?: SceneTransitionStyle;
  present?: boolean;
  autoplay?: boolean;
}

const VALID_STYLES = new Set<DictationDisplayStyle>(['subtitle', 'cartoon', 'cloze', 'blind3']);
const VALID_SUBS = new Set<SubtitleMode>(['both', 'en', 'vi', 'blind']);
const VALID_LOOPS = new Set<LoopMode>(['off', 'single', 'infinite']);
const VALID_SHADOWS = new Set<ShadowPauseSec>([0, 2, 3, 5, -1]);
const VALID_CMODES = new Set<CartoonClozeMode>(['input', 'mcq']);
const VALID_DIFFS = new Set<ClozeDifficulty>(['easy', 'medium', 'hard']);
const VALID_CAMS = new Set<'dynamic' | 'wide'>(['dynamic', 'wide']);
const VALID_WEATHERS = new Set<WeatherMode>(['auto', 'sunny', 'rain', 'autumn', 'snow', 'clear']);
const VALID_TODS = new Set<TimeOfDayMode>(['auto', 'day', 'sunset', 'night']);
const VALID_TRANS = new Set<SceneTransitionStyle>(['auto', 'iris', 'swipe', 'fade', 'none']);

export function parsePlayerPreset(search: string): PlayerPreset {
  if (!search) return {};
  const params = new URLSearchParams(search.startsWith('?') ? search : `?${search}`);
  const out: PlayerPreset = {};

  const mode = params.get('mode');
  if (mode === 'video' || mode === 'grammar') out.mode = mode;

  const style = params.get('style') as DictationDisplayStyle | null;
  if (style && VALID_STYLES.has(style)) out.style = style;

  const sub = params.get('sub') as SubtitleMode | null;
  if (sub && VALID_SUBS.has(sub)) out.sub = sub;

  const loop = params.get('loop') as LoopMode | null;
  if (loop && VALID_LOOPS.has(loop)) out.loop = loop;

  const shadowRaw = params.get('shadow');
  if (shadowRaw !== null && shadowRaw.trim() !== '') {
    const n = Number(shadowRaw) as ShadowPauseSec;
    if (Number.isFinite(n) && VALID_SHADOWS.has(n)) out.shadow = n;
  }

  const role = params.get('role');
  if (role && role.trim()) {
    out.role = role.trim().slice(0, 40);
  }

  const amb = params.get('amb');
  if (amb === '1' || amb === 'true') out.amb = true;
  else if (amb === '0' || amb === 'false') out.amb = false;

  const ambVolRaw = params.get('ambVol');
  if (ambVolRaw !== null && ambVolRaw.trim() !== '') {
    const v = Number(ambVolRaw);
    if (Number.isFinite(v)) {
      out.ambVol = Math.min(100, Math.max(0, Math.round(v)));
    }
  }

  const rateRaw = params.get('rate');
  if (rateRaw !== null && rateRaw.trim() !== '') {
    const r = Number(rateRaw);
    if (Number.isFinite(r) && r >= 0.5 && r <= 2) {
      out.rate = Math.round(r * 100) / 100;
    }
  }

  const cmode = params.get('cmode') as CartoonClozeMode | null;
  if (cmode && VALID_CMODES.has(cmode)) out.cmode = cmode;

  const diff = params.get('diff') as ClozeDifficulty | null;
  if (diff && VALID_DIFFS.has(diff)) out.diff = diff;

  const cam = params.get('cam') as 'dynamic' | 'wide' | null;
  if (cam && VALID_CAMS.has(cam)) out.cam = cam;

  const weather = params.get('weather') as WeatherMode | null;
  if (weather && VALID_WEATHERS.has(weather)) out.weather = weather;

  const tod = params.get('tod') as TimeOfDayMode | null;
  if (tod && VALID_TODS.has(tod)) out.tod = tod;

  const trans = params.get('trans') as SceneTransitionStyle | null;
  if (trans && VALID_TRANS.has(trans)) out.trans = trans;

  const present = params.get('present');
  if (present === '1' || present === 'true') out.present = true;
  else if (present === '0' || present === 'false') out.present = false;

  const autoplay = params.get('autoplay');
  if (autoplay === '1' || autoplay === 'true') out.autoplay = true;
  else if (autoplay === '0' || autoplay === 'false') out.autoplay = false;

  return out;
}

export function hasAnyPlayerPreset(preset: PlayerPreset): boolean {
  return Object.keys(preset).length > 0;
}

export function buildPlayerPresetSearch(preset: PlayerPreset): string {
  const params = new URLSearchParams();

  if (preset.mode === 'video' || preset.mode === 'grammar') params.set('mode', preset.mode);
  if (preset.style && VALID_STYLES.has(preset.style)) params.set('style', preset.style);
  if (preset.sub && VALID_SUBS.has(preset.sub)) params.set('sub', preset.sub);
  if (preset.loop && VALID_LOOPS.has(preset.loop)) params.set('loop', preset.loop);
  if (preset.shadow !== undefined && VALID_SHADOWS.has(preset.shadow)) {
    params.set('shadow', String(preset.shadow));
  }
  if (preset.role && preset.role.trim()) {
    params.set('role', preset.role.trim().slice(0, 40));
  }
  if (typeof preset.amb === 'boolean') params.set('amb', preset.amb ? '1' : '0');
  if (typeof preset.ambVol === 'number' && Number.isFinite(preset.ambVol)) {
    params.set('ambVol', String(Math.min(100, Math.max(0, Math.round(preset.ambVol)))));
  }
  if (typeof preset.rate === 'number' && Number.isFinite(preset.rate)) {
    params.set('rate', String(Math.round(preset.rate * 100) / 100));
  }
  if (preset.cmode && VALID_CMODES.has(preset.cmode)) params.set('cmode', preset.cmode);
  if (preset.diff && VALID_DIFFS.has(preset.diff)) params.set('diff', preset.diff);
  if (preset.cam && VALID_CAMS.has(preset.cam)) params.set('cam', preset.cam);
  if (preset.weather && VALID_WEATHERS.has(preset.weather)) params.set('weather', preset.weather);
  if (preset.tod && VALID_TODS.has(preset.tod)) params.set('tod', preset.tod);
  if (preset.trans && VALID_TRANS.has(preset.trans)) params.set('trans', preset.trans);
  if (typeof preset.present === 'boolean') params.set('present', preset.present ? '1' : '0');
  if (typeof preset.autoplay === 'boolean') params.set('autoplay', preset.autoplay ? '1' : '0');

  const qs = params.toString();
  return qs ? `?${qs}` : '';
}

export function appendPresetToUrl(baseUrl: string, preset: PlayerPreset): string {
  const qs = buildPlayerPresetSearch(preset);
  if (!qs) return baseUrl;
  const qIndex = baseUrl.indexOf('?');
  const cleanBase = qIndex === -1 ? baseUrl : baseUrl.slice(0, qIndex);
  const existingParams = new URLSearchParams(qIndex === -1 ? '' : baseUrl.slice(qIndex + 1));
  const kept = new URLSearchParams();
  for (const key of ['deck', 'd']) {
    const val = existingParams.get(key);
    if (val) kept.set(key, val);
  }
  const presetParams = new URLSearchParams(qs);
  presetParams.forEach((value, key) => {
    kept.set(key, value);
  });
  const finalQs = kept.toString();
  return finalQs ? `${cleanBase}?${finalQs}` : cleanBase;
}
