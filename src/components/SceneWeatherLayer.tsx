import { useMemo } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { SCENE_CATALOG, type SceneId } from '../data/sceneDirector';

export type WeatherMode = 'auto' | 'sunny' | 'rain' | 'autumn' | 'snow' | 'clear';
export type ResolvedWeather = 'sunny' | 'rain' | 'autumn' | 'snow' | 'clear';

export const WEATHER_ORDER: WeatherMode[] = ['auto', 'sunny', 'rain', 'autumn', 'snow', 'clear'];

export const WEATHER_LABELS: Record<WeatherMode, string> = {
  auto: 'Tự động',
  sunny: 'Nắng vàng',
  rain: 'Mưa rơi',
  autumn: 'Lá thu',
  snow: 'Tuyết nhẹ',
  clear: 'Quang đãng',
};

export const WEATHER_BADGES: Record<ResolvedWeather, string> = {
  sunny: '☀️ Nắng vàng',
  rain: '🌧️ Mưa rơi',
  autumn: '🍁 Lá thu bay',
  snow: '❄️ Tuyết nhẹ',
  clear: '🌤️ Quang đãng',
};

const RAIN_REGEX =
  /\b(rain|rainy|raining|rained|umbrella|storm|stormy|thunder|lightning|shower|drizzle|puddle|wet|pour|pouring)\b|mưa|bão|sấm|chớp|ướt|\bô\b|\bdù\b/i;
const SNOW_REGEX =
  /\b(snow|snowy|snowing|snowman|winter|frost|frosty|freezing|blizzard|sled|ski|skiing|ice|icy|scarf)\b|tuyết|mùa đông|đông giá|trượt tuyết|băng giá/i;
const AUTUMN_REGEX =
  /\b(autumn|fall|october|november|maple|ginkgo|leaves|leaf|breeze|breezy|windy|chestnut|pumpkin)\b|mùa thu|lá vàng|lá thu|lá rơi|gió thu/i;
const SUNNY_REGEX =
  /\b(sun|sunny|sunshine|sunlight|bright|warm|summer|beach|picnic|golden|morning|afternoon|garden|park)\b|nắng|mùa hè|rực rỡ|bãi biển|công viên|buổi sáng/i;

export function detectWeatherFromContext(
  enText: string,
  viText?: string,
  scene?: SceneId | null,
  deckTitle?: string
): ResolvedWeather {
  const combined = `${enText || ''} ${viText || ''} ${deckTitle || ''}`;
  if (RAIN_REGEX.test(combined)) return 'rain';
  if (SNOW_REGEX.test(combined)) return 'snow';
  if (AUTUMN_REGEX.test(combined)) return 'autumn';
  if (SUNNY_REGEX.test(combined)) return 'sunny';

  if (scene === 'outdoors' || scene === 'sports' || scene === 'beach' || scene === 'market' || scene === 'campus' || scene === 'school_gate' || scene === 'rooftop') return 'sunny';
  if (scene === 'cafe' || scene === 'home' || scene === 'bedroom' || scene === 'staffroom') return 'clear';
  if (scene === 'school' || scene === 'classroom' || scene === 'library' || scene === 'hobbies' || scene === 'auditorium' || scene === 'canteen' || scene === 'science_lab') return 'sunny';
  return 'clear';
}

export function isSceneIndoor(scene: SceneId): boolean {
  return SCENE_CATALOG[scene]?.indoor ?? true;
}

export function isOutdoorWeatherEffect(weather: ResolvedWeather): boolean {
  return weather === 'rain' || weather === 'autumn' || weather === 'snow';
}

export function resolveWeather(
  mode: WeatherMode,
  enText: string,
  viText?: string,
  scene?: SceneId | null,
  deckTitle?: string
): ResolvedWeather {
  const candidate =
    mode !== 'auto' ? mode : detectWeatherFromContext(enText, viText, scene, deckTitle);
  // Completely turn off outdoor weather effects (rain, autumn leaves, snow) on indoor scenes
  if (scene && isSceneIndoor(scene) && isOutdoorWeatherEffect(candidate)) {
    return 'clear';
  }
  return candidate;
}

