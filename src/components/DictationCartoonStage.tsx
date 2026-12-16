import { useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import type { VocabItem } from '../data/flyersDecks';
import { formatSecLabel } from '../utils/passageParser';

type SceneKind =
  | 'school'
  | 'art'
  | 'dance'
  | 'hockey'
  | 'music'
  | 'chess'
  | 'running'
  | 'street'
  | 'phone'
  | 'email';

type MoodKind = 'happy' | 'question' | 'thinking' | 'neutral';

interface CharacterLook {
  name: string;
  skin: string;
  hair: string;
  hairStyle: 'short' | 'wavy' | 'spiky' | 'bob';
  shirt: string;
  shirtAccent: string;
  glasses?: boolean;
}

const CHARACTER_PRESETS: Record<string, Omit<CharacterLook, 'name'>> = {
  daniel: {
    skin: '#F7C9A6',
    hair: '#4A3123',
    hairStyle: 'short',
    shirt: '#1769AA',
    shirtAccent: '#FBBF24',
  },
  grace: {
    skin: '#FCE0C8',
    hair: '#6B3624',
    hairStyle: 'wavy',
    shirt: '#E14D7A',
    shirtAccent: '#FFE4EC',
  },
  finn: {
    skin: '#F9D6B8',
    hair: '#C68B3C',
    hairStyle: 'spiky',
    shirt: '#0D9488',
    shirtAccent: '#CCFBF1',
    glasses: true,
  },
};

const FALLBACK_PALETTES: Array<Omit<CharacterLook, 'name'>> = [
  {
    skin: '#F7C9A6',
    hair: '#2D2420',
    hairStyle: 'short',
    shirt: '#2563EB',
    shirtAccent: '#DBEAFE',
  },
  {
    skin: '#FCE0C8',
    hair: '#5C3317',
    hairStyle: 'bob',
    shirt: '#D97706',
    shirtAccent: '#FEF3C7',
  },
  {
    skin: '#EAC09E',
    hair: '#1E293B',
    hairStyle: 'spiky',
    shirt: '#059669',
    shirtAccent: '#D1FAE5',
    glasses: true,
  },
];

function getCharacterLook(name: string, slotIndex: number): CharacterLook {
  const key = name.trim().toLowerCase();
  const preset = CHARACTER_PRESETS[key];
  if (preset) {
    return { name, ...preset };
  }
  const fallback = FALLBACK_PALETTES[slotIndex % FALLBACK_PALETTES.length];
  return { name, ...fallback };
}

function detectScene(text: string): { scene: SceneKind; badge?: string; propText?: string } {
  const lower = text.toLowerCase();
  if (/\b(facemail|email|websites?|at facemail|townsend\s*56|townsend fifty)\b/.test(lower)) {
    return {
      scene: 'email',
      badge: 'Email',
      propText: /t-o-w-n-s-e-n-d/i.test(lower)
        ? 'T · O · W · N · S · E · N · D'
        : 'f.townsend56@facemail.com',
    };
  }
  if (/\b(number|text or call|seven three four|double six seven)\b/.test(lower)) {
    return { scene: 'phone', badge: 'Phone', propText: '0734 667 378' };
  }
  if (/\b(allow?ay|address|where do you live|corner from school|come round to my house)\b/.test(lower)) {
    return {
      scene: 'street',
      badge: 'Address',
      propText: /double l-o-w-a-y/i.test(lower)
        ? 'A · L · L · O · W · A · Y'
        : '33 Alloway Road',
    };
  }
  if (/\b(art|paint|draw)\b/.test(lower)) {
    return { scene: 'art', badge: 'Skill · Art' };
  }
  if (/\b(modern dance|dance)\b/.test(lower)) {
    return { scene: 'dance', badge: 'Fitness · Dance' };
  }
  if (/\b(hockey|team sports?)\b/.test(lower)) {
    return { scene: 'hockey', badge: 'Fitness · Hockey' };
  }
  if (/\b(drums|guitar|keyboard|instruments?)\b/.test(lower)) {
    return { scene: 'music', badge: 'Skill · Music' };
  }
  if (/\b(chess|computer games|website)\b/.test(lower)) {
    return { scene: 'chess', badge: 'Skill · Chess' };
  }
  if (/\b(running|swimming)\b/.test(lower)) {
    return { scene: 'running', badge: 'Fitness · Running' };
  }
  return { scene: 'school' };
}

function detectMood(text: string): MoodKind {
  const lower = text.toLowerCase();
  if (/\b(problem|not sure|difficult|can't)\b/.test(lower)) return 'thinking';
  if (text.trim().endsWith('?')) return 'question';
  if (/!|\b(brilliant|great|love|good|thanks|helpful|of course)\b/.test(lower)) return 'happy';
  return 'neutral';
}

function SceneBackdrop({ scene, propText }: { scene: SceneKind; propText?: string }) {
  const skyByScene: Record<SceneKind, string> = {
    school: 'from-[#DCEEFF] via-[#EFF7FF] to-[#FFF6DF]',
    art: 'from-[#FFF1D6] via-[#FFF9EB] to-[#FFE7CC]',
    dance: 'from-[#E9E7FF] via-[#F4F3FF] to-[#FFE8F3]',
    hockey: 'from-[#D7F3EC] via-[#EDFCF8] to-[#FFF9E6]',
    music: 'from-[#FFE8CC] via-[#FFF4E3] to-[#E6F2FF]',
    chess: 'from-[#E3EEFF] via-[#F2F7FF] to-[#FFF6DF]',
    running: 'from-[#CBEFFF] via-[#E8F9FF] to-[#DCFCE7]',
    street: 'from-[#CFEFFF] via-[#EBF9FF] to-[#FFEED4]',
    phone: 'from-[#E0F2FE] via-[#F0F9FF] to-[#FFF7E2]',
    email: 'from-[#DCFCE7] via-[#F0FDF4] to-[#FEF9C3]',
  };

  return (
    <div className={`absolute inset-0 bg-gradient-to-b ${skyByScene[scene]} transition-colors duration-500`}>
      {/* Soft sky clouds / window light */}
      <svg
        aria-hidden="true"
        viewBox="0 0 800 450"
        preserveAspectRatio="xMidYMid slice"
        className="absolute inset-0 w-full h-full pointer-events-none"
      >
        {/* Floor */}
        <path
          d="M0 345 L800 345 L800 450 L0 450 Z"
          fill={scene === 'running' || scene === 'hockey' ? '#9FE3B0' : scene === 'street' ? '#CBD5E1' : '#F3DFC1'}
        />
        <line x1="0" y1="345" x2="800" y2="345" stroke="#1A3A5C" strokeWidth="3" strokeOpacity="0.25" />

        {/* School hallway windows + DofE poster (default & indoor scenes) */}
        {(scene === 'school' || scene === 'art' || scene === 'dance' || scene === 'music' || scene === 'chess' || scene === 'phone' || scene === 'email') && (
          <g opacity="0.9">
            {/* Large classroom window */}
            <rect x="46" y="42" width="150" height="118" rx="12" fill="#FFFFFF" stroke="#1A3A5C" strokeWidth="3" />
            <rect x="54" y="50" width="64" height="48" rx="4" fill="#BDE3FF" />
            <rect x="124" y="50" width="64" height="48" rx="4" fill="#BDE3FF" />
            <rect x="54" y="104" width="64" height="48" rx="4" fill="#D5EEFF" />
            <rect x="124" y="104" width="64" height="48" rx="4" fill="#D5EEFF" />

            {/* DofE Award notice board on right wall */}
            <rect x="595" y="44" width="160" height="106" rx="10" fill="#FFFDF7" stroke="#1A3A5C" strokeWidth="3" />
            <rect x="611" y="57" width="128" height="22" rx="5" fill="#1769AA" />
            <text x="675" y="72" textAnchor="middle" fill="#FFFFFF" fontSize="11" fontWeight="bold" fontFamily="sans-serif">
              DofE AWARD
            </text>
            <circle cx="630" cy="108" r="12" fill="#FBBF24" stroke="#1A3A5C" strokeWidth="2" />
            <circle cx="675" cy="108" r="12" fill="#34D399" stroke="#1A3A5C" strokeWidth="2" />
            <circle cx="720" cy="108" r="12" fill="#F472B6" stroke="#1A3A5C" strokeWidth="2" />
          </g>
        )}

        {/* Outdoor street / park hills */}
        {(scene === 'street' || scene === 'running' || scene === 'hockey') && (
          <g>
            <circle cx="92" cy="70" r="32" fill="#FDE047" opacity="0.85" />
            <ellipse cx="220" cy="72" rx="48" ry="18" fill="#FFFFFF" opacity="0.85" />
            <ellipse cx="640" cy="64" rx="54" ry="20" fill="#FFFFFF" opacity="0.85" />
            <path d="M0 345 Q200 290 420 345 T800 345 Z" fill="#86EFAC" opacity="0.6" />
          </g>
        )}

        {/* Scene-specific props */}
        {scene === 'art' && (
          <g transform="translate(345, 165)">
            <line x1="25" y1="180" x2="55" y2="30" stroke="#92400E" strokeWidth="6" strokeLinecap="round" />
            <line x1="85" y1="180" x2="55" y2="30" stroke="#92400E" strokeWidth="6" strokeLinecap="round" />
            <rect x="18" y="45" width="74" height="58" rx="6" fill="#FFFFFF" stroke="#1A3A5C" strokeWidth="3" />
            <circle cx="42" cy="72" r="11" fill="#F59E0B" />
            <path d="M32 94 Q55 68 78 94 Z" fill="#10B981" />
          </g>
        )}

        {scene === 'music' && (
          <g transform="translate(330, 225)">
            <circle cx="70" cy="68" r="40" fill="#FBBF24" stroke="#1A3A5C" strokeWidth="3" />
            <circle cx="70" cy="68" r="28" fill="#FEF3C7" stroke="#1A3A5C" strokeWidth="2" />
            <line x1="25" y1="18" x2="45" y2="36" stroke="#1A3A5C" strokeWidth="4" strokeLinecap="round" />
            <line x1="115" y1="18" x2="95" y2="36" stroke="#1A3A5C" strokeWidth="4" strokeLinecap="round" />
          </g>
        )}

        {scene === 'chess' && (
          <g transform="translate(345, 250)">
            <rect x="0" y="30" width="110" height="16" rx="4" fill="#92400E" stroke="#1A3A5C" strokeWidth="2.5" />
            <rect x="14" y="18" width="82" height="12" rx="2" fill="#FFFDF7" stroke="#1A3A5C" strokeWidth="2" />
            <path d="M40 18 L45 2 L53 18 Z" fill="#1A3A5C" />
            <circle cx="68" cy="10" r="7" fill="#F59E0B" stroke="#1A3A5C" strokeWidth="2" />
          </g>
        )}

        {scene === 'hockey' && (
          <g transform="translate(340, 250)">
            <path d="M25 25 L55 82 Q62 92 78 86" fill="none" stroke="#1D4ED8" strokeWidth="7" strokeLinecap="round" />
            <circle cx="96" cy="84" r="9" fill="#FFFFFF" stroke="#1A3A5C" strokeWidth="2.5" />
          </g>
        )}

        {scene === 'dance' && (
          <g opacity="0.85">
            <text x="360" y="96" fontSize="34" fill="#DB2777">♪</text>
            <text x="425" y="78" fontSize="28" fill="#4F46E5">♫</text>
          </g>
        )}

        {scene === 'street' && (
          <g transform="translate(320, 145)">
            <rect x="20" y="45" width="120" height="155" fill="#FCA5A5" stroke="#1A3A5C" strokeWidth="3" />
            <polygon points="10,45 80,4 150,45" fill="#B91C1C" stroke="#1A3A5C" strokeWidth="3" />
            <rect x="64" y="135" width="32" height="65" rx="3" fill="#1E3A8A" stroke="#1A3A5C" strokeWidth="2.5" />
            <rect x="34" y="70" width="28" height="30" rx="3" fill="#E0F2FE" stroke="#1A3A5C" strokeWidth="2" />
            <rect x="98" y="70" width="28" height="30" rx="3" fill="#E0F2FE" stroke="#1A3A5C" strokeWidth="2" />
            <text x="80" y="156" textAnchor="middle" fill="#FFFFFF" fontSize="11" fontWeight="bold">33</text>
          </g>
        )}
      </svg>

      {/* Center visual prop card for address / spelling / phone / email */}
      <AnimatePresence mode="wait">
        {propText && (
          <motion.div
            key={propText}
            initial={{ opacity: 0, scale: 0.88, y: -8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.92 }}
            transition={{ duration: 0.25 }}
            className="absolute top-12 sm:top-14 left-1/2 -translate-x-1/2 z-10 px-4 py-1.5 rounded-xl bg-[#FFFDF7] border-2 border-[#1A3A5C] shadow-[0_3px_0_#1A3A5C] text-[#1A3A5C] font-mono font-extrabold text-xs sm:text-sm tracking-wide whitespace-nowrap"
          >
            {propText}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function CartoonCharacter({
  look,
  isActive,
  isTalking,
  mood,
  facing,
}: {
  look: CharacterLook;
  isActive: boolean;
  isTalking: boolean;
  mood: MoodKind;
  facing: 'left' | 'right' | 'center';
}) {
  const scaleTarget = isActive ? 1.07 : 0.9;
  const opacityTarget = isActive ? 1 : 0.78;
  const eyeShiftX = facing === 'left' ? -1.8 : facing === 'right' ? 1.8 : 0;

  return (
    <motion.div
      animate={{
        scale: scaleTarget,
        opacity: opacityTarget,
        y: isTalking ? [0, -5, 0, -3, 0] : isActive ? -3 : 0,
      }}
      transition={{
        scale: { type: 'spring', stiffness: 260, damping: 20 },
        opacity: { duration: 0.25 },
        y: isTalking
          ? { repeat: Infinity, duration: 0.7, ease: 'easeInOut' }
          : { duration: 0.25 },
      }}
      className="relative flex flex-col items-center select-none"
    >
      {/* Subtle spotlight halo behind active speaker */}
      {isActive && (
        <div
          aria-hidden="true"
          className="absolute -inset-2 rounded-full bg-amber-300/35 blur-md pointer-events-none"
        />
      )}

      <svg
        viewBox="0 0 120 148"
        className="relative w-20 h-24 sm:w-28 sm:h-34 drop-shadow-[0_4px_0_rgba(26,58,92,0.18)]"
      >
        {/* Ground shadow */}
        <ellipse cx="60" cy="142" rx="30" ry="6" fill="#1A3A5C" opacity="0.16" />

        {/* Back wavy hair for Grace / long hair */}
        {look.hairStyle === 'wavy' && (
          <path
            d="M24 52 C18 82, 22 108, 34 114 L86 114 C98 108, 102 82, 96 52 Z"
            fill={look.hair}
            stroke="#1A3A5C"
            strokeWidth="3"
          />
        )}

        {/* Torso / Sweater */}
        <path
          d="M28 136 C28 106, 38 96, 60 96 C82 96, 92 106, 92 136 Z"
          fill={look.shirt}
          stroke="#1A3A5C"
          strokeWidth="3"
          strokeLinejoin="round"
        />
        {/* Collar accent */}
        <path
          d="M46 96 Q60 110 74 96"
          fill="none"
          stroke={look.shirtAccent}
          strokeWidth="5"
          strokeLinecap="round"
        />

        {/* Waving/gesturing hand when talking */}
        <motion.g
          animate={
            isTalking
              ? { rotate: [0, -14, 8, -10, 0] }
              : { rotate: 0 }
          }
          transition={
            isTalking ? { repeat: Infinity, duration: 0.9, ease: 'easeInOut' } : { duration: 0.2 }
          }
          style={{ originX: '88px', originY: '112px' }}
        >
          <circle
            cx="93"
            cy={isActive ? 105 : 120}
            r="8.5"
            fill={look.skin}
            stroke="#1A3A5C"
            strokeWidth="2.8"
          />
        </motion.g>

        {/* Neck */}
        <rect x="52" y="84" width="16" height="14" rx="6" fill={look.skin} />

        {/* Ears */}
        <circle cx="28" cy="58" r="7" fill={look.skin} stroke="#1A3A5C" strokeWidth="2.8" />
        <circle cx="92" cy="58" r="7" fill={look.skin} stroke="#1A3A5C" strokeWidth="2.8" />

        {/* Head */}
        <rect
          x="30"
          y="24"
          width="60"
          height="64"
          rx="28"
          fill={look.skin}
          stroke="#1A3A5C"
          strokeWidth="3"
        />

        {/* Cheek blush */}
        <ellipse cx="40" cy="64" rx="5.5" ry="3" fill="#FB7185" opacity="0.35" />
        <ellipse cx="80" cy="64" rx="5.5" ry="3" fill="#FB7185" opacity="0.35" />

        {/* Hairstyles */}
        {look.hairStyle === 'short' && (
          <path
            d="M29 48 C29 22, 48 16, 63 18 C82 20, 91 32, 91 48 C84 36, 72 34, 58 34 C44 34, 34 38, 29 48 Z"
            fill={look.hair}
            stroke="#1A3A5C"
            strokeWidth="3"
            strokeLinejoin="round"
          />
        )}
        {look.hairStyle === 'wavy' && (
          <>
            <path
              d="M28 50 C28 22, 46 16, 60 16 C76 16, 92 24, 92 50 C80 34, 68 30, 56 33 C44 36, 36 40, 28 50 Z"
              fill={look.hair}
              stroke="#1A3A5C"
              strokeWidth="3"
            />
            <path
              d="M35 30 Q60 22 85 30"
              fill="none"
              stroke="#F472B6"
              strokeWidth="4.5"
              strokeLinecap="round"
            />
          </>
        )}
        {look.hairStyle === 'spiky' && (
          <path
            d="M29 46 C28 30, 38 18, 50 18 L57 10 L65 18 L75 13 L79 22 C88 26, 92 36, 91 46 C82 35, 68 33, 56 34 C44 35, 36 38, 29 46 Z"
            fill={look.hair}
            stroke="#1A3A5C"
            strokeWidth="3"
            strokeLinejoin="round"
          />
        )}
        {look.hairStyle === 'bob' && (
          <path
            d="M27 56 C27 22, 46 16, 60 16 C74 16, 93 22, 93 56 C86 40, 74 34, 60 34 C46 34, 34 40, 27 56 Z"
            fill={look.hair}
            stroke="#1A3A5C"
            strokeWidth="3"
          />
        )}

        {/* Eyebrows with mood */}
        <path
          d={mood === 'question' ? 'M41 44 Q47 39 53 43' : 'M41 45 Q47 43 53 45'}
          fill="none"
          stroke="#1A3A5C"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
        <path
          d={mood === 'thinking' ? 'M67 46 Q73 44 79 47' : 'M67 45 Q73 43 79 45'}
          fill="none"
          stroke="#1A3A5C"
          strokeWidth="2.5"
          strokeLinecap="round"
        />

        {/* Eyes with natural blink */}
        <motion.g
          animate={{ scaleY: [1, 1, 0.12, 1, 1] }}
          transition={{ repeat: Infinity, duration: 4.2, times: [0, 0.92, 0.95, 0.98, 1] }}
          style={{ originY: '55px' }}
        >
          <circle cx={47 + eyeShiftX} cy="55" r="4.2" fill="#1A3A5C" />
          <circle cx={73 + eyeShiftX} cy="55" r="4.2" fill="#1A3A5C" />
          <circle cx={45.5 + eyeShiftX} cy="53.5" r="1.4" fill="#FFFFFF" />
          <circle cx={71.5 + eyeShiftX} cy="53.5" r="1.4" fill="#FFFFFF" />
        </motion.g>

        {/* Optional Glasses (Finn) */}
        {look.glasses && (
          <g fill="none" stroke="#1A3A5C" strokeWidth="2.2">
            <rect x="37" y="47" width="19" height="15" rx="5" />
            <rect x="64" y="47" width="19" height="15" rx="5" />
            <line x1="56" y1="54" x2="64" y2="54" />
          </g>
        )}

        {/* Animated Lip-Sync Mouth */}
        {isTalking ? (
          <motion.ellipse
            cx="60"
            cy="72"
            rx="7"
            fill="#9F1239"
            stroke="#1A3A5C"
            strokeWidth="2.2"
            animate={{ ry: [2.2, 6.2, 3.2, 5.8, 2.2] }}
            transition={{ repeat: Infinity, duration: 0.42, ease: 'easeInOut' }}
          />
        ) : mood === 'happy' ? (
          <path
            d="M50 70 Q60 80 70 70"
            fill="none"
            stroke="#1A3A5C"
            strokeWidth="2.8"
            strokeLinecap="round"
          />
        ) : mood === 'question' ? (
          <circle cx="60" cy="73" r="3.6" fill="#9F1239" stroke="#1A3A5C" strokeWidth="2.2" />
        ) : (
          <path
            d="M52 72 Q60 76 68 72"
            fill="none"
            stroke="#1A3A5C"
            strokeWidth="2.6"
            strokeLinecap="round"
          />
        )}
      </svg>

      {/* Character Nameplate */}
      <span
        className={`-mt-1 px-2.5 py-0.5 rounded-full text-[11px] font-extrabold border-2 transition-colors ${
          isActive
            ? 'bg-[#FBBF24] text-[#1A3A5C] border-[#1A3A5C] shadow-xs'
            : 'bg-white/90 text-[#1A3A5C]/80 border-[#1A3A5C]/30'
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
  showViSub: boolean;
  deckTitle: string;
}

export function DictationCartoonStage({
  items,
  currentIndex,
  isSpeaking,
  showViSub,
  deckTitle,
}: DictationCartoonStageProps) {
  const safeIndex = Math.min(Math.max(0, currentIndex), Math.max(0, items.length - 1));
  const currentItem = items[safeIndex];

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

  const sceneInfo = detectScene(`${currentItem.en} ${currentItem.vi || ''} ${deckTitle}`);
  const mood = detectMood(currentItem.en);

  // Align comic speech bubble tail toward the active character position
  const tailAlignment =
    cast.length <= 1
      ? 'left-1/2 -translate-x-1/2'
      : activeIdx === 0
      ? 'left-[20%]'
      : activeIdx === cast.length - 1
      ? 'right-[20%]'
      : 'left-1/2 -translate-x-1/2';

  return (
    <div className="relative w-full h-full min-h-[320px] sm:min-h-[340px] flex flex-col justify-between overflow-hidden select-none pt-14 sm:pt-15 pb-3 sm:pb-4">
      <SceneBackdrop scene={sceneInfo.scene} propText={sceneInfo.propText} />

      {/* Top scene cue label */}
      <div className="relative z-20 flex items-center justify-between px-4 sm:px-6 pointer-events-none">
        {sceneInfo.badge ? (
          <span className="px-2.5 py-0.5 rounded-full bg-white/85 border border-[#1A3A5C]/25 text-[11px] font-bold text-[#1A3A5C]">
            {sceneInfo.badge}
          </span>
        ) : (
          <span />
        )}
        {typeof currentItem.startSec === 'number' &&
          typeof currentItem.endSec === 'number' &&
          currentItem.endSec > currentItem.startSec && (
            <span className="px-2 py-0.5 rounded-md bg-[#1A3A5C]/80 text-sky-100 font-mono text-[11px] tabular-nums">
              {formatSecLabel(currentItem.startSec)} – {formatSecLabel(currentItem.endSec)}
            </span>
          )}
      </div>

      {/* Main cartoon vertical layout: speech bubble + characters */}
      <div className="relative z-20 flex-1 flex flex-col justify-end px-3 sm:px-8 pt-6">
        {/* Animated Comic Speech Bubble */}
        <AnimatePresence mode="wait">
          <motion.div
            key={currentItem.id}
            initial={{ opacity: 0, y: 10, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.97 }}
            transition={{ duration: 0.24, ease: 'easeOut' }}
            className="relative mx-auto w-full max-w-xl mb-3 sm:mb-4"
          >
            <div className="rounded-2xl bg-[#FFFDF7] border-2 border-[#1A3A5C] shadow-[0_4px_0_#1A3A5C] px-4 py-3 sm:px-5 sm:py-3.5 text-center">
              <div className="flex items-center justify-center gap-2 mb-1">
                <span className="text-[11px] font-extrabold uppercase tracking-wide text-[#1769AA]">
                  {activeSpeakerName}
                </span>
                {isSpeaking && (
                  <span className="inline-flex items-end gap-0.5 h-3" aria-hidden="true">
                    <motion.span
                      animate={{ height: ['4px', '11px', '5px'] }}
                      transition={{ repeat: Infinity, duration: 0.45 }}
                      className="w-1 rounded-full bg-[#F59E0B]"
                    />
                    <motion.span
                      animate={{ height: ['9px', '4px', '12px'] }}
                      transition={{ repeat: Infinity, duration: 0.4 }}
                      className="w-1 rounded-full bg-[#1769AA]"
                    />
                    <motion.span
                      animate={{ height: ['5px', '10px', '4px'] }}
                      transition={{ repeat: Infinity, duration: 0.5 }}
                      className="w-1 rounded-full bg-[#F59E0B]"
                    />
                  </span>
                )}
              </div>

              <p className="text-sm sm:text-lg font-extrabold text-[#1A3A5C] leading-snug [text-wrap:balance]">
                {currentItem.en}
              </p>

              {showViSub && currentItem.vi && (
                <p className="mt-1.5 text-xs sm:text-sm font-semibold text-[#B45309] leading-snug [text-wrap:balance]">
                  {currentItem.vi}
                </p>
              )}
            </div>

            {/* Speech bubble pointer triangle */}
            <div
              aria-hidden="true"
              className={`absolute -bottom-2.5 ${tailAlignment} w-4 h-4 rotate-45 bg-[#FFFDF7] border-r-2 border-b-2 border-[#1A3A5C]`}
            />
          </motion.div>
        </AnimatePresence>

        {/* Character Cast Row */}
        <div className="flex items-end justify-center gap-3 sm:gap-10">
          {cast.map((char, idx) => {
            const isActive = idx === activeIdx;
            const facing: 'left' | 'right' | 'center' =
              idx < activeIdx ? 'right' : idx > activeIdx ? 'left' : 'center';
            return (
              <CartoonCharacter
                key={char.name}
                look={char}
                isActive={isActive}
                isTalking={isActive && isSpeaking}
                mood={isActive ? mood : 'neutral'}
                facing={facing}
              />
            );
          })}
        </div>
      </div>
    </div>
  );
}
