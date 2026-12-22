import { motion } from 'motion/react';
import type { SceneId } from '../data/sceneDirector';

const INK = '#3B2A20';

function FlyingBird({
  startX,
  endX,
  topPct,
  size = 16,
  duration = 14,
  delay = 0,
  flapDur = 0.55,
  color = '#4A382E',
  bob = 6,
  flip = false,
}: {
  startX: string;
  endX: string;
  topPct: number;
  size?: number;
  duration?: number;
  delay?: number;
  flapDur?: number;
  color?: string;
  bob?: number;
  flip?: boolean;
}) {
  return (
    <motion.div
      style={{ top: `${topPct}%`, width: size, height: size * 0.65 }}
      initial={{ left: startX, opacity: 0 }}
      animate={{
        left: [startX, endX],
        y: [0, -bob, bob * 0.6, -bob * 0.5, 0],
        opacity: [0, 0.85, 0.85, 0.85, 0],
      }}
      transition={{
        left: { repeat: Infinity, duration, delay, ease: 'linear' },
        y: { repeat: Infinity, duration: Math.max(2.6, duration * 0.25), delay, ease: 'easeInOut' },
        opacity: { repeat: Infinity, duration, delay, times: [0, 0.08, 0.5, 0.92, 1], ease: 'easeInOut' },
      }}
      className="absolute will-change-transform"
    >
      <svg
        viewBox="0 0 28 16"
        className="w-full h-full overflow-visible"
        style={{ transform: flip ? 'scaleX(-1)' : undefined }}
      >
        <motion.path
          d="M14 9 Q8 1 2 6 Q8 6.5 14 10.5 Z"
          fill={color}
          style={{ transformOrigin: '14px 9.5px' }}
          animate={{ scaleY: [1, -0.55, 1] }}
          transition={{ repeat: Infinity, duration: flapDur, ease: 'easeInOut' }}
        />
        <motion.path
          d="M14 9 Q20 1 26 6 Q20 6.5 14 10.5 Z"
          fill={color}
          style={{ transformOrigin: '14px 9.5px' }}
          animate={{ scaleY: [1, -0.55, 1] }}
          transition={{ repeat: Infinity, duration: flapDur, ease: 'easeInOut' }}
        />
        <ellipse cx="14" cy="9.5" rx="2.8" ry="1.6" fill={color} />
      </svg>
    </motion.div>
  );
}

function PerchedSparrow({ leftPct, topPct, size = 20 }: { leftPct: number; topPct: number; size?: number }) {
  return (
    <motion.div
      style={{ left: `${leftPct}%`, top: `${topPct}%`, width: size, height: size * 0.8 }}
      animate={{ y: [0, 0, -3.5, 0, 0, 0], rotate: [0, 0, -4, 0, 4, 0] }}
      transition={{ repeat: Infinity, duration: 6.2, times: [0, 0.35, 0.42, 0.49, 0.72, 1], ease: 'easeInOut' }}
      className="absolute -translate-x-1/2 -translate-y-full"
    >
      <svg viewBox="0 0 28 22" className="w-full h-full overflow-visible">
        <path d="M12 16 L11 20 M15 16 L16 20" stroke={INK} strokeWidth="1.2" strokeLinecap="round" />
        <path d="M7 13 Q2 10 1 13 Q5 15 9 15 Z" fill="#8C6246" stroke={INK} strokeWidth="0.9" />
        <ellipse cx="13.5" cy="13" rx="6.2" ry="4.5" fill="#C49A74" stroke={INK} strokeWidth="1" />
        <path d="M8.5 11.8 Q12 8.2 16.5 11.5 Q13 13.5 8.5 11.8 Z" fill="#7D5438" />
        <motion.g
          style={{ transformOrigin: '18px 9.5px' }}
          animate={{ rotate: [0, -10, 6, 0] }}
          transition={{ repeat: Infinity, duration: 4.8, ease: 'easeInOut' }}
        >
          <circle cx="19" cy="9" r="3.8" fill="#B5835B" stroke={INK} strokeWidth="1" />
          <path d="M22.2 8.6 L26 9.8 L22.2 10.6 Z" fill="#E39D49" stroke={INK} strokeWidth="0.7" />
          <circle cx="20.2" cy="8.4" r="0.8" fill={INK} />
        </motion.g>
      </svg>
    </motion.div>
  );
}

function FlutteringButterfly({
  leftPct,
  topPct,
  size = 16,
  wingColor = '#F4B6C2',
  accentColor = '#FDE68A',
  driftX = 24,
  driftY = 14,
  duration = 8.4,
  delay = 0,
}: {
  leftPct: number;
  topPct: number;
  size?: number;
  wingColor?: string;
  accentColor?: string;
  driftX?: number;
  driftY?: number;
  duration?: number;
  delay?: number;
}) {
  return (
    <motion.div
      style={{ left: `${leftPct}%`, top: `${topPct}%`, width: size, height: size }}
      animate={{
        x: [0, driftX * 0.55, driftX, driftX * 0.35, -driftX * 0.45, 0],
        y: [0, -driftY, -driftY * 0.2, driftY * 0.65, -driftY * 0.4, 0],
        rotate: [-8, 12, -10, 14, -6, -8],
      }}
      transition={{ repeat: Infinity, duration, delay, ease: 'easeInOut' }}
      className="absolute will-change-transform"
    >
      <svg viewBox="0 0 24 24" className="w-full h-full overflow-visible">
        <motion.g
          style={{ transformOrigin: '12px 12px' }}
          animate={{ scaleX: [1, 0.22, 1] }}
          transition={{ repeat: Infinity, duration: 0.32, ease: 'easeInOut' }}
        >
          <path d="M12 12 C8 5, 2 4, 3 10 C3.5 13, 8 13, 12 12 Z" fill={wingColor} stroke={INK} strokeWidth="0.9" />
          <path d="M12 12 C16 5, 22 4, 21 10 C20.5 13, 16 13, 12 12 Z" fill={wingColor} stroke={INK} strokeWidth="0.9" />
          <circle cx="6.8" cy="8.8" r="1.4" fill={accentColor} opacity="0.85" />
          <circle cx="17.2" cy="8.8" r="1.4" fill={accentColor} opacity="0.85" />
          <path d="M12 12.2 C8.5 13, 4.5 16.5, 6.5 19 C8.5 21, 11.5 17, 12 12.2 Z" fill={wingColor} stroke={INK} strokeWidth="0.8" />
          <path d="M12 12.2 C15.5 13, 19.5 16.5, 17.5 19 C15.5 21, 12.5 17, 12 12.2 Z" fill={wingColor} stroke={INK} strokeWidth="0.8" />
        </motion.g>
        <ellipse cx="12" cy="12.5" rx="1" ry="4" fill={INK} />
      </svg>
    </motion.div>
  );
}

function DriftingCloud({
  leftPct,
  topPct,
  widthPct,
  driftX = 28,
  duration = 28,
  delay = 0,
  opacity = 0.42,
}: {
  leftPct: number;
  topPct: number;
  widthPct: number;
  driftX?: number;
  duration?: number;
  delay?: number;
  opacity?: number;
}) {
  return (
    <motion.div
      style={{ left: `${leftPct}%`, top: `${topPct}%`, width: `${widthPct}%`, opacity }}
      animate={{ x: [0, driftX, 0] }}
      transition={{ repeat: Infinity, duration, delay, ease: 'easeInOut' }}
      className="absolute aspect-[2.6/1] will-change-transform"
    >
      <svg viewBox="0 0 130 50" className="w-full h-full">
        <path
          d="M16 40 C6 40 4 28 14 25 C16 14 29 10 38 17 C45 6 65 4 74 16 C83 9 100 12 103 24 C114 22 122 30 116 40 Z"
          fill="#FFFDF5"
        />
      </svg>
    </motion.div>
  );
}