export function getWeatherStageGradient(weather: ResolvedWeather): string {
  switch (weather) {
    case 'rain':
      return 'linear-gradient(135deg, #09172A 0%, #142C47 50%, #1C4263 100%)';
    case 'autumn':
      return 'linear-gradient(135deg, #251924 0%, #4D2C26 52%, #824E2E 100%)';
    case 'snow':
      return 'linear-gradient(135deg, #0C1F38 0%, #1C3D63 52%, #396187 100%)';
    case 'sunny':
      return 'linear-gradient(135deg, #0E2B4D 0%, #184C78 52%, #24789E 100%)';
    case 'clear':
    default:
      return 'linear-gradient(135deg, #0B2545 0%, #133C68 50%, #1769AA 100%)';
  }
}

interface DropSpec {
  left: number;
  len: number;
  dur: number;
  delay: number;
  opacity: number;
}

interface LeafSpec {
  startLeft: number;
  startTop: number;
  size: number;
  driftX: number;
  driftY: number;
  dur: number;
  delay: number;
  rotStart: number;
  rotEnd: number;
  color: string;
  stroke: string;
  shape: 'maple' | 'oak' | 'oval';
}

interface FlakeSpec {
  left: number;
  size: number;
  sway: number;
  dur: number;
  delay: number;
  opacity: number;
  blur: boolean;
}

function makeRainDrops(count: number): DropSpec[] {
  return Array.from({ length: count }, (_, i) => {
    const seed = (i * 37 + 13) % 100;
    return {
      left: (seed * 1.12) % 108 - 4,
      len: 16 + (i % 5) * 7,
      dur: 0.72 + (i % 6) * 0.11,
      delay: ((i * 0.23) % 1.8),
      opacity: 0.28 + (i % 4) * 0.11,
    };
  });
}

function makeAutumnLeaves(count: number): LeafSpec[] {
  const palette = [
    { color: '#DE6E2B', stroke: '#873B12', shape: 'maple' as const },
    { color: '#E8AC3F', stroke: '#936515', shape: 'oak' as const },
    { color: '#C24632', stroke: '#6E2216', shape: 'maple' as const },
    { color: '#F09438', stroke: '#8F4E14', shape: 'oval' as const },
    { color: '#D47B34', stroke: '#7A4115', shape: 'oak' as const },
  ];
  return Array.from({ length: count }, (_, i) => {
    const p = palette[i % palette.length];
    return {
      startLeft: ((i * 17 + 7) % 102) - 4,
      startTop: -10 - (i % 4) * 8,
      size: 13 + (i % 4) * 4,
      driftX: 70 + (i % 5) * 28,
      driftY: 115 + (i % 3) * 18,
      dur: 6.8 + (i % 5) * 1.35,
      delay: (i * 0.85) % 6.5,
      rotStart: (i * 33) % 180,
      rotEnd: 240 + (i % 3) * 90,
      color: p.color,
      stroke: p.stroke,
      shape: p.shape,
    };
  });
}

function makeSnowFlakes(count: number): FlakeSpec[] {
  return Array.from({ length: count }, (_, i) => ({
    left: ((i * 29 + 5) % 100),
    size: i % 4 === 0 ? 7 : 3 + (i % 3) * 1.6,
    sway: (i % 2 === 0 ? 1 : -1) * (16 + (i % 4) * 8),
    dur: 6.2 + (i % 5) * 1.4,
    delay: (i * 0.55) % 5.5,
    opacity: i % 4 === 0 ? 0.58 : 0.72 + (i % 3) * 0.08,
    blur: i % 4 === 0,
  }));
}

