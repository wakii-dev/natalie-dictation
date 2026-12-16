import { useMemo, useState } from 'react';
import { motion, AnimatePresence, MotionConfig } from 'motion/react';
import bgHobbies from '../assets/images/cartoon_bg_hobbies_1797439477738.jpg';
import bgOutdoors from '../assets/images/cartoon_bg_outdoors_1797439476944.jpg';
import bgSchool from '../assets/images/cartoon_bg_school_1797439476856.jpg';
import type { VocabItem } from '../data/flyersDecks';
import { formatSecLabel } from '../utils/passageParser';

type BackdropKey = 'school' | 'hobbies' | 'outdoors';
type MoodKind = 'happy' | 'question' | 'thinking' | 'neutral';
type PropKind = 'none' | 'art' | 'music' | 'chess' | 'phone' | 'email' | 'sports';

interface CharacterLook {
  name: string;
  skinBase: string;
  skinShadow: string;
  eyeColor: string;
  hairBase: string;
  hairHighlight: string;
  hairStyle: 'daniel' | 'grace' | 'finn' | 'bob';
  outfitPrimary: string;
  outfitShade: string;
  outfitAccent: string;
  hasCollar?: boolean;
  hasBackpack?: boolean;
  glasses?: boolean;
  freckles?: boolean;
  eyelashes?: boolean;
}

const CHARACTER_PRESETS: Record<string, Omit<CharacterLook, 'name'>> = {
  daniel: {
    skinBase: '#F9CFAF',
    skinShadow: '#E5AE88',
    eyeColor: '#2563EB',
    hairBase: '#5C3A24',
    hairHighlight: '#85583A',
    hairStyle: 'daniel',
    outfitPrimary: '#1E4E8C',
    outfitShade: '#153866',
    outfitAccent: '#FBBF24',
    freckles: true,
  },
  grace: {
    skinBase: '#FDE2CC',
    skinShadow: '#EAC09F',
    eyeColor: '#784421',
    hairBase: '#6B3420',
    hairHighlight: '#9A5438',
    hairStyle: 'grace',
    outfitPrimary: '#D9467A',
    outfitShade: '#AD2E5B',
    outfitAccent: '#FDE68A',
    hasCollar: true,
    freckles: true,
    eyelashes: true,
  },
  finn: {
    skinBase: '#FAD7BA',
    skinShadow: '#E4B590',
    eyeColor: '#4D7C0F',
    hairBase: '#C89143',
    hairHighlight: '#E6B76C',
    hairStyle: 'finn',
    outfitPrimary: '#0F766E',
    outfitShade: '#0B5550',
    outfitAccent: '#99F6E4',
    hasCollar: true,
    hasBackpack: true,
    glasses: true,
    freckles: true,
  },
};

const FALLBACK_STYLES: Array<Omit<CharacterLook, 'name'>> = [
  {
    skinBase: '#F9CFAF',
    skinShadow: '#E5AE88',
    eyeColor: '#1D4ED8',
    hairBase: '#332924',
    hairHighlight: '#5A4A42',
    hairStyle: 'daniel',
    outfitPrimary: '#2563EB',
    outfitShade: '#1D4ED8',
    outfitAccent: '#BFDBFE',
  },
  {
    skinBase: '#FDE2CC',
    skinShadow: '#EAC09F',
    eyeColor: '#7C2D12',
    hairBase: '#5C3317',
    hairHighlight: '#8B5A2B',
    hairStyle: 'bob',
    outfitPrimary: '#D97706',
    outfitShade: '#B45309',
    outfitAccent: '#FEF3C7',
    eyelashes: true,
  },
  {
    skinBase: '#FAD7BA',
    skinShadow: '#E4B590',
    eyeColor: '#0F766E',
    hairBase: '#1E293B',
    hairHighlight: '#475569',
    hairStyle: 'finn',
    outfitPrimary: '#059669',
    outfitShade: '#047857',
    outfitAccent: '#A7F3D0',
    glasses: true,
  },
];

const BACKDROP_IMAGES: Record<BackdropKey, { src: string; label: string }> = {
  school: { src: bgSchool, label: 'Hành lang trường học' },
  hobbies: { src: bgHobbies, label: 'Phòng câu lạc bộ' },
  outdoors: { src: bgOutdoors, label: 'Đường Alloway & Công viên' },
};