function SwayingGrassTuft({
  leftPct,
  bottomPct,
  size = 28,
  duration = 4.2,
  delay = 0,
  tone = '#6E8E43',
  withFlowers = false,
  flowerColor = '#FFF8DC',
}: {
  leftPct: number;
  bottomPct: number;
  size?: number;
  duration?: number;
  delay?: number;
  tone?: string;
  withFlowers?: boolean;
  flowerColor?: string;
}) {
  return (
    <motion.div
      style={{
        left: `${leftPct}%`,
        bottom: `${bottomPct}%`,
        width: size,
        height: size * 0.85,
        transformOrigin: '50% 100%',
      }}
      animate={{ rotate: [-4, 5, -3.5, 4, -4] }}
      transition={{ repeat: Infinity, duration, delay, ease: 'easeInOut' }}
      className="absolute will-change-transform"
    >
      <svg viewBox="0 0 36 30" className="w-full h-full overflow-visible">
        <path d="M18 30 Q14 18 6 10" stroke={tone} strokeWidth="2.4" fill="none" strokeLinecap="round" />
        <path d="M18 30 Q17 15 15 4" stroke={tone} strokeWidth="2.2" fill="none" strokeLinecap="round" />
        <path d="M18 30 Q21 16 26 7" stroke={tone} strokeWidth="2.3" fill="none" strokeLinecap="round" />
        <path d="M18 30 Q24 20 31 14" stroke={tone} strokeWidth="2" fill="none" strokeLinecap="round" />
        {withFlowers && (
          <>
            <circle cx="15" cy="4.2" r="2.7" fill={flowerColor} stroke={INK} strokeWidth="0.6" />
            <circle cx="15" cy="4.2" r="1" fill="#F2B749" />
            <circle cx="26.2" cy="7.2" r="2.3" fill={flowerColor} stroke={INK} strokeWidth="0.6" />
            <circle cx="26.2" cy="7.2" r="0.85" fill="#F2B749" />
          </>
        )}
      </svg>
    </motion.div>
  );
}

function SwayingFoliageSprig({
  leftPct,
  topPct,
  widthPct,
  rotateBase = 0,
  swayDeg = 3.6,
  duration = 5.4,
  delay = 0,
  color = '#6F9245',
  highlight = '#A5C169',
  origin = 'top left',
  opacity = 0.82,
}: {
  leftPct: number;
  topPct: number;
  widthPct: number;
  rotateBase?: number;
  swayDeg?: number;
  duration?: number;
  delay?: number;
  color?: string;
  highlight?: string;
  origin?: string;
  opacity?: number;
}) {
  return (
    <motion.div
      style={{
        left: `${leftPct}%`,
        top: `${topPct}%`,
        width: `${widthPct}%`,
        transformOrigin: origin,
        opacity,
      }}
      animate={{ rotate: [rotateBase - swayDeg, rotateBase + swayDeg, rotateBase - swayDeg] }}
      transition={{ repeat: Infinity, duration, delay, ease: 'easeInOut' }}
      className="absolute aspect-[1.6/1] will-change-transform"
    >
      <svg viewBox="0 0 80 50" className="w-full h-full overflow-visible">
        <path d="M4 4 Q30 14 70 28" stroke={INK} strokeWidth="1.6" fill="none" strokeLinecap="round" opacity="0.65" />
        <path d="M16 9 C18 1, 29 1, 31 11 C25 14, 18 13, 16 9 Z" fill={highlight} stroke={INK} strokeWidth="0.9" />
        <path d="M30 15 C30 6, 44 6, 48 16 C40 20, 34 19, 30 15 Z" fill={color} stroke={INK} strokeWidth="0.9" />
        <path d="M22 14 C18 22, 24 31, 33 27 C34 21, 28 16, 22 14 Z" fill={color} stroke={INK} strokeWidth="0.9" />
        <path d="M46 20 C48 11, 61 12, 63 22 C56 26, 49 24, 46 20 Z" fill={highlight} stroke={INK} strokeWidth="0.9" />
        <path d="M42 23 C39 32, 46 39, 55 34 C54 27, 49 23, 42 23 Z" fill={color} stroke={INK} strokeWidth="0.9" />
        <path d="M62 25 C67 22, 75 26, 76 32 C69 35, 64 31, 62 25 Z" fill={highlight} stroke={INK} strokeWidth="0.9" />
      </svg>
    </motion.div>
  );
}

function FallingPetalOrLeaf({
  leftPct,
  topPct,
  endX = 48,
  endY = 140,
  size = 10,
  duration = 10,
  delay = 0,
  kind = 'petal',
}: {
  leftPct: number;
  topPct: number;
  endX?: number;
  endY?: number;
  size?: number;
  duration?: number;
  delay?: number;
  kind?: 'petal' | 'leaf';
}) {
  return (
    <motion.div
      style={{ left: `${leftPct}%`, top: `${topPct}%`, width: size, height: size * 0.65 }}
      animate={{
        x: [0, endX * 0.35, endX * 0.15, endX * 0.72, endX],
        y: [0, endY * 0.28, endY * 0.56, endY * 0.82, endY],
        rotate: [0, 80, -35, 130, 210],
        opacity: [0, 0.88, 0.85, 0.72, 0],
      }}
      transition={{
        repeat: Infinity,
        duration,
        delay,
        ease: 'easeInOut',
        opacity: { repeat: Infinity, duration, delay, times: [0, 0.12, 0.5, 0.85, 1] },
      }}
      className="absolute will-change-transform"
    >
      <svg viewBox="0 0 18 12" className="w-full h-full">
        {kind === 'petal' ? (
          <path d="M2 6 C5 0, 14 0, 16 6 C13 11, 5 11, 2 6 Z" fill="#F7C6CE" stroke="#C87E8B" strokeWidth="0.7" />
        ) : (
          <path d="M1 6 C5 1, 13 1, 17 6 C13 11, 5 11, 1 6 Z" fill="#90B45A" stroke="#4D682B" strokeWidth="0.7" />
        )}
      </svg>
    </motion.div>
  );
}