function AutumnLeafSvg({ spec }: { spec: LeafSpec }) {
  return (
    <svg viewBox="0 0 24 24" className="w-full h-full overflow-visible">
      {spec.shape === 'maple' && (
        <path
          d="M12 2 L14 7 L19 5 L16 10 L21 12 L15 14 L16 18 L12 16 L12 22 L11 16 L7 18 L8 14 L3 12 L8 10 L5 5 L10 7 Z"
          fill={spec.color}
          stroke={spec.stroke}
          strokeWidth="0.8"
          strokeLinejoin="round"
        />
      )}
      {spec.shape === 'oak' && (
        <path
          d="M12 2 C15 4, 15 6, 17 8 C19 10, 17 13, 15 14 C14 17, 13 18, 12 20 C11 18, 10 17, 9 14 C7 13, 5 10, 7 8 C9 6, 9 4, 12 2 Z"
          fill={spec.color}
          stroke={spec.stroke}
          strokeWidth="0.8"
        />
      )}
      {spec.shape === 'oval' && (
        <path
          d="M12 2 C17 6, 18 14, 12 20 C6 14, 7 6, 12 2 Z"
          fill={spec.color}
          stroke={spec.stroke}
          strokeWidth="0.8"
        />
      )}
      <path d="M12 5 L12 20" stroke={spec.stroke} strokeWidth="0.7" opacity="0.65" />
    </svg>
  );
}

interface SceneWeatherLayerProps {
  weather: ResolvedWeather;
  variant?: 'cartoon' | 'video';
  indoor?: boolean;
  scene?: SceneId;
}

/**
 * Compositor-only atmospheric weather overlay for both the 2D cartoon stage
 * and the lesson subtitle/vocab video player. Automatically hides outdoor
 * effects (rain, autumn leaves, snow) completely whenever the scene is indoor.
 */
