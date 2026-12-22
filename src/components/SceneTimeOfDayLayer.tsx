import { useMemo } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import type { SceneId } from '../data/sceneDirector';
import type { ResolvedWeather } from './SceneWeatherLayer';

export type TimeOfDayMode = 'auto' | 'day' | 'sunset' | 'night';
export type ResolvedTimeOfDay = 'day' | 'sunset' | 'night';

export const TIME_OF_DAY_ORDER: TimeOfDayMode[] = ['auto', 'day', 'sunset', 'night'];

export const TIME_OF_DAY_LABELS: Record<TimeOfDayMode, string> = {
  auto: 'Tự động',
  day: 'Ban ngày',
  sunset: 'Hoàng hôn',
  night: 'Buổi tối',
};

export const TIME_OF_DAY_BADGES: Record<ResolvedTimeOfDay, string> = {
  day: '🌞 Ban ngày',
  sunset: '🌅 Hoàng hôn',
  night: '🌙 Buổi tối',
};

const NIGHT_REGEX =
  /\b(night|tonight|midnight|moon|star|stars|sleep|sleeping|bedtime|good\s*night|pajamas?|dark|lamp)\b|buổi tối|ban đêm|nửa đêm|đi ngủ|chúc ngủ ngon|đèn ngủ|ánh trăng/i;
const SUNSET_REGEX =
  /\b(sunset|dusk|evening|twilight|golden hour|late afternoon|dinner|supper|six o'clock|seven o'clock)\b|hoàng hôn|chiều tà|buổi chiều tối|bữa tối|chạng vạng/i;
const DAY_REGEX =
  /\b(morning|noon|midday|breakfast|lunch|sunny|bright|good morning|today)\b|buổi sáng|buổi trưa|bữa sáng|bữa trưa|nắng sáng/i;

export function detectTimeOfDayFromContext(
  enText: string,
  viText?: string,
  deckTitle?: string,
  scene?: SceneId | null
): ResolvedTimeOfDay {
  const combined = `${enText || ''} ${viText || ''} ${deckTitle || ''}`;
  if (NIGHT_REGEX.test(combined)) return 'night';
  if (SUNSET_REGEX.test(combined)) return 'sunset';
  if (DAY_REGEX.test(combined)) return 'day';
  if (scene === 'bedroom') return 'night';
  if (scene === 'rooftop') return 'sunset';
  return 'day';
}

export function resolveTimeOfDay(
  mode: TimeOfDayMode,
  enText: string,
  viText?: string,
  deckTitle?: string,
  scene?: SceneId | null
): ResolvedTimeOfDay {
  if (mode !== 'auto') return mode;
  return detectTimeOfDayFromContext(enText, viText, deckTitle, scene);
}