function TinyCat({
  leftPct,
  topPct,
  size = 24,
  fur = '#D98C4E',
  stripe = '#A8622E',
  sleeping = false,
  flip = false,
}: {
  leftPct: number;
  topPct: number;
  size?: number;
  fur?: string;
  stripe?: string;
  sleeping?: boolean;
  flip?: boolean;
}) {
  return (
    <div
      style={{
        left: `${leftPct}%`,
        top: `${topPct}%`,
        width: size,
        height: size * 0.88,
        transform: `translate(-50%, -100%) ${flip ? 'scaleX(-1)' : ''}`,
      }}
      className="absolute"
    >
      <svg viewBox="0 0 36 32" className="w-full h-full overflow-visible">
        <ellipse cx="18" cy="29" rx="10" ry="2.2" fill="#2A1C12" opacity="0.22" />
        {/* Swishing tail */}
        <motion.path
          d={sleeping ? 'M27 25 Q34 22 32 16' : 'M26 24 Q34 20 33 11'}
          stroke={fur}
          strokeWidth="3.2"
          fill="none"
          strokeLinecap="round"
          style={{ transformOrigin: '26px 24px' }}
          animate={{ rotate: sleeping ? [-4, 5, -4] : [-10, 12, -10] }}
          transition={{ repeat: Infinity, duration: sleeping ? 4.4 : 2.8, ease: 'easeInOut' }}
        />
        <motion.g
          animate={sleeping ? { scaleY: [1, 1.05, 1] } : undefined}
          style={{ transformOrigin: '18px 27px' }}
          transition={{ repeat: Infinity, duration: 3.4, ease: 'easeInOut' }}
        >
          {sleeping ? (
            <>
              <ellipse cx="18" cy="23.5" rx="10" ry="5.5" fill={fur} stroke={INK} strokeWidth="1.1" />
              <path d="M15 19 Q16.5 22 15.5 25 M20 19 Q21.5 22 20.5 25" stroke={stripe} strokeWidth="1.2" fill="none" />
              <circle cx="11.5" cy="21" r="5" fill={fur} stroke={INK} strokeWidth="1.1" />
              <path d="M7.5 18 L6.5 13.5 L11 16.5 Z M12.5 16.5 L15 13.2 L16.2 18 Z" fill={fur} stroke={INK} strokeWidth="1" />
              <path d="M9.2 21.5 Q10.4 22.5 11.4 21.5 M12.4 21.5 Q13.5 22.5 14.5 21.5" stroke={INK} strokeWidth="0.9" fill="none" strokeLinecap="round" />
            </>
          ) : (
            <>
              <ellipse cx="19" cy="22" rx="7.2" ry="6.5" fill={fur} stroke={INK} strokeWidth="1.1" />
              <ellipse cx="16.5" cy="25" rx="2.6" ry="3.2" fill={fur} stroke={INK} strokeWidth="1" />
              <path d="M18 18 Q21 19.5 19.5 23 M21.5 19 Q24 20.5 22.5 24" stroke={stripe} strokeWidth="1.1" fill="none" />
              <circle cx="15" cy="13" r="5.2" fill={fur} stroke={INK} strokeWidth="1.1" />
              <path d="M10.5 10.5 L9.8 5.2 L14 8.5 Z M16.2 8.5 L19.4 5.2 L19.6 10.5 Z" fill={fur} stroke={INK} strokeWidth="1" />
              <circle cx="13.2" cy="12.6" r="0.85" fill={INK} />
              <circle cx="16.8" cy="12.6" r="0.85" fill={INK} />
              <path d="M14.5 14.2 L15.5 14.2 L15 15 Z" fill="#E3979E" />
            </>
          )}
        </motion.g>
      </svg>
    </div>
  );
}

function TinyWalkerExtra({
  startX,
  endX,
  footYPct,
  heightPct = 10,
  duration = 20,
  delay = 0,
  coatColor = '#6F93A6',
  pantsColor = '#464C54',
  hairColor = '#4B3629',
  skinColor = '#F1CAA8',
  opacity = 0.76,
  facing = 'right',
  prop = 'none',
}: {
  startX: string;
  endX: string;
  footYPct: number;
  heightPct?: number;
  duration?: number;
  delay?: number;
  coatColor?: string;
  pantsColor?: string;
  hairColor?: string;
  skinColor?: string;
  opacity?: number;
  facing?: 'left' | 'right';
  prop?: 'none' | 'books' | 'tote' | 'dog';
}) {
  return (
    <motion.div
      style={{
        bottom: `${100 - footYPct}%`,
        height: `${heightPct}%`,
        aspectRatio: '36 / 68',
        opacity,
      }}
      initial={{ left: startX }}
      animate={{
        left: [startX, endX],
        y: [0, -2, 0, -2, 0],
      }}
      transition={{
        left: { repeat: Infinity, duration, delay, ease: 'linear' },
        y: { repeat: Infinity, duration: 0.9, ease: 'easeInOut' },
      }}
      className="absolute -translate-x-1/2 will-change-transform"
    >
      <svg
        viewBox="0 0 36 68"
        className="w-full h-full overflow-visible"
        style={{ transform: facing === 'left' ? 'scaleX(-1)' : undefined }}
      >
        <ellipse cx="18" cy="66" rx="9" ry="2.2" fill="#2A1C12" opacity="0.22" />
        {/* Alternating legs */}
        <motion.path
          d="M16 41 L14 63"
          stroke={pantsColor}
          strokeWidth="4.4"
          strokeLinecap="round"
          style={{ transformOrigin: '16px 41px' }}
          animate={{ rotate: [-18, 18, -18] }}
          transition={{ repeat: Infinity, duration: 0.9, ease: 'easeInOut' }}
        />
        <motion.path
          d="M20 41 L22 63"
          stroke={pantsColor}
          strokeWidth="4.4"
          strokeLinecap="round"
          style={{ transformOrigin: '20px 41px' }}
          animate={{ rotate: [18, -18, 18] }}
          transition={{ repeat: Infinity, duration: 0.9, ease: 'easeInOut' }}
        />
        {/* Back arm */}
        <motion.path
          d="M14 25 L11 39"
          stroke={coatColor}
          strokeWidth="3.6"
          strokeLinecap="round"
          style={{ transformOrigin: '14px 25px' }}
          animate={{ rotate: [14, -14, 14] }}
          transition={{ repeat: Infinity, duration: 0.9, ease: 'easeInOut' }}
        />
        {/* Torso / Coat */}
        <path
          d="M11 23 Q18 20 25 23 L26 44 Q18 46 10 44 Z"
          fill={coatColor}
          stroke={INK}
          strokeWidth="1.2"
        />
        {/* Front arm + optional prop */}
        <motion.g
          style={{ transformOrigin: '22px 25px' }}
          animate={{ rotate: prop === 'books' ? [-2, 2, -2] : [-14, 14, -14] }}
          transition={{ repeat: Infinity, duration: 0.9, ease: 'easeInOut' }}
        >
          <path d="M22 25 L26 37" stroke={coatColor} strokeWidth="3.6" strokeLinecap="round" />
          {prop === 'books' && (
            <g>
              <rect x="21" y="30" width="9" height="4" rx="1" fill="#E8A559" stroke={INK} strokeWidth="0.9" />
              <rect x="22" y="26.5" width="8.5" height="3.6" rx="1" fill="#5D8A99" stroke={INK} strokeWidth="0.9" />
            </g>
          )}
          {prop === 'tote' && (
            <rect x="22" y="36" width="8" height="9" rx="1.5" fill="#E7D3A9" stroke={INK} strokeWidth="0.9" />
          )}
        </motion.g>
        {/* Head */}
        <circle cx="18" cy="14" r="6.8" fill={skinColor} stroke={INK} strokeWidth="1.2" />
        <path d="M11.2 13 C11 6, 25 5, 25 13 C23 9, 14 9, 11.2 13 Z" fill={hairColor} />
        {/* Tiny happy companion dog */}
        {prop === 'dog' && (
          <g transform="translate(30, 48)">
            <path d="M0 10 L-7 0" stroke="#7A5B44" strokeWidth="0.8" opacity="0.7" />
            <motion.g
              animate={{ y: [0, -2, 0] }}
              transition={{ repeat: Infinity, duration: 0.45, ease: 'easeInOut' }}
            >
              <ellipse cx="6" cy="11" rx="6.5" ry="3.8" fill="#B6804F" stroke={INK} strokeWidth="0.9" />
              <circle cx="12.5" cy="8.5" r="3.2" fill="#B6804F" stroke={INK} strokeWidth="0.9" />
              <path d="M10.5 6 L9.5 9.5" stroke="#85562E" strokeWidth="1.6" strokeLinecap="round" />
              <path d="M0 10 L-3 7" stroke="#B6804F" strokeWidth="1.8" strokeLinecap="round" />
              <path d="M3 14 L2.5 18 M9 14 L10 18" stroke="#8C5D34" strokeWidth="1.7" strokeLinecap="round" />
            </motion.g>
          </g>
        )}
      </svg>
    </motion.div>
  );
}