export function SceneWeatherLayer({
  weather,
  variant = 'cartoon',
  indoor = false,
  scene,
}: SceneWeatherLayerProps) {
  const isVideo = variant === 'video';
  const sceneIsIndoor = indoor || (scene ? isSceneIndoor(scene) : false);
  const effectiveWeather: ResolvedWeather =
    sceneIsIndoor && isOutdoorWeatherEffect(weather) ? 'clear' : weather;

  const rainDrops = useMemo(() => makeRainDrops(isVideo ? 36 : 42), [isVideo]);
  const autumnLeaves = useMemo(() => makeAutumnLeaves(isVideo ? 16 : 18), [isVideo]);
  const snowFlakes = useMemo(() => makeSnowFlakes(isVideo ? 30 : 34), [isVideo]);

  const goldenSparkles = useMemo(
    () => [
      { left: '12%', top: '18%', size: 5, dur: 4.8, delay: 0.0 },
      { left: '24%', top: '34%', size: 4, dur: 5.4, delay: 0.9 },
      { left: '38%', top: '22%', size: 6, dur: 6.1, delay: 1.5 },
      { left: '54%', top: '40%', size: 4, dur: 5.0, delay: 0.4 },
      { left: '68%', top: '24%', size: 5, dur: 5.8, delay: 1.9 },
      { left: '82%', top: '36%', size: 4, dur: 4.6, delay: 1.1 },
      { left: '46%', top: '58%', size: 3.5, dur: 5.5, delay: 2.3 },
      { left: '20%', top: '62%', size: 4.5, dur: 6.0, delay: 0.6 },
    ],
    []
  );

  const rainRipples = useMemo(
    () => [
      { left: '14%', bottom: '8%', delay: 0.2 },
      { left: '32%', bottom: '12%', delay: 1.1 },
      { left: '56%', bottom: '6%', delay: 0.7 },
      { left: '74%', bottom: '11%', delay: 1.7 },
      { left: '88%', bottom: '7%', delay: 0.4 },
    ],
    []
  );

  // Indoor scenes never rain/snow/drop leaves inside the room — clip strictly to windows!
  const renderPrecipitationContent = () => (
    <>
      {weather === 'rain' && (
        <>
          <div
            className="absolute inset-0"
            style={{
              background: isVideo
                ? 'linear-gradient(180deg, rgba(15, 34, 58, 0.28) 0%, rgba(30, 58, 88, 0.14) 60%, rgba(12, 26, 44, 0.30) 100%)'
                : indoor
                ? 'linear-gradient(180deg, rgba(38, 60, 88, 0.34) 0%, rgba(44, 68, 96, 0.22) 100%)'
                : 'linear-gradient(180deg, rgba(30, 48, 72, 0.34) 0%, rgba(45, 68, 92, 0.14) 55%, rgba(28, 44, 62, 0.28) 100%)',
            }}
          />
          {!indoor && !isVideo && (
            <motion.div
              animate={{ opacity: [0, 0, 0.2, 0, 0.08, 0, 0] }}
              transition={{
                repeat: Infinity,
                duration: 14,
                times: [0, 0.78, 0.795, 0.815, 0.828, 0.85, 1],
              }}
              className="absolute inset-0 bg-sky-100"
            />
          )}
          {rainDrops.map((d, i) => (
            <motion.span
              key={i}
              style={{
                left: `${d.left}%`,
                top: -28,
                height: d.len,
                opacity: indoor ? d.opacity * 0.9 : d.opacity,
              }}
              animate={{ y: ['0vh', '112vh'], x: [0, -28], rotate: 14 }}
              transition={{
                repeat: Infinity,
                duration: d.dur,
                delay: d.delay,
                ease: 'linear',
              }}
              className="absolute w-[1.5px] rounded-full bg-gradient-to-b from-transparent via-sky-100/85 to-sky-200/95 will-change-transform"
            />
          ))}
          {!indoor && !isVideo &&
            rainRipples.map((r, i) => (
              <motion.span
                key={i}
                style={{ left: r.left, bottom: r.bottom }}
                animate={{ scale: [0.25, 1.5], opacity: [0.55, 0] }}
                transition={{ repeat: Infinity, duration: 1.9, delay: r.delay, ease: 'easeOut' }}
                className="absolute w-7 h-2 rounded-full border border-sky-100/75 -translate-x-1/2"
              />
            ))}
        </>
      )}

      {weather === 'autumn' && (
        <>
          <div
            className="absolute inset-0"
            style={{
              background: isVideo
                ? 'linear-gradient(135deg, rgba(245, 158, 66, 0.14) 0%, rgba(217, 119, 44, 0.08) 55%, rgba(120, 53, 15, 0.20) 100%)'
                : indoor
                ? 'linear-gradient(135deg, rgba(251, 176, 86, 0.26) 0%, rgba(226, 134, 56, 0.14) 100%)'
                : 'linear-gradient(135deg, rgba(251, 176, 86, 0.20) 0%, rgba(226, 134, 56, 0.10) 55%, rgba(120, 58, 22, 0.18) 100%)',
            }}
          />
          {autumnLeaves.map((leaf, i) => (
            <motion.div
              key={i}
              style={{
                left: `${leaf.startLeft}%`,
                top: `${leaf.startTop}%`,
                width: leaf.size,
                height: leaf.size,
              }}
              animate={{
                x: [0, leaf.driftX * 0.3, leaf.driftX * 0.1, leaf.driftX * 0.7, leaf.driftX],
                y: ['0vh', `${leaf.driftY * 0.25}vh`, `${leaf.driftY * 0.55}vh`, `${leaf.driftY * 0.85}vh`, `${leaf.driftY}vh`],
                rotate: [leaf.rotStart, leaf.rotStart + 85, leaf.rotStart + 40, leaf.rotEnd],
                scaleX: [1, 0.4, 1, 0.55, 1],
                opacity: [0, 0.9, 0.9, 0.78, 0],
              }}
              transition={{
                repeat: Infinity,
                duration: leaf.dur,
                delay: leaf.delay,
                ease: 'easeInOut',
              }}
              className="absolute will-change-transform"
            >
              <AutumnLeafSvg spec={leaf} />
            </motion.div>
          ))}
        </>
      )}

      {weather === 'snow' && (
        <>
          <div
            className="absolute inset-0"
            style={{
              background: isVideo
                ? 'linear-gradient(180deg, rgba(219, 234, 254, 0.10) 0%, transparent 60%, rgba(186, 230, 253, 0.14) 100%)'
                : indoor
                ? 'linear-gradient(180deg, rgba(224, 242, 254, 0.28) 0%, rgba(203, 225, 245, 0.16) 100%)'
                : 'linear-gradient(180deg, rgba(224, 242, 254, 0.22) 0%, rgba(203, 225, 245, 0.08) 55%, rgba(226, 238, 250, 0.18) 100%)',
            }}
          />
          {snowFlakes.map((f, i) => (
            <motion.span
              key={i}
              style={{
                left: `${f.left}%`,
                top: -12,
                width: f.size,
                height: f.size,
                opacity: f.opacity,
              }}
              animate={{
                y: ['0vh', '108vh'],
                x: [0, f.sway, -f.sway * 0.6, f.sway * 0.5],
              }}
              transition={{
                y: { repeat: Infinity, duration: f.dur, delay: f.delay, ease: 'linear' },
                x: { repeat: Infinity, duration: f.dur * 0.6, delay: f.delay, ease: 'easeInOut' },
              }}
              className={`absolute rounded-full bg-white will-change-transform ${
                f.blur ? 'blur-[1.5px]' : 'shadow-[0_0_4px_rgba(255,255,255,0.85)]'
              }`}
            />
          ))}
        </>
      )}
    </>
  );

  return (
    <AnimatePresence mode="wait">
      {effectiveWeather !== 'clear' && (
        <motion.div
          key={`${effectiveWeather}-${variant}-${scene ?? (sceneIsIndoor ? 'in' : 'out')}`}
          aria-hidden="true"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.62, ease: 'easeInOut' }}
          className="pointer-events-none absolute inset-0 overflow-hidden"
        >
          {/* === SUNNY GOLDEN SUNLIGHT (warm outdoors & subtle window glow indoors) === */}
          {effectiveWeather === 'sunny' && (
            <>
              <div
                className="absolute inset-0"
                style={{
                  background: isVideo
                    ? 'radial-gradient(ellipse 68% 60% at 12% 8%, rgba(254, 232, 163, 0.34) 0%, rgba(253, 212, 118, 0.12) 45%, transparent 78%)'
                    : 'radial-gradient(ellipse 65% 58% at 14% 6%, rgba(255, 240, 180, 0.30) 0%, rgba(255, 220, 130, 0.10) 48%, transparent 80%)',
                }}
              />
              <motion.div
                animate={{ opacity: [0.22, 0.42, 0.22], rotate: [-1.5, 1.5, -1.5] }}
                transition={{ repeat: Infinity, duration: 7.5, ease: 'easeInOut' }}
                style={{ transformOrigin: '0% 0%' }}
                className="absolute -top-12 -left-16 w-[78%] h-[130%]"
              >
                <div
                  className="w-full h-full"
                  style={{
                    background:
                      'repeating-linear-gradient(122deg, rgba(255,244,196,0.22) 0px, rgba(255,244,196,0.22) 46px, transparent 46px, transparent 104px)',
                    maskImage:
                      'radial-gradient(ellipse 90% 85% at 12% 10%, rgba(0,0,0,0.95) 0%, rgba(0,0,0,0.35) 55%, transparent 90%)',
                    WebkitMaskImage:
                      'radial-gradient(ellipse 90% 85% at 12% 10%, rgba(0,0,0,0.95) 0%, rgba(0,0,0,0.35) 55%, transparent 90%)',
                  }}
                />
              </motion.div>
              <motion.div
                animate={{ scale: [0.95, 1.1, 0.95], opacity: [0.4, 0.68, 0.4] }}
                transition={{ repeat: Infinity, duration: 5.8, ease: 'easeInOut' }}
                className="absolute -top-10 -left-10 w-44 h-44 rounded-full bg-amber-200/50 blur-2xl"
              />
              {goldenSparkles.map((s, i) => (
                <motion.span
                  key={i}
                  style={{ left: s.left, top: s.top, width: s.size, height: s.size }}
                  animate={{
                    y: [0, -14, 0],
                    x: [0, i % 2 === 0 ? 10 : -8, 0],
                    opacity: [0.15, 0.85, 0.15],
                    scale: [0.75, 1.35, 0.75],
                  }}
                  transition={{ repeat: Infinity, duration: s.dur, delay: s.delay, ease: 'easeInOut' }}
                  className="absolute rounded-full bg-amber-100 shadow-[0_0_8px_rgba(253,224,71,0.85)]"
                />
              ))}
            </>
          )}

          {/* === OUTDOOR RAIN / AUTUMN LEAVES / SNOW (never rendered indoors!) === */}
          {!sceneIsIndoor &&
            (effectiveWeather === 'rain' ||
              effectiveWeather === 'autumn' ||
              effectiveWeather === 'snow') &&
            renderPrecipitationContent()}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
