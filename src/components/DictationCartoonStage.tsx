import { useMemo, useState } from 'react';
import { motion, AnimatePresence, MotionConfig } from 'motion/react';
import type { VocabItem } from '../data/flyersDecks';
import { formatSecLabel } from '../utils/passageParser';
import {
  type CharacterLook,
  type GestureKind,
  type MoodKind,
  type PropKind,
  type VisemeKind,
  getActorLook,
} from '../data/castActors';
import { type OutfitTheme, directSceneLine } from '../data/sceneDirector';

function HandPropGraphic({ prop }: { prop: PropKind }) {
  if (prop === 'art') {
    return (
      <g transform="translate(-8, -14)">
        <ellipse cx="14" cy="14" rx="13" ry="10" fill="#FDE68A" stroke="#1E293B" strokeWidth="2.1" />
        <circle cx="8" cy="10" r="2.6" fill="#EF4444" />
        <circle cx="17" cy="9" r="2.6" fill="#3B82F6" />
        <circle cx="19" cy="17" r="2.6" fill="#10B981" />
        <line x1="-1" y1="22" x2="10" y2="-5" stroke="#92400E" strokeWidth="3" strokeLinecap="round" />
        <circle cx="10" cy="-6" r="2.8" fill="#EC4899" />
      </g>
    );
  }
  if (prop === 'music') {
    return (
      <g transform="translate(-6, -16)">
        <line x1="2" y1="26" x2="17" y2="-4" stroke="#B45309" strokeWidth="3.2" strokeLinecap="round" />
        <circle cx="18" cy="-5" r="3.4" fill="#FDE68A" stroke="#1E293B" strokeWidth="1.8" />
        <text x="-8" y="-6" fontSize="14" fill="#FBBF24" fontWeight="bold">♪</text>
      </g>
    );
  }
  if (prop === 'chess') {
    return (
      <g transform="translate(-4, -18)">
        <rect x="2" y="18" width="18" height="5" rx="2" fill="#1E293B" />
        <path d="M5 18 L8 4 L15 2 L17 9 L13 11 L17 18 Z" fill="#FFFDF7" stroke="#1E293B" strokeWidth="2.1" />
      </g>
    );
  }
  if (prop === 'phone') {
    return (
      <g transform="translate(-2, -16)">
        <rect x="0" y="0" width="16" height="26" rx="4" fill="#1E293B" stroke="#F8FAFC" strokeWidth="1.4" />
        <rect x="2" y="3" width="12" height="17" rx="1.5" fill="#38BDF8" />
      </g>
    );
  }
  if (prop === 'email') {
    return (
      <g transform="translate(-6, -10)">
        <rect x="0" y="2" width="24" height="16" rx="3" fill="#FFFDF7" stroke="#1E293B" strokeWidth="2" />
        <path d="M1 3 L12 12 L23 3" fill="none" stroke="#1769AA" strokeWidth="2" />
      </g>
    );
  }
  if (prop === 'sports') {
    return (
      <g transform="translate(-4, -12)">
        <circle cx="11" cy="11" r="9.5" fill="#FFFFFF" stroke="#1E293B" strokeWidth="2" />
        <path d="M4 6 Q11 11 18 6 M4 16 Q11 11 18 16" fill="none" stroke="#0EA5E9" strokeWidth="1.8" />
      </g>
    );
  }
  if (prop === 'book') {
    return (
      <g transform="translate(-8, -14)">
        <rect x="0" y="2" width="22" height="19" rx="2.5" fill="#0284C7" stroke="#1E293B" strokeWidth="2" />
        <rect x="3" y="4" width="16" height="15" rx="1" fill="#F8FAFC" />
        <line x1="11" y1="4" x2="11" y2="19" stroke="#94A3B8" strokeWidth="1.6" />
        <line x1="5" y1="8" x2="9" y2="8" stroke="#38BDF8" strokeWidth="1.5" strokeLinecap="round" />
        <line x1="13" y1="8" x2="17" y2="8" stroke="#38BDF8" strokeWidth="1.5" strokeLinecap="round" />
      </g>
    );
  }
  if (prop === 'cup') {
    return (
      <g transform="translate(-5, -14)">
        <path d="M2 7 H16 V19 A4 4 0 0 1 12 23 H6 A4 4 0 0 1 2 19 Z" fill="#FEF3C7" stroke="#1E293B" strokeWidth="2" />
        <path d="M16 10 H19 A3 3 0 0 1 19 16 H16" fill="none" stroke="#1E293B" strokeWidth="2" />
        <rect x="2" y="11" width="14" height="5" fill="#B45309" opacity="0.8" />
        <path d="M6 4 Q5 1 7 -1 M11 4 Q10 1 12 -1" fill="none" stroke="#FDE68A" strokeWidth="1.8" strokeLinecap="round" />
      </g>
    );
  }
  return null;
}