function TinySeatedReader({
  leftPct,
  topPct,
  heightPct = 13,
  sweater = '#6E8F78',
  hair = '#523828',
  opacity = 0.72,
}: {
  leftPct: number;
  topPct: number;
  heightPct?: number;
  sweater?: string;
  hair?: string;
  opacity?: number;
}) {
  return (
    <div
      style={{ left: `${leftPct}%`, top: `${topPct}%`, height: `${heightPct}%`, aspectRatio: '40 / 48', opacity }}
      className="absolute -translate-x-1/2 -translate-y-1/2"
    >
      <svg viewBox="0 0 40 48" className="w-full h-full overflow-visible">
        <path d="M10 24 Q20 20 30 24 L31 44 Q20 46 9 44 Z" fill={sweater} stroke={INK} strokeWidth="1.2" />
        <motion.g
          style={{ transformOrigin: '20px 21px' }}
          animate={{ rotate: [-2, 3, -2] }}
          transition={{ repeat: Infinity, duration: 4.6, ease: 'easeInOut' }}
        >
          <circle cx="20" cy="14" r="6.8" fill="#F0C7A5" stroke={INK} strokeWidth="1.2" />
          <path d="M13 14 C13 6, 27 6, 27 14 C25 10, 15 10, 13 14 Z" fill={hair} />
        </motion.g>
        {/* Open book with gentle page flutter */}
        <g transform="translate(9, 28)">
          <path d="M1 4 L11 2 L21 4 L21 12 L11 10 L1 12 Z" fill="#FFFDF4" stroke={INK} strokeWidth="1" />
          <path d="M11 2 L11 10" stroke={INK} strokeWidth="0.9" />
          <motion.path
            d="M11 2.2 Q16 0.2 19.5 3.8"
            stroke="#D9CEB8"
            strokeWidth="1.3"
            fill="none"
            animate={{ opacity: [0, 0.9, 0] }}
            transition={{ repeat: Infinity, duration: 5.8, ease: 'easeInOut' }}
          />
        </g>
      </svg>
    </div>
  );
}

function TinySportsDuo({ leftPct, footYPct }: { leftPct: number; footYPct: number }) {
  return (
    <div
      style={{ left: `${leftPct}%`, bottom: `${100 - footYPct}%`, width: '16%', aspectRatio: '3.1/1', opacity: 0.72 }}
      className="absolute -translate-x-1/2"
    >
      <svg viewBox="0 0 124 40" className="w-full h-full overflow-visible">
        {/* Left mini player */}
        <motion.g
          animate={{ x: [0, 5, 0] }}
          transition={{ repeat: Infinity, duration: 3.2, ease: 'easeInOut' }}
        >
          <ellipse cx="18" cy="38" rx="6" ry="1.8" fill="#23301A" opacity="0.25" />
          <path d="M16 25 L14 36 M20 25 L22 36" stroke="#2D3E52" strokeWidth="2.8" strokeLinecap="round" />
          <rect x="13" y="14" width="10" height="12" rx="3" fill="#D95E52" stroke={INK} strokeWidth="0.9" />
          <circle cx="18" cy="9" r="4.5" fill="#F0C6A0" stroke={INK} strokeWidth="0.9" />
        </motion.g>
        {/* Right mini player */}
        <motion.g
          animate={{ x: [0, -5, 0] }}
          transition={{ repeat: Infinity, duration: 3.2, ease: 'easeInOut' }}
        >
          <ellipse cx="106" cy="38" rx="6" ry="1.8" fill="#23301A" opacity="0.25" />
          <path d="M104 25 L102 36 M108 25 L110 36" stroke="#2D3E52" strokeWidth="2.8" strokeLinecap="round" />
          <rect x="101" y="14" width="10" height="12" rx="3" fill="#3C82C4" stroke={INK} strokeWidth="0.9" />
          <circle cx="106" cy="9" r="4.5" fill="#E8B98D" stroke={INK} strokeWidth="0.9" />
        </motion.g>
        {/* Passing soccer ball */}
        <motion.g
          animate={{
            x: [24, 62, 98, 62, 24],
            y: [34, 18, 34, 24, 34],
            rotate: [0, 180, 360, 180, 0],
          }}
          transition={{ repeat: Infinity, duration: 3.2, ease: 'easeInOut' }}
        >
          <circle cx="0" cy="0" r="3.8" fill="#FFFDF8" stroke={INK} strokeWidth="1" />
          <circle cx="0" cy="0" r="1.4" fill={INK} />
        </motion.g>
      </svg>
    </div>
  );
}

function FloatingKite({ leftPct, topPct }: { leftPct: number; topPct: number }) {
  return (
    <motion.div
      style={{ left: `${leftPct}%`, top: `${topPct}%`, width: 28, height: 44 }}
      animate={{
        x: [0, 14, -8, 10, 0],
        y: [0, -10, -4, -14, 0],
        rotate: [-6, 8, -4, 6, -6],
      }}
      transition={{ repeat: Infinity, duration: 9.2, ease: 'easeInOut' }}
      className="absolute will-change-transform opacity-85"
    >
      <svg viewBox="0 0 36 56" className="w-full h-full overflow-visible">
        <path d="M18 32 Q12 42 20 50 Q26 55 19 60" stroke="#7D6250" strokeWidth="1.2" fill="none" strokeLinecap="round" />
        <path d="M16 40 L21 43 M18 48 L23 46" stroke="#E86E5C" strokeWidth="2.4" strokeLinecap="round" />
        <path d="M18 4 L30 18 L18 32 L6 18 Z" fill="#F2B749" stroke={INK} strokeWidth="1" />
        <path d="M18 4 L30 18 L18 18 Z" fill="#E96D5E" opacity="0.85" />
        <path d="M18 18 L6 18 L18 32 Z" fill="#6BB1D9" opacity="0.85" />
        <path d="M18 4 L18 32 M6 18 L30 18" stroke={INK} strokeWidth="0.7" opacity="0.7" />
      </svg>
    </motion.div>
  );
}

function SteamWisps({ leftPct, topPct, count = 3 }: { leftPct: number; topPct: number; count?: number }) {
  return (
    <div style={{ left: `${leftPct}%`, top: `${topPct}%` }} className="absolute -translate-x-1/2 -translate-y-full">
      {Array.from({ length: count }).map((_, i) => (
        <motion.svg
          key={i}
          viewBox="0 0 18 42"
          style={{ left: (i - 1) * 9 }}
          animate={{ y: [0, -24], opacity: [0, 0.58, 0], x: [0, i % 2 === 0 ? 4 : -4, 0] }}
          transition={{ repeat: Infinity, duration: 3.6 + i * 0.45, delay: i * 1.1, ease: 'easeOut' }}
          className="absolute bottom-0 w-3.5 h-9 overflow-visible"
        >
          <path d="M9 40 C3 30, 15 22, 8 10 C6 6, 9 2, 10 0" stroke="#FFF8EC" strokeWidth="2.6" fill="none" strokeLinecap="round" />
        </motion.svg>
      ))}
    </div>
  );
}