function getCharacterLook(name: string, slotIndex: number): CharacterLook {
  const key = name.trim().toLowerCase();
  const preset = CHARACTER_PRESETS[key];
  if (preset) return { name, ...preset };
  return { name, ...FALLBACK_STYLES[slotIndex % FALLBACK_STYLES.length] };
}

function detectSceneContext(text: string): {
  backdrop: BackdropKey;
  topicTag?: string;
  propCard?: string;
  handProp: PropKind;
} {
  const lower = text.toLowerCase();

  if (/\b(facemail|email|websites?|at facemail|townsend\s*56|townsend fifty)\b/.test(lower)) {
    return {
      backdrop: 'school',
      topicTag: 'Email liên hệ',
      propCard: /t-o-w-n-s-e-n-d/i.test(lower)
        ? 'T · O · W · N · S · E · N · D'
        : 'f.townsend56@facemail.com',
      handProp: 'email',
    };
  }
  if (/\b(number|text or call|seven three four|double six seven)\b/.test(lower)) {
    return {
      backdrop: 'school',
      topicTag: 'Số điện thoại',
      propCard: '0734 667 378',
      handProp: 'phone',
    };
  }
  if (/\b(allow?ay|address|where do you live|corner from school|come round to my house)\b/.test(lower)) {
    return {
      backdrop: 'outdoors',
      topicTag: 'Địa chỉ nhà Finn',
      propCard: /double l-o-w-a-y/i.test(lower)
        ? 'A · L · L · O · W · A · Y'
        : '33 Alloway Road',
      handProp: 'none',
    };
  }
  if (/\b(running|swimming)\b/.test(lower)) {
    return { backdrop: 'outdoors', topicTag: 'Thể lực · Chạy bộ & Bơi', handProp: 'sports' };
  }
  if (/\b(hockey|team sports?)\b/.test(lower)) {
    return { backdrop: 'outdoors', topicTag: 'Thể lực · Hockey', handProp: 'sports' };
  }
  if (/\b(art|paint|draw)\b/.test(lower)) {
    return { backdrop: 'hobbies', topicTag: 'Kỹ năng · Mỹ thuật', handProp: 'art' };
  }
  if (/\b(modern dance|dance)\b/.test(lower)) {
    return { backdrop: 'hobbies', topicTag: 'Thể lực · Nhảy hiện đại', handProp: 'music' };
  }
  if (/\b(drums|guitar|keyboard|instruments?)\b/.test(lower)) {
    return { backdrop: 'hobbies', topicTag: 'Kỹ năng · Nhạc cụ', handProp: 'music' };
  }
  if (/\b(chess|computer games|website)\b/.test(lower)) {
    return { backdrop: 'hobbies', topicTag: 'Kỹ năng · Cờ vua', handProp: 'chess' };
  }
  if (/\b(duke of edinburgh|dofe|award)\b/.test(lower)) {
    return { backdrop: 'school', topicTag: 'Giải thưởng DofE', handProp: 'none' };
  }
  return { backdrop: 'school', handProp: 'none' };
}