export function getTimeStageGradient(
  timeOfDay: ResolvedTimeOfDay,
  weather: ResolvedWeather
): string {
  if (timeOfDay === 'night') {
    if (weather === 'rain') {
      return 'linear-gradient(135deg, #050914 0%, #0C162C 52%, #132542 100%)';
    }
    return 'linear-gradient(135deg, #070C1F 0%, #101A3B 52%, #1B2952 100%)';
  }
  if (timeOfDay === 'sunset') {
    return 'linear-gradient(135deg, #2B1733 0%, #6A2E3A 48%, #B85B38 100%)';
  }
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

interface LampSpot {
  x: number;
  y: number;
  size: number;
}

const SCENE_LAMP_SPOTS: Partial<Record<SceneId, LampSpot[]>> = {
  cafe: [
    { x: 18.8, y: 21, size: 120 },
    { x: 25.8, y: 26, size: 96 },
    { x: 30.8, y: 29, size: 84 },
    { x: 55.2, y: 34, size: 92 },
    { x: 66.8, y: 29, size: 108 },
  ],
  library: [{ x: 39.5, y: 52.5, size: 140 }],
  home: [{ x: 19.6, y: 29.5, size: 155 }],
  bedroom: [
    { x: 70.8, y: 51, size: 138 },
    { x: 48, y: 12, size: 180 },
  ],
  classroom: [{ x: 66.5, y: 6.5, size: 170 }],
  school: [{ x: 79.5, y: 52, size: 130 }],
  hobbies: [{ x: 43.5, y: 47, size: 135 }],
  outdoors: [{ x: 40.4, y: 40, size: 125 }],
  market: [{ x: 63.3, y: 44, size: 110 }],
  beach: [{ x: 69.2, y: 30.5, size: 96 }],
  school_gate: [
    { x: 33.8, y: 33.5, size: 95 },
    { x: 73.4, y: 33.5, size: 95 },
  ],
  campus: [{ x: 65, y: 24, size: 110 }],
  auditorium: [
    { x: 50, y: 34, size: 170 },
    { x: 28, y: 24, size: 120 },
  ],
  staffroom: [{ x: 75.5, y: 52, size: 120 }],
  canteen: [
    { x: 49, y: 22, size: 130 },
    { x: 54.5, y: 26, size: 100 },
  ],
  science_lab: [{ x: 69, y: 36, size: 130 }],
  rooftop: [
    { x: 18, y: 28, size: 110 },
    { x: 26, y: 30, size: 90 },
  ],
};

interface StarDot {
  left: string;
  top: string;
  size: number;
  dur: number;
  delay: number;
}

interface FireflyDot {
  left: string;
  top: string;
  driftX: number;
  driftY: number;
  dur: number;
  delay: number;
}

function makeStars(count: number): StarDot[] {
  return Array.from({ length: count }, (_, i) => ({
    left: `${(i * 23 + 7) % 94 + 3}%`,
    top: `${(i * 13 + 5) % 34 + 3}%`,
    size: i % 3 === 0 ? 3.2 : 2.1,
    dur: 2.8 + (i % 4) * 0.75,
    delay: (i * 0.37) % 2.4,
  }));
}

function makeFireflies(count: number): FireflyDot[] {
  return Array.from({ length: count }, (_, i) => ({
    left: `${8 + (i * 13 + 5) % 84}%`,
    top: `${54 + (i * 9) % 32}%`,
    driftX: i % 2 === 0 ? 18 : -16,
    driftY: -12 - (i % 3) * 6,
    dur: 4.5 + (i % 4) * 0.9,
    delay: (i * 0.65) % 3.2,
  }));
}

interface SceneTimeOfDayLayerProps {
  timeOfDay: ResolvedTimeOfDay;
  scene: SceneId;
  indoor: boolean;
  variant?: 'cartoon' | 'video';
}

/**
 * Smooth Day / Sunset / Night atmospheric grading overlay.
 * Adds warm sunset washes, twilight sky overlays, twinkling stars + crescent moon
 * outdoors, fireflies near foliage, and glowing warm lamp halos indoors.
 */
export function SceneTimeOfDayLayer({
  timeOfDay,
  scene,
  indoor,
  variant = 'cartoon',
}: SceneTimeOfDayLayerProps) {
  const isVideo = variant === 'video';
  const stars = useMemo(() => makeStars(isVideo ? 16 : 22), [isVideo]);
  const fireflies = useMemo(() => makeFireflies(9), []);
  const lamps = SCENE_LAMP_SPOTS[scene] ?? [];

  return (
    <AnimatePresence mode="wait">
      {timeOfDay !== 'day' && (
        <motion.div
          key={`${timeOfDay}-${variant}-${scene}`}
          aria-hidden="true"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.65, ease: 'easeInOut' }}
          className="pointer-events-none absolute inset-0 overflow-hidden"
        >
          {timeOfDay === 'sunset' && (
            <>
              <div
                className="absolute inset-0"
                style={{
                  background: indoor
                    ? 'linear-gradient(125deg, rgba(255,152,78,0.22) 0%, rgba(236,112,86,0.16) 45%, rgba(84,38,76,0.22) 100%)'
                    : 'linear-gradient(180deg, rgba(164,68,94,0.26) 0%, rgba(255,146,72,0.24) 48%, rgba(72,34,62,0.28) 100%)',
                }}
              />
              {!isVideo && (
                <motion.div
                  animate={{ opacity: [0.45, 0.7, 0.45], scale: [0.96, 1.06, 0.96] }}
                  transition={{ repeat: Infinity, duration: 7, ease: 'easeInOut' }}
                  style={{
                    left: scene === 'beach' ? '68%' : scene === 'sports' ? '72%' : '18%',
                    top: indoor ? '22%' : '30%',
                  }}
                  className="absolute -translate-x-1/2 -translate-y-1/2 w-56 h-56 rounded-full bg-amber-300/35 blur-3xl"
                />
              )}
              {!isVideo &&
                lamps.map((lamp, idx) => (
                  <span
                    key={`slamp-${idx}`}
                    style={{
                      left: `${lamp.x}%`,
                      top: `${lamp.y}%`,
                      width: lamp.size * 0.85,
                      height: lamp.size * 0.85,
                    }}
                    className="absolute -translate-x-1/2 -translate-y-1/2 rounded-full bg-amber-200/35 blur-2xl"
                  />
                ))}
            </>
          )}

          {timeOfDay === 'night' && (
            <>
              <div
                className="absolute inset-0"
                style={{
                  background: indoor
                    ? 'linear-gradient(180deg, rgba(14,20,48,0.44) 0%, rgba(20,24,52,0.34) 55%, rgba(16,18,40,0.46) 100%)'
                    : 'linear-gradient(180deg, rgba(10,16,44,0.56) 0%, rgba(18,28,62,0.42) 55%, rgba(8,14,34,0.54) 100%)',
                }}
              />

              {/* Stars & Crescent Moon strictly in outdoor skies or video subtitle background */}
              {(!indoor || isVideo) && (
                <>
                  {stars.map((st, idx) => (
                    <motion.span
                      key={`star-${idx}`}
                      style={{
                        left: st.left,
                        top: st.top,
                        width: st.size,
                        height: st.size,
                      }}
                      animate={{ opacity: [0.28, 0.96, 0.28], scale: [0.8, 1.25, 0.8] }}
                      transition={{
                        repeat: Infinity,
                        duration: st.dur,
                        delay: st.delay,
                        ease: 'easeInOut',
                      }}
                      className="absolute rounded-full bg-amber-50 shadow-[0_0_6px_rgba(255,248,214,0.85)]"
                    />
                  ))}

                  <motion.div
                    animate={{ y: [0, -3, 0] }}
                    transition={{ repeat: Infinity, duration: 8, ease: 'easeInOut' }}
                    className="absolute top-[9%] right-[12%] w-10 h-10 sm:w-12 sm:h-12"
                  >
                    <svg viewBox="0 0 48 48" className="w-full h-full drop-shadow-[0_0_16px_rgba(254,240,168,0.7)]">
                      <path
                        d="M32 6 A18 18 0 1 0 42 32 A14 14 0 1 1 32 6 Z"
                        fill="#FFF6CC"
                      />
                    </svg>
                  </motion.div>
                </>
              )}

              {/* Warm glowing lamp halos keeping faces readable & cozy at night */}
              {!isVideo &&
                lamps.map((lamp, idx) => (
                  <motion.span
                    key={`nlamp-${idx}`}
                    style={{
                      left: `${lamp.x}%`,
                      top: `${lamp.y}%`,
                      width: lamp.size,
                      height: lamp.size,
                    }}
                    animate={{ opacity: [0.46, 0.68, 0.46], scale: [0.96, 1.06, 0.96] }}
                    transition={{
                      repeat: Infinity,
                      duration: 4.4 + (idx % 3) * 0.8,
                      ease: 'easeInOut',
                    }}
                    className="absolute -translate-x-1/2 -translate-y-1/2 rounded-full bg-amber-200/60 blur-2xl"
                  />
                ))}

              {/* Gentle outdoor fireflies hovering above meadow/sand/plaza at night */}
              {!indoor &&
                !isVideo &&
                fireflies.map((ff, idx) => (
                  <motion.span
                    key={`ff-${idx}`}
                    style={{ left: ff.left, top: ff.top }}
                    animate={{
                      x: [0, ff.driftX, -ff.driftX * 0.5, 0],
                      y: [0, ff.driftY, ff.driftY * 0.3, 0],
                      opacity: [0.1, 0.92, 0.2, 0.85, 0.1],
                      scale: [0.8, 1.3, 0.9, 1.2, 0.8],
                    }}
                    transition={{
                      repeat: Infinity,
                      duration: ff.dur,
                      delay: ff.delay,
                      ease: 'easeInOut',
                    }}
                    className="absolute w-1.5 h-1.5 rounded-full bg-lime-200 shadow-[0_0_8px_rgba(236,252,163,0.95)]"
                  />
                ))}
            </>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