function FairyLightsOverlay() {
  const bulbs = [
    { x: 31.2, y: 12.2, d: 0.0 },
    { x: 33.4, y: 14.3, d: 0.8 },
    { x: 36.1, y: 15.8, d: 1.5 },
    { x: 38.8, y: 16.5, d: 0.4 },
    { x: 41.6, y: 16.3, d: 1.9 },
    { x: 44.3, y: 15.3, d: 1.1 },
    { x: 46.8, y: 13.7, d: 0.3 },
    { x: 49.0, y: 11.4, d: 1.4 },
  ];
  return (
    <>
      {bulbs.map((b, i) => (
        <motion.span
          key={i}
          style={{ left: `${b.x}%`, top: `${b.y}%` }}
          animate={{ opacity: [0.22, 0.72, 0.28], scale: [0.85, 1.32, 0.9] }}
          transition={{ repeat: Infinity, duration: 2.8 + (i % 3) * 0.65, delay: b.d, ease: 'easeInOut' }}
          className="absolute -translate-x-1/2 -translate-y-1/2 w-3.5 h-3.5 rounded-full bg-amber-200/80 blur-[3px]"
        />
      ))}
    </>
  );
}

function WarmLampHalo({ leftPct, topPct, size = 56 }: { leftPct: number; topPct: number; size?: number }) {
  return (
    <motion.span
      style={{ left: `${leftPct}%`, top: `${topPct}%`, width: size, height: size }}
      animate={{ opacity: [0.18, 0.38, 0.18], scale: [0.95, 1.08, 0.95] }}
      transition={{ repeat: Infinity, duration: 4.5, ease: 'easeInOut' }}
      className="absolute -translate-x-1/2 -translate-y-1/2 rounded-full bg-amber-200/75 blur-xl"
    />
  );
}

/**
 * Hand-painted living-world backdrop layer placed BEHIND main calibrated speakers
 * inside the camera zoom/pan layer so clouds, birds, foliage, cats, steam, and
 * background extras feel naturally embedded inside each watercolor scene.
 */