export function FullBodyCartoonCharacter({
  look,
  slotIndex,
  turnKey,
  isActive,
  isTalking,
  isEntering,
  mood,
  gesture,
  facing,
  gazeY = 0,
  depthOffsetY,
  handProp,
  outfitTheme = 'school',
  viseme,
  showSkeleton = false,
}: {
  look: CharacterLook;
  slotIndex: number;
  turnKey: string;
  isActive: boolean;
  isTalking: boolean;
  isEntering: boolean;
  mood: MoodKind;
  gesture: GestureKind;
  facing: 'left' | 'right' | 'center';
  gazeY?: number;
  depthOffsetY: number;
  handProp: PropKind;
  outfitTheme?: OutfitTheme;
  viseme: VisemeKind;
  showSkeleton?: boolean;
}) {
  const p = look.personality;
  const tempo = p.tempoMultiplier;
  const bounce = p.bounceScale;
  const swing = p.armSwingScale;
  const scaleSwing = (vals: number[]) => vals.map((v) => Number((v * swing).toFixed(1)));
  const scaleBase = isActive
    ? mood === 'excited' || gesture === 'cheer'
      ? 1.09
      : 1.07
    : gesture === 'reactSurprise'
    ? 0.99
    : 0.96;

  const isTurningAction = gesture === 'turnBody';
  // True directional gaze locked toward the active speaker (clipped cleanly to sclera!)
  const baseEyeShiftX =
    facing === 'left'
      ? mood === 'thinking'
        ? -3.4
        : -3.2
      : facing === 'right'
      ? mood === 'thinking'
        ? 3.4
        : 3.2
      : 0;
  const eyeShiftY = mood === 'thinking' ? -1.8 + gazeY * 0.5 : gazeY;

  // 2.5D head/body parallax when turning toward the person who is speaking
  const baseFaceTurnX = facing === 'left' ? -4.8 : facing === 'right' ? 4.8 : 0;
  const baseEarTurnX = facing === 'left' ? 2.1 : facing === 'right' ? -2.1 : 0;
  const baseHairTurnX = facing === 'left' ? -2.0 : facing === 'right' ? 2.0 : 0;
  const baseTorsoTurnX = facing === 'left' ? -2.4 : facing === 'right' ? 2.4 : 0;
  const turnScaleTarget = facing === 'center' ? 1 : 0.96;

  const eyeShiftAnim = isTurningAction
    ? { x: [-3.6, 3.6, -3.6], y: eyeShiftY }
    : { x: baseEyeShiftX, y: eyeShiftY };
  const eyeShiftTransition = isTurningAction
    ? { repeat: Infinity, duration: 2.1 * tempo, ease: 'easeInOut' as const }
    : { duration: 0.3, ease: 'easeOut' as const };

  const faceTurnAnim = isTurningAction
    ? { x: [-6.8, 6.8, -6.8] }
    : { x: baseFaceTurnX };
  const earTurnAnim = isTurningAction
    ? { x: [2.8, -2.8, 2.8] }
    : { x: baseEarTurnX };
  const hairTurnAnim = isTurningAction
    ? { x: [-2.8, 2.8, -2.8] }
    : { x: baseHairTurnX };
  const torsoTurnAnim = isTurningAction
    ? { x: [-3.5, 3.5, -3.5] }
    : { x: baseTorsoTurnX };
  const bodyTurnTransition = isTurningAction
    ? { repeat: Infinity, duration: 2.1 * tempo, ease: 'easeInOut' as const }
    : { type: 'spring' as const, stiffness: 140, damping: 18 };
  const eyeRx = mood === 'surprised' ? 8.4 : 7.5;
  const eyeRy = mood === 'surprised' ? 9.5 : 8.2;
  const bodyLeanDeg =
    gesture === 'reactSurprise'
      ? facing === 'right'
        ? -4.5
        : facing === 'left'
        ? 4.5
        : -3
      : gesture === 'dance'
      ? 0
      : isActive
      ? facing === 'right'
        ? 2.4
        : facing === 'left'
        ? -2.4
        : 0
      : facing === 'right'
      ? 3.6
      : facing === 'left'
      ? -3.6
      : 0;
  const baseHeadTilt =
    mood === 'question'
      ? 5.2
      : mood === 'thinking' || mood === 'worried'
      ? -5.0
      : mood === 'laugh'
      ? 3.5
      : gesture === 'cheer'
      ? -2.2
      : isTalking
      ? -1.5
      : 0;
  const headTilt = Number((baseHeadTilt * p.headTiltBias).toFixed(2));
  const gradId = `fb-${look.name.toLowerCase().replace(/[^a-z0-9]/g, '')}`;
  const listenerNodAngle = facing === 'right' ? 3.2 : facing === 'left' ? -3.2 : 1.5;
  const breatheDuration = (2.8 + slotIndex * 0.32) * tempo;

  // 2-Segment Skeletal Kinematics: Hip -> Knee -> Ankle, Shoulder -> Elbow -> Hand
  const leftLegAnim = isEntering
    ? { rotate: [-20, 22, -20] }
    : gesture === 'dance'
    ? { rotate: [-12, 8, -12] }
    : gesture === 'sport'
    ? { rotate: [-22, 18, -22] }
    : gesture === 'cheer'
    ? { rotate: [-6, 6, -6] }
    : gesture === 'reactSurprise'
    ? { rotate: [0, -7, 0] }
    : { rotate: [0, 1.2, 0] };

  const leftKneeAnim = isEntering
    ? { rotate: [26, 4, 26] }
    : gesture === 'sport'
    ? { rotate: [34, 6, 34] }
    : gesture === 'dance'
    ? { rotate: [20, 4, 20] }
    : gesture === 'cheer'
    ? { rotate: [12, 0, 12] }
    : gesture === 'reactSurprise'
    ? { rotate: [0, 12, 0] }
    : { rotate: 0 };

  const rightLegAnim = isEntering
    ? { rotate: [22, -20, 22] }
    : gesture === 'dance'
    ? { rotate: [8, -12, 8] }
    : gesture === 'sport'
    ? { rotate: [18, -22, 18] }
    : gesture === 'cheer'
    ? { rotate: [6, -6, 6] }
    : gesture === 'reactSurprise'
    ? { rotate: [0, 7, 0] }
    : { rotate: [0, -1.2, 0] };

  const rightKneeAnim = isEntering
    ? { rotate: [4, 26, 4] }
    : gesture === 'sport'
    ? { rotate: [6, 34, 6] }
    : gesture === 'dance'
    ? { rotate: [4, 20, 4] }
    : gesture === 'cheer'
    ? { rotate: [0, 12, 0] }
    : gesture === 'reactSurprise'
    ? { rotate: [0, 12, 0] }
    : { rotate: 0 };

  const leftArmAnim = isEntering
    ? { rotate: [24, -22, 24] }
    : gesture === 'doubleWave'
    ? { rotate: [118, 128, 118] }
    : gesture === 'cheer'
    ? { rotate: [116, 134, 112, 130, 116] }
    : gesture === 'clap'
    ? { rotate: [-18, -26, -18] }
    : gesture === 'dance'
    ? { rotate: [38, 102, 38] }
    : gesture === 'sport'
    ? { rotate: [44, -28, 44] }
    : gesture === 'write'
    ? { rotate: [14, 18, 14] }
    : gesture === 'shrug'
    ? { rotate: [0, 32, 22, 32, 0] }
    : gesture === 'reactSurprise'
    ? { rotate: [50, 62, 50] }
    : gesture === 'turnBody'
    ? { rotate: [-12, 22, -12] }
    : gesture === 'point' && facing === 'left'
    ? { rotate: [74, 82, 74] }
    : gesture === 'explain'
    ? { rotate: scaleSwing([10, 38, 16, 44, 10]) }
    : gesture === 'wave'
    ? { rotate: scaleSwing([0, 10, 4, 10, 0]) }
    : gesture === 'nod'
    ? { rotate: scaleSwing([-4, 5, -4]) }
    : isTalking
    ? { rotate: scaleSwing([0, 16, -4, 12, 0]) }
    : { rotate: scaleSwing(facing === 'right' ? [-4, 3, -4] : [3, -2, 3]) };

  const leftElbowAnim = isEntering
    ? { rotate: [-22, -8, -22] }
    : gesture === 'doubleWave'
    ? { rotate: [-30, 26, -30] }
    : gesture === 'cheer'
    ? { rotate: [-18, 14, -18] }
    : gesture === 'clap'
    ? { rotate: [-62, -44, -62] }
    : gesture === 'dance'
    ? { rotate: [-54, -10, -54] }
    : gesture === 'sport'
    ? { rotate: [-68, -42, -68] }
    : gesture === 'write'
    ? { rotate: [-48, -42, -48] }
    : gesture === 'shrug'
    ? { rotate: [0, -34, -22, -34, 0] }
    : gesture === 'reactSurprise'
    ? { rotate: [-26, -12, -26] }
    : gesture === 'turnBody'
    ? { rotate: [-18, -6, -18] }
    : gesture === 'point' && facing === 'left'
    ? { rotate: [-8, 0, -8] }
    : gesture === 'explain'
    ? { rotate: scaleSwing([-24, -46, -18, -40, -24]) }
    : isTalking
    ? { rotate: scaleSwing([-8, -26, -6, -22, -8]) }
    : { rotate: -6 };

  const rightArmAnim = isEntering
    ? { rotate: [-24, 22, -24] }
    : gesture === 'wave' || gesture === 'doubleWave'
    ? { rotate: [-118, -128, -118] }
    : gesture === 'cheer'
    ? { rotate: [-116, -134, -112, -130, -116] }
    : gesture === 'clap'
    ? { rotate: [18, 26, 18] }
    : gesture === 'dance'
    ? { rotate: [-102, -38, -102] }
    : gesture === 'sport'
    ? { rotate: [-28, 44, -28] }
    : gesture === 'write'
    ? { rotate: [36, 46, 38, 48, 36] }
    : gesture === 'shrug'
    ? { rotate: [0, -32, -22, -32, 0] }
    : gesture === 'reactSurprise'
    ? { rotate: [-50, -62, -50] }
    : gesture === 'turnBody'
    ? { rotate: [-22, 12, -22] }
    : gesture === 'point' && facing !== 'left'
    ? { rotate: [-72, -80, -72] }
    : gesture === 'think'
    ? { rotate: [94, 102, 94] }
    : gesture === 'explain'
    ? { rotate: scaleSwing([-44, -16, -38, -10, -44]) }
    : isTalking
    ? { rotate: scaleSwing([0, -26, -8, -32, 0]) }
    : { rotate: scaleSwing(facing === 'left' ? [4, -2, 4] : [-2, 3, -2]) };

  const rightElbowAnim = isEntering
    ? { rotate: [8, 22, 8] }
    : gesture === 'wave' || gesture === 'doubleWave'
    ? { rotate: [32, -28, 32] }
    : gesture === 'cheer'
    ? { rotate: [18, -14, 18] }
    : gesture === 'clap'
    ? { rotate: [62, 44, 62] }
    : gesture === 'dance'
    ? { rotate: [54, 10, 54] }
    : gesture === 'sport'
    ? { rotate: [68, 42, 68] }
    : gesture === 'write'
    ? { rotate: [42, 54, 44, 52, 42] }
    : gesture === 'shrug'
    ? { rotate: [0, 34, 22, 34, 0] }
    : gesture === 'reactSurprise'
    ? { rotate: [26, 12, 26] }
    : gesture === 'turnBody'
    ? { rotate: [18, 6, 18] }
    : gesture === 'point' && facing !== 'left'
    ? { rotate: [8, 0, 8] }
    : gesture === 'think'
    ? { rotate: [48, 56, 48] }
    : gesture === 'explain'
    ? { rotate: scaleSwing([24, 46, 18, 40, 24]) }
    : isTalking
    ? { rotate: scaleSwing([8, 28, 6, 24, 8]) }
    : { rotate: 6 };

  const isFastArmAction =
    gesture === 'wave' ||
    gesture === 'doubleWave' ||
    gesture === 'clap' ||
    gesture === 'dance' ||
    gesture === 'sport' ||
    gesture === 'write';
  const isRightArmRaised =
    gesture === 'wave' ||
    gesture === 'doubleWave' ||
    gesture === 'cheer' ||
    gesture === 'clap' ||
    gesture === 'dance' ||
    gesture === 'sport' ||
    gesture === 'write' ||
    gesture === 'reactSurprise' ||
    (gesture === 'point' && facing !== 'left') ||
    gesture === 'think';

  // Shift inward gently toward speaker; step slightly back on surprise
  const leanShiftX = isActive
    ? 0
    : gesture === 'reactSurprise'
    ? facing === 'right'
      ? -6
      : 6
    : facing === 'right'
    ? 6
    : facing === 'left'
    ? -6
    : 0;

  const yAnim = isEntering
    ? [depthOffsetY, depthOffsetY - 10 * bounce, depthOffsetY]
    : gesture === 'cheer'
    ? [depthOffsetY, depthOffsetY - 16 * bounce, depthOffsetY - 2 * bounce, depthOffsetY - 12 * bounce, depthOffsetY]
    : gesture === 'dance' || gesture === 'sport'
    ? [depthOffsetY, depthOffsetY - 10 * bounce, depthOffsetY, depthOffsetY - 8 * bounce, depthOffsetY]
    : gesture === 'reactSurprise'
    ? [depthOffsetY, depthOffsetY - 9 * bounce, depthOffsetY]
    : gesture === 'clap'
    ? [depthOffsetY, depthOffsetY - 5 * bounce, depthOffsetY]
    : mood === 'laugh'
    ? [depthOffsetY, depthOffsetY - 6 * bounce, depthOffsetY - 1 * bounce, depthOffsetY - 5 * bounce, depthOffsetY]
    : isTalking
    ? [depthOffsetY, depthOffsetY - 4 * bounce, depthOffsetY - 1 * bounce, depthOffsetY - 3 * bounce, depthOffsetY]
    : [depthOffsetY, depthOffsetY - 2.2 * bounce, depthOffsetY];

  const yDuration = isEntering
    ? 0.34 * tempo
    : gesture === 'cheer' || gesture === 'clap'
    ? 0.56 * tempo
    : gesture === 'dance' || gesture === 'sport'
    ? 0.48 * tempo
    : mood === 'laugh'
    ? 0.42 * tempo
    : isTalking
    ? 0.85 * tempo
    : breatheDuration;

  const emoteGlyph =
    gesture === 'wave' || gesture === 'doubleWave'
      ? '👋'
      : gesture === 'clap'
      ? '👏'
      : gesture === 'turnBody'
      ? '👀'
      : gesture === 'write'
      ? '✎'
      : gesture === 'dance' || handProp === 'music'
      ? '♪'
      : mood === 'surprised' || gesture === 'reactSurprise'
      ? '!'
      : mood === 'question'
      ? '?'
      : mood === 'worried'
      ? '💧'
      : mood === 'thinking'
      ? '•••'
      : mood === 'laugh'
      ? '😆'
      : mood === 'excited' || gesture === 'cheer'
      ? '✦'
      : null;

  const emoteBgClass =
    mood === 'worried'
      ? 'bg-sky-200 text-sky-900 border-sky-700'
      : mood === 'surprised'
      ? 'bg-rose-400 text-white border-[#1A3A5C]'
      : mood === 'thinking'
      ? 'bg-white text-[#1A3A5C] border-[#1A3A5C]'
      : 'bg-amber-300 text-[#1A3A5C] border-[#1A3A5C]';

  const shouldShowEmote = Boolean(emoteGlyph && (isActive || gesture !== 'idle'));

  return (
    <motion.div
      initial={isEntering ? { x: 180, opacity: 0 } : false}
      animate={{
        x: leanShiftX,
        scale: scaleBase,
        opacity: 1,
        y: yAnim,
      }}
      transition={{
        x: isEntering
          ? { duration: 1.05, ease: 'easeOut' }
          : { type: 'spring', stiffness: 165, damping: 19 },
        opacity: { duration: 0.35 },
        scale: { type: 'spring', stiffness: 210, damping: 20 },
        y: isEntering
          ? { repeat: 2, duration: yDuration, ease: 'easeInOut' }
          : { repeat: Infinity, duration: yDuration, ease: 'easeInOut' },
      }}
      className={`relative flex flex-col items-center select-none will-change-transform ${
        isActive ? 'z-20' : 'z-10'
      }`}
    >
      {/* Floating anime emote reaction for BOTH active speaker & reacting friends */}
      <AnimatePresence mode="wait">
        {shouldShowEmote && emoteGlyph && (
          <motion.div
            key={`${turnKey}-${look.name}-${gesture}-${mood}`}
            initial={{ opacity: 0, y: 8, scale: 0.55 }}
            animate={{
              opacity: isActive ? [0, 1, 1, 0.9] : [0, 0.92, 0.8],
              y: [0, -8, -14, -18],
              scale: isActive ? [0.75, 1.15, 1] : [0.65, 0.92, 0.86],
            }}
            exit={{ opacity: 0, y: -22, scale: 0.5 }}
            transition={{ duration: isActive ? 1.35 : 1.15, ease: 'easeOut' }}
            aria-hidden="true"
            className={`absolute -top-2 z-30 pointer-events-none ${
              facing === 'right' ? 'right-0 sm:right-2' : 'left-0 sm:left-2'
            }`}
          >
            <span
              className={`inline-flex items-center justify-center rounded-full border-2 shadow-md font-black ${emoteBgClass} ${
                isActive
                  ? 'min-w-[24px] h-6 sm:min-w-[28px] sm:h-7 px-1 text-xs'
                  : 'min-w-[20px] h-5 sm:min-w-[22px] sm:h-[22px] px-1 text-[10px]'
              }`}
            >
              {emoteGlyph}
            </span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Soft ambient glow behind active speaker */}
      {isActive && (
        <motion.div
          aria-hidden="true"
          animate={
            isTalking
              ? { opacity: [0.28, 0.56, 0.28], scale: [0.95, 1.06, 0.95] }
              : { opacity: 0.28, scale: 1 }
          }
          transition={isTalking ? { repeat: Infinity, duration: 1.25, ease: 'easeInOut' } : undefined}
          className="absolute bottom-2 w-24 h-44 sm:w-32 sm:h-56 rounded-full bg-amber-200/45 blur-2xl pointer-events-none"
        />
      )}

      <svg
        viewBox="0 0 180 282"
        className={`relative w-[108px] h-[170px] sm:w-[152px] sm:h-[238px] md:w-[168px] md:h-[262px] overflow-visible transition-[filter] duration-200 ${
          isActive
            ? 'drop-shadow-[0_10px_14px_rgba(15,23,42,0.38)]'
            : 'drop-shadow-[0_8px_10px_rgba(15,23,42,0.30)] brightness-[0.94] saturate-[0.92]'
        }`}
      >
        <defs>
          <linearGradient id={`${gradId}-skin`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={look.skinBase} />
            <stop offset="100%" stopColor={look.skinShadow} />
          </linearGradient>
          <linearGradient id={`${gradId}-outfit`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={look.outfitPrimary} />
            <stop offset="100%" stopColor={look.outfitShade} />
          </linearGradient>
          <clipPath id={`${gradId}-eye-l`}>
            <ellipse cx="64" cy="64" rx={eyeRx - 0.6} ry={eyeRy - 0.6} />
          </clipPath>
          <clipPath id={`${gradId}-eye-r`}>
            <ellipse cx="96" cy="64" rx={eyeRx - 0.6} ry={eyeRy - 0.6} />
          </clipPath>
        </defs>

        {/* Ground contact shadow under shoes */}
        <motion.ellipse
          cx="90"
          cy="269"
          rx="42"
          ry="8.5"
          fill="#0F172A"
          animate={{
            opacity: isActive ? 0.42 : 0.3,
            scaleX: isTalking ? [1, 0.9, 1] : 1,
          }}
          transition={isTalking ? { repeat: Infinity, duration: 0.9, ease: 'easeInOut' } : undefined}
          style={{ originX: '50%', originY: '50%' }}
        />

        {/* Entire Full-Body Root anchored at feet (90, 266) for natural weight shift & 2.5D body turn */}
        <motion.g
          animate={{
            rotate: isEntering
              ? [-1.5, 1.5, -1.5]
              : isTurningAction
              ? [-4.2, 4.2, -4.2]
              : bodyLeanDeg,
            scaleX: isTurningAction ? [0.92, 1, 0.92, 1, 0.92] : turnScaleTarget,
          }}
          transition={
            isEntering
              ? { repeat: 2, duration: 0.36, ease: 'easeInOut' }
              : isTurningAction
              ? { repeat: Infinity, duration: 2.1 * tempo, ease: 'easeInOut' }
              : { type: 'spring', stiffness: 150, damping: 20 }
          }
          style={{ originX: '50%', originY: '94%' }}
        >
          {/* Shift inner rig by +10px so existing head/face coords stay pixel-accurate */}
          <g transform="translate(10, 0)">
            {/* === FULL 2-SEGMENT ARTICULATED LEGS (Hip -> Knee -> Ankle) === */}
            {/* Left Leg */}
            <svg x="66" y="170" width="1" height="1" overflow="visible">
              <motion.g
                animate={leftLegAnim}
                transition={
                  isEntering
                    ? { repeat: 2, duration: 0.36, ease: 'easeInOut' }
                    : gesture === 'sport' || gesture === 'dance'
                    ? { repeat: Infinity, duration: 0.52 * tempo, ease: 'easeInOut' }
                    : { repeat: Infinity, duration: breatheDuration + 0.5, ease: 'easeInOut' }
                }
                style={{ transformBox: 'view-box', transformOrigin: '0px 0px' }}
              >
                {/* Thigh */}
                <line
                  x1="0"
                  y1="0"
                  x2="-3"
                  y2="40"
                  stroke="#1E293B"
                  strokeWidth={look.isSkirt ? 17.5 : 22.5}
                  strokeLinecap="round"
                />
                <line
                  x1="0"
                  y1="0"
                  x2="-3"
                  y2="40"
                  stroke={look.isSkirt ? look.skinShadow : look.pantsShade}
                  strokeWidth={look.isSkirt ? 13 : 18}
                  strokeLinecap="round"
                />
                {/* Knee Joint -> Shin & Sneaker */}
                <svg x="-3" y="40" width="1" height="1" overflow="visible">
                  <motion.g
                    animate={leftKneeAnim}
                    transition={
                      isEntering
                        ? { repeat: 2, duration: 0.36, ease: 'easeInOut' }
                        : gesture === 'sport' || gesture === 'dance'
                        ? { repeat: Infinity, duration: 0.52 * tempo, ease: 'easeInOut' }
                        : { repeat: Infinity, duration: 0.9 * tempo, ease: 'easeInOut' }
                    }
                    style={{ transformBox: 'view-box', transformOrigin: '0px 0px' }}
                  >
                    <line
                      x1="0"
                      y1="0"
                      x2="-1"
                      y2="39"
                      stroke="#1E293B"
                      strokeWidth={look.isSkirt ? 16.5 : 21.5}
                      strokeLinecap="round"
                    />
                    <line
                      x1="0"
                      y1="0"
                      x2="-1"
                      y2="39"
                      stroke={look.isSkirt ? look.skinShadow : look.pantsShade}
                      strokeWidth={look.isSkirt ? 12 : 17}
                      strokeLinecap="round"
                    />
                    {/* Left sock cuff & sneaker */}
                    <rect x={look.isSkirt ? -8 : -11} y="32" width={look.isSkirt ? 17 : 21} height="9" rx="3" fill="#FFFFFF" stroke="#1E293B" strokeWidth="1.9" />
                    <path
                      d={
                        look.isSkirt
                          ? 'M-18 52 C-18 41, -7 39, 10 41 L12 54 L-17 54 Z'
                          : 'M-21 52 C-21 40, -7 38, 11 41 L13 54 L-19 54 Z'
                      }
                      fill={look.shoePrimary}
                      stroke="#1E293B"
                      strokeWidth="2.3"
                      strokeLinejoin="round"
                    />
                    <path
                      d={look.isSkirt ? 'M-16 49 L11 49' : 'M-19 49 L12 49'}
                      stroke={outfitTheme === 'sporty' ? '#F59E0B' : look.shoeAccent}
                      strokeWidth="3.2"
                      strokeLinecap="round"
                    />
                    {showSkeleton && (
                      <g pointerEvents="none">
                        <line x1="0" y1="0" x2="-1" y2="39" stroke="#38BDF8" strokeWidth="3.2" strokeLinecap="round" />
                        <circle cx="0" cy="0" r="3.8" fill="#38BDF8" stroke="#0F172A" strokeWidth="1.4" />
                        <circle cx="-1" cy="39" r="3.4" fill="#F8FAFC" stroke="#0F172A" strokeWidth="1.4" />
                      </g>
                    )}
                  </motion.g>
                </svg>
                {showSkeleton && (
                  <g pointerEvents="none">
                    <line x1="0" y1="0" x2="-3" y2="40" stroke="#38BDF8" strokeWidth="3.4" strokeLinecap="round" />
                    <circle cx="0" cy="0" r="4.2" fill="#FDE047" stroke="#0F172A" strokeWidth="1.6" />
                  </g>
                )}
              </motion.g>
            </svg>

            {/* Right Leg */}
            <svg x="94" y="170" width="1" height="1" overflow="visible">
              <motion.g
                animate={rightLegAnim}
                transition={
                  isEntering
                    ? { repeat: 2, duration: 0.36, ease: 'easeInOut' }
                    : gesture === 'sport' || gesture === 'dance'
                    ? { repeat: Infinity, duration: 0.52 * tempo, ease: 'easeInOut' }
                    : { repeat: Infinity, duration: breatheDuration + 0.5, ease: 'easeInOut' }
                }
                style={{ transformBox: 'view-box', transformOrigin: '0px 0px' }}
              >
                {/* Thigh */}
                <line
                  x1="0"
                  y1="0"
                  x2="3"
                  y2="40"
                  stroke="#1E293B"
                  strokeWidth={look.isSkirt ? 17.5 : 22.5}
                  strokeLinecap="round"
                />
                <line
                  x1="0"
                  y1="0"
                  x2="3"
                  y2="40"
                  stroke={look.isSkirt ? look.skinBase : look.pantsColor}
                  strokeWidth={look.isSkirt ? 13 : 18}
                  strokeLinecap="round"
                />
                {/* Knee Joint -> Shin & Sneaker */}
                <svg x="3" y="40" width="1" height="1" overflow="visible">
                  <motion.g
                    animate={rightKneeAnim}
                    transition={
                      isEntering
                        ? { repeat: 2, duration: 0.36, ease: 'easeInOut' }
                        : gesture === 'sport' || gesture === 'dance'
                        ? { repeat: Infinity, duration: 0.52 * tempo, ease: 'easeInOut' }
                        : { repeat: Infinity, duration: 0.9 * tempo, ease: 'easeInOut' }
                    }
                    style={{ transformBox: 'view-box', transformOrigin: '0px 0px' }}
                  >
                    <line
                      x1="0"
                      y1="0"
                      x2="1"
                      y2="39"
                      stroke="#1E293B"
                      strokeWidth={look.isSkirt ? 16.5 : 21.5}
                      strokeLinecap="round"
                    />
                    <line
                      x1="0"
                      y1="0"
                      x2="1"
                      y2="39"
                      stroke={look.isSkirt ? look.skinBase : look.pantsColor}
                      strokeWidth={look.isSkirt ? 12 : 17}
                      strokeLinecap="round"
                    />
                    {/* Right sock cuff & sneaker */}
                    <rect x={look.isSkirt ? -9 : -10} y="32" width={look.isSkirt ? 17 : 21} height="9" rx="3" fill="#FFFFFF" stroke="#1E293B" strokeWidth="1.9" />
                    <path
                      d={
                        look.isSkirt
                          ? 'M-11 41 C7 39, 18 41, 18 52 L17 54 L-12 54 Z'
                          : 'M-12 41 C7 38, 21 40, 21 52 L19 54 L-13 54 Z'
                      }
                      fill={look.shoePrimary}
                      stroke="#1E293B"
                      strokeWidth="2.3"
                      strokeLinejoin="round"
                    />
                    <path
                      d={look.isSkirt ? 'M-11 49 L16 49' : 'M-12 49 L19 49'}
                      stroke={outfitTheme === 'sporty' ? '#F59E0B' : look.shoeAccent}
                      strokeWidth="3.2"
                      strokeLinecap="round"
                    />
                    {showSkeleton && (
                      <g pointerEvents="none">
                        <line x1="0" y1="0" x2="1" y2="39" stroke="#38BDF8" strokeWidth="3.2" strokeLinecap="round" />
                        <circle cx="0" cy="0" r="3.8" fill="#38BDF8" stroke="#0F172A" strokeWidth="1.4" />
                        <circle cx="1" cy="39" r="3.4" fill="#F8FAFC" stroke="#0F172A" strokeWidth="1.4" />
                      </g>
                    )}
                  </motion.g>
                </svg>
                {showSkeleton && (
                  <g pointerEvents="none">
                    <line x1="0" y1="0" x2="3" y2="40" stroke="#38BDF8" strokeWidth="3.4" strokeLinecap="round" />
                    <circle cx="0" cy="0" r="4.2" fill="#FDE047" stroke="#0F172A" strokeWidth="1.6" />
                  </g>
                )}
              </motion.g>
            </svg>

            {/* Pleated Skirt for Grace / Shorts-Hem for others */}
            {look.isSkirt ? (
              <g>
                <path
                  d="M48 164 L112 164 L121 206 L39 206 Z"
                  fill={look.pantsColor}
                  stroke="#1E293B"
                  strokeWidth="2.5"
                  strokeLinejoin="round"
                />
                <path
                  d="M64 166 L58 205 M80 166 L80 206 M96 166 L102 205"
                  stroke={look.pantsShade}
                  strokeWidth="2.2"
                />
              </g>
            ) : (
              <path
                d="M49 162 L111 162 L108 182 Q80 186 52 182 Z"
                fill={look.pantsColor}
                stroke="#1E293B"
                strokeWidth="2.3"
                strokeLinejoin="round"
              />
            )}
            {showSkeleton && (
              <g pointerEvents="none">
                <line x1="66" y1="170" x2="94" y2="170" stroke="#FDE047" strokeWidth="3.8" strokeLinecap="round" />
                <circle cx="80" cy="170" r="4.8" fill="#F59E0B" stroke="#0F172A" strokeWidth="1.6" />
              </g>
            )}

            {/* === UPPER BODY & EXPRESSIVE SWAY === */}
            <motion.g
              animate={
                isTurningAction
                  ? {
                      x: torsoTurnAnim.x,
                      rotate: [-3, 3, -3],
                    }
                  : isTalking
                  ? { x: torsoTurnAnim.x, rotate: [-1.6, 2.0, -1.2, 1.5, -1.6] }
                  : !isActive
                  ? { x: torsoTurnAnim.x, rotate: [0, listenerNodAngle * 0.55, 0] }
                  : { x: torsoTurnAnim.x, rotate: 0 }
              }
              transition={
                isTurningAction
                  ? { repeat: Infinity, duration: 2.1 * tempo, ease: 'easeInOut' }
                  : isTalking
                  ? {
                      x: bodyTurnTransition,
                      rotate: { repeat: Infinity, duration: 1.75, ease: 'easeInOut' },
                    }
                  : !isActive
                  ? {
                      x: bodyTurnTransition,
                      rotate: { repeat: Infinity, duration: 3.6 + slotIndex * 0.4, ease: 'easeInOut' },
                    }
                  : { x: bodyTurnTransition, rotate: { duration: 0.3 } }
              }
              style={{ originX: '50%', originY: '98%' }}
            >
              {/* Grace's back flowing hair layer */}
              {look.hairStyle === 'grace' && (
                <path
                  d="M36 62 C26 96, 26 132, 42 142 L118 142 C134 132, 134 96, 124 62 Z"
                  fill={look.hairBase}
                  stroke="#1E293B"
                  strokeWidth="2.4"
                  strokeLinejoin="round"
                />
              )}

              {/* Finn's backpack silhouette behind shoulders */}
              {look.hasBackpack && (
                <rect
                  x="33"
                  y="108"
                  width="94"
                  height="56"
                  rx="16"
                  fill="#8B6F4E"
                  stroke="#1E293B"
                  strokeWidth="2.4"
                />
              )}

              {/* Left 2-Segment Articulated Arm (Shoulder -> Elbow -> Hand) */}
              <svg x="46" y="120" width="1" height="1" overflow="visible">
                <motion.g
                  animate={leftArmAnim}
                  transition={
                    isEntering
                      ? { repeat: 2, duration: 0.34, ease: 'easeInOut' }
                      : isFastArmAction
                      ? { repeat: Infinity, duration: (gesture === 'clap' ? 0.38 : gesture === 'dance' || gesture === 'sport' ? 0.48 : 0.62) * tempo, ease: 'easeInOut' }
                      : isTalking || gesture !== 'idle'
                      ? { repeat: Infinity, duration: (gesture === 'cheer' ? 0.72 : 1.05) * tempo, ease: 'easeInOut' }
                      : { repeat: Infinity, duration: (3.6 + slotIndex * 0.3) * tempo, ease: 'easeInOut' }
                  }
                  style={{ transformBox: 'view-box', transformOrigin: '0px 0px' }}
                >
                  {/* Upper arm */}
                  <line x1="0" y1="0" x2="-12" y2="32" stroke="#1E293B" strokeWidth="18" strokeLinecap="round" opacity="0.25" />
                  <line x1="0" y1="0" x2="-12" y2="32" stroke={look.outfitShade} strokeWidth="14" strokeLinecap="round" />
                  {/* Elbow Joint -> Forearm & Hand */}
                  <svg x="-12" y="32" width="1" height="1" overflow="visible">
                    <motion.g
                      animate={leftElbowAnim}
                      transition={
                        isEntering
                          ? { repeat: 2, duration: 0.34, ease: 'easeInOut' }
                          : isFastArmAction
                          ? { repeat: Infinity, duration: (gesture === 'clap' ? 0.38 : gesture === 'doubleWave' ? 0.42 : 0.48) * tempo, ease: 'easeInOut' }
                          : isTalking || gesture !== 'idle'
                          ? { repeat: Infinity, duration: 0.9 * tempo, ease: 'easeInOut' }
                          : { duration: 0.3 }
                      }
                      style={{ transformBox: 'view-box', transformOrigin: '0px 0px' }}
                    >
                      <line x1="0" y1="0" x2="2" y2="29" stroke="#1E293B" strokeWidth="17" strokeLinecap="round" opacity="0.25" />
                      <line x1="0" y1="0" x2="2" y2="29" stroke={look.outfitShade} strokeWidth="13.5" strokeLinecap="round" />
                      {outfitTheme === 'sporty' && (
                        <line x1="1" y1="19" x2="1.6" y2="23" stroke="#F59E0B" strokeWidth="14" strokeLinecap="butt" />
                      )}
                      <circle cx="2" cy="29" r="8.2" fill={look.skinShadow} stroke="#1E293B" strokeWidth="2.1" />
                      {showSkeleton && (
                        <g pointerEvents="none">
                          <line x1="0" y1="0" x2="2" y2="29" stroke="#38BDF8" strokeWidth="3" strokeLinecap="round" />
                          <circle cx="0" cy="0" r="3.6" fill="#38BDF8" stroke="#0F172A" strokeWidth="1.4" />
                          <circle cx="2" cy="29" r="3.2" fill="#F8FAFC" stroke="#0F172A" strokeWidth="1.4" />
                        </g>
                      )}
                    </motion.g>
                  </svg>
                  {showSkeleton && (
                    <g pointerEvents="none">
                      <line x1="0" y1="0" x2="-12" y2="32" stroke="#38BDF8" strokeWidth="3.2" strokeLinecap="round" />
                      <circle cx="0" cy="0" r="4.1" fill="#FDE047" stroke="#0F172A" strokeWidth="1.6" />
                    </g>
                  )}
                </motion.g>
              </svg>

              {/* Torso / Layered Sweater or Hoodie */}
              <path
                d="M42 169 C41 128, 49 112, 80 112 C111 112, 119 128, 118 169 Z"
                fill={`url(#${gradId}-outfit)`}
                stroke="#1E293B"
                strokeWidth="2.5"
                strokeLinejoin="round"
              />

              {/* Outfit details */}
              {look.hairStyle === 'daniel' && (
                <>
                  <path d="M64 114 L80 144 L96 114 Z" fill="#FFFFFF" stroke="#1E293B" strokeWidth="2" />
                  <path d="M67 115 Q80 126 93 115" fill="none" stroke={look.outfitAccent} strokeWidth="4" strokeLinecap="round" />
                  <line x1="80" y1="144" x2="80" y2="169" stroke="#CBD5E1" strokeWidth="2.2" />
                  <path
                    d="M52 114 Q80 128 108 114"
                    fill="none"
                    stroke="#0F2C59"
                    strokeWidth="4.5"
                    strokeLinecap="round"
                  />
                </>
              )}

              {look.hasCollar && (
                <>
                  <polygon points="64,113 80,129 73,111" fill="#FFFFFF" stroke="#1E293B" strokeWidth="2" />
                  <polygon points="96,113 80,129 87,111" fill="#FFFFFF" stroke="#1E293B" strokeWidth="2" />
                </>
              )}

              {look.hairStyle === 'grace' && (
                <>
                  <line x1="80" y1="129" x2="80" y2="169" stroke="#9D174D" strokeWidth="2" />
                  <circle cx="80" cy="144" r="3" fill="#FDE68A" stroke="#1E293B" strokeWidth="1.5" />
                  <circle cx="80" cy="158" r="3" fill="#FDE68A" stroke="#1E293B" strokeWidth="1.5" />
                </>
              )}

              {look.hasBackpack && (
                <>
                  <path d="M51 114 C49 138, 49 154, 52 169" fill="none" stroke="#A68967" strokeWidth="9" strokeLinecap="round" />
                  <path d="M51 114 C49 138, 49 154, 52 169" fill="none" stroke="#1E293B" strokeWidth="2" strokeLinecap="round" />
                  <path d="M109 114 C111 138, 111 154, 108 169" fill="none" stroke="#A68967" strokeWidth="9" strokeLinecap="round" />
                  <path d="M109 114 C111 138, 111 154, 108 169" fill="none" stroke="#1E293B" strokeWidth="2" strokeLinecap="round" />
                </>
              )}
              {/* Contextual Lesson Outfit Accents (same actor, adapted to lesson setting!) */}
              {outfitTheme === 'sporty' && (
                <g pointerEvents="none">
                  <path d="M46 132 L114 148" stroke="#FDE047" strokeWidth="6" opacity="0.88" />
                  <circle cx="98" cy="134" r="5" fill="#FFFFFF" stroke="#1E293B" strokeWidth="1.5" />
                </g>
              )}
              {outfitTheme === 'artistic' && (
                <g pointerEvents="none">
                  <rect x="64" y="138" width="32" height="22" rx="4" fill="#FEF3C7" stroke="#1E293B" strokeWidth="1.6" opacity="0.92" />
                  <circle cx="72" cy="149" r="3" fill="#EC4899" />
                  <circle cx="80" cy="149" r="3" fill="#38BDF8" />
                  <circle cx="88" cy="149" r="3" fill="#10B981" />
                </g>
              )}
              {outfitTheme === 'cozy' && (
                <g pointerEvents="none">
                  <path d="M56 114 Q80 128 104 114" fill="none" stroke="#FBBF24" strokeWidth="8" strokeLinecap="round" />
                  <path d="M90 119 L95 142" stroke="#F59E0B" strokeWidth="6" strokeLinecap="round" />
                </g>
              )}
              {showSkeleton && (
                <g pointerEvents="none">
                  <line x1="80" y1="170" x2="80" y2="120" stroke="#38BDF8" strokeWidth="3.8" strokeLinecap="round" />
                  <line x1="46" y1="120" x2="114" y2="120" stroke="#FDE047" strokeWidth="3.4" strokeLinecap="round" />
                  <circle cx="80" cy="145" r="3.5" fill="#38BDF8" stroke="#0F172A" strokeWidth="1.4" />
                  <circle cx="80" cy="120" r="4.2" fill="#FDE047" stroke="#0F172A" strokeWidth="1.6" />
                </g>
              )}

              {/* Right 2-Segment Articulated Arm (Shoulder -> Elbow -> Hand + Prop) */}
              <svg x="114" y="120" width="1" height="1" overflow="visible">
                <motion.g
                  animate={rightArmAnim}
                  transition={
                    isEntering
                      ? { repeat: 2, duration: 0.34, ease: 'easeInOut' }
                      : isFastArmAction
                      ? { repeat: Infinity, duration: (gesture === 'clap' ? 0.38 : gesture === 'dance' || gesture === 'sport' ? 0.48 : 0.58) * tempo, ease: 'easeInOut' }
                      : isRightArmRaised
                      ? { repeat: Infinity, duration: (gesture === 'cheer' ? 0.72 : 0.9) * tempo, ease: 'easeInOut' }
                      : isTalking
                      ? { repeat: Infinity, duration: 0.95 * tempo, ease: 'easeInOut' }
                      : { repeat: Infinity, duration: (3.7 + slotIndex * 0.3) * tempo, ease: 'easeInOut' }
                  }
                  style={{ transformBox: 'view-box', transformOrigin: '0px 0px' }}
                >
                  {/* Upper arm */}
                  <line x1="0" y1="0" x2="12" y2="32" stroke="#1E293B" strokeWidth="18" strokeLinecap="round" opacity="0.22" />
                  <line x1="0" y1="0" x2="12" y2="32" stroke={look.outfitPrimary} strokeWidth="14" strokeLinecap="round" />
                  {/* Elbow Joint -> Forearm & Hand */}
                  <svg x="12" y="32" width="1" height="1" overflow="visible">
                    <motion.g
                      animate={rightElbowAnim}
                      transition={
                        isEntering
                          ? { repeat: 2, duration: 0.34, ease: 'easeInOut' }
                          : isFastArmAction
                          ? { repeat: Infinity, duration: (gesture === 'clap' ? 0.38 : gesture === 'wave' || gesture === 'doubleWave' ? 0.42 : 0.48) * tempo, ease: 'easeInOut' }
                          : isTalking || gesture !== 'idle'
                          ? { repeat: Infinity, duration: 0.9 * tempo, ease: 'easeInOut' }
                          : { duration: 0.3 }
                      }
                      style={{ transformBox: 'view-box', transformOrigin: '0px 0px' }}
                    >
                      <line x1="0" y1="0" x2="-2" y2="29" stroke="#1E293B" strokeWidth="17" strokeLinecap="round" opacity="0.22" />
                      <line x1="0" y1="0" x2="-2" y2="29" stroke={look.outfitPrimary} strokeWidth="13.5" strokeLinecap="round" />
                      {outfitTheme === 'sporty' && (
                        <line x1="-1" y1="19" x2="-1.6" y2="23" stroke="#F59E0B" strokeWidth="14" strokeLinecap="butt" />
                      )}
                      <circle cx="-2" cy="29" r="8.8" fill={look.skinBase} stroke="#1E293B" strokeWidth="2.2" />
                      {isActive && handProp !== 'none' && (
                        <g transform="translate(-10, 26)">
                          <HandPropGraphic prop={handProp} />
                        </g>
                      )}
                      {showSkeleton && (
                        <g pointerEvents="none">
                          <line x1="0" y1="0" x2="-2" y2="29" stroke="#38BDF8" strokeWidth="3" strokeLinecap="round" />
                          <circle cx="0" cy="0" r="3.6" fill="#38BDF8" stroke="#0F172A" strokeWidth="1.4" />
                          <circle cx="-2" cy="29" r="3.2" fill="#F8FAFC" stroke="#0F172A" strokeWidth="1.4" />
                        </g>
                      )}
                    </motion.g>
                  </svg>
                  {showSkeleton && (
                    <g pointerEvents="none">
                      <line x1="0" y1="0" x2="12" y2="32" stroke="#38BDF8" strokeWidth="3.2" strokeLinecap="round" />
                      <circle cx="0" cy="0" r="4.1" fill="#FDE047" stroke="#0F172A" strokeWidth="1.6" />
                    </g>
                  )}
                </motion.g>
              </svg>

              {/* In-front action overlays: Clap burst & Note-taking pad */}
              {gesture === 'clap' && (
                <motion.g
                  transform="translate(80, 156)"
                  animate={{ scale: [0.85, 1.2, 0.85], opacity: [0.35, 1, 0.35] }}
                  transition={{ repeat: Infinity, duration: 0.38, ease: 'easeInOut' }}
                  style={{ originX: '50%', originY: '50%' }}
                >
                  <line x1="-22" y1="-10" x2="-13" y2="-4" stroke="#FBBF24" strokeWidth="3" strokeLinecap="round" />
                  <line x1="22" y1="-10" x2="13" y2="-4" stroke="#FBBF24" strokeWidth="3" strokeLinecap="round" />
                  <line x1="0" y1="-18" x2="0" y2="-10" stroke="#FDE047" strokeWidth="3" strokeLinecap="round" />
                </motion.g>
              )}

              {gesture === 'write' && (
                <g transform="translate(60, 146)">
                  <rect
                    x="0"
                    y="0"
                    width="24"
                    height="30"
                    rx="3"
                    fill="#FFFDF7"
                    stroke="#1E293B"
                    strokeWidth="2.1"
                  />
                  <line x1="4" y1="8" x2="19" y2="8" stroke="#94A3B8" strokeWidth="1.6" strokeLinecap="round" />
                  <line x1="4" y1="14" x2="17" y2="14" stroke="#94A3B8" strokeWidth="1.6" strokeLinecap="round" />
                  <line x1="4" y1="20" x2="14" y2="20" stroke="#94A3B8" strokeWidth="1.6" strokeLinecap="round" />
                  <motion.line
                    x1="12"
                    y1="18"
                    x2="25"
                    y2="6"
                    stroke="#F59E0B"
                    strokeWidth="3.2"
                    strokeLinecap="round"
                    animate={{ x: [-2, 3, -1, 2, -2], y: [1, -1, 0, -2, 1] }}
                    transition={{ repeat: Infinity, duration: 0.58, ease: 'easeInOut' }}
                  />
                </g>
              )}

              {/* === ANIMATED HEAD & FACIAL RIG (exact mouth alignment preserved!) === */}
              <motion.g
                animate={{
                  rotate:
                    gesture === 'nod'
                      ? [headTilt, headTilt + listenerNodAngle * 1.4, headTilt - 1.5, headTilt + listenerNodAngle * 1.2, headTilt]
                      : gesture === 'dance'
                      ? [headTilt - 6, headTilt + 6, headTilt - 6]
                      : isTalking
                      ? [headTilt - 1.8, headTilt + 2.4, headTilt - 1.4, headTilt + 1.6, headTilt - 1.8]
                      : !isActive
                      ? [headTilt, headTilt + listenerNodAngle, headTilt]
                      : headTilt,
                }}
                transition={
                  gesture === 'nod'
                    ? { repeat: Infinity, duration: 0.95 * tempo, ease: 'easeInOut' }
                    : gesture === 'dance'
                    ? { repeat: Infinity, duration: 0.68 * tempo, ease: 'easeInOut' }
                    : isTalking
                    ? { repeat: Infinity, duration: 1.25 * tempo, ease: 'easeInOut' }
                    : !isActive
                    ? { repeat: Infinity, duration: (3.2 + slotIndex * 0.35) * tempo, ease: 'easeInOut' }
                    : { duration: 0.3 }
                }
                style={{ originX: '50%', originY: '88%' }}
              >
                {/* Neck + chin shadow */}
                <rect x="70" y="94" width="20" height="22" rx="8" fill={look.skinShadow} />

                {/* Ears counter-shift slightly during 3/4 head turn */}
                <motion.g animate={earTurnAnim} transition={bodyTurnTransition}>
                  <ellipse cx="42" cy="68" rx="7" ry="10" fill={look.skinShadow} stroke="#1E293B" strokeWidth="2.2" />
                  <ellipse cx="118" cy="68" rx="7" ry="10" fill={look.skinShadow} stroke="#1E293B" strokeWidth="2.2" />
                </motion.g>

                {/* Head contour */}
                <path
                  d="M44 58 C44 29, 116 29, 116 58 C116 86, 102 103, 80 103 C58 103, 44 86, 44 58 Z"
                  fill={`url(#${gradId}-skin)`}
                  stroke="#1E293B"
                  strokeWidth="2.4"
                />

                {/* Anime Sweat Drop when worried */}
                {mood === 'worried' && (
                  <motion.path
                    d="M111 42 C115 48, 115 53, 111 54 C107 53, 107 48, 111 42 Z"
                    fill="#38BDF8"
                    stroke="#0369A1"
                    strokeWidth="1.5"
                    animate={{ y: [0, 5, 0], opacity: [0.6, 1, 0.6] }}
                    transition={{ repeat: Infinity, duration: 1.15, ease: 'easeInOut' }}
                  />
                )}

                {/* Unified Facial Plane — moves together for true 3/4 head turn keeping mouth & features aligned */}
                <motion.g animate={faceTurnAnim} transition={bodyTurnTransition}>
                {/* Warm cheek blush (intensified for happy/excited/laugh!) & freckles */}
                <ellipse
                  cx="56"
                  cy="76"
                  rx={mood === 'excited' || mood === 'laugh' ? 8.5 : 7}
                  ry={mood === 'excited' || mood === 'laugh' ? 4.4 : 3.8}
                  fill="#FB7185"
                  opacity={Math.min(
                    0.72,
                    (mood === 'excited' || mood === 'laugh' || mood === 'happy' ? 0.56 : 0.3) * p.blushBoost
                  )}
                />
                <ellipse
                  cx="104"
                  cy="76"
                  rx={mood === 'excited' || mood === 'laugh' ? 8.5 : 7}
                  ry={mood === 'excited' || mood === 'laugh' ? 4.4 : 3.8}
                  fill="#FB7185"
                  opacity={Math.min(
                    0.72,
                    (mood === 'excited' || mood === 'laugh' || mood === 'happy' ? 0.56 : 0.3) * p.blushBoost
                  )}
                />
                {look.freckles && (
                  <g fill="#B45309" opacity="0.45">
                    <circle cx="55" cy="73" r="1" />
                    <circle cx="59" cy="75" r="1" />
                    <circle cx="62" cy="72" r="1" />
                    <circle cx="98" cy="72" r="1" />
                    <circle cx="102" cy="75" r="1" />
                    <circle cx="105" cy="73" r="1" />
                  </g>
                )}

                {/* Expressive Eyes: curved laugh arcs, excited sparkles, surprised widen, or GPU blink */}
                {mood === 'laugh' ? (
                  <g fill="none" stroke="#1E293B" strokeWidth="3.2" strokeLinecap="round">
                    <path d="M56 66 Q64 56 72 66" />
                    <path d="M88 66 Q96 56 104 66" />
                  </g>
                ) : (
                  <motion.g
                    animate={{ scaleY: [1, 1, 0.08, 1, 1] }}
                    transition={{
                      repeat: Infinity,
                      duration: p.blinkIntervalSec + slotIndex * 0.25,
                      times: [0, 0.92, 0.95, 0.98, 1],
                    }}
                    style={{ originX: '50%', originY: '52%' }}
                  >
                    <ellipse
                      cx="64"
                      cy="64"
                      rx={eyeRx}
                      ry={eyeRy}
                      fill="#FFFFFF"
                      stroke="#1E293B"
                      strokeWidth="2"
                    />
                    <g clipPath={`url(#${gradId}-eye-l)`}>
                      <motion.g
                        animate={eyeShiftAnim}
                        transition={eyeShiftTransition}
                      >
                        <circle cx="64" cy="64.5" r={mood === 'surprised' ? 3.2 : 4.6} fill={look.eyeColor} />
                        <circle cx="64" cy="64.5" r={mood === 'surprised' ? 1.6 : 2.2} fill="#0F172A" />
                        <circle cx="62.5" cy="62.2" r="1.6" fill="#FFFFFF" />
                        {mood === 'excited' && (
                          <circle cx="65.8" cy="66.2" r="1.2" fill="#FDE047" />
                        )}
                      </motion.g>
                    </g>

                    <ellipse
                      cx="96"
                      cy="64"
                      rx={eyeRx}
                      ry={eyeRy}
                      fill="#FFFFFF"
                      stroke="#1E293B"
                      strokeWidth="2"
                    />
                    <g clipPath={`url(#${gradId}-eye-r)`}>
                      <motion.g
                        animate={eyeShiftAnim}
                        transition={eyeShiftTransition}
                      >
                        <circle cx="96" cy="64.5" r={mood === 'surprised' ? 3.2 : 4.6} fill={look.eyeColor} />
                        <circle cx="96" cy="64.5" r={mood === 'surprised' ? 1.6 : 2.2} fill="#0F172A" />
                        <circle cx="94.5" cy="62.2" r="1.6" fill="#FFFFFF" />
                        {mood === 'excited' && (
                          <circle cx="97.8" cy="66.2" r="1.2" fill="#FDE047" />
                        )}
                      </motion.g>
                    </g>

                    {look.eyelashes && (
                      <g stroke="#1E293B" strokeWidth="2.2" strokeLinecap="round">
                        <line x1="56" y1="59" x2="53" y2="56" />
                        <line x1="104" y1="59" x2="107" y2="56" />
                      </g>
                    )}
                  </motion.g>
                )}

                {/* Tortoiseshell Glasses (Finn) */}
                {look.glasses && (
                  <g fill="none" stroke="#78350F" strokeWidth="2.6">
                    <circle cx="64" cy="64" r="11.5" />
                    <circle cx="96" cy="64" r="11.5" />
                    <path d="M75.5 63 Q80 61 84.5 63" strokeWidth="2.4" />
                    <line x1="45" y1="62" x2="52.5" y2="63" />
                    <line x1="107.5" y1="63" x2="115" y2="62" />
                  </g>
                )}

                {/* Subtle nose */}
                <path
                  d="M78 72 Q81 76 77 77"
                  fill="none"
                  stroke="#C27D56"
                  strokeWidth="2.1"
                  strokeLinecap="round"
                />

                {/* Animated Eyebrows */}
                <motion.g
                  animate={
                    mood === 'surprised' || mood === 'excited'
                      ? { y: -2.4 }
                      : isTalking
                      ? { y: [0, -1.4, 0] }
                      : { y: 0 }
                  }
                  transition={isTalking ? { repeat: Infinity, duration: 0.65 } : { duration: 0.22 }}
                >
                  <path
                    d={
                      mood === 'surprised'
                        ? 'M55 46 Q64 40 72 46'
                        : mood === 'question'
                        ? 'M55 50 Q64 42 72 49'
                        : mood === 'worried'
                        ? 'M55 54 Q64 49 72 47'
                        : mood === 'thinking'
                        ? 'M55 52 Q64 53 72 50'
                        : 'M55 51 Q64 48 72 51'
                    }
                    fill="none"
                    stroke="#3B2314"
                    strokeWidth="2.6"
                    strokeLinecap="round"
                  />
                  <path
                    d={
                      mood === 'surprised'
                        ? 'M88 46 Q96 40 105 46'
                        : mood === 'question'
                        ? 'M88 50 Q96 47 105 51'
                        : mood === 'worried'
                        ? 'M88 47 Q96 49 105 54'
                        : mood === 'thinking'
                        ? 'M88 50 Q96 53 105 53'
                        : 'M88 51 Q96 48 105 51'
                    }
                    fill="none"
                    stroke="#3B2314"
                    strokeWidth="2.6"
                    strokeLinecap="round"
                  />
                </motion.g>

                {/* Phonetic Multi-Viseme Lip-Sync Mouth anchored cleanly at (80, 86) */}
                {isTalking ? (
                  <g transform="translate(80, 86)">
                    {viseme === 'closed' ? (
                      <path
                        d={
                          mood === 'worried'
                            ? 'M-9 2 Q0 -3 9 2'
                            : mood === 'happy' || mood === 'excited' || mood === 'laugh'
                            ? 'M-11 -1 Q0 6 11 -1'
                            : 'M-9 0 Q0 3 9 0'
                        }
                        fill="none"
                        stroke="#1E293B"
                        strokeWidth="2.5"
                        strokeLinecap="round"
                      />
                    ) : viseme === 'round' ? (
                      <g>
                        <ellipse cx="0" cy="0.5" rx="5.2" ry="6.2" fill="#881337" stroke="#1E293B" strokeWidth="1.9" />
                        <ellipse cx="0" cy="3.2" rx="2.8" ry="2" fill="#FB7185" />
                      </g>
                    ) : viseme === 'wide' ? (
                      <g>
                        <path
                          d="M-10 -4 Q0 -7 10 -4 Q8.5 7 0 8 Q-8.5 7 -10 -4 Z"
                          fill="#881337"
                          stroke="#1E293B"
                          strokeWidth="1.9"
                          strokeLinejoin="round"
                        />
                        <path d="M-7.5 -3.5 Q0 -5 7.5 -3.5 L6.5 -1 Q0 -0.2 -6.5 -1 Z" fill="#FFFFFF" />
                        <ellipse cx="0" cy="4.2" rx="5" ry="2.6" fill="#FB7185" />
                      </g>
                    ) : viseme === 'teeth' ? (
                      <g>
                        <rect x="-8.5" y="-2.5" width="17" height="5" rx="2.2" fill="#FFFFFF" stroke="#1E293B" strokeWidth="1.8" />
                        <line x1="-7" y1="0.2" x2="7" y2="0.2" stroke="#CBD5E1" strokeWidth="1" />
                      </g>
                    ) : viseme === 'mid' ? (
                      <g>
                        <path
                          d="M-9 -2.5 Q0 -4.5 9 -2.5 Q7.2 5.2 0 5.8 Q-7.2 5.2 -9 -2.5 Z"
                          fill="#881337"
                          stroke="#1E293B"
                          strokeWidth="1.8"
                          strokeLinejoin="round"
                        />
                        <path d="M-6.8 -2.2 Q0 -3.2 6.8 -2.2 L5.8 0 Q0 0.6 -5.8 0 Z" fill="#FFFFFF" />
                        <ellipse cx="0" cy="3.2" rx="4.2" ry="1.8" fill="#FB7185" />
                      </g>
                    ) : (
                      <g>
                        <ellipse cx="0" cy="0" rx="6.8" ry="3.4" fill="#881337" stroke="#1E293B" strokeWidth="1.8" />
                        <path d="M-4.6 -1.8 Q0 -1 4.6 -1.8" stroke="#FFFFFF" strokeWidth="1.4" strokeLinecap="round" />
                      </g>
                    )}
                  </g>
                ) : mood === 'laugh' || mood === 'excited' ? (
                  <path
                    d="M66 83 Q80 99 94 83 Z"
                    fill="#9F1239"
                    stroke="#1E293B"
                    strokeWidth="2.2"
                    strokeLinejoin="round"
                  />
                ) : mood === 'happy' ? (
                  <path
                    d="M68 84 Q80 96 92 84 Z"
                    fill="#FFFFFF"
                    stroke="#1E293B"
                    strokeWidth="2.2"
                    strokeLinejoin="round"
                  />
                ) : mood === 'surprised' ? (
                  <ellipse cx="80" cy="87" rx="5.6" ry="6.6" fill="#9F1239" stroke="#1E293B" strokeWidth="2.1" />
                ) : mood === 'question' ? (
                  <ellipse cx="80" cy="87" rx="4" ry="4.5" fill="#9F1239" stroke="#1E293B" strokeWidth="2" />
                ) : mood === 'worried' ? (
                  <path
                    d="M71 90 Q80 83 89 90"
                    fill="none"
                    stroke="#1E293B"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                  />
                ) : mood === 'thinking' ? (
                  <path
                    d="M72 88 Q80 85 88 88"
                    fill="none"
                    stroke="#1E293B"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                  />
                ) : (
                  <path
                    d="M70 85 Q80 92 90 85"
                    fill="none"
                    stroke="#1E293B"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                  />
                )}
                </motion.g>

                {/* Layered Hairstyles (parallax softer than face for 3/4 depth) */}
                <motion.g animate={hairTurnAnim} transition={bodyTurnTransition}>
                {look.hairStyle === 'daniel' && (
                  <g>
                    <path
                      d="M42 58 C38 34, 54 18, 76 18 C92 16, 110 22, 118 42 C121 50, 119 58, 116 62 C110 46, 98 38, 84 42 C72 45, 62 36, 52 44 C46 49, 45 54, 42 58 Z"
                      fill={look.hairBase}
                      stroke="#1E293B"
                      strokeWidth="2.4"
                      strokeLinejoin="round"
                    />
                    <path
                      d="M66 20 L74 11 L82 20 L92 14 L96 24"
                      fill={look.hairBase}
                      stroke="#1E293B"
                      strokeWidth="2.2"
                      strokeLinejoin="round"
                    />
                    <path
                      d="M56 30 Q74 23 94 29"
                      fill="none"
                      stroke={look.hairHighlight}
                      strokeWidth="3.2"
                      strokeLinecap="round"
                      opacity="0.7"
                    />
                  </g>
                )}

                {look.hairStyle === 'grace' && (
                  <g>
                    <path
                      d="M41 62 C38 30, 58 18, 80 18 C102 18, 122 30, 119 62 C110 46, 98 38, 84 36 C72 42, 54 44, 41 62 Z"
                      fill={look.hairBase}
                      stroke="#1E293B"
                      strokeWidth="2.4"
                      strokeLinejoin="round"
                    />
                    <path
                      d="M46 42 Q80 26 114 42"
                      fill="none"
                      stroke="#FB7185"
                      strokeWidth="7"
                      strokeLinecap="round"
                    />
                    <path
                      d="M46 42 Q80 26 114 42"
                      fill="none"
                      stroke="#1E293B"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                    />
                    <circle cx="82" cy="31" r="4.5" fill="#F43F5E" stroke="#1E293B" strokeWidth="1.8" />
                  </g>
                )}

                {look.hairStyle === 'finn' && (
                  <g>
                    <path
                      d="M43 56 C41 31, 58 19, 80 19 C102 19, 119 32, 117 56 C108 42, 92 38, 76 42 C60 46, 52 44, 43 56 Z"
                      fill={look.hairBase}
                      stroke="#1E293B"
                      strokeWidth="2.4"
                      strokeLinejoin="round"
                    />
                    <path
                      d="M58 29 Q78 22 98 30"
                      fill="none"
                      stroke={look.hairHighlight}
                      strokeWidth="3.5"
                      strokeLinecap="round"
                      opacity="0.75"
                    />
                  </g>
                )}

                {look.hairStyle === 'bob' && (
                  <path
                    d="M41 68 C40 30, 58 18, 80 18 C102 18, 120 30, 119 68 C110 46, 96 40, 80 40 C64 40, 50 46, 41 68 Z"
                    fill={look.hairBase}
                    stroke="#1E293B"
                    strokeWidth="2.4"
                  />
                )}
                </motion.g>
                {showSkeleton && (
                  <g pointerEvents="none">
                    <line x1="80" y1="120" x2="80" y2="96" stroke="#FDE047" strokeWidth="3.2" strokeLinecap="round" />
                    <line x1="80" y1="96" x2="80" y2="48" stroke="#38BDF8" strokeWidth="3.2" strokeLinecap="round" />
                    <line x1="56" y1="64" x2="104" y2="64" stroke="#FDE047" strokeWidth="1.8" strokeDasharray="3 2" opacity="0.9" />
                    <circle cx="80" cy="96" r="3.8" fill="#FDE047" stroke="#0F172A" strokeWidth="1.5" />
                    <circle cx="80" cy="64" r="3.4" fill="#38BDF8" stroke="#0F172A" strokeWidth="1.4" />
                    <circle cx="80" cy="48" r="3.2" fill="#F8FAFC" stroke="#0F172A" strokeWidth="1.4" />
                  </g>
                )}
              </motion.g>
            </motion.g>
          </g>
        </motion.g>
      </svg>

      {/* Character Nameplate anchored cleanly beneath feet */}
      <span
        className={`-mt-2 px-3 py-0.5 rounded-full text-[11px] sm:text-xs font-extrabold tracking-wide shadow-md transition-colors ${
          isActive
            ? 'bg-amber-400 text-[#1A3A5C] border-2 border-[#1A3A5C]'
            : 'bg-slate-900/78 text-white/95 border border-white/25'
        }`}
      >
        {look.name}
      </span>
    </motion.div>
  );
}

interface DictationCartoonStageProps {
  items: VocabItem[];
  currentIndex: number;
  isSpeaking: boolean;
  segmentProgress?: number;
  showViSub: boolean;
  deckTitle: string;
}

export function DictationCartoonStage({
  items,
  currentIndex,
  isSpeaking,
  segmentProgress = 0,
  showViSub,
  deckTitle,
}: DictationCartoonStageProps) {
  const safeIndex = Math.min(Math.max(0, currentIndex), Math.max(0, items.length - 1));
  const currentItem = items[safeIndex];
  const [bgFailed, setBgFailed] = useState<Record<string, boolean>>({});

  const cast = useMemo<CharacterLook[]>(() => {
    const names: string[] = [];
    for (const it of items) {
      const sp = it.speaker?.trim();
      if (sp && !names.some((n) => n.toLowerCase() === sp.toLowerCase())) {
        names.push(sp);
      }
      if (names.length >= 4) break;
    }
    if (names.length === 0) {
      names.push('Narrator');
    }
    return names.map((name, idx) => getActorLook(name, idx));
  }, [items]);

  // First line index where each speaker actually enters the conversation
  const firstAppearanceIndex = useMemo(() => {
    const map: Record<string, number> = {};
    items.forEach((it, idx) => {
      const key = (it.speaker || cast[0]?.name || 'Narrator').trim().toLowerCase();
      if (map[key] === undefined) {
        map[key] = idx;
      }
    });
    return map;
  }, [items, cast]);

  const activeSpeakerName = (currentItem?.speaker || cast[0]?.name || 'Narrator').trim();
  const words = useMemo(
    () => (currentItem?.en ? currentItem.en.split(/\s+/).filter(Boolean) : []),
    [currentItem?.en]
  );

  if (!currentItem) return null;

  // Visible friends gathered together (before Finn introduces himself, show Daniel & Grace chatting!)
  const visibleCast = cast.filter((char, idx) => {
    if (idx < 2) return true;
    const firstIdx = firstAppearanceIndex[char.name.toLowerCase()] ?? 0;
    return safeIndex >= firstIdx;
  });

  const directed = directSceneLine({
    lineText: currentItem.en,
    lineVi: currentItem.vi,
    contextHint: deckTitle,
    activeSpeakerName,
    visibleCast,
    lineIndex: safeIndex,
    isSpeaking,
    segmentProgress,
    firstAppearanceIndex,
  });
  const { sceneCtx, visibleActiveIdx, actors: directedActors } = directed;

  const clampedProg = Math.min(1, Math.max(0, segmentProgress));
  const activeWordIndex =
    isSpeaking && words.length > 0
      ? Math.min(words.length - 1, Math.floor(clampedProg * words.length))
      : -1;

  const tailAlignment =
    visibleCast.length <= 1
      ? 'left-1/2 -translate-x-1/2'
      : visibleActiveIdx === 0
      ? 'left-[22%] sm:left-[26%]'
      : visibleActiveIdx === visibleCast.length - 1
      ? 'right-[22%] sm:right-[26%]'
      : 'left-1/2 -translate-x-1/2';

  // Subtle camera pan toward active speaker so dialogue feels cinematic!
  const cameraPanX =
    visibleCast.length <= 1
      ? 0
      : visibleActiveIdx === 0
      ? 8
      : visibleActiveIdx === visibleCast.length - 1
      ? -8
      : 0;

  return (
    <MotionConfig reducedMotion="user">
      <div className="relative w-full h-full min-h-[455px] sm:min-h-[495px] flex flex-col justify-between overflow-hidden select-none pt-[76px] sm:pt-14 pb-3 sm:pb-4 bg-slate-900">
        {/* Hand-Painted 2D Film Backdrop with gentle camera push & pan */}
        <AnimatePresence mode="sync">
          <motion.div
            key={sceneCtx.scene}
            initial={{ opacity: 0, scale: 1.07 }}
            animate={{
              opacity: 1,
              scale: isSpeaking ? 1.04 : 1.01,
              x: cameraPanX,
            }}
            exit={{ opacity: 0 }}
            transition={{
              opacity: { duration: 0.5 },
              scale: { duration: 4.5, ease: 'easeOut' },
              x: { type: 'spring', stiffness: 70, damping: 18 },
            }}
            className="absolute inset-0 will-change-transform"
          >
            {!bgFailed[sceneCtx.scene] ? (
              <img
                src={sceneCtx.meta.backdropSrc}
                alt={sceneCtx.meta.label}
                referrerPolicy="no-referrer"
                onError={() => setBgFailed((prev) => ({ ...prev, [sceneCtx.scene]: true }))}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full bg-gradient-to-br from-[#0F2C59] via-[#1769AA] to-[#38BDF8]" />
            )}
          </motion.div>
        </AnimatePresence>

        {/* Contextual lighting & floor grounding gradient scrim */}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 bg-gradient-to-t transition-colors duration-500 ${sceneCtx.meta.tintClass}`}
        />

        {/* Top scene info bar */}
        <div className="relative z-20 flex flex-wrap items-center justify-between gap-2 px-4 sm:px-6 pointer-events-none">
          <span className="px-2.5 py-0.5 rounded-md bg-slate-900/72 backdrop-blur-xs text-[11px] font-semibold text-sky-100 border border-white/15">
            {sceneCtx.meta.ambientBadge} · {sceneCtx.topicTag || sceneCtx.meta.label}
          </span>

          {typeof currentItem.startSec === 'number' &&
            typeof currentItem.endSec === 'number' &&
            currentItem.endSec > currentItem.startSec && (
              <span className="px-2 py-0.5 rounded-md bg-slate-900/72 backdrop-blur-xs text-sky-100 font-mono text-[11px] tabular-nums border border-white/15">
                {formatSecLabel(currentItem.startSec)} – {formatSecLabel(currentItem.endSec)}
              </span>
            )}
        </div>

        {/* Visual Fact Callout Card (Address / Phone / Spelling / Email) */}
        <AnimatePresence mode="wait">
          {sceneCtx.propCard && (
            <motion.div
              key={sceneCtx.propCard}
              initial={{ opacity: 0, y: -6, scale: 0.94 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, scale: 0.94 }}
              transition={{ duration: 0.24 }}
              className="relative z-20 mx-auto mt-1 px-4 py-1 rounded-xl bg-amber-300 text-[#1A3A5C] border-2 border-[#1A3A5C] shadow-lg font-mono font-extrabold text-xs sm:text-sm tracking-wide"
            >
              {sceneCtx.propCard}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Speech Bubble Floating Above the Friend Group */}
        <div className="relative z-20 flex-1 flex flex-col justify-end px-3 sm:px-6 pt-2">
          <AnimatePresence mode="wait">
            <motion.div
              key={currentItem.id}
              initial={{ opacity: 0, y: 10, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -8, scale: 0.97 }}
              transition={{ type: 'spring', stiffness: 280, damping: 24 }}
              className="relative mx-auto w-full max-w-xl mb-1.5 sm:mb-2 will-change-transform"
            >
              <div className="rounded-2xl bg-[#FFFDF8]/96 backdrop-blur-sm border-2 border-[#1A3A5C] shadow-[0_8px_24px_rgba(11,37,69,0.34)] px-3.5 py-2 sm:px-5 sm:py-2.5 text-center">
                <div className="flex items-center justify-center gap-2 mb-0.5">
                  <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#1769AA]">
                    {activeSpeakerName}
                  </span>
                  {isSpeaking && (
                    <span className="inline-flex items-end gap-0.5 h-3" aria-hidden="true">
                      <motion.span
                        animate={{ scaleY: [0.35, 1, 0.45] }}
                        transition={{ repeat: Infinity, duration: 0.45 }}
                        style={{ originY: '100%' }}
                        className="w-1 h-3 rounded-full bg-[#F59E0B]"
                      />
                      <motion.span
                        animate={{ scaleY: [0.85, 0.35, 1] }}
                        transition={{ repeat: Infinity, duration: 0.4 }}
                        style={{ originY: '100%' }}
                        className="w-1 h-3 rounded-full bg-[#1769AA]"
                      />
                      <motion.span
                        animate={{ scaleY: [0.45, 0.95, 0.35] }}
                        transition={{ repeat: Infinity, duration: 0.5 }}
                        style={{ originY: '100%' }}
                        className="w-1 h-3 rounded-full bg-[#F59E0B]"
                      />
                    </span>
                  )}
                </div>

                {/* Word-by-word karaoke speech highlight synced with audio progress */}
                <p className="text-sm sm:text-[17px] font-extrabold leading-snug [text-wrap:balance]">
                  {words.map((word, wIdx) => {
                    const isCurrent = isSpeaking && wIdx === activeWordIndex;
                    const isSpoken = isSpeaking && wIdx < activeWordIndex;
                    return (
                      <span
                        key={`${currentItem.id}-w-${wIdx}`}
                        className={`inline-block transition-colors duration-150 ${
                          isCurrent
                            ? 'text-[#0B558F] bg-amber-200/75 px-1 -mx-0.5 rounded-md'
                            : isSpoken
                            ? 'text-[#1A3A5C]'
                            : isSpeaking
                            ? 'text-[#1A3A5C]/55'
                            : 'text-[#1A3A5C]'
                        }`}
                      >
                        {word}
                        {wIdx < words.length - 1 ? '\u00A0' : ''}
                      </span>
                    );
                  })}
                </p>

                {showViSub && currentItem.vi && (
                  <p className="mt-1 text-xs sm:text-sm font-semibold text-[#B45309] leading-snug [text-wrap:balance]">
                    {currentItem.vi}
                  </p>
                )}
              </div>

              <div
                aria-hidden="true"
                className={`absolute -bottom-2 ${tailAlignment} w-3.5 h-3.5 rotate-45 bg-[#FFFDF8] border-r-2 border-b-2 border-[#1A3A5C]`}
              />
            </motion.div>
          </AnimatePresence>

          {/* Grounded Group Huddle Stage — Full-Body Friends Standing Together Talking! */}
          <div className="relative flex items-end justify-center gap-0 sm:gap-2 md:gap-4 pt-1">
            {/* Soft shared ground shadow pool connecting the group */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute bottom-4 left-1/2 -translate-x-1/2 w-[82%] max-w-[540px] h-7 rounded-full bg-slate-950/42 blur-md"
            />

            {directedActors.map((actorState) => (
              <FullBodyCartoonCharacter
                key={actorState.look.name}
                look={actorState.look}
                slotIndex={actorState.slotIndex}
                turnKey={currentItem.id}
                isActive={actorState.isActive}
                isTalking={actorState.isTalking}
                isEntering={actorState.isEntering}
                mood={actorState.mood}
                gesture={actorState.gesture}
                facing={actorState.facing}
                gazeY={actorState.gazeY}
                depthOffsetY={actorState.depthOffsetY}
                handProp={actorState.handProp}
                outfitTheme={actorState.outfitTheme}
                viseme={actorState.viseme}
              />
            ))}
          </div>
        </div>
      </div>
    </MotionConfig>
  );
}