function detectMood(text: string): MoodKind {
  const lower = text.toLowerCase();
  if (/\b(problem|not sure|difficult|can't)\b/.test(lower)) return 'thinking';
  if (text.trim().endsWith('?')) return 'question';
  if (/!|\b(brilliant|great|love|good|thanks|helpful|of course)\b/.test(lower)) return 'happy';
  return 'neutral';
}

function HandPropGraphic({ prop }: { prop: PropKind }) {
  if (prop === 'art') {
    return (
      <g transform="translate(106, 98)">
        <ellipse cx="14" cy="14" rx="14" ry="11" fill="#FDE68A" stroke="#1E293B" strokeWidth="2.2" />
        <circle cx="8" cy="10" r="2.8" fill="#EF4444" />
        <circle cx="17" cy="9" r="2.8" fill="#3B82F6" />
        <circle cx="19" cy="17" r="2.8" fill="#10B981" />
        <line x1="-2" y1="22" x2="10" y2="-6" stroke="#92400E" strokeWidth="3.2" strokeLinecap="round" />
        <circle cx="10" cy="-7" r="3" fill="#EC4899" />
      </g>
    );
  }
  if (prop === 'music') {
    return (
      <g transform="translate(106, 94)">
        <line x1="2" y1="28" x2="18" y2="-4" stroke="#B45309" strokeWidth="3.5" strokeLinecap="round" />
        <circle cx="19" cy="-5" r="3.5" fill="#FDE68A" stroke="#1E293B" strokeWidth="1.8" />
        <text x="-8" y="-6" fontSize="14" fill="#FBBF24" fontWeight="bold">♪</text>
      </g>
    );
  }
  if (prop === 'chess') {
    return (
      <g transform="translate(108, 96)">
        <rect x="2" y="18" width="18" height="5" rx="2" fill="#1E293B" />
        <path d="M5 18 L8 4 L15 2 L17 9 L13 11 L17 18 Z" fill="#FFFDF7" stroke="#1E293B" strokeWidth="2.2" />
      </g>
    );
  }
  if (prop === 'phone') {
    return (
      <g transform="translate(108, 92)">
        <rect x="0" y="0" width="18" height="28" rx="4" fill="#1E293B" stroke="#F8FAFC" strokeWidth="1.5" />
        <rect x="2.5" y="3.5" width="13" height="19" rx="1.5" fill="#38BDF8" />
      </g>
    );
  }
  if (prop === 'email') {
    return (
      <g transform="translate(104, 98)">
        <rect x="0" y="2" width="24" height="16" rx="3" fill="#FFFDF7" stroke="#1E293B" strokeWidth="2.2" />
        <path d="M1 3 L12 12 L23 3" fill="none" stroke="#1769AA" strokeWidth="2.2" />
      </g>
    );
  }
  if (prop === 'sports') {
    return (
      <g transform="translate(108, 96)">
        <circle cx="11" cy="11" r="10" fill="#FFFFFF" stroke="#1E293B" strokeWidth="2.2" />
        <path d="M4 6 Q11 11 18 6 M4 16 Q11 11 18 16" fill="none" stroke="#0EA5E9" strokeWidth="1.8" />
      </g>
    );
  }
  return null;
}

function PolishedCartoonCharacter({
  look,
  slotIndex,
  turnKey,
  isActive,
  isTalking,
  mood,
  facing,
  handProp,
}: {
  look: CharacterLook;
  slotIndex: number;
  turnKey: string;
  isActive: boolean;
  isTalking: boolean;
  mood: MoodKind;
  facing: 'left' | 'right' | 'center';
  handProp: PropKind;
}) {
  const scaleTarget = isActive ? 1.09 : 0.88;
  const eyeShiftX = facing === 'left' ? -2.4 : facing === 'right' ? 2.4 : 0;
  const headTilt = isTalking
    ? mood === 'question'
      ? 3.5
      : mood === 'thinking'
      ? -3.5
      : -1.5
    : mood === 'question'
    ? 2.5
    : 0;
  const gradId = `char-${look.name.toLowerCase().replace(/[^a-z0-9]/g, '')}`;
  const listenerNodAngle = facing === 'right' ? 2.4 : facing === 'left' ? -2.4 : 0;
  const breatheDuration = 3.1 + slotIndex * 0.35;

  return (
    <motion.div
      animate={{
        scale: scaleTarget,
        opacity: isActive ? 1 : 0.85,
        y: isTalking
          ? [0, -5, -1, -4, 0]
          : isActive
          ? [-4, -7, -4]
          : [4, 2, 4],
      }}
      transition={{
        scale: { type: 'spring', stiffness: 210, damping: 21 },
        opacity: { duration: 0.25 },
        y: isTalking
          ? { repeat: Infinity, duration: 0.85, ease: 'easeInOut' }
          : { repeat: Infinity, duration: breatheDuration, ease: 'easeInOut' },
      }}
      className={`relative flex flex-col items-center select-none will-change-transform ${
        isActive ? 'z-20' : 'z-10 brightness-95'
      }`}
    >
      {/* Floating mood emote next to active speaker */}
      <AnimatePresence mode="wait">
        {isActive && (mood === 'happy' || mood === 'question' || handProp === 'music') && (
          <motion.div
            key={`${turnKey}-${mood}`}
            initial={{ opacity: 0, y: 8, scale: 0.7 }}
            animate={{
              opacity: [0, 1, 1, 0.85],
              y: [-2, -12, -16, -20],
              scale: [0.85, 1.08, 1],
            }}
            exit={{ opacity: 0, y: -24, scale: 0.7 }}
            transition={{ duration: 1.4, ease: 'easeOut' }}
            aria-hidden="true"
            className="absolute -top-3 right-1 sm:right-2 z-30 pointer-events-none"
          >
            <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-amber-300 text-[#1A3A5C] border-2 border-[#1A3A5C] shadow-md text-xs font-black">
              {mood === 'question' ? '?' : handProp === 'music' ? '♪' : '✦'}
            </span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Ground spotlight glow behind active speaker */}
      {isActive && (
        <motion.div
          aria-hidden="true"
          animate={
            isTalking
              ? { opacity: [0.42, 0.78, 0.42], scale: [0.96, 1.06, 0.96] }
              : { opacity: 0.45, scale: 1 }
          }
          transition={isTalking ? { repeat: Infinity, duration: 1.25, ease: 'easeInOut' } : undefined}
          className="absolute bottom-4 w-28 h-28 sm:w-36 sm:h-36 rounded-full bg-amber-300/45 blur-xl pointer-events-none"
        />
      )}

      <svg
        viewBox="0 0 160 185"
        className="relative w-26 h-30 sm:w-36 sm:h-42 drop-shadow-[0_6px_12px_rgba(15,23,42,0.34)] overflow-visible"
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
        </defs>

        {/* Ground cast shadow scales softly with jump */}
        <motion.ellipse
          cx="80"
          cy="176"
          rx="44"
          ry="8"
          fill="#0F172A"
          animate={{ opacity: isActive ? 0.34 : 0.24, scaleX: isTalking ? [1, 0.92, 1] : 1 }}
          transition={isTalking ? { repeat: Infinity, duration: 0.85, ease: 'easeInOut' } : undefined}
          style={{ originX: '50%', originY: '50%' }}
        />

        {/* Upper-body expressive sway wrapper */}
        <motion.g
          animate={
            isTalking
              ? { rotate: [-1.4, 1.8, -1.0, 1.2, -1.4] }
              : isActive
              ? { rotate: 0 }
              : { rotate: [0, listenerNodAngle, 0] }
          }
          transition={
            isTalking
              ? { repeat: Infinity, duration: 1.8, ease: 'easeInOut' }
              : !isActive
              ? { repeat: Infinity, duration: 3.6 + slotIndex * 0.4, ease: 'easeInOut' }
              : { duration: 0.35 }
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
              height="54"
              rx="16"
              fill="#8B6F4E"
              stroke="#1E293B"
              strokeWidth="2.4"
            />
          )}

          {/* Torso / Layered Sweater or Hoodie */}
          <path
            d="M38 172 C38 128, 48 112, 80 112 C112 112, 122 128, 122 172 Z"
            fill={`url(#${gradId}-outfit)`}
            stroke="#1E293B"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />

          {/* Shirt fold lines & details */}
          {look.hairStyle === 'daniel' && (
            <>
              <path d="M64 114 L80 144 L96 114 Z" fill="#FFFFFF" stroke="#1E293B" strokeWidth="2" />
              <path d="M67 115 Q80 126 93 115" fill="none" stroke={look.outfitAccent} strokeWidth="4" strokeLinecap="round" />
              <line x1="80" y1="144" x2="80" y2="172" stroke="#CBD5E1" strokeWidth="2.2" />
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
              <line x1="80" y1="129" x2="80" y2="172" stroke="#9D174D" strokeWidth="2" />
              <circle cx="80" cy="144" r="3" fill="#FDE68A" stroke="#1E293B" strokeWidth="1.5" />
              <circle cx="80" cy="159" r="3" fill="#FDE68A" stroke="#1E293B" strokeWidth="1.5" />
            </>
          )}

          {look.hasBackpack && (
            <>
              <path d="M51 114 C49 138, 49 156, 52 172" fill="none" stroke="#A68967" strokeWidth="9" strokeLinecap="round" />
              <path d="M51 114 C49 138, 49 156, 52 172" fill="none" stroke="#1E293B" strokeWidth="2" strokeLinecap="round" />
              <path d="M109 114 C111 138, 111 156, 108 172" fill="none" stroke="#A68967" strokeWidth="9" strokeLinecap="round" />
              <path d="M109 114 C111 138, 111 156, 108 172" fill="none" stroke="#1E293B" strokeWidth="2" strokeLinecap="round" />
            </>
          )}

          {/* Left balancing arm */}
          <motion.g
            animate={
              isTalking && mood === 'happy'
                ? { rotate: [0, 12, -4, 10, 0] }
                : isTalking
                ? { rotate: [0, 5, -2, 0] }
                : { rotate: 0 }
            }
            transition={
              isTalking
                ? { repeat: Infinity, duration: 1.05, ease: 'easeInOut' }
                : { duration: 0.25 }
            }
            style={{ originX: '66%', originY: '12%' }}
          >
            <path
              d="M42 132 C31 146, 32 162, 41 169"
              fill="none"
              stroke={look.outfitShade}
              strokeWidth="12"
              strokeLinecap="round"
            />
            <circle
              cx="42"
              cy="169"
              r="7.5"
              fill={look.skinShadow}
              stroke="#1E293B"
              strokeWidth="2"
            />
          </motion.g>

          {/* Right expressive gesturing arm + hand + contextual prop */}
          <motion.g
            animate={
              isTalking
                ? mood === 'happy'
                  ? { rotate: [0, -18, 8, -14, 0] }
                  : { rotate: [0, -12, 6, -9, 0] }
                : isActive && mood === 'thinking'
                ? { rotate: -20 }
                : { rotate: 0 }
            }
            transition={
              isTalking
                ? { repeat: Infinity, duration: 0.92, ease: 'easeInOut' }
                : { type: 'spring', stiffness: 180, damping: 18 }
            }
            style={{ originX: '28%', originY: '74%' }}
          >
            <path
              d="M115 130 C124 138, 128 124, 122 114"
              fill="none"
              stroke={look.outfitPrimary}
              strokeWidth="12"
              strokeLinecap="round"
            />
            <circle
              cx="121"
              cy="112"
              r="8.5"
              fill={look.skinBase}
              stroke="#1E293B"
              strokeWidth="2.2"
            />
            {isActive && <HandPropGraphic prop={handProp} />}
          </motion.g>

          {/* Animated Head & Facial Rig */}
          <motion.g
            animate={{
              rotate: isTalking
                ? [headTilt - 1.6, headTilt + 2.2, headTilt - 1.2, headTilt + 1.4, headTilt - 1.6]
                : !isActive
                ? [headTilt, headTilt + listenerNodAngle, headTilt]
                : headTilt,
            }}
            transition={
              isTalking
                ? { repeat: Infinity, duration: 1.35, ease: 'easeInOut' }
                : !isActive
                ? { repeat: Infinity, duration: 3.6 + slotIndex * 0.4, ease: 'easeInOut' }
                : { duration: 0.3 }
            }
            style={{ originX: '50%', originY: '88%' }}
          >
            {/* Neck + chin shadow */}
            <rect x="70" y="94" width="20" height="22" rx="8" fill={look.skinShadow} />

            {/* Ears */}
            <ellipse cx="42" cy="68" rx="7" ry="10" fill={look.skinShadow} stroke="#1E293B" strokeWidth="2.2" />
            <ellipse cx="118" cy="68" rx="7" ry="10" fill={look.skinShadow} stroke="#1E293B" strokeWidth="2.2" />

            {/* Head contour */}
            <path
              d="M44 58 C44 29, 116 29, 116 58 C116 86, 102 103, 80 103 C58 103, 44 86, 44 58 Z"
              fill={`url(#${gradId}-skin)`}
              stroke="#1E293B"
              strokeWidth="2.4"
            />

            {/* Warm cheek blush & freckles */}
            <ellipse cx="56" cy="76" rx="7" ry="3.8" fill="#FB7185" opacity="0.32" />
            <ellipse cx="104" cy="76" rx="7" ry="3.8" fill="#FB7185" opacity="0.32" />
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

            {/* Expressive Cartoon Eyes with GPU blink + directional gaze */}
            <motion.g
              animate={{ scaleY: [1, 1, 0.08, 1, 1] }}
              transition={{
                repeat: Infinity,
                duration: 3.9 + slotIndex * 0.45,
                times: [0, 0.92, 0.95, 0.98, 1],
              }}
              style={{ originX: '50%', originY: '52%' }}
            >
              <ellipse cx="64" cy="64" rx="7.5" ry="8.2" fill="#FFFFFF" stroke="#1E293B" strokeWidth="2" />
              <motion.g animate={{ x: eyeShiftX }} transition={{ duration: 0.28, ease: 'easeOut' }}>
                <circle cx="64" cy="64.5" r="4.6" fill={look.eyeColor} />
                <circle cx="64" cy="64.5" r="2.2" fill="#0F172A" />
                <circle cx="62.5" cy="62.2" r="1.6" fill="#FFFFFF" />
              </motion.g>

              <ellipse cx="96" cy="64" rx="7.5" ry="8.2" fill="#FFFFFF" stroke="#1E293B" strokeWidth="2" />
              <motion.g animate={{ x: eyeShiftX }} transition={{ duration: 0.28, ease: 'easeOut' }}>
                <circle cx="96" cy="64.5" r="4.6" fill={look.eyeColor} />
                <circle cx="96" cy="64.5" r="2.2" fill="#0F172A" />
                <circle cx="94.5" cy="62.2" r="1.6" fill="#FFFFFF" />
              </motion.g>

              {look.eyelashes && (
                <g stroke="#1E293B" strokeWidth="2.2" strokeLinecap="round">
                  <line x1="56" y1="59" x2="53" y2="56" />
                  <line x1="104" y1="59" x2="107" y2="56" />
                </g>
              )}
            </motion.g>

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

            {/* Subtle cartoon nose */}
            <path
              d="M78 72 Q81 76 77 77"
              fill="none"
              stroke="#C27D56"
              strokeWidth="2.1"
              strokeLinecap="round"
            />

            {/* Eyebrows animated with mood */}
            <motion.g
              animate={isTalking ? { y: [0, -1.2, 0] } : { y: 0 }}
              transition={isTalking ? { repeat: Infinity, duration: 0.7 } : undefined}
            >
              <path
                d={
                  mood === 'question'
                    ? 'M55 51 Q64 44 72 50'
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
                  mood === 'question'
                    ? 'M88 50 Q96 47 105 51'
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

            {/* 60fps GPU-composited Lip-Sync Mouth anchored cleanly at (80, 86) */}
            {isTalking ? (
              <g transform="translate(80, 86)">
                <motion.g
                  style={{ originX: '50%', originY: '35%' }}
                  animate={{
                    scaleY: [0.35, 0.95, 0.52, 1.02, 0.4, 0.85, 0.35],
                    scaleX: [1.05, 0.9, 1.0, 0.93, 1.06, 0.95, 1.05],
                  }}
                  transition={{
                    repeat: Infinity,
                    duration: 0.55,
                    ease: 'easeInOut',
                  }}
                >
                  <ellipse cx="0" cy="0" rx="8.5" ry="6" fill="#881337" stroke="#1E293B" strokeWidth="1.9" />
                  <ellipse cx="0" cy="2.8" rx="4.4" ry="2.1" fill="#FB7185" />
                  <path d="M-5.8 -3.2 Q0 -2.2 5.8 -3.2" stroke="#FFFFFF" strokeWidth="1.6" strokeLinecap="round" />
                </motion.g>
              </g>
            ) : mood === 'happy' ? (
              <path
                d="M68 84 Q80 96 92 84 Z"
                fill="#FFFFFF"
                stroke="#1E293B"
                strokeWidth="2.2"
                strokeLinejoin="round"
              />
            ) : mood === 'question' ? (
              <ellipse cx="80" cy="87" rx="4" ry="4.5" fill="#9F1239" stroke="#1E293B" strokeWidth="2" />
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

            {/* Detailed Layered Hairstyles */}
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
        </motion.g>
      </svg>

      {/* Character Nameplate */}
      <span
        className={`-mt-1 px-3 py-0.5 rounded-full text-[11px] sm:text-xs font-extrabold tracking-wide shadow-md transition-colors ${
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
    return names.map((name, idx) => getCharacterLook(name, idx));
  }, [items]);

  if (!currentItem) return null;

  const activeSpeakerName = (currentItem.speaker || cast[0]?.name || 'Narrator').trim();
  const activeIdx = Math.max(
    0,
    cast.findIndex((c) => c.name.toLowerCase() === activeSpeakerName.toLowerCase())
  );

  const sceneCtx = detectSceneContext(`${currentItem.en} ${currentItem.vi || ''} ${deckTitle}`);
  const mood = detectMood(currentItem.en);
  const backdropInfo = BACKDROP_IMAGES[sceneCtx.backdrop];

  const words = useMemo(() => currentItem.en.split(/\s+/).filter(Boolean), [currentItem.en]);
  const clampedProg = Math.min(1, Math.max(0, segmentProgress));
  const activeWordIndex =
    isSpeaking && words.length > 0
      ? Math.min(words.length - 1, Math.floor(clampedProg * words.length))
      : -1;

  const tailAlignment =
    cast.length <= 1
      ? 'left-1/2 -translate-x-1/2'
      : activeIdx === 0
      ? 'left-[18%] sm:left-[24%]'
      : activeIdx === cast.length - 1
      ? 'right-[18%] sm:right-[24%]'
      : 'left-1/2 -translate-x-1/2';

  return (
    <MotionConfig reducedMotion="user">
      <div className="relative w-full h-full min-h-[340px] sm:min-h-[385px] flex flex-col justify-between overflow-hidden select-none pt-14 sm:pt-15 pb-2.5 sm:pb-3 bg-slate-900">
        {/* Rich Hand-Painted 2D Film Backdrop */}
        <AnimatePresence mode="sync">
          <motion.div
            key={sceneCtx.backdrop}
            initial={{ opacity: 0, scale: 1.05 }}
            animate={{ opacity: 1, scale: isSpeaking ? 1.03 : 1.0 }}
            exit={{ opacity: 0 }}
            transition={{ opacity: { duration: 0.5 }, scale: { duration: 4.5, ease: 'easeOut' } }}
            className="absolute inset-0 will-change-transform"
          >
            {!bgFailed[sceneCtx.backdrop] ? (
              <img
                src={backdropInfo.src}
                alt={backdropInfo.label}
                referrerPolicy="no-referrer"
                onError={() => setBgFailed((prev) => ({ ...prev, [sceneCtx.backdrop]: true }))}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full bg-gradient-to-br from-[#0F2C59] via-[#1769AA] to-[#38BDF8]" />
            )}
          </motion.div>
        </AnimatePresence>

        {/* Atmospheric contrast scrim */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950/72 via-slate-950/10 to-slate-950/45"
        />

        {/* Top scene info */}
        <div className="relative z-20 flex flex-wrap items-center justify-between gap-2 px-4 sm:px-6 pointer-events-none">
          <span className="px-2.5 py-0.5 rounded-md bg-slate-900/70 backdrop-blur-xs text-[11px] font-semibold text-sky-100 border border-white/15">
            {sceneCtx.topicTag || backdropInfo.label}
          </span>

          {typeof currentItem.startSec === 'number' &&
            typeof currentItem.endSec === 'number' &&
            currentItem.endSec > currentItem.startSec && (
              <span className="px-2 py-0.5 rounded-md bg-slate-900/70 backdrop-blur-xs text-sky-100 font-mono text-[11px] tabular-nums border border-white/15">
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

        {/* Stage Foreground: Speech Bubble + Articulated 2D Animated Characters */}
        <div className="relative z-20 flex-1 flex flex-col justify-end px-3 sm:px-8 pt-2">
          <AnimatePresence mode="wait">
            <motion.div
              key={currentItem.id}
              initial={{ opacity: 0, y: 10, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -8, scale: 0.97 }}
              transition={{ type: 'spring', stiffness: 280, damping: 24 }}
              className="relative mx-auto w-full max-w-xl mb-1.5 sm:mb-2.5 will-change-transform"
            >
              <div className="rounded-2xl bg-[#FFFDF8]/96 backdrop-blur-sm border-2 border-[#1A3A5C] shadow-[0_8px_24px_rgba(11,37,69,0.35)] px-4 py-2.5 sm:px-5 sm:py-3 text-center">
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
                <p className="text-sm sm:text-lg font-extrabold leading-snug [text-wrap:balance]">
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
                className={`absolute -bottom-2.5 ${tailAlignment} w-4 h-4 rotate-45 bg-[#FFFDF8] border-r-2 border-b-2 border-[#1A3A5C]`}
              />
            </motion.div>
          </AnimatePresence>

          {/* Character Cast Acting Row */}
          <div className="flex items-end justify-center gap-2 sm:gap-10">
            {cast.map((char, idx) => {
              const isActive = idx === activeIdx;
              const facing: 'left' | 'right' | 'center' =
                idx < activeIdx ? 'right' : idx > activeIdx ? 'left' : 'center';
              return (
                <PolishedCartoonCharacter
                  key={char.name}
                  look={char}
                  slotIndex={idx}
                  turnKey={currentItem.id}
                  isActive={isActive}
                  isTalking={idx === activeIdx && isSpeaking}
                  mood={isActive ? mood : 'neutral'}
                  facing={facing}
                  handProp={isActive ? sceneCtx.handProp : 'none'}
                />
              );
            })}
          </div>
        </div>
      </div>
    </MotionConfig>
  );
}