export function SceneLivingWorld({ scene }: { scene: SceneId }) {
  if (scene === 'campus') {
    return (
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden z-0">
        <DriftingCloud leftPct={28} topPct={8} widthPct={15} driftX={30} duration={34} opacity={0.34} />
        <DriftingCloud leftPct={60} topPct={12} widthPct={12} driftX={-24} duration={29} delay={3} opacity={0.28} />
        <FlyingBird startX="18%" endX="80%" topPct={16} size={15} duration={15} color="#4B3E34" />
        <FlyingBird startX="78%" endX="20%" topPct={22} size={11} duration={18} delay={3.6} color="#5D4F44" flip />
        <FallingPetalOrLeaf leftPct={14} topPct={20} endX={80} endY={220} size={10} duration={10.5} delay={0} kind="petal" />
        <FallingPetalOrLeaf leftPct={28} topPct={16} endX={-50} endY={230} size={9} duration={12} delay={2.4} kind="petal" />
        <FallingPetalOrLeaf leftPct={82} topPct={18} endX={-70} endY={210} size={10} duration={11} delay={1.1} kind="petal" />
        <SwayingGrassTuft leftPct={4} bottomPct={18} size={22} duration={4.5} tone="#6A8D3A" withFlowers flowerColor="#FFE6EC" />
        <SwayingGrassTuft leftPct={90} bottomPct={16} size={24} duration={4.9} delay={0.7} tone="#5E8333" withFlowers />
        <FlutteringButterfly leftPct={22} topPct={72} size={14} wingColor="#F5B8C8" accentColor="#FFF5B8" driftX={22} driftY={12} duration={7.8} />
      </div>
    );
  }

  if (scene === 'school_gate') {
    return (
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden z-0">
        <DriftingCloud leftPct={24} topPct={6} widthPct={16} driftX={32} duration={36} opacity={0.34} />
        <DriftingCloud leftPct={56} topPct={12} widthPct={13} driftX={-24} duration={30} delay={3.5} opacity={0.28} />
        <FlyingBird startX="16%" endX="82%" topPct={15} size={16} duration={14.5} color="#4A3C31" />
        <FlyingBird startX="82%" endX="18%" topPct={22} size={11} duration={17.5} delay={3} color="#5B4D41" flip />
        <FallingPetalOrLeaf leftPct={12} topPct={18} endX={90} endY={240} size={10} duration={10.2} delay={0.2} kind="petal" />
        <FallingPetalOrLeaf leftPct={85} topPct={16} endX={-75} endY={220} size={9} duration={11.8} delay={2.1} kind="petal" />
        <WarmLampHalo leftPct={33.8} topPct={33.5} size={46} />
        <WarmLampHalo leftPct={73.4} topPct={33.5} size={46} />
        <SwayingGrassTuft leftPct={4} bottomPct={20} size={22} duration={4.4} tone="#6A8D3A" withFlowers flowerColor="#FFE6EC" />
        <SwayingGrassTuft leftPct={91} bottomPct={18} size={22} duration={4.8} delay={0.9} tone="#608434" />
      </div>
    );
  }

  if (scene === 'auditorium') {
    return (
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden z-0">
        <div
          className="absolute inset-0 overflow-hidden"
          style={{ clipPath: 'polygon(0% 10%, 50% 10%, 50% 62%, 0% 62%)' }}
        >
          <FlyingBird startX="2%" endX="48%" topPct={28} size={10} duration={12} color="#58636A" />
        </div>
        <WarmLampHalo leftPct={50} topPct={34} size={110} />
        <WarmLampHalo leftPct={28} topPct={24} size={80} />
        <SwayingFoliageSprig leftPct={12} topPct={66} widthPct={9} rotateBase={-12} swayDeg={2.2} duration={5.4} origin="bottom center" color="#4E7A38" highlight="#84AD56" opacity={0.38} />
        <SwayingFoliageSprig leftPct={84} topPct={68} widthPct={9} rotateBase={12} swayDeg={2.2} duration={5.8} delay={0.8} origin="bottom center" color="#4E7A38" highlight="#84AD56" opacity={0.38} />
      </div>
    );
  }

  if (scene === 'staffroom') {
    return (
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden z-0">
        <div
          className="absolute inset-0 overflow-hidden"
          style={{ clipPath: 'polygon(0% 0%, 30% 0%, 30% 56%, 0% 56%)' }}
        >
          <FlyingBird startX="6%" endX="30%" topPct={18} size={11} duration={11.5} color="#58636A" />
        </div>
        <SteamWisps leftPct={86.2} topPct={62} count={3} />
        <WarmLampHalo leftPct={75.5} topPct={52} size={64} />
        <SwayingFoliageSprig leftPct={20} topPct={58} widthPct={10} rotateBase={-20} swayDeg={2.4} duration={5.2} origin="bottom center" color="#5F8739" highlight="#95BD5A" opacity={0.44} />
      </div>
    );
  }

  if (scene === 'canteen') {
    return (
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden z-0">
        <div
          className="absolute inset-0 overflow-hidden"
          style={{ clipPath: 'polygon(2% 10%, 70% 10%, 70% 56%, 2% 56%)' }}
        >
          <FlyingBird startX="4%" endX="22%" topPct={22} size={10} duration={11} color="#5D6466" />
          <FlyingBird startX="42%" endX="68%" topPct={36} size={9} duration={13} delay={3.4} color="#6D7476" />
        </div>
        <WarmLampHalo leftPct={49} topPct={22} size={74} />
        <WarmLampHalo leftPct={54.5} topPct={26} size={56} />
        <SwayingFoliageSprig leftPct={27} topPct={14} widthPct={8} rotateBase={-6} swayDeg={2.8} duration={5.6} origin="top center" color="#548039" highlight="#8CB35B" opacity={0.42} />
        <SwayingFoliageSprig leftPct={72} topPct={10} widthPct={9} rotateBase={6} swayDeg={2.6} duration={6.0} delay={0.9} origin="top center" color="#548039" highlight="#8CB35B" opacity={0.42} />
      </div>
    );
  }

  if (scene === 'science_lab') {
    return (
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden z-0">
        <div
          className="absolute inset-0 overflow-hidden"
          style={{ clipPath: 'polygon(0% 4%, 48% 4%, 48% 58%, 0% 58%)' }}
        >
          <FlyingBird startX="2%" endX="44%" topPct={20} size={11} duration={12} color="#58636A" />
        </div>
        <SteamWisps leftPct={88.5} topPct={62} count={3} />
        <SteamWisps leftPct={47} topPct={56} count={2} />
        <WarmLampHalo leftPct={69} topPct={36} size={76} />
        <SwayingFoliageSprig leftPct={20} topPct={56} widthPct={9} rotateBase={-18} swayDeg={2.2} duration={5.4} origin="bottom center" color="#56823B" highlight="#8EB55D" opacity={0.4} />
      </div>
    );
  }

  if (scene === 'rooftop') {
    return (
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden z-0">
        <DriftingCloud leftPct={32} topPct={12} widthPct={16} driftX={32} duration={36} opacity={0.34} />
        <DriftingCloud leftPct={66} topPct={18} widthPct={14} driftX={-24} duration={30} delay={4} opacity={0.28} />
        <FlyingBird startX="18%" endX="86%" topPct={20} size={15} duration={16} color="#524642" />
        <FlyingBird startX="84%" endX="20%" topPct={28} size={11} duration={19} delay={3.8} color="#635652" flip />
        <FallingPetalOrLeaf leftPct={48} topPct={44} endX={-65} endY={160} size={9} duration={11} delay={0.8} kind="petal" />
        <FairyLightsOverlay />
        <FlutteringButterfly leftPct={16} topPct={72} size={14} wingColor="#D5C6FA" accentColor="#FFF5B8" driftX={20} driftY={12} duration={7.5} />
      </div>
    );
  }

  if (scene === 'outdoors') {
    return (
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden z-0">
        <DriftingCloud leftPct={36} topPct={7} widthPct={13} driftX={26} duration={34} opacity={0.34} />
        <DriftingCloud leftPct={54} topPct={18} widthPct={10} driftX={-20} duration={28} delay={4} opacity={0.28} />
        <FlyingBird startX="32%" endX="68%" topPct={13} size={18} duration={15} delay={0} flapDur={0.5} color="#4A3C31" />
        <FlyingBird startX="28%" endX="70%" topPct={17} size={13} duration={16.5} delay={1.4} flapDur={0.44} color="#5B4D41" />
        <FlyingBird startX="66%" endX="30%" topPct={24} size={12} duration={18} delay={4.2} flapDur={0.52} color="#5A4D42" flip />
        <SwayingFoliageSprig leftPct={12} topPct={4} widthPct={12} rotateBase={8} swayDeg={3.5} duration={5.2} color="#5B7A34" highlight="#90B150" />
        <SwayingFoliageSprig leftPct={24} topPct={0} widthPct={11} rotateBase={16} swayDeg={4} duration={6.1} delay={0.8} color="#6D8D3E" highlight="#A7C465" />
        <FallingPetalOrLeaf leftPct={18} topPct={10} endX={65} endY={220} size={10} duration={10.5} delay={0} kind="leaf" />
        <FallingPetalOrLeaf leftPct={31} topPct={8} endX={-45} endY={240} size={9} duration={12} delay={2.6} kind="leaf" />
        <FallingPetalOrLeaf leftPct={10} topPct={46} endX={52} endY={120} size={9} duration={9.4} delay={1.2} kind="petal" />
        <PerchedSparrow leftPct={40.4} topPct={41.2} size={19} />
        <TinyWalkerExtra startX="4%" endX="25%" footYPct={64.5} heightPct={9.2} duration={23} delay={0} coatColor="#6F95A8" pantsColor="#4A4540" prop="tote" opacity={0.7} />
        <TinyWalkerExtra startX="26%" endX="6%" footYPct={66.2} heightPct={8.6} duration={21} delay={7} coatColor="#C98856" pantsColor="#434C54" facing="left" prop="dog" opacity={0.66} />
        <TinyCat leftPct={78.5} topPct={69} size={24} fur="#D98B4D" stripe="#A65E2B" />
        <SwayingGrassTuft leftPct={4.5} bottomPct={22} size={24} duration={4.4} tone="#6A8D3A" withFlowers />
        <SwayingGrassTuft leftPct={13.5} bottomPct={18} size={22} duration={3.9} delay={0.6} tone="#7A9C44" />
        <SwayingGrassTuft leftPct={32.5} bottomPct={20} size={22} duration={4.8} delay={1.2} tone="#73953E" withFlowers flowerColor="#FFE5EC" />
        <SwayingGrassTuft leftPct={56} bottomPct={6} size={26} duration={4.2} delay={0.3} tone="#5D8134" withFlowers flowerColor="#DCE7FF" />
        <FlutteringButterfly leftPct={44} topPct={76} size={16} wingColor="#F5B8C8" accentColor="#FFF5B8" driftX={26} driftY={14} duration={8.2} />
        <FlutteringButterfly leftPct={51} topPct={81} size={13} wingColor="#B7D2FA" accentColor="#FFF8D0" driftX={-22} driftY={12} duration={7.1} delay={1.5} />
      </div>
    );
  }

  if (scene === 'sports') {
    return (
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden z-0">
        <DriftingCloud leftPct={28} topPct={12} widthPct={14} driftX={32} duration={32} opacity={0.32} />
        <DriftingCloud leftPct={58} topPct={9} widthPct={12} driftX={-26} duration={29} delay={3} opacity={0.28} />
        <FlyingBird startX="26%" endX="86%" topPct={14} size={17} duration={14} flapDur={0.5} color="#4A3C31" />
        <FlyingBird startX="82%" endX="28%" topPct={22} size={12} duration={17} delay={3.4} flapDur={0.48} color="#5B4D41" flip />
        <FloatingKite leftPct={47} topPct={17} />
        <SwayingFoliageSprig leftPct={1} topPct={4} widthPct={15} rotateBase={6} swayDeg={3.6} duration={5.2} color="#5A7B35" highlight="#8EB252" opacity={0.55} />
        <SwayingFoliageSprig leftPct={13} topPct={12} widthPct={11} rotateBase={14} swayDeg={3.8} duration={6.0} delay={1.1} color="#6C8C3D" highlight="#A6C262" opacity={0.48} />
        <TinySportsDuo leftPct={75} footYPct={59} />
        <TinyWalkerExtra startX="14%" endX="38%" footYPct={57.5} heightPct={8.2} duration={14} delay={0.8} coatColor="#E07B56" pantsColor="#394B5C" opacity={0.68} />
        <SwayingGrassTuft leftPct={4} bottomPct={18} size={24} duration={4.3} tone="#6A8D3A" withFlowers />
        <SwayingGrassTuft leftPct={88} bottomPct={20} size={22} duration={4.7} delay={0.8} tone="#5F8433" />
        <FlutteringButterfly leftPct={18} topPct={76} size={14} wingColor="#F5B8C8" accentColor="#FFF5B8" driftX={24} driftY={12} duration={7.8} />
      </div>
    );
  }

  if (scene === 'beach') {
    return (
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden z-0">
        <DriftingCloud leftPct={10} topPct={12} widthPct={15} driftX={34} duration={36} opacity={0.34} />
        <DriftingCloud leftPct={56} topPct={10} widthPct={14} driftX={-24} duration={30} delay={4} opacity={0.28} />
        {/* Seagulls drifting above lighthouse & waves */}
        <FlyingBird startX="12%" endX="86%" topPct={18} size={19} duration={15} flapDur={0.75} color="#4A5A6A" bob={8} />
        <FlyingBird startX="84%" endX="20%" topPct={24} size={14} duration={18} delay={3.2} flapDur={0.7} color="#5B6E80" bob={6} flip />
        {/* Gentle bobbing sailboat shimmer & lighthouse glint */}
        <motion.span
          style={{ left: '69.2%', top: '30.8%' }}
          animate={{ opacity: [0.25, 0.9, 0.25], scale: [0.85, 1.45, 0.85] }}
          transition={{ repeat: Infinity, duration: 3.4, ease: 'easeInOut' }}
          className="absolute -translate-x-1/2 -translate-y-1/2 w-5 h-5 rounded-full bg-amber-100/80 blur-[3px]"
        />
        {/* Swaying coastal dune grass on left */}
        <SwayingGrassTuft leftPct={3} bottomPct={34} size={32} duration={4.1} tone="#7D964B" />
        <SwayingGrassTuft leftPct={18} bottomPct={32} size={26} duration={4.6} delay={0.6} tone="#89A052" />
        <SwayingGrassTuft leftPct={28} bottomPct={40} size={24} duration={3.9} delay={1.2} tone="#789248" />
        {/* Subtle distant shimmering sea glints */}
        {[
          { x: '34%', y: '53%', d: 0 },
          { x: '48%', y: '55%', d: 1.1 },
          { x: '59%', y: '52%', d: 2.0 },
        ].map((g, i) => (
          <motion.span
            key={i}
            style={{ left: g.x, top: g.y }}
            animate={{ opacity: [0.15, 0.72, 0.15], scaleX: [0.8, 1.35, 0.8] }}
            transition={{ repeat: Infinity, duration: 3.2, delay: g.d, ease: 'easeInOut' }}
            className="absolute w-7 h-[2px] rounded-full bg-white/85"
          />
        ))}
      </div>
    );
  }

  if (scene === 'market') {
    return (
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden z-0">
        <DriftingCloud leftPct={38} topPct={4} widthPct={13} driftX={22} duration={32} opacity={0.32} />
        <FlyingBird startX="34%" endX="68%" topPct={12} size={14} duration={13} color="#58534E" />
        {/* Gentle swaying tree sprigs peeking near townhouses */}
        <SwayingFoliageSprig leftPct={31} topPct={34} widthPct={9} rotateBase={-12} swayDeg={3} duration={5.4} color="#6D8F42" highlight="#A3C265" opacity={0.48} />
        <SwayingFoliageSprig leftPct={68} topPct={32} widthPct={8} rotateBase={14} swayDeg={2.8} duration={5.0} delay={0.9} color="#6E9244" highlight="#A5C467" opacity={0.48} />
        {/* Distant townsfolk strolling down the lane */}
        <TinyWalkerExtra startX="44%" endX="60%" footYPct={63} heightPct={9.2} duration={20} coatColor="#8F654F" pantsColor="#3F424A" prop="tote" opacity={0.68} />
        <TinyCat leftPct={71.5} topPct={69} size={22} fur="#D88B4E" stripe="#9C592B" />
        <FlutteringButterfly leftPct={76} topPct={64} size={15} wingColor="#D5C6FA" accentColor="#FFF5B8" driftX={22} driftY={12} duration={7.6} />
        <FlutteringButterfly leftPct={90} topPct={68} size={13} wingColor="#F5B8C8" accentColor="#FFF8D0" driftX={-18} driftY={10} duration={6.8} delay={1.3} />
        {/* Soft evening lantern twinkle */}
        <WarmLampHalo leftPct={63.3} topPct={44} size={52} />
      </div>
    );
  }

  if (scene === 'cafe') {
    return (
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden z-0">
        {/* Birds clipped strictly outside the right arched windows */}
        <div
          className="absolute inset-0 overflow-hidden"
          style={{ clipPath: 'polygon(78% 6%, 100% 6%, 100% 64%, 78% 64%)' }}
        >
          <FlyingBird startX="78%" endX="100%" topPct={18} size={11} duration={11} color="#5D6466" />
          <FlyingBird startX="99%" endX="79%" topPct={26} size={9} duration={13} delay={3.8} color="#6D7476" flip />
        </div>
        {/* Warm pendant lamp halos */}
        <WarmLampHalo leftPct={18.8} topPct={21} size={58} />
        <WarmLampHalo leftPct={25.8} topPct={26} size={46} />
        <WarmLampHalo leftPct={55.2} topPct={34} size={46} />
        <WarmLampHalo leftPct={66.8} topPct={29} size={52} />
        {/* Espresso machine & table cup steam wisps */}
        <SteamWisps leftPct={11.5} topPct={52.5} count={4} />
        <SteamWisps leftPct={69.5} topPct={67.5} count={2} />
        {/* Subtle potted herbs on right window sill */}
        <SwayingGrassTuft leftPct={82} bottomPct={34} size={22} duration={4.6} tone="#5F863B" withFlowers flowerColor="#EE6A64" />
        <SwayingGrassTuft leftPct={94} bottomPct={28} size={20} duration={5.2} delay={0.8} tone="#648B40" />
        {/* Subtle distant barista behind pastry counter */}
        <TinySeatedReader leftPct={17.5} topPct={53} heightPct={10.5} sweater="#6E5242" opacity={0.48} />
      </div>
    );
  }

  if (scene === 'library') {
    return (
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden z-0">
        {/* Birds & breeze clipped neatly outside the three tall arched left windows */}
        <div
          className="absolute inset-0 overflow-hidden"
          style={{ clipPath: 'polygon(3% 6%, 43% 6%, 43% 68%, 3% 68%)' }}
        >
          <FlyingBird startX="6%" endX="42%" topPct={18} size={11} duration={12} color="#5A666C" />
          <FlyingBird startX="41%" endX="8%" topPct={26} size={9} duration={14} delay={4.2} color="#68747A" flip />
        </div>
        <SwayingFoliageSprig leftPct={5} topPct={62} widthPct={13} rotateBase={-18} swayDeg={2.5} duration={5.4} origin="bottom center" color="#5D8439" highlight="#96BD5E" opacity={0.42} />
        <WarmLampHalo leftPct={39.5} topPct={52.5} size={62} />
        <TinySeatedReader leftPct={44} topPct={56.5} heightPct={11.5} sweater="#7F6652" opacity={0.58} />
      </div>
    );
  }

  if (scene === 'home') {
    return (
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden z-0">
        {/* Birds clipped inside the right garden window */}
        <div
          className="absolute inset-0 overflow-hidden"
          style={{ clipPath: 'polygon(80% 12%, 97% 12%, 97% 52%, 80% 52%)' }}
        >
          <FlyingBird startX="80%" endX="97%" topPct={22} size={10} duration={10} color="#5C6364" />
        </div>
        <WarmLampHalo leftPct={19.6} topPct={29.5} size={74} />
        {/* Gentle monstera & sill geranium sway */}
        <SwayingFoliageSprig leftPct={21} topPct={42} widthPct={10} rotateBase={-18} swayDeg={2.4} duration={5.5} origin="bottom center" color="#527B3A" highlight="#8CB05D" opacity={0.42} />
        <SwayingGrassTuft leftPct={81.5} bottomPct={44} size={22} duration={4.5} tone="#5F863B" withFlowers flowerColor="#EE6A64" />
        {/* Sleepy ginger cat curled on the mustard sofa */}
        <TinyCat leftPct={39} topPct={58.5} size={25} fur="#D98B4E" stripe="#A15D2C" sleeping />
      </div>
    );
  }

  if (scene === 'classroom') {
    return (
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden z-0">
        {/* Birds clipped neatly behind left arched classroom windows */}
        <div
          className="absolute inset-0 overflow-hidden"
          style={{ clipPath: 'polygon(0% 4%, 36% 4%, 36% 62%, 0% 62%)' }}
        >
          <FlyingBird startX="2%" endX="35%" topPct={18} size={11} duration={11} color="#58636A" />
        </div>
        <WarmLampHalo leftPct={66.5} topPct={6.5} size={68} />
        <SwayingGrassTuft leftPct={3} bottomPct={42} size={22} duration={4.8} tone="#5F863B" withFlowers flowerColor="#EE6A64" />
        <SwayingFoliageSprig leftPct={11} topPct={42} widthPct={8} rotateBase={-12} swayDeg={2.5} duration={5.3} origin="bottom center" color="#558038" highlight="#8FB25B" opacity={0.42} />
      </div>
    );
  }

  if (scene === 'bedroom') {
    return (
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden z-0">
        {/* Soft bird glimpse outside right garden window */}
        <div
          className="absolute inset-0 overflow-hidden"
          style={{ clipPath: 'polygon(71% 14%, 92% 14%, 92% 54%, 71% 54%)' }}
        >
          <FlyingBird startX="71%" endX="92%" topPct={24} size={9} duration={10.5} color="#5D6466" />
        </div>
        {/* Cozy twinkling string fairy lights above bed & desk */}
        <FairyLightsOverlay />
        <WarmLampHalo leftPct={70.8} topPct={51} size={68} />
        <SwayingFoliageSprig leftPct={82} topPct={44} widthPct={8.5} rotateBase={-8} swayDeg={2.5} duration={5.6} origin="bottom center" color="#5D843B" highlight="#95BD5C" opacity={0.42} />
        {/* Sleepy ginger cat curled on the quilt */}
        <TinyCat leftPct={28.5} topPct={65.5} size={24} fur="#DC8F50" stripe="#A55E2B" sleeping flip />
      </div>
    );
  }

  if (scene === 'school') {
    return (
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden z-0">
        <div
          className="absolute inset-0 overflow-hidden"
          style={{ clipPath: 'polygon(0% 0%, 30% 0%, 30% 56%, 0% 56%)' }}
        >
          <FlyingBird startX="6%" endX="31%" topPct={17} size={12} duration={11} delay={0} color="#58636A" />
          <FlyingBird startX="29%" endX="5%" topPct={24} size={9} duration={13} delay={4.2} color="#69747A" flip />
          <FallingPetalOrLeaf leftPct={14} topPct={18} endX={36} endY={110} size={8} duration={9.5} delay={0.5} kind="leaf" />
        </div>
        <SwayingFoliageSprig leftPct={20} topPct={58} widthPct={11} rotateBase={-24} swayDeg={2.8} duration={4.9} origin="bottom center" color="#5F8739" highlight="#95BD5A" opacity={0.48} />
        <TinyWalkerExtra startX="56%" endX="73%" footYPct={63} heightPct={12} duration={20} delay={0.5} coatColor="#587899" pantsColor="#3B3D42" prop="books" facing="right" opacity={0.56} />
        <TinySeatedReader leftPct={71.8} topPct={54.2} heightPct={11.5} sweater="#64856F" opacity={0.62} />
        <WarmLampHalo leftPct={79.5} topPct={52} size={62} />
      </div>
    );
  }

  // hobbies
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden z-0">
      <div
        className="absolute inset-0 overflow-hidden"
        style={{ clipPath: 'polygon(75% 8%, 99% 8%, 99% 54%, 75% 54%)' }}
      >
        <FlyingBird startX="74%" endX="100%" topPct={18} size={12} duration={11.5} delay={0.8} color="#5C6364" />
        <FlyingBird startX="99%" endX="74%" topPct={26} size={9} duration={14} delay={5.2} color="#6D7576" flip />
      </div>
      <FairyLightsOverlay />
      <WarmLampHalo leftPct={43.5} topPct={47} size={58} />
      <SwayingFoliageSprig leftPct={27.5} topPct={36} widthPct={9.5} rotateBase={-28} swayDeg={2.8} duration={5.2} origin="bottom left" color="#567E3B" highlight="#8FB15E" opacity={0.44} />
      <SwayingGrassTuft leftPct={90} bottomPct={47} size={22} duration={4.5} tone="#5F863B" withFlowers flowerColor="#EE6A64" />
      <TinySeatedReader leftPct={40.2} topPct={53.2} heightPct={11} sweater="#D98A4E" hair="#3F2D24" opacity={0.58} />
      <TinyCat leftPct={93} topPct={78} size={26} fur="#DC8F50" stripe="#A55E2B" sleeping flip />
    </div>
  );
}

/**
 * Subtle corner foreground foliage placed ABOVE speakers at low opacity so characters feel
 * framed inside a living outdoor environment without ever blocking faces, arms, or dialogue bubbles.
 */
export function SceneForegroundFoliage({ scene }: { scene: SceneId }) {
  if (scene === 'outdoors' || scene === 'sports' || scene === 'campus' || scene === 'school_gate' || scene === 'rooftop') {
    return (
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden z-[95]">
        <SwayingGrassTuft leftPct={0.5} bottomPct={-1} size={42} duration={4.3} tone="#50732C" withFlowers flowerColor="#FFF7D6" />
        <SwayingGrassTuft leftPct={4} bottomPct={-1} size={32} duration={3.9} delay={0.6} tone="#6B8E3C" />
        <SwayingGrassTuft leftPct={93.5} bottomPct={-1} size={38} duration={4.6} delay={0.3} tone="#52762E" withFlowers flowerColor="#E0E9FF" />
        <FallingPetalOrLeaf leftPct={2} topPct={22} endX={120} endY={260} size={11} duration={11.5} delay={2} kind="petal" />
      </div>
    );
  }
  return null;
}
