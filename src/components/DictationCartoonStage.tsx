import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence, MotionConfig, useAnimationFrame } from 'motion/react';
import { ArrowRight, CheckCircle2, EyeOff, Headphones, Volume2 } from 'lucide-react';
import { type AccentCode, type VocabItem } from '../data/flyersDecks';
import { type ClozeDifficulty, formatSecLabel } from '../utils/passageParser';
import {
  type CharacterLook,
  type GestureKind,
  type MoodKind,
  type PropKind,
  type VisemeKind,
  getActorLook,
} from '../data/castActors';
import { type OutfitTheme, type SceneId, directSceneLine } from '../data/sceneDirector';
import { ClickableSentence } from './VideoStudyControls';
import { type CartoonClozeMode, CartoonClozeSentence } from './CartoonClozeSentence';
import { SceneForegroundFoliage, SceneLivingWorld } from './SceneLivingWorld';
import {
  SceneWeatherLayer,
  WEATHER_BADGES,
  type WeatherMode,
  isSceneIndoor,
  resolveWeather,
} from './SceneWeatherLayer';
import {
  SceneTimeOfDayLayer,
  TIME_OF_DAY_BADGES,
  type TimeOfDayMode,
  resolveTimeOfDay,
} from './SceneTimeOfDayLayer';

// Warm espresso ink matching the watercolor lineart in the painted 2D backdrops
const INK = '#36241B';
const INK_SOFT = '#4F3629';

interface SceneLighting {
  lightFrom: 'left' | 'right' | 'top';
  rimColor: string;
  sunrayGradient: string;
  floorShadowColor: string;
  ambientWash: string;
}

const SCENE_LIGHTING: Record<SceneId, SceneLighting> = {
  school: {
    lightFrom: 'left',
    rimColor: '#FFF5D6',
    sunrayGradient:
      'linear-gradient(118deg, rgba(255,244,206,0.30) 0%, rgba(255,244,206,0.08) 38%, rgba(44,31,23,0.12) 100%)',
    floorShadowColor: '#2B1B11',
    ambientWash: 'from-[#2A1B12]/58 via-transparent to-[#1F2430]/36',
  },
  library: {
    lightFrom: 'left',
    rimColor: '#FFF2CF',
    sunrayGradient:
      'linear-gradient(118deg, rgba(255,238,195,0.24) 0%, rgba(255,238,195,0.05) 40%, rgba(30,28,36,0.18) 100%)',
    floorShadowColor: '#241812',
    ambientWash: 'from-[#221814]/60 via-transparent to-[#1C2232]/40',
  },
  hobbies: {
    lightFrom: 'right',
    rimColor: '#FFE8BF',
    sunrayGradient:
      'linear-gradient(242deg, rgba(255,228,175,0.30) 0%, rgba(255,228,175,0.08) 40%, rgba(46,27,19,0.14) 100%)',
    floorShadowColor: '#2E1B11',
    ambientWash: 'from-[#2C1A12]/56 via-transparent to-[#2A1D1B]/34',
  },
  cafe: {
    lightFrom: 'right',
    rimColor: '#FFE1B0',
    sunrayGradient:
      'linear-gradient(240deg, rgba(255,214,155,0.28) 0%, rgba(255,214,155,0.08) 42%, rgba(45,25,16,0.18) 100%)',
    floorShadowColor: '#2B190F',
    ambientWash: 'from-[#2F1B10]/60 via-transparent to-[#2B1D14]/38',
  },
  home: {
    lightFrom: 'right',
    rimColor: '#FFE6C4',
    sunrayGradient:
      'linear-gradient(240deg, rgba(255,224,180,0.26) 0%, rgba(255,224,180,0.06) 44%, rgba(40,26,24,0.14) 100%)',
    floorShadowColor: '#2C1B14',
    ambientWash: 'from-[#2E1B14]/54 via-transparent to-[#251A22]/32',
  },
  outdoors: {
    lightFrom: 'left',
    rimColor: '#FFF6CE',
    sunrayGradient:
      'linear-gradient(112deg, rgba(255,248,205,0.32) 0%, rgba(255,248,205,0.07) 42%, rgba(35,44,32,0.10) 100%)',
    floorShadowColor: '#282518',
    ambientWash: 'from-[#232618]/44 via-transparent to-[#1B2B3A]/24',
  },
  sports: {
    lightFrom: 'left',
    rimColor: '#FFF8D6',
    sunrayGradient:
      'linear-gradient(110deg, rgba(255,250,210,0.28) 0%, rgba(186,230,253,0.08) 46%, rgba(20,40,38,0.10) 100%)',
    floorShadowColor: '#20291B',
    ambientWash: 'from-[#1C2719]/40 via-transparent to-[#163042]/22',
  },
  classroom: {
    lightFrom: 'left',
    rimColor: '#FFF5D2',
    sunrayGradient:
      'linear-gradient(116deg, rgba(255,244,200,0.30) 0%, rgba(255,244,200,0.07) 40%, rgba(36,38,32,0.12) 100%)',
    floorShadowColor: '#2A1D13',
    ambientWash: 'from-[#281E15]/50 via-transparent to-[#1E2B26]/30',
  },
  bedroom: {
    lightFrom: 'right',
    rimColor: '#FFE5BD',
    sunrayGradient:
      'linear-gradient(240deg, rgba(255,222,170,0.26) 0%, rgba(255,222,170,0.06) 44%, rgba(34,26,38,0.16) 100%)',
    floorShadowColor: '#2A1B14',
    ambientWash: 'from-[#2B1D16]/54 via-transparent to-[#201E30]/34',
  },
  beach: {
    lightFrom: 'top',
    rimColor: '#FFF8D8',
    sunrayGradient:
      'linear-gradient(145deg, rgba(255,248,210,0.26) 0%, rgba(186,230,253,0.10) 48%, rgba(45,38,24,0.08) 100%)',
    floorShadowColor: '#3B2F1D',
    ambientWash: 'from-[#3A2B18]/36 via-transparent to-[#15364C]/18',
  },
  market: {
    lightFrom: 'left',
    rimColor: '#FFEED2',
    sunrayGradient:
      'linear-gradient(122deg, rgba(255,238,195,0.28) 0%, rgba(255,220,165,0.08) 44%, rgba(42,30,24,0.14) 100%)',
    floorShadowColor: '#2C2118',
    ambientWash: 'from-[#2A2018]/44 via-transparent to-[#242D2E]/24',
  },
  school_gate: {
    lightFrom: 'left',
    rimColor: '#FFF6D4',
    sunrayGradient:
      'linear-gradient(114deg, rgba(255,246,204,0.28) 0%, rgba(255,246,204,0.08) 44%, rgba(36,40,34,0.10) 100%)',
    floorShadowColor: '#2B241A',
    ambientWash: 'from-[#262318]/40 via-transparent to-[#1B2C3E]/20',
  },
  campus: {
    lightFrom: 'left',
    rimColor: '#FFF7D8',
    sunrayGradient:
      'linear-gradient(112deg, rgba(255,248,210,0.28) 0%, rgba(255,232,190,0.08) 46%, rgba(32,42,34,0.10) 100%)',
    floorShadowColor: '#2B231A',
    ambientWash: 'from-[#242218]/38 via-transparent to-[#1A2E42]/18',
  },
  auditorium: {
    lightFrom: 'left',
    rimColor: '#FFF0C6',
    sunrayGradient:
      'linear-gradient(116deg, rgba(255,236,184,0.34) 0%, rgba(255,236,184,0.08) 42%, rgba(24,36,42,0.18) 100%)',
    floorShadowColor: '#2A1B10',
    ambientWash: 'from-[#18292E]/54 via-transparent to-[#2A1D12]/36',
  },
  staffroom: {
    lightFrom: 'left',
    rimColor: '#FFF3D2',
    sunrayGradient:
      'linear-gradient(118deg, rgba(255,242,202,0.28) 0%, rgba(255,242,202,0.07) 40%, rgba(38,28,22,0.14) 100%)',
    floorShadowColor: '#2A1B11',
    ambientWash: 'from-[#2A1B12]/54 via-transparent to-[#21242D]/34',
  },
  canteen: {
    lightFrom: 'left',
    rimColor: '#FFF4CE',
    sunrayGradient:
      'linear-gradient(114deg, rgba(255,242,198,0.28) 0%, rgba(255,242,198,0.08) 42%, rgba(44,30,20,0.12) 100%)',
    floorShadowColor: '#2E2014',
    ambientWash: 'from-[#2C2016]/44 via-transparent to-[#222930]/26',
  },
  science_lab: {
    lightFrom: 'left',
    rimColor: '#F5FBDF',
    sunrayGradient:
      'linear-gradient(116deg, rgba(255,248,208,0.28) 0%, rgba(190,238,222,0.08) 44%, rgba(26,38,34,0.14) 100%)',
    floorShadowColor: '#24231A',
    ambientWash: 'from-[#202721]/48 via-transparent to-[#1B2C29]/30',
  },
  rooftop: {
    lightFrom: 'right',
    rimColor: '#FFE4C2',
    sunrayGradient:
      'linear-gradient(238deg, rgba(255,214,164,0.32) 0%, rgba(248,186,158,0.10) 46%, rgba(42,32,48,0.14) 100%)',
    floorShadowColor: '#36221C',
    ambientWash: 'from-[#30201C]/42 via-transparent to-[#222038]/24',
  },
};

interface FloorSpot {
  /** Horizontal center (%) inside the 1376x768 background image */
  x: number;
  /** Vertical ground contact Y (%) from top of the 1376x768 image where shoe soles rest */
  footY: number;
  /** Character SVG height (% of 768px stage height) matched to doors/tables/paths */
  heightPct: number;
}

/**
 * Pixel-calibrated walkable floor spots measured directly from each 1376x768 painted backdrop:
 * - school/library: sunlit wooden hallway planks (x=44..82%, clear of fern, plant pot, lockers & right wall)
 * - hobbies/cafe/home: open wood planks & patterned rug cleanly IN FRONT of chess table, easel & drum kit
 * - outdoors/sports: sun-dappled brick park path on the left (clear of center flower bush x=36..58% & road cars)
 */
const SCENE_BLOCKING: Record<SceneId, Record<number, FloorSpot[]>> = {
  school: {
    1: [{ x: 63, footY: 91, heightPct: 45 }],
    2: [
      { x: 54, footY: 90, heightPct: 43 },
      { x: 72, footY: 92, heightPct: 46 },
    ],
    3: [
      { x: 48, footY: 89.5, heightPct: 42 },
      { x: 63, footY: 88, heightPct: 40 },
      { x: 77, footY: 92.5, heightPct: 46 },
    ],
    4: [
      { x: 46, footY: 89.5, heightPct: 41 },
      { x: 58, footY: 87.5, heightPct: 39 },
      { x: 70, footY: 89.5, heightPct: 41 },
      { x: 82, footY: 93, heightPct: 45 },
    ],
  },
  school_gate: {
    1: [{ x: 50, footY: 92, heightPct: 45 }],
    2: [
      { x: 39, footY: 92, heightPct: 44 },
      { x: 61, footY: 92.5, heightPct: 45 },
    ],
    3: [
      { x: 33, footY: 91.5, heightPct: 43 },
      { x: 50, footY: 90, heightPct: 41 },
      { x: 67, footY: 92.5, heightPct: 44 },
    ],
    4: [
      { x: 29, footY: 92, heightPct: 42 },
      { x: 43, footY: 90, heightPct: 40 },
      { x: 57, footY: 90.5, heightPct: 41 },
      { x: 71, footY: 92.5, heightPct: 43 },
    ],
  },
  campus: {
    1: [{ x: 50, footY: 92, heightPct: 45 }],
    2: [
      { x: 39, footY: 92, heightPct: 44 },
      { x: 61, footY: 92.5, heightPct: 45 },
    ],
    3: [
      { x: 32, footY: 91.5, heightPct: 43 },
      { x: 50, footY: 90, heightPct: 41 },
      { x: 68, footY: 92.5, heightPct: 44 },
    ],
    4: [
      { x: 28, footY: 92, heightPct: 42 },
      { x: 42, footY: 90, heightPct: 40 },
      { x: 58, footY: 90.5, heightPct: 41 },
      { x: 72, footY: 92.5, heightPct: 43 },
    ],
  },
  auditorium: {
    1: [{ x: 52, footY: 91, heightPct: 46 }],
    2: [
      { x: 40, footY: 90.5, heightPct: 44 },
      { x: 65, footY: 91.5, heightPct: 45 },
    ],
    3: [
      { x: 35, footY: 91, heightPct: 43 },
      { x: 53, footY: 89, heightPct: 41 },
      { x: 71, footY: 91.5, heightPct: 44 },
    ],
    4: [
      { x: 31, footY: 91.5, heightPct: 42 },
      { x: 46, footY: 89, heightPct: 40 },
      { x: 60, footY: 89.5, heightPct: 41 },
      { x: 74, footY: 92, heightPct: 43 },
    ],
  },
  staffroom: {
    1: [{ x: 60, footY: 91, heightPct: 45 }],
    2: [
      { x: 51, footY: 90, heightPct: 43 },
      { x: 70, footY: 92, heightPct: 45 },
    ],
    3: [
      { x: 46, footY: 89.5, heightPct: 42 },
      { x: 61, footY: 88, heightPct: 40 },
      { x: 75, footY: 92.5, heightPct: 45 },
    ],
    4: [
      { x: 43, footY: 90, heightPct: 41 },
      { x: 55, footY: 87.5, heightPct: 39 },
      { x: 68, footY: 89.5, heightPct: 41 },
      { x: 80, footY: 93, heightPct: 44 },
    ],
  },
  canteen: {
    1: [{ x: 50, footY: 92.5, heightPct: 46 }],
    2: [
      { x: 39, footY: 92, heightPct: 44 },
      { x: 62, footY: 92.5, heightPct: 45 },
    ],
    3: [
      { x: 34, footY: 91.5, heightPct: 43 },
      { x: 50, footY: 93.5, heightPct: 46 },
      { x: 66, footY: 92, heightPct: 44 },
    ],
    4: [
      { x: 32, footY: 91, heightPct: 42 },
      { x: 44, footY: 93.5, heightPct: 45 },
      { x: 57, footY: 93.5, heightPct: 45 },
      { x: 69, footY: 91.5, heightPct: 43 },
    ],
  },
  science_lab: {
    1: [{ x: 55, footY: 92.5, heightPct: 46 }],
    2: [
      { x: 45, footY: 92, heightPct: 44 },
      { x: 67, footY: 92.5, heightPct: 45 },
    ],
    3: [
      { x: 39, footY: 91.5, heightPct: 43 },
      { x: 55, footY: 90, heightPct: 41 },
      { x: 71, footY: 92.5, heightPct: 45 },
    ],
    4: [
      { x: 36, footY: 91.5, heightPct: 42 },
      { x: 49, footY: 89.5, heightPct: 40 },
      { x: 62, footY: 90, heightPct: 41 },
      { x: 75, footY: 92.5, heightPct: 44 },
    ],
  },
  rooftop: {
    1: [{ x: 54, footY: 92, heightPct: 46 }],
    2: [
      { x: 43, footY: 91.5, heightPct: 44 },
      { x: 66, footY: 92.5, heightPct: 45 },
    ],
    3: [
      { x: 36, footY: 91, heightPct: 43 },
      { x: 54, footY: 93, heightPct: 46 },
      { x: 72, footY: 91.5, heightPct: 44 },
    ],
    4: [
      { x: 33, footY: 90.5, heightPct: 42 },
      { x: 47, footY: 93, heightPct: 45 },
      { x: 61, footY: 93, heightPct: 45 },
      { x: 75, footY: 91, heightPct: 43 },
    ],
  },
  library: {
    1: [{ x: 63, footY: 91, heightPct: 45 }],
    2: [
      { x: 54, footY: 90, heightPct: 43 },
      { x: 72, footY: 92, heightPct: 46 },
    ],
    3: [
      { x: 48, footY: 89.5, heightPct: 42 },
      { x: 63, footY: 88, heightPct: 40 },
      { x: 77, footY: 92.5, heightPct: 46 },
    ],
    4: [
      { x: 46, footY: 89.5, heightPct: 41 },
      { x: 58, footY: 87.5, heightPct: 39 },
      { x: 70, footY: 89.5, heightPct: 41 },
      { x: 82, footY: 93, heightPct: 45 },
    ],
  },
  hobbies: {
    1: [{ x: 51, footY: 93, heightPct: 47 }],
    2: [
      { x: 37, footY: 92, heightPct: 45 },
      { x: 65, footY: 93, heightPct: 46 },
    ],
    3: [
      { x: 34, footY: 91.5, heightPct: 44 },
      { x: 52, footY: 94.5, heightPct: 48 },
      { x: 69, footY: 92, heightPct: 45 },
    ],
    4: [
      { x: 32, footY: 90.5, heightPct: 42 },
      { x: 45, footY: 94, heightPct: 46 },
      { x: 59, footY: 94, heightPct: 46 },
      { x: 72, footY: 91.5, heightPct: 43 },
    ],
  },
  cafe: {
    1: [{ x: 51, footY: 93, heightPct: 47 }],
    2: [
      { x: 37, footY: 92, heightPct: 45 },
      { x: 65, footY: 93, heightPct: 46 },
    ],
    3: [
      { x: 34, footY: 91.5, heightPct: 44 },
      { x: 52, footY: 94.5, heightPct: 48 },
      { x: 69, footY: 92, heightPct: 45 },
    ],
    4: [
      { x: 32, footY: 90.5, heightPct: 42 },
      { x: 45, footY: 94, heightPct: 46 },
      { x: 59, footY: 94, heightPct: 46 },
      { x: 72, footY: 91.5, heightPct: 43 },
    ],
  },
  home: {
    1: [{ x: 51, footY: 93, heightPct: 47 }],
    2: [
      { x: 37, footY: 92, heightPct: 45 },
      { x: 65, footY: 93, heightPct: 46 },
    ],
    3: [
      { x: 34, footY: 91.5, heightPct: 44 },
      { x: 52, footY: 94.5, heightPct: 48 },
      { x: 69, footY: 92, heightPct: 45 },
    ],
    4: [
      { x: 32, footY: 90.5, heightPct: 42 },
      { x: 45, footY: 94, heightPct: 46 },
      { x: 59, footY: 94, heightPct: 46 },
      { x: 72, footY: 91.5, heightPct: 43 },
    ],
  },
  outdoors: {
    1: [{ x: 24, footY: 92, heightPct: 43 }],
    2: [
      { x: 18, footY: 93.5, heightPct: 44 },
      { x: 28.5, footY: 88.5, heightPct: 39 },
    ],
    3: [
      { x: 15.5, footY: 94.5, heightPct: 44 },
      { x: 23.5, footY: 90, heightPct: 40 },
      { x: 30, footY: 85.5, heightPct: 35 },
    ],
    4: [
      { x: 14.5, footY: 94.5, heightPct: 44 },
      { x: 22.5, footY: 90.5, heightPct: 40 },
      { x: 29.5, footY: 85.5, heightPct: 35 },
      { x: 65, footY: 94, heightPct: 43 },
    ],
  },
  sports: {
    1: [{ x: 46, footY: 90, heightPct: 45 }],
    2: [
      { x: 35, footY: 90.5, heightPct: 44 },
      { x: 58, footY: 91.5, heightPct: 45 },
    ],
    3: [
      { x: 28, footY: 90, heightPct: 42 },
      { x: 47, footY: 88.5, heightPct: 41 },
      { x: 66, footY: 91.5, heightPct: 44 },
    ],
    4: [
      { x: 24, footY: 89.5, heightPct: 41 },
      { x: 40, footY: 88, heightPct: 39 },
      { x: 56, footY: 89, heightPct: 41 },
      { x: 72, footY: 92, heightPct: 43 },
    ],
  },
  classroom: {
    1: [{ x: 50, footY: 92, heightPct: 46 }],
    2: [
      { x: 38, footY: 91.5, heightPct: 45 },
      { x: 62, footY: 92.5, heightPct: 46 },
    ],
    3: [
      { x: 32, footY: 90.5, heightPct: 43 },
      { x: 49, footY: 88.5, heightPct: 41 },
      { x: 66, footY: 92.5, heightPct: 45 },
    ],
    4: [
      { x: 26, footY: 90, heightPct: 42 },
      { x: 41, footY: 88, heightPct: 40 },
      { x: 56, footY: 89.5, heightPct: 42 },
      { x: 71, footY: 92.5, heightPct: 44 },
    ],
  },
  bedroom: {
    1: [{ x: 50, footY: 93, heightPct: 46 }],
    2: [
      { x: 37, footY: 92.5, heightPct: 45 },
      { x: 62, footY: 93.5, heightPct: 46 },
    ],
    3: [
      { x: 30, footY: 92, heightPct: 43 },
      { x: 48, footY: 90.5, heightPct: 42 },
      { x: 66, footY: 93.5, heightPct: 45 },
    ],
    4: [
      { x: 25, footY: 91, heightPct: 41 },
      { x: 41, footY: 89.5, heightPct: 40 },
      { x: 57, footY: 91, heightPct: 42 },
      { x: 72, footY: 93.5, heightPct: 44 },
    ],
  },
  beach: {
    1: [{ x: 48, footY: 91, heightPct: 45 }],
    2: [
      { x: 36, footY: 91.5, heightPct: 45 },
      { x: 61, footY: 92, heightPct: 46 },
    ],
    3: [
      { x: 29, footY: 91, heightPct: 43 },
      { x: 48, footY: 89, heightPct: 41 },
      { x: 67, footY: 92, heightPct: 45 },
    ],
    4: [
      { x: 24, footY: 90.5, heightPct: 42 },
      { x: 40, footY: 88.5, heightPct: 40 },
      { x: 56, footY: 90, heightPct: 42 },
      { x: 72, footY: 92.5, heightPct: 44 },
    ],
  },
  market: {
    1: [{ x: 52, footY: 91.5, heightPct: 46 }],
    2: [
      { x: 39, footY: 91.5, heightPct: 45 },
      { x: 63, footY: 92, heightPct: 46 },
    ],
    3: [
      { x: 32, footY: 90.5, heightPct: 43 },
      { x: 51, footY: 89, heightPct: 41 },
      { x: 69, footY: 92, heightPct: 45 },
    ],
    4: [
      { x: 26, footY: 90, heightPct: 42 },
      { x: 42, footY: 88.5, heightPct: 40 },
      { x: 58, footY: 89.5, heightPct: 42 },
      { x: 74, footY: 92.5, heightPct: 44 },
    ],
  },
};

function getFloorSpot(scene: SceneId, castCount: number, slotIndex: number): FloorSpot {
  const table = SCENE_BLOCKING[scene] ?? SCENE_BLOCKING.school;
  const clampedCount = Math.min(4, Math.max(1, castCount));
  const spots = table[clampedCount] ?? table[2];
  return spots[Math.min(slotIndex, spots.length - 1)];
}

function HandPropGraphic({ prop }: { prop: PropKind }) {
  if (prop === 'art') {
    return (
      <g transform="translate(-10, -14)">
        <ellipse cx="14" cy="14" rx="13" ry="9.5" fill="#FDE6B8" stroke={INK} strokeWidth="2" />
        <ellipse cx="11" cy="11" rx="9" ry="5" fill="#FFF7DF" opacity="0.5" />
        <circle cx="7.5" cy="10" r="2.6" fill="#E0524D" />
        <circle cx="16.5" cy="9" r="2.6" fill="#3B82C4" />
        <circle cx="18.5" cy="17" r="2.6" fill="#2CA17A" />
        <path d="M-2 22 L9.5 -4.5" stroke="#85512C" strokeWidth="3.2" strokeLinecap="round" />
        <path d="M9.5 -4.5 L12 -9" stroke="#D95782" strokeWidth="4.2" strokeLinecap="round" />
      </g>
    );
  }
  if (prop === 'music') {
    return (
      <g transform="translate(-6, -18)">
        <path d="M2 27 L17 -4" stroke="#9D622F" strokeWidth="3.2" strokeLinecap="round" />
        <circle cx="18" cy="-5" r="3.6" fill="#FDE68A" stroke={INK} strokeWidth="1.7" />
        <text x="-9" y="-5" fontSize="14" fill="#F59E0B" stroke={INK} strokeWidth="0.4" fontWeight="bold">
          ♪
        </text>
      </g>
    );
  }
  if (prop === 'chess') {
    return (
      <g transform="translate(-4, -18)">
        <rect x="2" y="18" width="18" height="5" rx="2" fill="#4B382D" stroke={INK} strokeWidth="1.5" />
        <path d="M5 18 L8 4 L15 2 L17 9 L13 11 L17 18 Z" fill="#FFFBF0" stroke={INK} strokeWidth="1.9" strokeLinejoin="round" />
      </g>
    );
  }
  if (prop === 'phone') {
    return (
      <g transform="translate(-3, -17)">
        <rect x="0" y="0" width="16" height="26" rx="4" fill="#2E2A2B" stroke="#F8FAFC" strokeWidth="1.2" />
        <rect x="2.2" y="3.2" width="11.6" height="17" rx="1.6" fill="#7DD3FC" />
        <line x1="4" y1="6" x2="10" y2="12" stroke="#E0F2FE" strokeWidth="1.4" opacity="0.7" strokeLinecap="round" />
      </g>
    );
  }
  if (prop === 'email') {
    return (
      <g transform="translate(-7, -11)">
        <rect x="0" y="2" width="24" height="16" rx="3" fill="#FFFDF7" stroke={INK} strokeWidth="1.9" />
        <path d="M1.5 3.5 L12 12 L22.5 3.5" fill="none" stroke="#2563A6" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
      </g>
    );
  }
  if (prop === 'sports') {
    return (
      <g transform="translate(-5, -12)">
        <circle cx="11" cy="11" r="9.5" fill="#FFFDF7" stroke={INK} strokeWidth="1.9" />
        <path d="M4 6 Q11 11 18 6 M4 16 Q11 11 18 16" fill="none" stroke="#2563A6" strokeWidth="1.7" />
        <ellipse cx="8" cy="7" rx="3" ry="1.8" fill="#FFFFFF" opacity="0.7" />
      </g>
    );
  }
  if (prop === 'book') {
    return (
      <g transform="translate(-8, -14)">
        <rect x="0" y="2" width="22" height="19" rx="2.5" fill="#22689B" stroke={INK} strokeWidth="1.9" />
        <rect x="3" y="4" width="16" height="15" rx="1" fill="#FFFBF0" />
        <line x1="11" y1="4" x2="11" y2="19" stroke="#C4B5A0" strokeWidth="1.5" />
        <line x1="5" y1="8.5" x2="9" y2="8.5" stroke="#5A95BD" strokeWidth="1.4" strokeLinecap="round" />
        <line x1="13" y1="8.5" x2="17" y2="8.5" stroke="#5A95BD" strokeWidth="1.4" strokeLinecap="round" />
        <line x1="5" y1="12" x2="9" y2="12" stroke="#C4B5A0" strokeWidth="1.2" strokeLinecap="round" />
      </g>
    );
  }
  if (prop === 'cup') {
    return (
      <g transform="translate(-5, -14)">
        <path d="M2 7 H16 V19 A4 4 0 0 1 12 23 H6 A4 4 0 0 1 2 19 Z" fill="#FFF6DC" stroke={INK} strokeWidth="1.9" />
        <path d="M16 10 H19 A3 3 0 0 1 19 16 H16" fill="none" stroke={INK} strokeWidth="1.9" />
        <rect x="2.8" y="11.5" width="12.4" height="4.8" fill="#B5723E" opacity="0.82" />
        <path d="M6 4 Q4.8 1.2 7 -1 M11 4 Q9.8 1.2 12 -1" fill="none" stroke="#FFF4CC" strokeWidth="1.6" strokeLinecap="round" opacity="0.85" />
      </g>
    );
  }
  return null;
}

type HandPose = 'relaxed' | 'open' | 'point' | 'thumbsUp' | 'fist';

/** Natural storybook 2D hand with slender wrist, soft palm, tucked thumb & tapered fingers. */
function IllustratedHand({
  x,
  y,
  fill,
  shade,
  side,
  pose = 'relaxed',
  scale = 1,
  hasWristband = false,
}: {
  x: number;
  y: number;
  fill: string;
  shade: string;
  side: 'left' | 'right';
  pose?: HandPose;
  scale?: number;
  hasWristband?: boolean;
}) {
  // For a front-facing character showing palms: viewer's screen-right is the character's left hand,
  // so thumb sits at local +x on screen-right (rotates UP when raised to -90°, INWARD when waving overhead).
  const mirror = side === 'right' ? -1 : 1;
  return (
    <g transform={`translate(${x}, ${y}) scale(${mirror * scale}, ${scale})`}>
      {/* Slender skin wrist extending seamlessly from ribbed cuff */}
      <path d="M-2.3 -4.6 L2.3 -4.6 L2.6 1.5 L-2.6 1.5 Z" fill={fill} />
      <path
        d="M-2.3 -4.2 L-2.5 1.2 M2.3 -4.2 L2.5 1.2"
        fill="none"
        stroke={INK}
        strokeWidth="1.4"
        strokeLinecap="round"
      />
      {/* Subtle cuff cast shadow across wrist */}
      <path d="M-2.3 -2.7 Q0 -1.7 2.3 -2.7" fill="none" stroke={shade} strokeWidth="1.8" opacity="0.52" />

      {/* Tiny leather wrist cord (Daniel's signature detail) */}
      {hasWristband && (
        <g>
          <path d="M-2.6 -0.9 Q0 0.1 2.6 -0.9" fill="none" stroke="#4B2F21" strokeWidth="1.4" strokeLinecap="round" />
          <path d="M-2.6 0.4 Q0 1.4 2.6 0.4" fill="none" stroke="#754932" strokeWidth="1.05" strokeLinecap="round" />
        </g>
      )}

      {pose === 'open' ? (
        <g>
          {/* Natural open palm: sleek tapered thumb angled ~42° + graceful soft fingers */}
          <path
            d="M-2.5 0.9 C-3.9 1.6, -5.6 2.9, -6.2 4.6 C-6.6 5.6, -5.5 6.3, -4.6 5.6 C-3.9 5.0, -3.5 4.2, -3.1 4.6 C-3.2 7.2, -2.8 10.2, -1.7 10.5 C-0.8 10.8, -0.5 8.9, -0.4 7.0 C-0.1 9.4, 0.3 11.4, 1.3 11.5 C2.2 11.5, 2.2 9.1, 2.1 7.0 C2.5 9.1, 3.1 10.7, 4.0 10.5 C4.8 10.2, 4.5 7.9, 4.1 6.0 C4.6 7.5, 5.4 8.7, 6.0 8.2 C6.6 7.7, 5.9 5.1, 4.8 3.3 C3.9 1.9, 3.2 1.2, 2.5 0.9"
            fill={fill}
            stroke={INK}
            strokeWidth="1.4"
            strokeLinejoin="round"
            strokeLinecap="round"
          />
          <path
            d="M-1.5 4.3 Q0.8 5.0 2.7 4.0"
            fill="none"
            stroke={shade}
            strokeWidth="1.05"
            strokeLinecap="round"
            opacity="0.65"
          />
        </g>
      ) : pose === 'point' ? (
        <g>
          {/* Clean pointing hand: slim index finger + softly tucked fingers */}
          <path
            d="M-2.5 0.9 C-3.7 1.8, -4.3 3.4, -3.5 4.7 C-2.9 5.6, -1.8 5.3, -1.4 4.5 L-1.1 11.6 C-1.0 12.8, 0.5 12.9, 0.6 11.6 L0.8 6.5 C1.3 7.9, 2.2 8.5, 3.0 8.0 C3.8 7.5, 3.8 6.1, 3.7 4.9 C4.3 5.5, 5.0 5.6, 5.4 4.7 C5.8 3.5, 4.5 1.8, 2.5 0.9"
            fill={fill}
            stroke={INK}
            strokeWidth="1.4"
            strokeLinejoin="round"
            strokeLinecap="round"
          />
          <path
            d="M0.9 5.2 Q2.3 6.0 3.6 4.8"
            fill="none"
            stroke={shade}
            strokeWidth="1.0"
            strokeLinecap="round"
            opacity="0.6"
          />
        </g>
      ) : pose === 'thumbsUp' ? (
        <g>
          {/* Crisp thumbs-up: compact curled fingers + prominent upright thumb along +y */}
          <path
            d="M-2.8 1.0 C-3.9 2.0, -4.1 4.4, -3.5 5.8 C-3.0 6.8, -1.9 6.9, -1.3 6.3 L-1.0 11.4 C-0.9 12.6, 1.0 12.6, 1.1 11.3 L1.3 6.8 C2.1 7.2, 3.2 6.8, 3.7 5.8 C4.3 4.5, 4.0 2.0, 2.7 1.0"
            fill={fill}
            stroke={INK}
            strokeWidth="1.4"
            strokeLinejoin="round"
            strokeLinecap="round"
          />
          <path
            d="M1.2 2.9 L3.7 3.0 M1.2 4.7 L3.6 4.8"
            fill="none"
            stroke={shade}
            strokeWidth="1.05"
            strokeLinecap="round"
            opacity="0.72"
          />
        </g>
      ) : pose === 'fist' ? (
        <g>
          {/* Compact curled hand resting cleanly on hips/waist */}
          <path
            d="M-2.6 0.9 C-4.0 1.8, -4.2 4.6, -3.3 6.2 C-2.4 7.7, 2.1 7.9, 3.4 6.4 C4.4 5.1, 4.1 2.0, 2.6 0.9 Z"
            fill={fill}
            stroke={INK}
            strokeWidth="1.4"
            strokeLinejoin="round"
            strokeLinecap="round"
          />
          <path
            d="M-2.1 4.2 Q0.2 5.1 2.6 4.1 M-0.8 4.8 L-0.7 6.8 M1.1 4.7 L1.2 6.7"
            fill="none"
            stroke={shade}
            strokeWidth="0.95"
            strokeLinecap="round"
            opacity="0.65"
          />
        </g>
      ) : (
        <g>
          {/* Natural relaxed hand: fingers softly resting together, thumb gently tucked */}
          <path
            d="M-2.5 0.9 C-3.6 1.7, -4.3 3.4, -3.9 5.3 C-3.6 6.4, -2.5 6.4, -2.1 5.4 C-1.9 4.8, -1.8 4.4, -1.6 5.0 C-1.4 7.7, -0.5 10.2, 0.9 10.4 C2.4 10.6, 3.7 9.0, 4.2 6.8 C4.6 4.9, 4.1 2.2, 2.5 0.9"
            fill={fill}
            stroke={INK}
            strokeWidth="1.4"
            strokeLinejoin="round"
            strokeLinecap="round"
          />
          {/* Soft knuckle contour & delicate finger lines */}
          <path
            d="M-0.9 4.8 Q0.9 5.6 2.8 4.5"
            fill="none"
            stroke={shade}
            strokeWidth="1.05"
            strokeLinecap="round"
            opacity="0.6"
          />
          <path
            d="M0.3 6.3 L0.5 9.1 M1.9 6.0 L2.1 8.5 M3.2 5.4 L3.4 7.4"
            fill="none"
            stroke={INK}
            strokeWidth="0.85"
            strokeLinecap="round"
            opacity="0.34"
          />
        </g>
      )}
    </g>
  );
}

/** Local IK arm target pose: shoulder is (0,0), +x = outward away from body, +y = down. */
interface ArmCtrl {
  /** Target wrist X (outward positive). */
  wx: number;
  /** Target wrist Y (downward positive). */
  wy: number;
  /** Preferred elbow pole hint: 'downOut' chooses the most natural gravity-aware outward bend. */
  pole?: 'downOut' | 'out' | 'down' | 'upOut';
  /** Optional subtle extra wrist tilt (degrees) for expressive waving/flicking. */
  twist?: number;
  /** Secondary vertical clavicle/shoulder lift (negative = raised up). */
  lift?: number;
  /** Optional secondary hand follow-through swing (degrees) on lively gestures. */
  handLag?: number;
}

const ARM_L1 = 27.0; // Constant upper arm (humerus) length in SVG px
const ARM_L2 = 25.0; // Constant forearm (radius/ulna) length in SVG px
const SHOULDER_R = 5.85;
const ELBOW_R = 4.85;
const WRIST_R = 3.95;
const ARM_INK_W = 1.75;

interface ArmGeom {
  upperInkD: string;
  forearmInkD: string;
  upperFillD: string;
  forearmFillD: string;
  rimD: string;
  creaseD: string;
  creaseOpacity: number;
  ex: number;
  ey: number;
  wx: number;
  wy: number;
  lift: number;
  angleDeg: number;
  handLag: number;
  targetX: number;
  targetY: number;
}

function fmtN(n: number): string {
  return n.toFixed(1);
}

/** Converts a fixed-length polyline into a smooth quadratic SVG path (used by leg rigging). */
function toSmoothSvgPath(pts: Array<[number, number]>): string {
  if (pts.length < 2) return '';
  let d = `M${fmtN(pts[0][0])} ${fmtN(pts[0][1])}`;
  for (let i = 1; i < pts.length - 1; i++) {
    const mx = (pts[i][0] + pts[i + 1][0]) * 0.5;
    const my = (pts[i][1] + pts[i + 1][1]) * 0.5;
    d += ` Q${fmtN(pts[i][0])} ${fmtN(pts[i][1])} ${fmtN(mx)} ${fmtN(my)}`;
  }
  const last = pts[pts.length - 1];
  return `${d} L${fmtN(last[0])} ${fmtN(last[1])}`;
}

/** Builds a clean tapered trapezoid between two joint circles (zero self-intersection at any angle!). */
function makeTaperQuad(
  x1: number,
  y1: number,
  r1: number,
  x2: number,
  y2: number,
  r2: number
): string {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;
  const p1x = x1 + nx * r1;
  const p1y = y1 + ny * r1;
  const p2x = x2 + nx * r2;
  const p2y = y2 + ny * r2;
  const p3x = x2 - nx * r2;
  const p3y = y2 - ny * r2;
  const p4x = x1 - nx * r1;
  const p4y = y1 - ny * r1;
  return `M${fmtN(p1x)} ${fmtN(p1y)} L${fmtN(p2x)} ${fmtN(p2y)} L${fmtN(p3x)} ${fmtN(p3y)} L${fmtN(p4x)} ${fmtN(p4y)} Z`;
}

/**
 * Analytical 2-bone Inverse Kinematics solver (Law of Cosines) in arm-local coords
 * (+x = outward away from torso, +y = downward). Keeps L1 & L2 constant with zero snapping.
 */
function solveTwoBoneIK(
  rawWx: number,
  rawWy: number,
  L1 = ARM_L1,
  L2 = ARM_L2,
  pole: ArmCtrl['pole'] = 'downOut'
): { ex: number; ey: number; wx: number; wy: number } {
  const minR = Math.abs(L1 - L2) + 5.2;
  const maxR = L1 + L2 - 1.3; // Subtle natural micro-bend at rest, never hyper-extended
  const rawD = Math.hypot(rawWx, rawWy) || 0.001;
  const d = Math.max(minR, Math.min(maxR, rawD));
  const wx = (rawWx / rawD) * d;
  const wy = (rawWy / rawD) * d;

  const baseAngle = Math.atan2(wy, wx);
  const cosA = Math.max(-1, Math.min(1, (L1 * L1 + d * d - L2 * L2) / (2 * L1 * d)));
  const alpha = Math.acos(cosA);

  const e1x = Math.cos(baseAngle + alpha) * L1;
  const e1y = Math.sin(baseAngle + alpha) * L1;
  const e2x = Math.cos(baseAngle - alpha) * L1;
  const e2y = Math.sin(baseAngle - alpha) * L1;

  const score = (x: number, y: number) => {
    switch (pole) {
      case 'out':
        return x * 1.35 + y * 0.55;
      case 'down':
        return y * 1.65 + x * 0.25;
      case 'upOut':
        return x * 1.15 - y * 0.25;
      case 'downOut':
      default:
        return x * 0.72 + y * 1.32;
    }
  };

  return score(e1x, e1y) >= score(e2x, e2y)
    ? { ex: e1x, ey: e1y, wx, wy }
    : { ex: e2x, ey: e2y, wx, wy };
}

/**
 * Evaluates a mathematically self-intersection-free 2-pass capsule/trapezoid sleeve
 * (upper arm + elbow joint circle + forearm). Zero pinching or folded paper at ANY bend!
 */
function buildTaperedArmGeometry(side: 'left' | 'right', pose: ArmCtrl): ArmGeom {
  const dir = side === 'right' ? 1 : -1;
  const ik = solveTwoBoneIK(pose.wx, pose.wy, ARM_L1, ARM_L2, pose.pole ?? 'downOut');
  const lift = pose.lift ?? 0;

  const ex = ik.ex * dir;
  const ey = ik.ey;
  const wx = ik.wx * dir;
  const wy = ik.wy;

  const upperInkD = makeTaperQuad(0, 0, SHOULDER_R + ARM_INK_W, ex, ey, ELBOW_R + ARM_INK_W);
  const forearmInkD = makeTaperQuad(ex, ey, ELBOW_R + ARM_INK_W, wx, wy, WRIST_R + ARM_INK_W);
  const upperFillD = makeTaperQuad(0, 0, SHOULDER_R, ex, ey, ELBOW_R);
  const forearmFillD = makeTaperQuad(ex, ey, ELBOW_R, wx, wy, WRIST_R);

  // Subtle lit outer highlight along upper arm + forearm
  const uLen = Math.hypot(ex, ey) || 1;
  const uNx = (ey / uLen) * dir;
  const uNy = (-ex / uLen) * dir;
  const fDx = wx - ex;
  const fDy = wy - ey;
  const fLen = Math.hypot(fDx, fDy) || 1;
  const fNx = (fDy / fLen) * dir;
  const fNy = (-fDx / fLen) * dir;
  const rimD = `M${fmtN(uNx * (SHOULDER_R - 2.0))} ${fmtN(uNy * (SHOULDER_R - 2.0))} L${fmtN(
    ex + uNx * (ELBOW_R - 1.8)
  )} ${fmtN(ey + uNy * (ELBOW_R - 1.8))} L${fmtN(wx + fNx * (WRIST_R - 1.5))} ${fmtN(
    wy + fNy * (WRIST_R - 1.5)
  )}`;

  // Interior elbow bend fold crease — emerges only when elbow actually bends!
  const u1x = ex / uLen;
  const u1y = ey / uLen;
  const u2x = fDx / fLen;
  const u2y = fDy / fLen;
  const cosBend = Math.max(-1, Math.min(1, u1x * u2x + u1y * u2y));
  const bendNorm = Math.max(0, Math.min(1, (1 - cosBend) * 0.72));
  const bisRawX = u2x - u1x;
  const bisRawY = u2y - u1y;
  const bisLen = Math.hypot(bisRawX, bisRawY);
  const bx = bisLen > 0.01 ? bisRawX / bisLen : -dir;
  const by = bisLen > 0.01 ? bisRawY / bisLen : 0;
  const perpX = -by;
  const perpY = bx;
  const cMidX = ex + bx * (ELBOW_R * 0.56);
  const cMidY = ey + by * (ELBOW_R * 0.56);
  const creaseLen = 2.6 + bendNorm * 1.4;
  const creaseD = `M${fmtN(cMidX - perpX * creaseLen)} ${fmtN(cMidY - perpY * creaseLen)} Q${fmtN(
    ex + bx * (ELBOW_R * 0.34)
  )} ${fmtN(ey + by * (ELBOW_R * 0.34))} ${fmtN(cMidX + perpX * creaseLen)} ${fmtN(
    cMidY + perpY * creaseLen
  )}`;
  const creaseOpacity = bendNorm * 0.34;

  // Forearm tangent angle aligned with elbow -> wrist vector
  const baseDeg = (Math.atan2(fDy, fDx) * 180) / Math.PI - 90;
  const angleDeg = baseDeg + (pose.twist ?? 0) * dir;
  const handLag = (pose.handLag ?? 0) * dir;

  return {
    upperInkD,
    forearmInkD,
    upperFillD,
    forearmFillD,
    rimD,
    creaseD,
    creaseOpacity,
    ex,
    ey,
    wx,
    wy,
    lift,
    angleDeg,
    handLag,
    targetX: pose.wx * dir,
    targetY: pose.wy,
  };
}

function getArmPoseCycle(
  side: 'left' | 'right',
  gesture: GestureKind,
  isTalking: boolean,
  isEntering: boolean,
  facing: 'left' | 'right' | 'center',
  swing: number
): { poses: ArmCtrl[]; duration: number; loop: boolean } {
  const s = (v: number, rest: number) => rest + (v - rest) * Math.min(1.15, Math.max(0.84, swing));
  // Natural relaxed arms hanging close by the ribs/hips (NO watermelon arms!)
  const restA: ArmCtrl = { wx: 4.2, wy: 49.8, pole: 'downOut', lift: 0 };
  const restB: ArmCtrl = { wx: 5.2, wy: 48.8, pole: 'downOut', lift: -0.6 };

  // Dominant speaking arm faces toward listener (or right arm when centered)
  const dominantSide: 'left' | 'right' = facing === 'left' ? 'left' : 'right';
  const isDominant = side === dominantSide;

  if (isEntering) {
    return {
      poses:
        side === 'left'
          ? [
              { wx: 12, wy: 46, pole: 'downOut', handLag: -4 },
              { wx: -3, wy: 47, pole: 'downOut', handLag: 4 },
              { wx: 12, wy: 46, pole: 'downOut', handLag: -4 },
            ]
          : [
              { wx: -3, wy: 47, pole: 'downOut', handLag: 4 },
              { wx: 12, wy: 46, pole: 'downOut', handLag: -4 },
              { wx: -3, wy: 47, pole: 'downOut', handLag: 4 },
            ],
      duration: 0.72,
      loop: true,
    };
  }

  if (gesture === 'wave' && isDominant) {
    return {
      poses: [
        { wx: 27, wy: -15, pole: 'down', twist: -13, lift: -2.0, handLag: -6 },
        { wx: 36, wy: -18, pole: 'down', twist: 14, lift: -1.6, handLag: 7 },
        { wx: 27, wy: -15, pole: 'down', twist: -13, lift: -2.0, handLag: -6 },
      ],
      duration: 0.78,
      loop: true,
    };
  }
  if (gesture === 'doubleWave') {
    const waveOffset = side === 'right' ? 0 : 1;
    const seq: ArmCtrl[] = [
      { wx: 27, wy: -14, pole: 'down', twist: -12, lift: -2.0, handLag: -6 },
      { wx: 35, wy: -17, pole: 'down', twist: 13, lift: -1.5, handLag: 6 },
    ];
    const p0 = seq[waveOffset];
    const p1 = seq[1 - waveOffset];
    return { poses: [p0, p1, p0], duration: 0.8, loop: true };
  }
  if (gesture === 'cheer') {
    return {
      poses: [
        { wx: 20, wy: -32, pole: 'downOut', twist: -4, lift: -3.2, handLag: -4 },
        { wx: 26, wy: -28, pole: 'downOut', twist: 6, lift: -1.8, handLag: 5 },
        { wx: 20, wy: -32, pole: 'downOut', twist: -4, lift: -3.2, handLag: -4 },
      ],
      duration: 0.84,
      loop: true,
    };
  }
  if (gesture === 'clap') {
    // Center chest is x=80; shoulderX is 48/112 -> wx=-31 brings hands together in the middle!
    return {
      poses: [
        { wx: -20, wy: 22, pole: 'down', lift: -0.6, handLag: -3 },
        { wx: -31, wy: 22, pole: 'down', lift: -0.2, handLag: 3 },
        { wx: -20, wy: 22, pole: 'down', lift: -0.6, handLag: -3 },
      ],
      duration: 0.44,
      loop: true,
    };
  }
  if (gesture === 'dance') {
    const a: ArmCtrl = { wx: 25, wy: -8, pole: 'down', twist: -5, lift: -1.8, handLag: -5 };
    const b: ArmCtrl = { wx: 18, wy: 28, pole: 'down', twist: 5, lift: 0.2, handLag: 4 };
    return {
      poses: side === 'right' ? [a, b, a] : [b, a, b],
      duration: 0.92,
      loop: true,
    };
  }
  if (gesture === 'sport') {
    const a: ArmCtrl = { wx: 16, wy: 14, pole: 'down', lift: -1.2, handLag: -4 };
    const b: ArmCtrl = { wx: 14, wy: 38, pole: 'down', lift: 0.2, handLag: 4 };
    return {
      poses: side === 'right' ? [a, b, a] : [b, a, b],
      duration: 0.72,
      loop: true,
    };
  }
  if (gesture === 'write') {
    // Notebook is x=60..84, y=145..175; left holds page edge, right writes ON the page
    if (side === 'left') {
      return {
        poses: [
          { wx: -13, wy: 36, pole: 'down' },
          { wx: -13, wy: 35, pole: 'down', lift: -0.3 },
          { wx: -13, wy: 36, pole: 'down' },
        ],
        duration: 1.2,
        loop: true,
      };
    }
    return {
      poses: [
        { wx: -34, wy: 31, pole: 'down', handLag: -2 },
        { wx: -29, wy: 34, pole: 'down', handLag: 2 },
        { wx: -34, wy: 31, pole: 'down', handLag: -2 },
      ],
      duration: 0.66,
      loop: true,
    };
  }
  if (gesture === 'point') {
    if (isDominant) {
      return {
        poses: [
          { wx: 41, wy: -1, pole: 'down', lift: -1.0 },
          { wx: 44, wy: -4, pole: 'down', lift: -1.5 },
          { wx: 41, wy: -1, pole: 'down', lift: -1.0 },
        ],
        duration: 1.35,
        loop: true,
      };
    }
    return { poses: [restA, restB, restA], duration: 3.0, loop: true };
  }
  if (gesture === 'think') {
    if (side === 'right') {
      // Right hand reaches chin cleanly (shoulder 112,122 -> chin ~86,101)
      return {
        poses: [
          { wx: -26, wy: -20, pole: 'down', twist: 14, lift: -0.8 },
          { wx: -25, wy: -22, pole: 'down', twist: 16, lift: -1.2 },
          { wx: -26, wy: -20, pole: 'down', twist: 14, lift: -0.8 },
        ],
        duration: 2.3,
        loop: true,
      };
    }
    // Left arm rests calmly folded across waist
    return {
      poses: [
        { wx: -18, wy: 27, pole: 'down' },
        { wx: -17, wy: 26, pole: 'down', lift: -0.4 },
        { wx: -18, wy: 27, pole: 'down' },
      ],
      duration: 2.8,
      loop: true,
    };
  }
  if (gesture === 'shrug') {
    // Classic real shrug: shoulders LIFT sharply, elbows tucked in, forearms open gently
    return {
      poses: [
        { wx: 21, wy: 26, pole: 'down', twist: 14, lift: -2.0 },
        { wx: 26, wy: 20, pole: 'down', twist: 18, lift: -5.2, handLag: 3 },
        { wx: 21, wy: 26, pole: 'down', twist: 14, lift: -2.0 },
      ],
      duration: 1.6,
      loop: true,
    };
  }
  if (gesture === 'reactSurprise') {
    return {
      poses: [
        { wx: 18, wy: 5, pole: 'down', lift: -2.8, handLag: -4 },
        { wx: 21, wy: 2, pole: 'down', lift: -3.2, handLag: 3 },
        { wx: 18, wy: 5, pole: 'down', lift: -2.8, handLag: -4 },
      ],
      duration: 0.95,
      loop: true,
    };
  }
  if (gesture === 'explain') {
    // Natural presenter: elbows open slightly outward away from torso, dominant hand gracefully raised
    if (isDominant) {
      return {
        poses: [
          { wx: s(24, 4.2), wy: 30, pole: 'downOut', twist: 10, lift: -0.8, handLag: -3 },
          { wx: s(33, 4.2), wy: 20, pole: 'downOut', twist: 14, lift: -1.4, handLag: 4 },
          { wx: s(27, 4.2), wy: 26, pole: 'downOut', twist: 8, lift: -0.6, handLag: -2 },
          { wx: s(24, 4.2), wy: 30, pole: 'downOut', twist: 10, lift: -0.8, handLag: -3 },
        ],
        duration: 2.1,
        loop: true,
      };
    }
    return {
      poses: [
        { wx: s(15, 4.2), wy: 39, pole: 'downOut', twist: 5, lift: -0.3 },
        { wx: s(19, 4.2), wy: 33, pole: 'downOut', twist: 8, lift: -0.8 },
        { wx: s(15, 4.2), wy: 39, pole: 'downOut', twist: 5, lift: -0.3 },
      ],
      duration: 2.6,
      loop: true,
    };
  }
  if (gesture === 'turnBody') {
    const swingA: ArmCtrl = { wx: 12, wy: 43, pole: 'downOut', lift: -0.6, handLag: -3 };
    const swingB: ArmCtrl = { wx: 3, wy: 47, pole: 'downOut', lift: -0.2, handLag: 3 };
    return {
      poses: side === 'right' ? [swingA, swingB, swingA] : [swingB, swingA, swingB],
      duration: 2.2,
      loop: true,
    };
  }
  if (gesture === 'crossArms') {
    // Classic confident/thoughtful folded arms stacked naturally across chest without overlapping hands
    if (side === 'left') {
      return {
        poses: [
          { wx: -21, wy: 24, pole: 'down', lift: -0.3 },
          { wx: -20, wy: 22.5, pole: 'down', lift: -0.9 },
          { wx: -21, wy: 24, pole: 'down', lift: -0.3 },
        ],
        duration: 3.1,
        loop: true,
      };
    }
    return {
      poses: [
        { wx: -18, wy: 15, pole: 'down', lift: -0.2 },
        { wx: -17, wy: 13.5, pole: 'down', lift: -0.8 },
        { wx: -18, wy: 15, pole: 'down', lift: -0.2 },
      ],
      duration: 3.1,
      loop: true,
    };
  }
  if (gesture === 'handsOnHips') {
    // Triangular confident stance: wrists resting neatly on waist edge, elbows bent outward
    return {
      poses: [
        { wx: 2.2, wy: 36, pole: 'out', lift: -0.8 },
        { wx: 2.8, wy: 35, pole: 'out', lift: -1.4 },
        { wx: 2.2, wy: 36, pole: 'out', lift: -0.8 },
      ],
      duration: 2.8,
      loop: true,
    };
  }
  if (gesture === 'scratchHead') {
    if (side === 'right') {
      // Right hand reaches side of head/hair gently scratching
      return {
        poses: [
          { wx: -5.5, wy: -36, pole: 'downOut', twist: 12, lift: -1.4, handLag: -3 },
          { wx: -9.0, wy: -39, pole: 'downOut', twist: 16, lift: -1.8, handLag: 3 },
          { wx: -5.5, wy: -36, pole: 'downOut', twist: 12, lift: -1.4, handLag: -3 },
        ],
        duration: 0.92,
        loop: true,
      };
    }
    return { poses: [restA, restB, restA], duration: 3.2, loop: true };
  }
  if (gesture === 'thumbsUp') {
    if (isDominant) {
      return {
        poses: [
          { wx: 15, wy: 10, pole: 'down', lift: -1.0, handLag: -2 },
          { wx: 17, wy: 6, pole: 'down', lift: -1.8, handLag: 3 },
          { wx: 15, wy: 10, pole: 'down', lift: -1.0, handLag: -2 },
        ],
        duration: 1.5,
        loop: true,
      };
    }
    return { poses: [restA, restB, restA], duration: 3.2, loop: true };
  }
  if (gesture === 'handOnHeart') {
    if (isDominant) {
      // Warm sincere gesture placing palm gently over upper chest
      return {
        poses: [
          { wx: -25, wy: 13, pole: 'down', twist: 8, lift: -0.6 },
          { wx: -25, wy: 11.5, pole: 'down', twist: 10, lift: -1.1 },
          { wx: -25, wy: 13, pole: 'down', twist: 8, lift: -0.6 },
        ],
        duration: 2.6,
        loop: true,
      };
    }
    return { poses: [restA, restB, restA], duration: 3.4, loop: true };
  }
  if (gesture === 'lookAtWatch') {
    if (side === 'left') {
      // Left wrist raised clearly in front of chest so wristwatch faces up
      return {
        poses: [
          { wx: -19, wy: 15, pole: 'down', lift: -0.8 },
          { wx: -18, wy: 13.5, pole: 'down', lift: -1.2 },
          { wx: -19, wy: 15, pole: 'down', lift: -0.8 },
        ],
        duration: 2.2,
        loop: true,
      };
    }
    // Right arm gently bent aside near waist, avoiding hand overlap
    return {
      poses: [
        { wx: -10, wy: 25, pole: 'down', lift: -0.4 },
        { wx: -9, wy: 23.5, pole: 'down', lift: -0.8 },
        { wx: -10, wy: 25, pole: 'down', lift: -0.4 },
      ],
      duration: 2.2,
      loop: true,
    };
  }
  if (gesture === 'countFingers') {
    if (isDominant) {
      return {
        poses: [
          { wx: 18, wy: 23, pole: 'down', twist: 6, lift: -0.8, handLag: -2 },
          { wx: 24, wy: 14, pole: 'down', twist: 12, lift: -1.5, handLag: 4 },
          { wx: 19, wy: 20, pole: 'down', twist: 5, lift: -0.6, handLag: -2 },
          { wx: 23, wy: 16, pole: 'down', twist: 10, lift: -1.2, handLag: 3 },
          { wx: 18, wy: 23, pole: 'down', twist: 6, lift: -0.8, handLag: -2 },
        ],
        duration: 2.0,
        loop: true,
      };
    }
    return {
      poses: [
        { wx: -5, wy: 27, pole: 'down', lift: -0.4 },
        { wx: -9, wy: 22, pole: 'down', lift: -0.9 },
        { wx: -5, wy: 27, pole: 'down', lift: -0.4 },
      ],
      duration: 2.0,
      loop: true,
    };
  }
  if (gesture === 'leanIn') {
    // Attentive relaxed hands tucked close near front waist while leaning forward to listen
    return {
      poses: [
        { wx: -9, wy: 39, pole: 'downOut', lift: -0.4 },
        { wx: -11, wy: 37, pole: 'downOut', lift: -0.9 },
        { wx: -9, wy: 39, pole: 'downOut', lift: -0.4 },
      ],
      duration: 2.9,
      loop: true,
    };
  }
  if (gesture === 'nod') {
    if (isDominant) {
      return {
        poses: [
          restA,
          { wx: s(11, 4.2), wy: 37, pole: 'down', twist: 5, lift: -0.8 },
          restA,
        ],
        duration: 1.5,
        loop: true,
      };
    }
    return { poses: [restA, restB, restA], duration: 2.4, loop: true };
  }
  if (isTalking || gesture === 'talk') {
    // Realistic ASYMMETRIC conversation: dominant hand gestures near waist/chest, off-hand stays calm near hip
    if (isDominant) {
      return {
        poses: [
          restA,
          { wx: s(13, 4.2), wy: 34, pole: 'down', twist: 6, lift: -1.0, handLag: -3 },
          { wx: s(18, 4.2), wy: 27, pole: 'down', twist: 10, lift: -1.4, handLag: 3 },
          { wx: s(9, 4.2), wy: 42, pole: 'down', twist: 3, lift: -0.4, handLag: -2 },
          restA,
        ],
        duration: 2.85,
        loop: true,
      };
    }
    return {
      poses: [
        restA,
        { wx: s(6.8, 4.2), wy: 46.2, pole: 'down', lift: -0.4 },
        restB,
        restA,
      ],
      duration: 3.3,
      loop: true,
    };
  }
  // Calm natural resting breathing sway close to hips
  return {
    poses: side === 'right' ? [restA, restB, restA] : [restB, restA, restB],
    duration: 3.6,
    loop: true,
  };
}

/** Smoothly interpolates a cyclic ArmCtrl pose array at continuous phase [0, 1) with natural ease-in-out. */
function sampleArmPoseCycle(poses: ArmCtrl[], phase01: number): ArmCtrl {
  const n = poses.length;
  if (n === 0) return { wx: 4.2, wy: 49.8, pole: 'downOut', lift: 0 };
  if (n === 1) return poses[0];
  const segCount = n - 1;
  const clamped = ((phase01 % 1) + 1) % 1;
  const scaled = clamped * segCount;
  const idx = Math.min(segCount - 1, Math.floor(scaled));
  const rawU = scaled - idx;
  const u = 0.5 - 0.5 * Math.cos(rawU * Math.PI);
  const a = poses[idx];
  const b = poses[idx + 1];
  return {
    wx: a.wx + (b.wx - a.wx) * u,
    wy: a.wy + (b.wy - a.wy) * u,
    pole: a.pole ?? b.pole ?? 'down',
    twist: (a.twist ?? 0) + ((b.twist ?? 0) - (a.twist ?? 0)) * u,
    lift: (a.lift ?? 0) + ((b.lift ?? 0) - (a.lift ?? 0)) * u,
    handLag: (a.handLag ?? 0) + ((b.handLag ?? 0) - (a.handLag ?? 0)) * u,
  };
}

/** Smooth angular delta wrapped into (-180, 180] to prevent 360-degree wrist flips. */
function shortestAngleDiff(target: number, current: number): number {
  let d = (target - current) % 360;
  if (d > 180) d -= 360;
  if (d < -180) d += 360;
  return d;
}

/** Real-time 60fps analytical 2-bone IK sleeve arm — 2-pass silhouette guarantees zero elbow kinks. */
function SeamlessBezArm({
  side,
  shoulderX,
  shoulderY,
  sleeveColor,
  cuffColor,
  skinFill,
  skinShade,
  rimColor,
  showRim,
  gesture,
  isTalking,
  isEntering,
  facing,
  swing,
  tempo,
  handPose,
  hasWristband,
  handProp,
  speechEnergy,
  showSkeleton,
}: {
  side: 'left' | 'right';
  shoulderX: number;
  shoulderY: number;
  sleeveColor: string;
  cuffColor: string;
  skinFill: string;
  skinShade: string;
  rimColor: string;
  showRim: boolean;
  gesture: GestureKind;
  isTalking: boolean;
  isEntering: boolean;
  facing: 'left' | 'right' | 'center';
  swing: number;
  tempo: number;
  handPose: HandPose;
  hasWristband?: boolean;
  handProp?: PropKind;
  speechEnergy?: number | null;
  showSkeleton?: boolean;
}) {
  const cycle = useMemo(
    () => getArmPoseCycle(side, gesture, isTalking, isEntering, facing, swing),
    [side, gesture, isTalking, isEntering, facing, swing]
  );
  const armDuration = Math.max(0.32, cycle.duration * tempo);
  const dir = side === 'right' ? 1 : -1;

  const initPose = useMemo(() => sampleArmPoseCycle(cycle.poses, 0), [cycle]);
  const initGeom = useMemo(() => buildTaperedArmGeometry(side, initPose), [side, initPose]);

  const sternumX = 80 - shoulderX;
  const sternumY = 122 - shoulderY;
  const clavX = sternumX * 0.45;
  const clavY = sternumY * 0.45;
  const tipY = handPose === 'point' ? 16.5 : handPose === 'open' ? 15.0 : 13.8;

  const shoulderGRef = useRef<SVGGElement>(null);
  const upperInkRef = useRef<SVGPathElement>(null);
  const elbowInkRef = useRef<SVGCircleElement>(null);
  const forearmInkRef = useRef<SVGPathElement>(null);
  const upperFillRef = useRef<SVGPathElement>(null);
  const elbowFillRef = useRef<SVGCircleElement>(null);
  const forearmFillRef = useRef<SVGPathElement>(null);
  const creaseRef = useRef<SVGPathElement>(null);
  const rimRef = useRef<SVGPathElement>(null);
  const wristGRef = useRef<SVGGElement>(null);
  const handGRef = useRef<SVGGElement>(null);
  const clav1Ref = useRef<SVGLineElement>(null);
  const clav2Ref = useRef<SVGLineElement>(null);
  const clavDotRef = useRef<SVGCircleElement>(null);
  const humerusRef = useRef<SVGLineElement>(null);
  const forearmRef = useRef<SVGLineElement>(null);
  const ikTargetRef = useRef<SVGCircleElement>(null);
  const elbowDotRef = useRef<SVGCircleElement>(null);
  const wristDotRef = useRef<SVGCircleElement>(null);

  const latestRef = useRef({
    side,
    cycle,
    armDuration,
    dir,
    sternumY,
    clavY,
    isTalking,
    gesture,
    speechEnergy,
  });
  useEffect(() => {
    latestRef.current = { side, cycle, armDuration, dir, sternumY, clavY, isTalking, gesture, speechEnergy };
  }, [side, cycle, armDuration, dir, sternumY, clavY, isTalking, gesture, speechEnergy]);

  const stateRef = useRef({
    phase: side === 'left' ? 0.12 : 0,
    wx: initPose.wx,
    wy: initPose.wy,
    prevWx: initPose.wx,
    prevWy: initPose.wy,
    twist: initPose.twist ?? 0,
    lift: initPose.lift ?? 0,
    wristAngle: initGeom.angleDeg,
    handAngle: initGeom.handLag,
    handVel: 0,
    speechFactor: 1,
  });

  useAnimationFrame((_, deltaMs) => {
    const dt = Math.min(0.05, Math.max(0.001, deltaMs / 1000));
    const p = latestRef.current;
    const st = stateRef.current;

    if (p.cycle.loop) {
      st.phase = (st.phase + dt / p.armDuration) % 1;
    } else {
      st.phase = Math.min(1, st.phase + dt / p.armDuration);
    }

    const sampled = sampleArmPoseCycle(p.cycle.poses, st.phase);
    let targetWx = sampled.wx;
    let targetWy = sampled.wy;
    let targetLift = sampled.lift ?? 0;

    // Modulate natural idle conversational gestures smoothly by real audio amplitude!
    if (
      p.isTalking &&
      (p.gesture === 'idle' || p.gesture === 'explain' || p.gesture === 'talk') &&
      typeof p.speechEnergy === 'number'
    ) {
      const wanted = p.speechEnergy < 0.05 ? 0.25 : Math.min(1.15, 0.55 + p.speechEnergy * 0.9);
      st.speechFactor += (wanted - st.speechFactor) * (1 - Math.exp(-7 * dt));
      targetWx = 4.2 + (targetWx - 4.2) * st.speechFactor;
      targetWy = 49.8 + (targetWy - 49.8) * st.speechFactor;
      targetLift *= st.speechFactor;
    } else {
      st.speechFactor += (1 - st.speechFactor) * (1 - Math.exp(-6 * dt));
    }

    const blend = 1 - Math.exp(-9.5 * dt);
    st.prevWx = st.wx;
    st.prevWy = st.wy;
    st.wx += (targetWx - st.wx) * blend;
    st.wy += (targetWy - st.wy) * blend;
    st.twist += ((sampled.twist ?? 0) - st.twist) * blend;
    st.lift += (targetLift - st.lift) * blend;

    const geom = buildTaperedArmGeometry(p.side, {
      wx: st.wx,
      wy: st.wy,
      pole: sampled.pole ?? 'down',
      twist: st.twist,
      lift: st.lift,
      handLag: sampled.handLag ?? 0,
    });

    st.wristAngle += shortestAngleDiff(geom.angleDeg, st.wristAngle);

    // Subtle damped natural wrist follow-through (never wild rubber-band flailing!)
    const vWx = (st.wx - st.prevWx) / dt;
    const vWy = (st.wy - st.prevWy) / dt;
    const inertiaDeg = Math.max(-6, Math.min(6, (vWx * 0.045 - vWy * 0.025) * -p.dir));
    const springTarget = (sampled.handLag ?? 0) * p.dir * 0.55 + inertiaDeg;
    const springForce = (springTarget - st.handAngle) * 130 - st.handVel * 18;
    st.handVel += springForce * dt;
    st.handAngle = Math.max(-11, Math.min(11, st.handAngle + st.handVel * dt));

    const breathClock = performance.now() / 1000;
    const breathLift = Math.sin(breathClock * (Math.PI * 2 / 3.4) + (p.side === 'left' ? 0.18 : 0)) * -0.7;
    const totalLift = st.lift + breathLift;
    const protractX = Math.max(-1.2, Math.min(0.8, (st.wx - 10) * 0.025)) * p.dir;

    if (shoulderGRef.current) {
      shoulderGRef.current.setAttribute(
        'transform',
        `translate(${protractX.toFixed(2)}, ${totalLift.toFixed(2)})`
      );
    }
    if (upperInkRef.current) upperInkRef.current.setAttribute('d', geom.upperInkD);
    if (forearmInkRef.current) forearmInkRef.current.setAttribute('d', geom.forearmInkD);
    if (elbowInkRef.current) {
      elbowInkRef.current.setAttribute('cx', geom.ex.toFixed(2));
      elbowInkRef.current.setAttribute('cy', geom.ey.toFixed(2));
    }
    if (upperFillRef.current) upperFillRef.current.setAttribute('d', geom.upperFillD);
    if (forearmFillRef.current) forearmFillRef.current.setAttribute('d', geom.forearmFillD);
    if (elbowFillRef.current) {
      elbowFillRef.current.setAttribute('cx', geom.ex.toFixed(2));
      elbowFillRef.current.setAttribute('cy', geom.ey.toFixed(2));
    }
    if (creaseRef.current) {
      creaseRef.current.setAttribute('d', geom.creaseD);
      creaseRef.current.setAttribute('opacity', geom.creaseOpacity.toFixed(2));
    }
    if (rimRef.current) rimRef.current.setAttribute('d', geom.rimD);
    if (wristGRef.current) {
      wristGRef.current.setAttribute(
        'transform',
        `translate(${geom.wx.toFixed(2)}, ${geom.wy.toFixed(2)}) rotate(${st.wristAngle.toFixed(2)})`
      );
    }
    if (handGRef.current) {
      handGRef.current.setAttribute('transform', `rotate(${st.handAngle.toFixed(2)}, 0, 1.5)`);
    }

    if (clav1Ref.current) {
      clav1Ref.current.setAttribute('x1', (sternumX - protractX).toFixed(2));
      clav1Ref.current.setAttribute('y1', (p.sternumY - totalLift).toFixed(2));
      clav1Ref.current.setAttribute('x2', (clavX - protractX * 0.55).toFixed(2));
      clav1Ref.current.setAttribute('y2', (p.clavY - totalLift * 0.55).toFixed(2));
    }
    if (clav2Ref.current) {
      clav2Ref.current.setAttribute('x1', (clavX - protractX * 0.55).toFixed(2));
      clav2Ref.current.setAttribute('y1', (p.clavY - totalLift * 0.55).toFixed(2));
    }
    if (clavDotRef.current) {
      clavDotRef.current.setAttribute('cx', (clavX - protractX * 0.55).toFixed(2));
      clavDotRef.current.setAttribute('cy', (p.clavY - totalLift * 0.55).toFixed(2));
    }
    if (humerusRef.current) {
      humerusRef.current.setAttribute('x2', geom.ex.toFixed(2));
      humerusRef.current.setAttribute('y2', geom.ey.toFixed(2));
    }
    if (forearmRef.current) {
      forearmRef.current.setAttribute('x1', geom.ex.toFixed(2));
      forearmRef.current.setAttribute('y1', geom.ey.toFixed(2));
      forearmRef.current.setAttribute('x2', geom.wx.toFixed(2));
      forearmRef.current.setAttribute('y2', geom.wy.toFixed(2));
    }
    if (ikTargetRef.current) {
      ikTargetRef.current.setAttribute('cx', geom.targetX.toFixed(2));
      ikTargetRef.current.setAttribute('cy', geom.targetY.toFixed(2));
    }
    if (elbowDotRef.current) {
      elbowDotRef.current.setAttribute('cx', geom.ex.toFixed(2));
      elbowDotRef.current.setAttribute('cy', geom.ey.toFixed(2));
    }
    if (wristDotRef.current) {
      wristDotRef.current.setAttribute('cx', geom.wx.toFixed(2));
      wristDotRef.current.setAttribute('cy', geom.wy.toFixed(2));
    }
  });

  return (
    <g transform={`translate(${shoulderX}, ${shoulderY})`}>
      <g ref={shoulderGRef} transform={`translate(0, ${initGeom.lift.toFixed(2)})`}>
        {/* Pass 1: Continuous warm espresso ink silhouette (no interior seams!) */}
        <circle cx="0" cy="0" r={SHOULDER_R + ARM_INK_W} fill={INK} />
        <path ref={upperInkRef} d={initGeom.upperInkD} fill={INK} />
        <circle ref={elbowInkRef} cx={initGeom.ex} cy={initGeom.ey} r={ELBOW_R + ARM_INK_W} fill={INK} />
        <path ref={forearmInkRef} d={initGeom.forearmInkD} fill={INK} />

        {/* Pass 2: Seamless sleeve fill on top — melts elbow & shoulder cleanly with zero self-intersection! */}
        <circle cx="0" cy="0" r={SHOULDER_R} fill={sleeveColor} />
        <path ref={upperFillRef} d={initGeom.upperFillD} fill={sleeveColor} />
        <circle ref={elbowFillRef} cx={initGeom.ex} cy={initGeom.ey} r={ELBOW_R} fill={sleeveColor} />
        <path ref={forearmFillRef} d={initGeom.forearmFillD} fill={sleeveColor} />

        {/* Soft interior elbow fold crease (visible only when arm bends!) */}
        <path
          ref={creaseRef}
          d={initGeom.creaseD}
          fill="none"
          stroke={INK}
          strokeWidth="1.0"
          opacity={initGeom.creaseOpacity.toFixed(2)}
          strokeLinecap="round"
        />

        {showRim && (
          <path
            ref={rimRef}
            d={initGeom.rimD}
            fill="none"
            stroke={rimColor}
            strokeWidth="1.3"
            opacity="0.32"
            strokeLinecap="round"
          />
        )}

        {/* Native SVG wrist cuff + subtle spring-damped hand locked to end of forearm */}
        <g
          ref={wristGRef}
          transform={`translate(${initGeom.wx.toFixed(2)}, ${initGeom.wy.toFixed(2)}) rotate(${initGeom.angleDeg.toFixed(2)})`}
        >
          <g ref={handGRef} transform={`rotate(${initGeom.handLag.toFixed(2)}, 0, 1.5)`}>
            <IllustratedHand
              x={0}
              y={4.0}
              fill={skinFill}
              shade={skinShade}
              side={side}
              pose={handPose}
              hasWristband={hasWristband}
            />
            {handProp && handProp !== 'none' && (
              <g transform="translate(0, 7.5)">
                <HandPropGraphic prop={handProp} />
              </g>
            )}
            {showSkeleton && (
              <g pointerEvents="none">
                <line x1="0" y1="0" x2="0" y2="8.8" stroke="#34D399" strokeWidth="2.4" strokeLinecap="round" />
                <line x1="0" y1="8.8" x2="0" y2={tipY} stroke="#F8FAFC" strokeWidth="1.9" strokeLinecap="round" />
                <circle cx="0" cy="8.8" r="2.5" fill="#34D399" stroke="#0F172A" strokeWidth="1.1" />
                <circle cx="0" cy={tipY} r="2.0" fill="#F8FAFC" stroke="#0F172A" strokeWidth="1.0" />
              </g>
            )}
          </g>

          {/* Tapered ribbed cuff overlapping sleeve end & wrist seamlessly */}
          <path
            d="M-4.6 -2.8 Q0 -1.4 4.6 -2.8 L4.0 1.7 Q0 2.9 -4.0 1.7 Z"
            fill={cuffColor}
            stroke={INK}
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <path d="M-2.0 -1.2 L-1.8 1.8 M0.1 -1.0 L0.1 2.0 M2.1 -1.2 L1.9 1.8" stroke={INK} strokeWidth="0.68" opacity="0.3" />
          {/* Tiny wristwatch indicator when checking the time */}
          {gesture === 'lookAtWatch' && side === 'left' && (
            <g transform="translate(0, 2.3)">
              <rect x="-3.2" y="-1.1" width="6.4" height="2.2" rx="0.8" fill="#1E293B" stroke={INK} strokeWidth="0.9" />
              <circle cx="0" cy="0" r="2.1" fill="#FEF3C7" stroke="#334155" strokeWidth="0.9" />
              <line x1="0" y1="0" x2="0" y2="-1.2" stroke="#0F172A" strokeWidth="0.7" strokeLinecap="round" />
              <line x1="0" y1="0" x2="0.9" y2="0.3" stroke="#0F172A" strokeWidth="0.65" strokeLinecap="round" />
            </g>
          )}
        </g>

        {showSkeleton && (
          <g pointerEvents="none">
            <line
              ref={clav1Ref}
              x1={sternumX}
              y1={sternumY - initGeom.lift}
              x2={clavX}
              y2={clavY - initGeom.lift * 0.55}
              stroke="#FDE047"
              strokeWidth="2.8"
              strokeLinecap="round"
            />
            <line
              ref={clav2Ref}
              x1={clavX}
              y1={clavY - initGeom.lift * 0.55}
              x2={0}
              y2={0}
              stroke="#FDE047"
              strokeWidth="2.8"
              strokeLinecap="round"
            />
            <line
              ref={humerusRef}
              x1="0"
              y1="0"
              x2={initGeom.ex}
              y2={initGeom.ey}
              stroke="#38BDF8"
              strokeWidth="3.1"
              strokeLinecap="round"
            />
            <line
              ref={forearmRef}
              x1={initGeom.ex}
              y1={initGeom.ey}
              x2={initGeom.wx}
              y2={initGeom.wy}
              stroke="#38BDF8"
              strokeWidth="2.9"
              strokeLinecap="round"
            />
            <circle
              ref={ikTargetRef}
              cx={initGeom.targetX}
              cy={initGeom.targetY}
              r="5.6"
              fill="none"
              stroke="#34D399"
              strokeWidth="1.2"
              strokeDasharray="2 2"
              opacity="0.72"
            />
            <circle
              ref={clavDotRef}
              cx={clavX}
              cy={clavY - initGeom.lift * 0.55}
              r="2.7"
              fill="#FDE047"
              stroke="#0F172A"
              strokeWidth="1.2"
            />
            <circle cx="0" cy="0" r="3.7" fill="#FDE047" stroke="#0F172A" strokeWidth="1.4" />
            <circle
              ref={elbowDotRef}
              cx={initGeom.ex}
              cy={initGeom.ey}
              r="3.2"
              fill="#34D399"
              stroke="#0F172A"
              strokeWidth="1.3"
            />
            <circle
              ref={wristDotRef}
              cx={initGeom.wx}
              cy={initGeom.wy}
              r="3.1"
              fill="#38BDF8"
              stroke="#0F172A"
              strokeWidth="1.3"
            />
          </g>
        )}
      </g>
    </g>
  );
}

const LEG_L1 = 40.8; // Constant femur length (poised 4.9px standing knee micro-flex, zero bow-leg!)
const LEG_L2 = 40.8; // Constant tibia length in SVG px
const LEG_REST_ANKLE_Y = 81.0; // Hip(170) + Ankle(81) + ShoeSoleOffset(14.5) = 265.5 exact!

/** Analytical 2-bone leg IK keeping knee bent naturally outward (never backwards or bow-legged). */
function solveLegIK(
  hipOffX: number,
  hipOffY: number,
  ankleX: number,
  ankleY: number,
  side: 'left' | 'right'
): { kx: number; ky: number; ax: number; ay: number } {
  const dir = side === 'left' ? -1 : 1;
  const dx = ankleX - hipOffX;
  const dy = ankleY - hipOffY;
  const minR = 16;
  const maxR = LEG_L1 + LEG_L2 - 0.35; // 81.25px allows tall poised stance (>81.0 rest) with natural micro-flex
  const rawD = Math.hypot(dx, dy) || 0.001;
  const d = Math.max(minR, Math.min(maxR, rawD));
  const ux = dx / rawD;
  const uy = dy / rawD;
  const ax = hipOffX + ux * d;
  const ay = hipOffY + uy * d;

  const base = Math.atan2(uy, ux);
  const cosA = Math.max(-1, Math.min(1, (LEG_L1 * LEG_L1 + d * d - LEG_L2 * LEG_L2) / (2 * LEG_L1 * d)));
  const alpha = Math.acos(cosA);
  const k1x = hipOffX + Math.cos(base + alpha) * LEG_L1;
  const k1y = hipOffY + Math.sin(base + alpha) * LEG_L1;
  const k2x = hipOffX + Math.cos(base - alpha) * LEG_L1;
  const k2y = hipOffY + Math.sin(base - alpha) * LEG_L1;

  // Knees flex gently outward away from center line (never knock-kneed backwards)
  const k1Score = k1x * dir;
  const k2Score = k2x * dir;
  return k1Score >= k2Score ? { kx: k1x, ky: k1y, ax, ay } : { kx: k2x, ky: k2y, ax, ay };
}

/** Builds a smooth continuous tapered leg/trouser silhouette through hip -> rounded IK knee -> ankle cuff. */
function buildTaperedLegGeometry(
  side: 'left' | 'right',
  hx: number,
  hy: number,
  kx: number,
  ky: number,
  ax: number,
  ay: number,
  isSkirt?: boolean
) {
  const dir = side === 'right' ? 1 : -1;
  const steps = 8; // Fixed 9 samples
  const sideA: Array<[number, number]> = [];
  const sideB: Array<[number, number]> = [];
  const kStart = 0.36;
  const kEnd = 0.64;

  const sample = (t: number): [number, number] => {
    if (t <= kStart) {
      const u = t / 0.5;
      return [hx + (kx - hx) * u, hy + (ky - hy) * u];
    }
    if (t >= kEnd) {
      const u = (t - 0.5) / 0.5;
      return [kx + (ax - kx) * u, ky + (ay - ky) * u];
    }
    const u = (t - kStart) / (kEnd - kStart);
    const omt = 1 - u;
    const p0x = hx + (kx - hx) * (kStart / 0.5);
    const p0y = hy + (ky - hy) * (kStart / 0.5);
    const p2x = kx + (ax - kx) * ((kEnd - 0.5) / 0.5);
    const p2y = ky + (ay - ky) * ((kEnd - 0.5) / 0.5);
    return [
      omt * omt * p0x + 2 * omt * u * kx + u * u * p2x,
      omt * omt * p0y + 2 * omt * u * ky + u * u * p2y,
    ];
  };

  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const [px, py] = sample(t);
    const [p0x, p0y] = sample(Math.max(0, t - 0.04));
    const [p1x, p1y] = sample(Math.min(1, t + 0.04));
    let tx = p1x - p0x;
    let ty = p1y - p0y;
    const len = Math.hypot(tx, ty) || 1;
    tx /= len;
    ty /= len;
    const nx = ty * dir;
    const ny = -tx * dir;

    const hipW = isSkirt ? 8.8 : 11.4;
    const ankleW = isSkirt ? 7.2 : 9.4;
    const calfBump = Math.exp(-Math.pow((t - 0.66) / 0.16, 2)) * (isSkirt ? 0.8 : 0.4);
    const halfW = hipW * (1 - t) + ankleW * t + calfBump;
    sideA.push([px + nx * halfW, py + ny * halfW]);
    sideB.push([px - nx * halfW, py - ny * halfW]);
  }

  // Stop trouser slightly higher (-7.5px above ankle) so cuff overlaps crew sock cleanly
  const fillPts = [...sideA, ...[...sideB].reverse()];
  const fillD =
    fillPts.map((p, idx) => `${idx === 0 ? 'M' : 'L'}${fmtN(p[0])} ${fmtN(p[1])}`).join(' ') + ' Z';
  const outerD = toSmoothSvgPath(sideA);
  const innerD = toSmoothSvgPath(sideB);

  // Knee fabric fold oriented along true interior bend bisector
  const [kmx, kmy] = sample(0.5);
  const f1x = (kx - hx) / (Math.hypot(kx - hx, ky - hy) || 1);
  const f1y = (ky - hy) / (Math.hypot(kx - hx, ky - hy) || 1);
  const f2x = (ax - kx) / (Math.hypot(ax - kx, ay - ky) || 1);
  const f2y = (ay - ky) / (Math.hypot(ax - kx, ay - ky) || 1);
  const kBisX = f2x - f1x;
  const kBisY = f2y - f1y;
  const kBisLen = Math.hypot(kBisX, kBisY);
  const kBendX = kBisLen > 0.01 ? (kBisX / kBisLen) * 1.8 : -dir * 0.8;
  const kBendY = kBisLen > 0.01 ? (kBisY / kBisLen) * 1.8 : 1.6;
  const bendNorm = Math.max(0, Math.min(1, ((f1x * f2x + f1y * f2y) * -1 + 1) * 0.55));
  const creaseOp = 0.14 + (1 - Math.max(0, Math.min(1, f1x * f2x + f1y * f2y))) * 0.45 + bendNorm * 0.05;
  const creaseD = `M${fmtN(kmx + (sideA[4][0] - kmx) * 0.54)} ${fmtN(kmy + (sideA[4][1] - kmy) * 0.54)} Q${fmtN(kmx + kBendX)} ${fmtN(kmy + kBendY)} ${fmtN(kmx + (sideB[4][0] - kmx) * 0.54)} ${fmtN(kmy + (sideB[4][1] - kmy) * 0.54)}`;

  return { fillD, outerD, innerD, creaseD, creaseOp: Math.min(0.42, creaseOp) };
}

/** Real-time 60fps 2-bone IK leg with grounded floor lock (soles flush at y=265.5) & ankle counter-rotation. */
function LiveIKLeg({
  side,
  hipX,
  hipY,
  pantsFill,
  pantsShade,
  skinFill,
  shoePrimary,
  shoeAccent,
  isSkirt,
  gesture,
  isTalking,
  isEntering,
  isActive,
  facing,
  tempo,
  slotIndex,
  showSkeleton,
}: {
  side: 'left' | 'right';
  hipX: number;
  hipY: number;
  pantsFill: string;
  pantsShade: string;
  skinFill: string;
  shoePrimary: string;
  shoeAccent: string;
  isSkirt?: boolean;
  gesture: GestureKind;
  isTalking: boolean;
  isEntering: boolean;
  isActive: boolean;
  facing: 'left' | 'right' | 'center';
  tempo: number;
  slotIndex: number;
  showSkeleton?: boolean;
}) {
  const dir = side === 'left' ? -1 : 1;
  const restAnkleX = side === 'left' ? -1 : 1;
  const restAnkleY = LEG_REST_ANKLE_Y;
  const legFill = isSkirt ? skinFill : pantsFill;

  const initIk = useMemo(
    () => solveLegIK(0, 0, restAnkleX, restAnkleY, side),
    [restAnkleX, restAnkleY, side]
  );
  const initGeom = useMemo(
    () => buildTaperedLegGeometry(side, 0, 0, initIk.kx, initIk.ky, initIk.ax, initIk.ay - 7.0, isSkirt),
    [side, initIk, isSkirt]
  );

  const fillRef = useRef<SVGPathElement>(null);
  const outerRef = useRef<SVGPathElement>(null);
  const innerRef = useRef<SVGPathElement>(null);
  const creaseRef = useRef<SVGPathElement>(null);
  const kneeTintRef = useRef<SVGEllipseElement>(null);
  const cuffRef = useRef<SVGRectElement>(null);
  const ankleGRef = useRef<SVGGElement>(null);
  const femurRef = useRef<SVGLineElement>(null);
  const tibiaRef = useRef<SVGLineElement>(null);
  const hipDotRef = useRef<SVGCircleElement>(null);
  const kneeDotRef = useRef<SVGCircleElement>(null);
  const ankleDotRef = useRef<SVGCircleElement>(null);
  const targetDotRef = useRef<SVGCircleElement>(null);

  const latestRef = useRef({
    side,
    dir,
    restAnkleX,
    restAnkleY,
    isSkirt,
    gesture,
    isTalking,
    isEntering,
    isActive,
    facing,
    tempo,
    slotIndex,
  });
  useEffect(() => {
    latestRef.current = {
      side,
      dir,
      restAnkleX,
      restAnkleY,
      isSkirt,
      gesture,
      isTalking,
      isEntering,
      isActive,
      facing,
      tempo,
      slotIndex,
    };
  }, [side, dir, restAnkleX, restAnkleY, isSkirt, gesture, isTalking, isEntering, isActive, facing, tempo, slotIndex]);

  const stRef = useRef({
    t: 0,
    hipX: 0,
    hipY: 0,
    ankX: restAnkleX,
    ankY: restAnkleY,
    tilt: 0,
  });

  useAnimationFrame((_, deltaMs) => {
    const dt = Math.min(0.05, Math.max(0.001, deltaMs / 1000));
    const p = latestRef.current;
    const st = stRef.current;
    st.t += dt;

    let targetHipX = 0;
    let targetHipY = 0;
    let targetAnkX = p.restAnkleX;
    let targetAnkY = p.restAnkleY;
    let targetTilt = 0;

    if (p.isEntering) {
      // Smooth walking gait cycle (heel strike -> flat plant -> toe-off, NEVER below floor!)
      const freq = Math.PI * 2 / (0.72 * p.tempo);
      const ph = st.t * freq + (p.side === 'left' ? 0 : Math.PI);
      const stride = Math.sin(ph) * 11.5;
      const lift = Math.max(0, Math.cos(ph)) * -9.5;
      targetAnkX = p.restAnkleX + stride;
      targetAnkY = p.restAnkleY + lift;
      targetHipY = Math.abs(Math.sin(ph)) * 1.6;
      targetTilt = lift < -0.5 ? Math.sin(ph) * 12 : 0;
    } else if (p.gesture === 'sport') {
      const freq = Math.PI * 2 / (0.58 * p.tempo);
      const ph = st.t * freq + (p.side === 'left' ? 0 : Math.PI);
      const lift = Math.max(0, Math.sin(ph)) * -12.5;
      targetAnkX = p.restAnkleX + Math.cos(ph) * 9.5;
      targetAnkY = p.restAnkleY + lift;
      targetHipY = Math.sin(st.t * freq * 2) * 1.2 + 1.4;
      targetTilt = lift < -0.5 ? Math.cos(ph) * 13 : 0;
    } else if (p.gesture === 'dance') {
      const freq = Math.PI * 2 / (0.92 * p.tempo);
      const ph = st.t * freq + (p.side === 'left' ? 0 : Math.PI);
      const lift = Math.max(0, Math.sin(ph) - 0.15) * -7.5;
      targetHipX = Math.sin(st.t * freq) * 2.8;
      targetHipY = (Math.cos(st.t * freq * 2) * 0.5 + 0.5) * 2.2;
      targetAnkX = p.restAnkleX + Math.sin(st.t * freq) * 2.0 * p.dir;
      targetAnkY = p.restAnkleY + lift;
      targetTilt = lift < -0.4 ? -p.dir * 8 : 0;
    } else if (p.isTalking) {
      // REAL grounded weight shift: hips sway gently while BOTH soles stay 100% LOCKED at y = 265.5!
      const swayPh = st.t * (Math.PI * 2 / (2.8 * p.tempo));
      const bobPh = st.t * (Math.PI * 2 / (1.8 * p.tempo));
      targetHipX = Math.sin(swayPh) * 1.15;
      targetHipY = (Math.sin(bobPh) * 0.5 + 0.5) * 0.85;
    } else {
      // Quiet breathing weight shift with rock-solid locked feet
      const ph = st.t * (Math.PI * 2 / ((3.8 + p.slotIndex * 0.4) * p.tempo));
      targetHipX = Math.sin(ph) * (p.facing === 'right' ? 0.65 : -0.65);
      targetHipY = (Math.sin(ph * 1.15) * 0.5 + 0.5) * 0.55;
    }

    const blend = 1 - Math.exp(-12 * dt);
    st.hipX += (targetHipX - st.hipX) * blend;
    st.hipY += (targetHipY - st.hipY) * blend;
    st.ankX += (targetAnkX - st.ankX) * blend;
    st.tilt += (targetTilt - st.tilt) * blend;

    // Exact rotated-foot floor clearance clamp: NEITHER toe NOR heel can EVER sink below y = 265.5!
    const footDrop = Math.abs(Math.sin((st.tilt * Math.PI) / 180)) * 21.5;
    const maxSafeAnkY = p.restAnkleY - footDrop;
    const safeTargetY = Math.min(maxSafeAnkY, targetAnkY);
    st.ankY = Math.min(maxSafeAnkY, st.ankY + (safeTargetY - st.ankY) * blend);

    const ik = solveLegIK(st.hipX, st.hipY, st.ankX, st.ankY, p.side);
    const geom = buildTaperedLegGeometry(p.side, st.hipX, st.hipY, ik.kx, ik.ky, ik.ax, ik.ay - 7.0, p.isSkirt);

    if (fillRef.current) fillRef.current.setAttribute('d', geom.fillD);
    if (outerRef.current) outerRef.current.setAttribute('d', geom.outerD);
    if (innerRef.current) innerRef.current.setAttribute('d', geom.innerD);
    if (creaseRef.current) {
      creaseRef.current.setAttribute('d', geom.creaseD);
      creaseRef.current.setAttribute('opacity', geom.creaseOp.toFixed(2));
    }
    if (kneeTintRef.current) {
      kneeTintRef.current.setAttribute('cx', ik.kx.toFixed(2));
      kneeTintRef.current.setAttribute('cy', ik.ky.toFixed(2));
    }
    if (ankleGRef.current) {
      ankleGRef.current.setAttribute(
        'transform',
        `translate(${ik.ax.toFixed(2)}, ${ik.ay.toFixed(2)}) rotate(${st.tilt.toFixed(2)})`
      );
    }

    if (femurRef.current) {
      femurRef.current.setAttribute('x1', st.hipX.toFixed(2));
      femurRef.current.setAttribute('y1', st.hipY.toFixed(2));
      femurRef.current.setAttribute('x2', ik.kx.toFixed(2));
      femurRef.current.setAttribute('y2', ik.ky.toFixed(2));
    }
    if (tibiaRef.current) {
      tibiaRef.current.setAttribute('x1', ik.kx.toFixed(2));
      tibiaRef.current.setAttribute('y1', ik.ky.toFixed(2));
      tibiaRef.current.setAttribute('x2', ik.ax.toFixed(2));
      tibiaRef.current.setAttribute('y2', ik.ay.toFixed(2));
    }
    if (hipDotRef.current) {
      hipDotRef.current.setAttribute('cx', st.hipX.toFixed(2));
      hipDotRef.current.setAttribute('cy', st.hipY.toFixed(2));
    }
    if (kneeDotRef.current) {
      kneeDotRef.current.setAttribute('cx', ik.kx.toFixed(2));
      kneeDotRef.current.setAttribute('cy', ik.ky.toFixed(2));
    }
    if (ankleDotRef.current) {
      ankleDotRef.current.setAttribute('cx', ik.ax.toFixed(2));
      ankleDotRef.current.setAttribute('cy', ik.ay.toFixed(2));
    }
    if (targetDotRef.current) {
      targetDotRef.current.setAttribute('cx', st.ankX.toFixed(2));
      targetDotRef.current.setAttribute('cy', st.ankY.toFixed(2));
    }
  });

  const heelX = side === 'left' ? 10 : -10;
  const ballX = side === 'left' ? -10 : 10;
  const toeX = side === 'left' ? -18.5 : 18.5;

  return (
    <g transform={`translate(${hipX}, ${hipY})`}>
      {/* Continuous rounded 2-bone leg/trouser silhouette */}
      <path ref={fillRef} d={initGeom.fillD} fill={legFill} />
      <path
        ref={outerRef}
        d={initGeom.outerD}
        fill="none"
        stroke={INK}
        strokeWidth="2.0"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        ref={innerRef}
        d={initGeom.innerD}
        fill="none"
        stroke={INK}
        strokeWidth="2.0"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {isSkirt ? (
        <ellipse
          ref={kneeTintRef}
          cx={initIk.kx}
          cy={initIk.ky}
          rx="4.6"
          ry="2.6"
          fill="#E8A286"
          opacity="0.28"
        />
      ) : (
        <path
          ref={creaseRef}
          d={initGeom.creaseD}
          fill="none"
          stroke={INK}
          strokeWidth="1.05"
          opacity="0.24"
          strokeLinecap="round"
        />
      )}

      {/* Grounded Sneaker, Cuff & Ankle Joint (sole bottom flush at y = 265.5!) */}
      <g
        ref={ankleGRef}
        transform={`translate(${initIk.ax.toFixed(2)}, ${initIk.ay.toFixed(2)}) rotate(0)`}
      >
        <g transform="translate(0, -41)">
          <IllustratedSneaker
            side={side}
            primary={shoePrimary}
            accent={shoeAccent}
            sockTopY={32}
            isSkirt={isSkirt}
          />
        </g>
        {!isSkirt && (
          <rect
            ref={cuffRef}
            x="-10.2"
            y="-12.2"
            width="20.4"
            height="5.6"
            rx="2"
            fill={pantsShade}
            stroke={INK}
            strokeWidth="1.6"
          />
        )}
        {showSkeleton && (
          <g pointerEvents="none">
            <line x1="0" y1="0" x2={heelX} y2="12" stroke="#34D399" strokeWidth="2.3" strokeLinecap="round" />
            <line x1="0" y1="0" x2={ballX} y2="12" stroke="#34D399" strokeWidth="2.4" strokeLinecap="round" />
            <line x1={ballX} y1="12" x2={toeX} y2="11" stroke="#F8FAFC" strokeWidth="2.0" strokeLinecap="round" />
            <circle cx={heelX} cy="12" r="2.2" fill="#F8FAFC" stroke="#0F172A" strokeWidth="1.1" />
            <circle cx={ballX} cy="12" r="2.3" fill="#38BDF8" stroke="#0F172A" strokeWidth="1.1" />
            <circle cx={toeX} cy="11" r="2.0" fill="#F8FAFC" stroke="#0F172A" strokeWidth="1.05" />
          </g>
        )}
      </g>

      {showSkeleton && (
        <g pointerEvents="none">
          <line ref={femurRef} x1="0" y1="0" x2={initIk.kx} y2={initIk.ky} stroke="#38BDF8" strokeWidth="3.3" strokeLinecap="round" />
          <line ref={tibiaRef} x1={initIk.kx} y1={initIk.ky} x2={initIk.ax} y2={initIk.ay} stroke="#38BDF8" strokeWidth="3.2" strokeLinecap="round" />
          <circle ref={targetDotRef} cx={restAnkleX} cy={restAnkleY} r="5.0" fill="none" stroke="#34D399" strokeWidth="1.1" strokeDasharray="2 2" opacity="0.65" />
          <circle ref={hipDotRef} cx="0" cy="0" r="4.0" fill="#FDE047" stroke="#0F172A" strokeWidth="1.5" />
          <circle ref={kneeDotRef} cx={initIk.kx} cy={initIk.ky} r="3.6" fill="#34D399" stroke="#0F172A" strokeWidth="1.4" />
          <circle ref={ankleDotRef} cx={initIk.ax} cy={initIk.ay} r="3.1" fill="#34D399" stroke="#0F172A" strokeWidth="1.3" />
        </g>
      )}
    </g>
  );
}

/** Detailed storybook canvas sneaker resting flat at y = 55.5 in shin-local coords. */
function IllustratedSneaker({
  side,
  primary,
  accent,
  sockTopY = 31,
  isSkirt,
}: {
  side: 'left' | 'right';
  primary: string;
  accent: string;
  sockTopY?: number;
  isSkirt?: boolean;
}) {
  const isLeft = side === 'left';
  return (
    <g>
      {/* Crew sock with soft ribbing & double varsity stripe */}
      <path
        d={
          isSkirt
            ? isLeft
              ? `M-7 ${sockTopY} L8.5 ${sockTopY} L9.5 42 L-8 42 Z`
              : `M-8.5 ${sockTopY} L7 ${sockTopY} L8 42 L-9.5 42 Z`
            : `M-9.5 ${sockTopY} L9.5 ${sockTopY} L10.5 42 L-10.5 42 Z`
        }
        fill="#FFFDF8"
        stroke={INK}
        strokeWidth="1.65"
        strokeLinejoin="round"
      />
      <line
        x1={isSkirt ? (isLeft ? -6.4 : -7.6) : -8.5}
        y1={sockTopY + 3.2}
        x2={isSkirt ? (isLeft ? 7.6 : 6.4) : 8.5}
        y2={sockTopY + 3.2}
        stroke={accent}
        strokeWidth="1.8"
        opacity="0.82"
      />
      <line
        x1={isSkirt ? (isLeft ? -6.6 : -7.8) : -8.7}
        y1={sockTopY + 6.0}
        x2={isSkirt ? (isLeft ? 7.8 : 6.6) : 8.7}
        y2={sockTopY + 6.0}
        stroke={accent}
        strokeWidth="1.05"
        opacity="0.48"
      />

      {/* Shoe upper */}
      <g transform={isLeft ? 'scale(1,1)' : 'scale(-1,1)'}>
        {/* Flat-bottomed grounded sneaker facing outward */}
        <path
          d="M-21.5 52.5 C-22 44.5, -14.5 40.5, -6.5 40.5 L7.5 40.5 C10.8 40.5, 12.2 44.5, 12.2 52.5 Z"
          fill={primary}
          stroke={INK}
          strokeWidth="1.95"
          strokeLinejoin="round"
        />
        {/* Accent heel patch + side racing stripe */}
        <path
          d="M5.5 40.8 L7.5 40.8 C10.5 40.8, 12 44.5, 12 51.0 L4.5 51.0 Z"
          fill={accent}
          opacity="0.22"
        />
        <path
          d="M-9.5 48.2 Q-2 46.2 7.8 44.0 L9.8 48.8 L-10.2 50.2 Z"
          fill={accent}
          opacity="0.92"
        />
        {/* Rounded rubber toe cap with soft sheen */}
        <path
          d="M-21.2 50.8 C-21.2 45.2, -16.8 43, -12.6 43.2 L-11.2 50.8 Z"
          fill="#FFFDF9"
          stroke={INK}
          strokeWidth="1.35"
          strokeLinejoin="round"
        />
        <path d="M-19.2 46.6 Q-17.2 44.5 -14.6 44.8" fill="none" stroke="#FFFFFF" strokeWidth="1.2" opacity="0.8" strokeLinecap="round" />
        {/* Tiny metal eyelets & criss-cross laces */}
        <circle cx="-9.8" cy="43.1" r="0.85" fill={INK} opacity="0.55" />
        <circle cx="-7.6" cy="41.7" r="0.85" fill={INK} opacity="0.55" />
        <path
          d="M-10.5 42.4 L-6.0 43.5 M-8.2 40.9 L-3.8 42.0"
          stroke="#FFFDF9"
          strokeWidth="1.75"
          strokeLinecap="round"
        />
        <path
          d="M-10.5 42.4 L-6.0 43.5 M-8.2 40.9 L-3.8 42.0"
          stroke={INK}
          strokeWidth="0.65"
          strokeLinecap="round"
          opacity="0.45"
        />
        {/* Flat grounded rubber midsole + crisp outsole resting flush on y = 55.5 */}
        <path
          d="M-22 51.2 L12.5 51.2 L12 54.6 C12 55.2, 11.4 55.5, 10.6 55.5 L-20.4 55.5 C-21.4 55.5, -22 54.8, -22 53.8 Z"
          fill="#F5EFE6"
          stroke={INK}
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        <line x1="-20.8" y1="53.5" x2="11.2" y2="53.5" stroke={accent} strokeWidth="1.2" opacity="0.72" />
      </g>
    </g>
  );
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
  lightFrom = 'left',
  rimColor = '#FFF5D6',
  floorShadowColor = '#2B1B11',
  speechEnergy = null,
  positioned = false,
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
  lightFrom?: 'left' | 'right' | 'top';
  rimColor?: string;
  floorShadowColor?: string;
  speechEnergy?: number | null;
  /** When true, wrapper height matches the SVG exactly so CSS `bottom` lands flush on shoe soles. */
  positioned?: boolean;
}) {
  const p = look.personality;
  const tempo = p.tempoMultiplier;
  const bounce = p.bounceScale;
  const swing = p.armSwingScale;

  const scaleBase = isActive
    ? mood === 'excited' || gesture === 'cheer'
      ? 1.07
      : 1.05
    : gesture === 'reactSurprise'
    ? 0.99
    : 0.97;

  const isTurningAction = gesture === 'turnBody';

  // Directional eye gaze locked toward speaker
  const baseEyeShiftX =
    facing === 'left' ? -3.1 : facing === 'right' ? 3.1 : 0;
  const eyeShiftY = mood === 'thinking' ? -1.7 + gazeY * 0.45 : gazeY * 0.85;

  // Gentle 2.5D head/body turn parallax
  const baseFaceTurnX = facing === 'left' ? -4.2 : facing === 'right' ? 4.2 : 0;
  const baseEarTurnX = facing === 'left' ? 1.9 : facing === 'right' ? -1.9 : 0;
  const baseHairTurnX = facing === 'left' ? -1.8 : facing === 'right' ? 1.8 : 0;
  const baseTorsoTurnX = facing === 'left' ? -2.0 : facing === 'right' ? 2.0 : 0;
  const turnScaleTarget = facing === 'center' ? 1 : 0.97;

  const eyeShiftAnim = isTurningAction
    ? { x: [-3.4, 3.4, -3.4], y: eyeShiftY }
    : { x: baseEyeShiftX, y: eyeShiftY };
  const eyeShiftTransition = isTurningAction
    ? { repeat: Infinity, duration: 2.2 * tempo, ease: 'easeInOut' as const }
    : { duration: 0.3, ease: 'easeOut' as const };

  const faceTurnAnim = isTurningAction ? { x: [-6, 6, -6] } : { x: baseFaceTurnX };
  const earTurnAnim = isTurningAction ? { x: [2.4, -2.4, 2.4] } : { x: baseEarTurnX };
  const hairTurnAnim = isTurningAction ? { x: [-2.4, 2.4, -2.4] } : { x: baseHairTurnX };
  const torsoTurnAnim = isTurningAction ? { x: [-3, 3, -3] } : { x: baseTorsoTurnX };
  const bodyTurnTransition = isTurningAction
    ? { repeat: Infinity, duration: 2.2 * tempo, ease: 'easeInOut' as const }
    : { type: 'spring' as const, stiffness: 135, damping: 20 };

  const eyeRx = mood === 'surprised' ? 8.2 : 7.4;
  const eyeRy = mood === 'surprised' ? 9.3 : 8.1;

  const bodyLeanDeg =
    gesture === 'reactSurprise'
      ? facing === 'right'
        ? -3.5
        : facing === 'left'
        ? 3.5
        : -2.5
      : gesture === 'leanIn'
      ? facing === 'right'
        ? 4.2
        : facing === 'left'
        ? -4.2
        : 2.0
      : gesture === 'crossArms'
      ? facing === 'right'
        ? -1.4
        : facing === 'left'
        ? 1.4
        : 0
      : gesture === 'handsOnHips'
      ? 0
      : gesture === 'dance'
      ? 0
      : isActive
      ? facing === 'right'
        ? 1.8
        : facing === 'left'
        ? -1.8
        : 0
      : facing === 'right'
      ? 2.8
      : facing === 'left'
      ? -2.8
      : 0;

  const baseHeadTilt =
    gesture === 'scratchHead'
      ? -5.2
      : gesture === 'lookAtWatch'
      ? facing === 'left'
        ? -4.8
        : 4.8
      : gesture === 'handOnHeart'
      ? 3.0
      : gesture === 'leanIn'
      ? facing === 'right'
        ? 3.8
        : facing === 'left'
        ? -3.8
        : 2.4
      : gesture === 'thumbsUp'
      ? 2.4
      : mood === 'question'
      ? 4.6
      : mood === 'thinking' || mood === 'worried'
      ? -4.4
      : mood === 'laugh'
      ? 3.2
      : gesture === 'cheer'
      ? -2.0
      : isTalking
      ? -1.2
      : 0;
  const reactGradUid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const headTilt = Number((baseHeadTilt * p.headTiltBias).toFixed(2));
  const gradId = `fb2-${reactGradUid}-${slotIndex}`;
  const listenerNodAngle = facing === 'right' ? 2.8 : facing === 'left' ? -2.8 : 1.4;
  const breatheDuration = (3.1 + slotIndex * 0.35) * tempo;

  // ONLY allow the whole body / feet to leave the ground on real jump/step actions!
  // During talking/explaining/listening, shoes stay firmly planted on the floor plane!
  const isAirborneAction =
    isEntering ||
    gesture === 'cheer' ||
    gesture === 'dance' ||
    gesture === 'sport' ||
    gesture === 'reactSurprise';

  const bodyJumpY = isEntering
    ? [0, -9 * bounce, 0]
    : gesture === 'cheer'
    ? [0, -11 * bounce, 0, -8 * bounce, 0]
    : gesture === 'dance' || gesture === 'sport'
    ? [0, -7 * bounce, 0, -5.5 * bounce, 0]
    : gesture === 'reactSurprise'
    ? [0, -6 * bounce, 0]
    : 0;

  const jumpDuration = isEntering
    ? 0.36 * tempo
    : gesture === 'cheer'
    ? 0.62 * tempo
    : gesture === 'dance' || gesture === 'sport'
    ? 0.52 * tempo
    : 0.5 * tempo;

  // Upper body breathing / expressive bounce while feet stay grounded!
  const torsoBobY = isAirborneAction
    ? 0
    : gesture === 'clap'
    ? [0, -2.2, 0]
    : gesture === 'countFingers'
    ? [0, -1.6, 0, -1.4, 0]
    : mood === 'laugh'
    ? [0, -2.6 * bounce, 0, -2.0 * bounce, 0]
    : isTalking
    ? [0, -2.1 * bounce, -0.4, -1.6 * bounce, 0]
    : [0, -1.1, 0];

  const torsoBobDuration = isTalking
    ? 0.9 * tempo
    : mood === 'laugh'
    ? 0.44 * tempo
    : gesture === 'clap'
    ? 0.42 * tempo
    : gesture === 'countFingers'
    ? 1.1 * tempo
    : breatheDuration;

  const dominantSide: 'left' | 'right' = facing === 'left' ? 'left' : 'right';

  const leftHandPose: HandPose =
    gesture === 'handsOnHips'
      ? 'fist'
      : gesture === 'thumbsUp' && dominantSide === 'left'
      ? 'thumbsUp'
      : gesture === 'point' && facing === 'left'
      ? 'point'
      : gesture === 'countFingers' && dominantSide !== 'left'
      ? 'point'
      : (gesture === 'wave' && dominantSide === 'left') ||
        gesture === 'doubleWave' ||
        gesture === 'cheer' ||
        gesture === 'clap' ||
        (gesture === 'countFingers' && dominantSide === 'left') ||
        (gesture === 'explain' && dominantSide === 'left') ||
        (gesture === 'talk' && dominantSide === 'left') ||
        gesture === 'shrug' ||
        gesture === 'reactSurprise' ||
        gesture === 'dance' ||
        (isTalking &&
          dominantSide === 'left' &&
          gesture !== 'think' &&
          gesture !== 'write' &&
          gesture !== 'crossArms' &&
          gesture !== 'handOnHeart' &&
          gesture !== 'lookAtWatch' &&
          gesture !== 'leanIn')
      ? 'open'
      : 'relaxed';

  const rightHandPose: HandPose =
    gesture === 'handsOnHips'
      ? 'fist'
      : gesture === 'thumbsUp' && dominantSide === 'right'
      ? 'thumbsUp'
      : gesture === 'point' && facing !== 'left'
      ? 'point'
      : gesture === 'countFingers' && dominantSide !== 'right'
      ? 'point'
      : (gesture === 'wave' && dominantSide === 'right') ||
        gesture === 'doubleWave' ||
        gesture === 'cheer' ||
        gesture === 'clap' ||
        (gesture === 'countFingers' && dominantSide === 'right') ||
        (gesture === 'explain' && dominantSide === 'right') ||
        (gesture === 'talk' && dominantSide === 'right') ||
        gesture === 'shrug' ||
        gesture === 'reactSurprise' ||
        gesture === 'dance' ||
        (isTalking &&
          dominantSide === 'right' &&
          gesture !== 'think' &&
          gesture !== 'write' &&
          gesture !== 'crossArms' &&
          gesture !== 'scratchHead' &&
          gesture !== 'handOnHeart' &&
          gesture !== 'lookAtWatch' &&
          gesture !== 'leanIn')
      ? 'open'
      : 'relaxed';

  const leanShiftX =
    gesture === 'leanIn'
      ? facing === 'right'
        ? 4
        : facing === 'left'
        ? -4
        : 0
      : isActive
      ? 0
      : gesture === 'reactSurprise'
      ? facing === 'right'
        ? -5
        : 5
      : facing === 'right'
      ? 5
      : facing === 'left'
      ? -5
      : 0;

  // Directional cast shadow offset opposite the window/sun light
  const shadowShiftX = lightFrom === 'left' ? 14 : lightFrom === 'right' ? -14 : 0;

  const emoteGlyph =
    gesture === 'wave' || gesture === 'doubleWave'
      ? '👋'
      : gesture === 'thumbsUp'
      ? '👍'
      : gesture === 'handOnHeart'
      ? '♥'
      : gesture === 'lookAtWatch'
      ? '⌚'
      : gesture === 'scratchHead'
      ? '?'
      : gesture === 'countFingers'
      ? '1·2'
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
      ? 'bg-sky-100 text-sky-900 border-[#36241B]'
      : mood === 'surprised'
      ? 'bg-rose-400 text-white border-[#36241B]'
      : mood === 'thinking'
      ? 'bg-[#FFFDF8] text-[#36241B] border-[#36241B]'
      : 'bg-amber-300 text-[#36241B] border-[#36241B]';

  const shouldShowEmote = Boolean(emoteGlyph && (isActive || gesture !== 'idle'));

  return (
    <motion.div
      initial={isEntering ? { x: 110, opacity: 0 } : false}
      animate={{
        x: positioned ? 0 : leanShiftX,
        y: positioned ? 0 : depthOffsetY,
        scale: positioned ? 1 : scaleBase,
        opacity: 1,
      }}
      transition={{
        x: isEntering
          ? { duration: 1.0, ease: 'easeOut' }
          : { type: 'spring', stiffness: 160, damping: 20 },
        y: { type: 'spring', stiffness: 160, damping: 20 },
        opacity: { duration: 0.35 },
        scale: { type: 'spring', stiffness: 200, damping: 22 },
      }}
      style={{ transformOrigin: 'bottom center' }}
      className={`relative flex flex-col items-center select-none will-change-transform ${
        positioned ? 'w-full h-full' : ''
      } ${isActive ? 'z-20' : 'z-10'}`}
    >
      {/* Floating storybook emote chip */}
      <AnimatePresence mode="wait">
        {shouldShowEmote && emoteGlyph && (
          <motion.div
            key={`${turnKey}-${look.name}-${gesture}-${mood}`}
            initial={{ opacity: 0, y: 8, scale: 0.55 }}
            animate={{
              opacity: isActive ? [0, 1, 1, 0.92] : [0, 0.92, 0.8],
              y: [0, -7, -12, -16],
              scale: isActive ? [0.75, 1.12, 1] : [0.65, 0.9, 0.85],
            }}
            exit={{ opacity: 0, y: -20, scale: 0.5 }}
            transition={{ duration: isActive ? 1.35 : 1.15, ease: 'easeOut' }}
            aria-hidden="true"
            className={`absolute -top-3 z-30 pointer-events-none ${
              facing === 'right' ? 'right-1 sm:right-2' : 'left-1 sm:left-2'
            }`}
          >
            <span
              className={`inline-flex items-center justify-center rounded-full border-2 shadow-sm font-black ${emoteBgClass} ${
                isActive
                  ? 'min-w-[22px] h-[22px] sm:min-w-[26px] sm:h-[26px] px-1 text-[11px] sm:text-xs'
                  : 'min-w-[18px] h-[18px] sm:min-w-[21px] sm:h-[21px] px-1 text-[9px] sm:text-[10px]'
              }`}
            >
              {emoteGlyph}
            </span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Soft warm spotlight halo behind active speaker */}
      {isActive && (
        <motion.div
          aria-hidden="true"
          animate={
            isTalking
              ? { opacity: [0.18, 0.36, 0.18], scale: [0.96, 1.04, 0.96] }
              : { opacity: 0.18, scale: 1 }
          }
          transition={isTalking ? { repeat: Infinity, duration: 1.4, ease: 'easeInOut' } : undefined}
          className="absolute bottom-4 w-20 h-36 sm:w-28 sm:h-48 rounded-full bg-amber-100/55 blur-2xl pointer-events-none"
        />
      )}

      {/* viewBox cropped tightly to 0 0 180 266 so the rubber outsole (y=265.5) sits flush on y=bottom! */}
      <svg
        viewBox="0 0 180 266"
        className={`relative overflow-visible transition-[filter] duration-300 ${
          positioned
            ? 'w-full h-full'
            : 'w-[116px] h-[171px] sm:w-[162px] sm:h-[240px] md:w-[178px] md:h-[263px]'
        } ${
          isActive
            ? 'brightness-[1.01] saturate-[1.03]'
            : 'brightness-[0.94] saturate-[0.90]'
        }`}
      >
        <defs>
          {/* Warm skin shading matching directional light */}
          <radialGradient
            id={`${gradId}-skin`}
            cx={lightFrom === 'right' ? '64%' : '36%'}
            cy="34%"
            r="68%"
          >
            <stop offset="0%" stopColor={look.skinBase} stopOpacity="1" />
            <stop offset="68%" stopColor={look.skinBase} stopOpacity="1" />
            <stop offset="100%" stopColor={look.skinShadow} stopOpacity="1" />
          </radialGradient>

          <linearGradient id={`${gradId}-skin-lin`} x1="0" y1="0" x2="1" y2="0.4">
            <stop offset="0%" stopColor={lightFrom === 'right' ? look.skinShadow : look.skinBase} />
            <stop offset="55%" stopColor={look.skinBase} />
            <stop offset="100%" stopColor={lightFrom === 'right' ? look.skinBase : look.skinShadow} />
          </linearGradient>

          {/* Soft cylindrical garment shading */}
          <linearGradient id={`${gradId}-outfit`} x1="0" y1="0" x2="1" y2="0.15">
            <stop offset="0%" stopColor={lightFrom === 'right' ? look.outfitShade : look.outfitPrimary} />
            <stop offset="50%" stopColor={look.outfitPrimary} />
            <stop offset="100%" stopColor={lightFrom === 'right' ? look.outfitPrimary : look.outfitShade} />
          </linearGradient>

          <linearGradient id={`${gradId}-pants`} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor={lightFrom === 'right' ? look.pantsShade : look.pantsColor} />
            <stop offset="55%" stopColor={look.pantsColor} />
            <stop offset="100%" stopColor={lightFrom === 'right' ? look.pantsColor : look.pantsShade} />
          </linearGradient>

          {/* Multi-stop glossy hair gradient */}
          <linearGradient id={`${gradId}-hair`} x1="0" y1="0" x2="0.2" y2="1">
            <stop offset="0%" stopColor={look.hairHighlight} />
            <stop offset="42%" stopColor={look.hairBase} />
            <stop offset="100%" stopColor={INK} stopOpacity="0.95" />
          </linearGradient>

          {/* Layered iris depth */}
          <radialGradient id={`${gradId}-iris`} cx="45%" cy="35%" r="65%">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.22" />
            <stop offset="38%" stopColor={look.eyeColor} />
            <stop offset="100%" stopColor={INK} stopOpacity="0.92" />
          </radialGradient>

          {/* Soft radial cheek blush */}
          <radialGradient id={`${gradId}-blush`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#F0717E" stopOpacity="0.85" />
            <stop offset="65%" stopColor="#F4949D" stopOpacity="0.4" />
            <stop offset="100%" stopColor="#F4949D" stopOpacity="0" />
          </radialGradient>

          {/* Soft ground contact & cast shadow gradients */}
          <radialGradient id={`${gradId}-shadow`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor={floorShadowColor} stopOpacity="0.52" />
            <stop offset="62%" stopColor={floorShadowColor} stopOpacity="0.24" />
            <stop offset="100%" stopColor={floorShadowColor} stopOpacity="0" />
          </radialGradient>

          <clipPath id={`${gradId}-eye-l`}>
            <ellipse cx="64" cy="64" rx={eyeRx - 0.5} ry={eyeRy - 0.5} />
          </clipPath>
          <clipPath id={`${gradId}-eye-r`}>
            <ellipse cx="96" cy="64" rx={eyeRx - 0.5} ry={eyeRy - 0.5} />
          </clipPath>
        </defs>

        {/* === FIXED FLOOR SHADOW LAYER (sits flush at y=265.5 outsole contact!) === */}
        <g pointerEvents="none">
          {/* Directional soft cast shadow opposite window/sun light */}
          <motion.ellipse
            cx={90 + shadowShiftX}
            cy="266"
            rx="50"
            ry="9.5"
            fill={`url(#${gradId}-shadow)`}
            animate={
              isAirborneAction
                ? { scaleX: [1, 0.82, 1], opacity: [0.62, 0.34, 0.62] }
                : { scaleX: 1, opacity: isActive ? 0.78 : 0.64 }
            }
            transition={
              isAirborneAction
                ? { repeat: isEntering ? 2 : Infinity, duration: jumpDuration, ease: 'easeInOut' }
                : { duration: 0.35 }
            }
            style={{ transformBox: 'view-box', originX: `${90 + shadowShiftX}px`, originY: '266px' }}
          />
          {/* Tight ambient occlusion shadow hugging directly under Left & Right soles */}
          <motion.ellipse
            cx="68.5"
            cy="265.6"
            rx="20.5"
            ry="4.0"
            fill={floorShadowColor}
            animate={
              isAirborneAction
                ? { scaleX: [1, 0.72, 1], opacity: [0.58, 0.18, 0.58] }
                : { scaleX: 1, opacity: 0.58 }
            }
            transition={
              isAirborneAction
                ? { repeat: isEntering ? 2 : Infinity, duration: jumpDuration, ease: 'easeInOut' }
                : undefined
            }
            style={{ transformBox: 'view-box', originX: '68.5px', originY: '265.6px' }}
          />
          <motion.ellipse
            cx="111.5"
            cy="265.6"
            rx="20.5"
            ry="4.0"
            fill={floorShadowColor}
            animate={
              isAirborneAction
                ? { scaleX: [1, 0.72, 1], opacity: [0.58, 0.18, 0.58] }
                : { scaleX: 1, opacity: 0.58 }
            }
            transition={
              isAirborneAction
                ? { repeat: isEntering ? 2 : Infinity, duration: jumpDuration, ease: 'easeInOut' }
                : undefined
            }
            style={{ transformBox: 'view-box', originX: '111.5px', originY: '265.6px' }}
          />
        </g>

        {/* === CHARACTER RIG (anchored cleanly at shoe sole line y = 265.5) === */}
        <motion.g
          animate={{
            y: bodyJumpY,
            rotate: isEntering
              ? [-1.2, 1.2, -1.2]
              : isTurningAction
              ? [-3.5, 3.5, -3.5]
              : bodyLeanDeg,
            scaleX: isTurningAction ? [0.94, 1, 0.94, 1, 0.94] : turnScaleTarget,
          }}
          transition={{
            y: isAirborneAction
              ? { repeat: isEntering ? 2 : Infinity, duration: jumpDuration, ease: 'easeInOut' }
              : { type: 'spring', stiffness: 180, damping: 22 },
            rotate: isEntering
              ? { repeat: 2, duration: 0.36, ease: 'easeInOut' }
              : isTurningAction
              ? { repeat: Infinity, duration: 2.2 * tempo, ease: 'easeInOut' }
              : { type: 'spring', stiffness: 145, damping: 20 },
            scaleX: isTurningAction
              ? { repeat: Infinity, duration: 2.2 * tempo, ease: 'easeInOut' }
              : { type: 'spring', stiffness: 145, damping: 20 },
          }}
          style={{ transformBox: 'view-box', originX: '90px', originY: '265.5px' }}
        >
          {/* Shift inner rig by +10 so center aligns at x=90 */}
          <g transform="translate(10, 0)">
            {/* === REAL-TIME 60FPS 2-BONE IK LEGS (soles locked flush at y = 265.5!) === */}
            <LiveIKLeg
              side="left"
              hipX={66}
              hipY={170}
              pantsFill={`url(#${gradId}-pants)`}
              pantsShade={look.pantsShade}
              skinFill={look.skinBase}
              shoePrimary={look.shoePrimary}
              shoeAccent={outfitTheme === 'sporty' ? '#EAB308' : look.shoeAccent}
              isSkirt={look.isSkirt}
              gesture={gesture}
              isTalking={isTalking}
              isEntering={isEntering}
              isActive={isActive}
              facing={facing}
              tempo={tempo}
              slotIndex={slotIndex}
              showSkeleton={showSkeleton}
            />
            <LiveIKLeg
              side="right"
              hipX={94}
              hipY={170}
              pantsFill={`url(#${gradId}-pants)`}
              pantsShade={look.pantsShade}
              skinFill={look.skinBase}
              shoePrimary={look.shoePrimary}
              shoeAccent={outfitTheme === 'sporty' ? '#EAB308' : look.shoeAccent}
              isSkirt={look.isSkirt}
              gesture={gesture}
              isTalking={isTalking}
              isEntering={isEntering}
              isActive={isActive}
              facing={facing}
              tempo={tempo}
              slotIndex={slotIndex}
              showSkeleton={showSkeleton}
            />

            {/* Pleated Skirt (Grace) / Tailored Waistband & Shorts Hip */}
            {look.isSkirt ? (
              <g>
                <path
                  d="M46 164 L114 164 L123 206 Q80 212 37 206 Z"
                  fill={`url(#${gradId}-pants)`}
                  stroke={INK}
                  strokeWidth="2.15"
                  strokeLinejoin="round"
                />
                {/* Alternating warm/cool pleats for woven skirt depth */}
                <path d="M56 166 L48 206 L61 208 L67 166 Z" fill="#FFFFFF" opacity="0.06" />
                <path d="M80 166 L80 209 L93 208 L93 166 Z" fill="#000000" opacity="0.12" />
                <path
                  d="M64 166 L58 206 M80 166 L80 209 M96 166 L102 206"
                  stroke={look.pantsShade}
                  strokeWidth="1.8"
                />
                {/* Soft hem highlight */}
                <path
                  d="M41 202.5 Q80 208 119 202.5"
                  fill="none"
                  stroke="#FFFFFF"
                  strokeWidth="1.3"
                  opacity="0.14"
                />
              </g>
            ) : (
              <g>
                <path
                  d="M47 163 L113 163 L111 182 Q80 186.5 49 182 Z"
                  fill={`url(#${gradId}-pants)`}
                  stroke={INK}
                  strokeWidth="2.05"
                  strokeLinejoin="round"
                />
                {/* Subtle trouser zip & seam */}
                <line x1="80" y1="169" x2="80" y2="181" stroke={INK} strokeWidth="1.2" opacity="0.35" />
                <path d="M52 170 Q60 174 63 166 M108 170 Q100 174 97 166" fill="none" stroke={INK} strokeWidth="1.15" opacity="0.28" />
              </g>
            )}

            {showSkeleton && (
              <g pointerEvents="none">
                <line x1="66" y1="170" x2="94" y2="170" stroke="#FDE047" strokeWidth="3.8" strokeLinecap="round" />
                <circle cx="80" cy="170" r="4.8" fill="#F59E0B" stroke="#0F172A" strokeWidth="1.6" />
              </g>
            )}

            {/* === UPPER BODY (weight-shift, ribcage breathing & expressive gestures while feet stay planted!) === */}
            <motion.g
              animate={
                isTurningAction
                  ? {
                      x: torsoTurnAnim.x,
                      y: torsoBobY,
                      rotate: [-2.6, 2.6, -2.6],
                      scaleX: [1, 1.012, 1],
                      scaleY: [1, 1.01, 1],
                    }
                  : isTalking
                  ? {
                      x: [baseTorsoTurnX - 1.2, baseTorsoTurnX + 1.3, baseTorsoTurnX - 0.8, baseTorsoTurnX + 1.0, baseTorsoTurnX - 1.2],
                      y: torsoBobY,
                      rotate: [-1.3, 1.5, -1.0, 1.2, -1.3],
                      scaleX: [1, 1.016, 1.004, 1.012, 1],
                      scaleY: [1, 1.013, 1.002, 1.01, 1],
                    }
                  : !isActive
                  ? {
                      x: [baseTorsoTurnX, baseTorsoTurnX + (facing === 'right' ? 0.9 : -0.9), baseTorsoTurnX],
                      y: torsoBobY,
                      rotate: [0, listenerNodAngle * 0.48, 0],
                      scaleX: [1, 1.013, 1],
                      scaleY: [1, 1.011, 1],
                    }
                  : {
                      x: torsoTurnAnim.x,
                      y: torsoBobY,
                      rotate: 0,
                      scaleX: [1, 1.013, 1],
                      scaleY: [1, 1.011, 1],
                    }
              }
              transition={
                isTurningAction
                  ? { repeat: Infinity, duration: 2.2 * tempo, ease: 'easeInOut' }
                  : {
                      x: isTalking
                        ? { repeat: Infinity, duration: 2.8 * tempo, ease: 'easeInOut' }
                        : !isActive
                        ? { repeat: Infinity, duration: (3.8 + slotIndex * 0.4) * tempo, ease: 'easeInOut' }
                        : bodyTurnTransition,
                      y: Array.isArray(torsoBobY)
                        ? { repeat: Infinity, duration: torsoBobDuration, ease: 'easeInOut' }
                        : { duration: 0.25 },
                      rotate: isTalking
                        ? { repeat: Infinity, duration: 1.85 * tempo, ease: 'easeInOut' }
                        : !isActive
                        ? { repeat: Infinity, duration: 3.8 + slotIndex * 0.4, ease: 'easeInOut' }
                        : { duration: 0.3 },
                      scaleX: { repeat: Infinity, duration: breatheDuration, ease: 'easeInOut' },
                      scaleY: { repeat: Infinity, duration: breatheDuration, ease: 'easeInOut' },
                    }
              }
              style={{ transformBox: 'view-box', originX: '80px', originY: '169px' }}
            >
              {/* Back hair silhouettes matching each character's painted portrait */}
              {look.hairStyle === 'grace' && (
                <motion.g
                  animate={isTalking || gesture === 'dance' ? { rotate: [-1.4, 1.4, -1.4] } : { rotate: [-0.6, 0.6, -0.6] }}
                  transition={{ repeat: Infinity, duration: breatheDuration * 0.9, ease: 'easeInOut' }}
                  style={{ transformBox: 'view-box', originX: '80px', originY: '58px' }}
                >
                  {/* Layered wavy chestnut curls cascading past shoulders */}
                  <path
                    d="M39 54 C28 68, 22 86, 28 100 C22 114, 24 132, 36 142 C46 150, 114 150, 124 142 C136 132, 138 114, 132 100 C138 86, 132 68, 121 54 Z"
                    fill={`url(#${gradId}-hair)`}
                    stroke={INK}
                    strokeWidth="2.0"
                    strokeLinejoin="round"
                  />
                  {/* Soft wavy hair locks & inner curl depth */}
                  <path
                    d="M34 86 C29 98, 33 114, 30 128 M40 100 C37 114, 41 128, 38 139 M126 86 C131 98, 127 114, 130 128 M120 100 C123 114, 119 128, 122 139"
                    fill="none"
                    stroke={INK}
                    strokeWidth="1.25"
                    strokeLinecap="round"
                    opacity="0.34"
                  />
                  <path
                    d="M34 78 C29 92, 35 104, 31 118 M126 78 C131 92, 125 104, 129 118"
                    fill="none"
                    stroke={look.hairHighlight}
                    strokeWidth="2.4"
                    strokeLinecap="round"
                    opacity="0.45"
                  />
                </motion.g>
              )}

              {/* Emma's lively high ponytail with mint ribbon peeking behind head */}
              {look.hairStyle === 'ponytail' && (
                <motion.g
                  animate={isTalking || gesture === 'dance' ? { rotate: [-2.4, 2.4, -2.4] } : { rotate: [-1.0, 1.0, -1.0] }}
                  transition={{ repeat: Infinity, duration: breatheDuration * 0.85, ease: 'easeInOut' }}
                  style={{ transformBox: 'view-box', originX: '108px', originY: '36px' }}
                >
                  <path
                    d="M104 28 C126 22, 138 44, 132 72 C128 84, 118 90, 112 80 C118 68, 116 48, 102 38 Z"
                    fill={`url(#${gradId}-hair)`}
                    stroke={INK}
                    strokeWidth="2.0"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M116 40 C123 48, 124 62, 120 74"
                    fill="none"
                    stroke={look.hairHighlight}
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    opacity="0.65"
                  />
                </motion.g>
              )}

              {/* Maya's voluminous curly cloud hair silhouette */}
              {look.hairStyle === 'curly' && (
                <g>
                  <circle cx="44" cy="58" r="17" fill={`url(#${gradId}-hair)`} stroke={INK} strokeWidth="2.0" />
                  <circle cx="116" cy="58" r="17" fill={`url(#${gradId}-hair)`} stroke={INK} strokeWidth="2.0" />
                  <circle cx="41" cy="78" r="14" fill={`url(#${gradId}-hair)`} stroke={INK} strokeWidth="2.0" />
                  <circle cx="119" cy="78" r="14" fill={`url(#${gradId}-hair)`} stroke={INK} strokeWidth="2.0" />
                  <circle cx="48" cy="40" r="16" fill={`url(#${gradId}-hair)`} stroke={INK} strokeWidth="2.0" />
                  <circle cx="112" cy="40" r="16" fill={`url(#${gradId}-hair)`} stroke={INK} strokeWidth="2.0" />
                </g>
              )}

              {/* Chloe's neat top bun behind crown */}
              {look.hairStyle === 'bun' && (
                <g>
                  <circle cx="80" cy="18" r="15.5" fill={`url(#${gradId}-hair)`} stroke={INK} strokeWidth="2.0" />
                  <path d="M70 15 Q80 8 90 15" fill="none" stroke={look.hairHighlight} strokeWidth="2.6" strokeLinecap="round" opacity="0.65" />
                  <path d="M67 27 Q80 23 93 27" fill="none" stroke={look.outfitAccent} strokeWidth="3.8" strokeLinecap="round" />
                </g>
              )}

              {/* Daniel's tousled nape curls & hoodie hood peeking behind shoulders */}
              {look.hairStyle === 'daniel' && (
                <g>
                  {/* Soft draped navy hoodie hood */}
                  <path
                    d="M46 112 C42 102, 54 96, 68 100 L92 100 C106 96, 118 102, 114 112 C110 121, 50 121, 46 112 Z"
                    fill={look.outfitShade}
                    stroke={INK}
                    strokeWidth="2.0"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M52 104 Q62 110 68 106 M108 104 Q98 110 92 106"
                    fill="none"
                    stroke={INK}
                    strokeWidth="1.2"
                    opacity="0.38"
                    strokeLinecap="round"
                  />
                </g>
              )}

              {/* Finn's vintage olive-tan canvas backpack behind shoulders */}
              {look.hasBackpack && (
                <g>
                  {/* Top leather grab loop peeking cleanly behind left shoulder */}
                  <path
                    d="M44 111 C40 100, 52 97, 56 108"
                    fill="none"
                    stroke="#6B4D31"
                    strokeWidth="3.4"
                    strokeLinecap="round"
                  />
                  <path
                    d="M44 111 C40 100, 52 97, 56 108"
                    fill="none"
                    stroke={INK}
                    strokeWidth="1.25"
                    strokeLinecap="round"
                  />
                  <rect
                    x="30"
                    y="108"
                    width="100"
                    height="58"
                    rx="17"
                    fill="#9D815A"
                    stroke={INK}
                    strokeWidth="2.05"
                  />
                  <rect x="34" y="112" width="92" height="14" rx="7" fill="#BCA077" opacity="0.48" />
                  <path d="M36 128 Q80 132 124 128" fill="none" stroke={INK} strokeWidth="1.2" opacity="0.28" />
                </g>
              )}

              {/* Left Continuous 2-Pass IK Arm (zero elbow kink or snap!) */}
              <SeamlessBezArm
                side="left"
                shoulderX={47}
                shoulderY={123}
                sleeveColor={lightFrom === 'right' ? look.outfitShade : look.outfitPrimary}
                cuffColor={outfitTheme === 'sporty' ? '#EAB308' : look.outfitShade}
                skinFill={look.skinBase}
                skinShade={look.skinShadow}
                rimColor={rimColor}
                showRim={lightFrom === 'left'}
                gesture={gesture}
                isTalking={isTalking}
                isEntering={isEntering}
                facing={facing}
                swing={swing}
                tempo={tempo}
                handPose={leftHandPose}
                speechEnergy={speechEnergy}
                showSkeleton={showSkeleton}
              />

              {/* Sculpted Torso with Soft Cylindrical Shading & Ribbed Hem */}
              <path
                d="M46 169 C45 133, 50 113, 80 113 C110 113, 115 133, 114 169 Z"
                fill={`url(#${gradId}-outfit)`}
                stroke={INK}
                strokeWidth="2.2"
                strokeLinejoin="round"
              />
              {/* Soft sweater ribbed waist hem */}
              <path
                d="M46.5 162.5 Q80 165.5 113.5 162.5 L113.8 169 Q80 171.5 46.2 169 Z"
                fill={look.outfitShade}
                stroke={INK}
                strokeWidth="1.5"
                opacity="0.78"
              />
              {/* Subtle directional rim edge on lit shoulder */}
              <path
                d={
                  lightFrom === 'right'
                    ? 'M100 117 C110 123, 111.5 135, 112 152'
                    : 'M60 117 C50 123, 48.5 135, 48 152'
                }
                fill="none"
                stroke={rimColor}
                strokeWidth="2.1"
                strokeLinecap="round"
                opacity="0.34"
              />

              {/* Anchored Neck — rises cleanly from INSIDE the collar/sweater opening (no bottom seam, never detaches on head tilt!) */}
              <g>
                {/* Inner shirt/sweater neckline opening shadow behind neck base */}
                <path d="M64 113 Q80 123 96 113 Q80 108 64 113 Z" fill={look.outfitShade} opacity="0.55" />
                {/* Neck cylinder extending from deep behind chin (y=88) cleanly into garment collar (y=119) */}
                <path d="M71.5 88 L88.5 88 L89.5 119 L70.5 119 Z" fill={`url(#${gradId}-skin-lin)`} />
                {/* Side ink edges only — zero top/bottom horizontal line! */}
                <path
                  d="M71.5 92 L70.6 114.5 M88.5 92 L89.4 114.5"
                  fill="none"
                  stroke={INK}
                  strokeWidth="1.95"
                  strokeLinecap="round"
                />
                {/* Soft curved under-chin cast shadow onto upper neck */}
                <path d="M71.3 97.5 Q80 107.5 88.7 97.5 L89 104 Q80 113 71 104 Z" fill={look.skinShadow} opacity="0.72" />
              </g>

              {/* Character-specific portrait-matched outfits layered cleanly IN FRONT of neck base */}
              {look.hairStyle === 'daniel' && (
                <g>
                  {/* Crisp white crew undershirt with yellow neck rib inside hoodie */}
                  <path
                    d="M64 112 Q80 121 96 112 L80 143 Z"
                    fill="#FFFDF8"
                    stroke={INK}
                    strokeWidth="1.7"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M65.5 113 Q80 122 94.5 113"
                    fill="none"
                    stroke={look.outfitAccent}
                    strokeWidth="3.6"
                    strokeLinecap="round"
                  />
                  <path
                    d="M65.5 113 Q80 122 94.5 113"
                    fill="none"
                    stroke={INK}
                    strokeWidth="1.2"
                    strokeLinecap="round"
                    opacity="0.5"
                  />
                  {/* Draped zip-up hoodie lapel folds */}
                  <path
                    d="M62 112 L79.5 144 M98 112 L80.5 144"
                    fill="none"
                    stroke={INK}
                    strokeWidth="2.1"
                    strokeLinecap="round"
                  />
                  <path
                    d="M63 113.5 L67 120.5 M97 113.5 L93 120.5"
                    fill="none"
                    stroke={look.outfitAccent}
                    strokeWidth="2.3"
                    strokeLinecap="round"
                  />
                  {/* Silver metal zipper track + pull */}
                  <line x1="80" y1="144" x2="80" y2="168.5" stroke="#CBD5E1" strokeWidth="2.5" />
                  <line x1="80" y1="144" x2="80" y2="168.5" stroke={INK} strokeWidth="0.9" opacity="0.55" />
                  <rect x="78" y="142.5" width="4" height="5.2" rx="1" fill="#E2E8F0" stroke={INK} strokeWidth="1.05" />
                  <line x1="80" y1="147.7" x2="80" y2="151.5" stroke="#94A3B8" strokeWidth="1.6" strokeLinecap="round" />
                  {/* Twin hoodie drawstrings with gold aglets */}
                  <path d="M70 120 C68 129, 68 136, 69 141" fill="none" stroke={look.outfitShade} strokeWidth="2.1" strokeLinecap="round" />
                  <path d="M70 120 C68 129, 68 136, 69 141" fill="none" stroke={INK} strokeWidth="0.8" opacity="0.55" strokeLinecap="round" />
                  <rect x="67.8" y="140.5" width="2.4" height="3.8" rx="0.8" fill={look.outfitAccent} stroke={INK} strokeWidth="0.8" />
                  <path d="M90 120 C92 129, 92 136, 91 141" fill="none" stroke={look.outfitShade} strokeWidth="2.1" strokeLinecap="round" />
                  <path d="M90 120 C92 129, 92 136, 91 141" fill="none" stroke={INK} strokeWidth="0.8" opacity="0.55" strokeLinecap="round" />
                  <rect x="89.8" y="140.5" width="2.4" height="3.8" rx="0.8" fill={look.outfitAccent} stroke={INK} strokeWidth="0.8" />
                  {/* Kangaroo front pocket seams */}
                  <path d="M51 162 L57 150 L73 150 M109 162 L103 150 L87 150" fill="none" stroke={INK} strokeWidth="1.35" opacity="0.34" strokeLinecap="round" strokeLinejoin="round" />
                  {/* Subtle torso cloth creases */}
                  <path d="M50 132 Q54 139 51 144 M110 132 Q106 139 109 144" fill="none" stroke={INK} strokeWidth="1.1" opacity="0.22" strokeLinecap="round" />
                </g>
              )}

              {look.hairStyle === 'grace' && (
                <g>
                  {/* Crisp white collared button-up shirt peeking inside cardigan V-neck */}
                  <path d="M64 112.5 L80 144.5 L96 112.5 Q80 119 64 112.5 Z" fill="#FFFDF8" stroke={INK} strokeWidth="1.65" strokeLinejoin="round" />
                  {/* Delicate gold chain + tiny heart pendant resting on collarbone */}
                  <path d="M72.5 113.5 Q80 124 87.5 113.5" fill="none" stroke="#B78A52" strokeWidth="1.05" opacity="0.85" />
                  <path
                    d="M80 121.6 C79.2 120.4, 77.6 121, 78.2 122.4 L80 124.2 L81.8 122.4 C82.4 121, 80.8 120.4, 80 121.6 Z"
                    fill="#E5B97C"
                    stroke={INK}
                    strokeWidth="0.7"
                  />
                  {/* Tiny shirt pearl button */}
                  <circle cx="80" cy="133" r="1.4" fill="#FFFDF8" stroke={INK} strokeWidth="0.8" />
                  {/* Pointed white shirt collar wings overlapping neck cleanly */}
                  <path
                    d="M61 112.5 C64 122.5, 72 125.5, 79 119.5 C76 112, 70 109.5, 65 111 Z"
                    fill="#FFFDF8"
                    stroke={INK}
                    strokeWidth="1.7"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M99 112.5 C96 122.5, 88 125.5, 81 119.5 C84 112, 90 109.5, 95 111 Z"
                    fill="#FFFDF8"
                    stroke={INK}
                    strokeWidth="1.7"
                    strokeLinejoin="round"
                  />
                  {/* Ribbed cardigan V-neck placket */}
                  <path
                    d="M61.5 113 L80 146 L98.5 113"
                    fill="none"
                    stroke={look.outfitShade}
                    strokeWidth="4.4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M61.5 113 L80 146 L98.5 113"
                    fill="none"
                    stroke={INK}
                    strokeWidth="1.4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  {/* Center button placket + wooden round buttons */}
                  <line x1="80" y1="146" x2="80" y2="168" stroke={look.outfitShade} strokeWidth="4.2" />
                  <line x1="77.9" y1="146" x2="77.9" y2="168" stroke={INK} strokeWidth="1.05" opacity="0.5" />
                  <line x1="82.1" y1="146" x2="82.1" y2="168" stroke={INK} strokeWidth="1.05" opacity="0.5" />
                  <circle cx="80" cy="150.5" r="2.9" fill="#C99252" stroke={INK} strokeWidth="1.15" />
                  <circle cx="79.2" cy="150.5" r="0.45" fill={INK} />
                  <circle cx="80.8" cy="150.5" r="0.45" fill={INK} />
                  <circle cx="80" cy="160.5" r="2.9" fill="#C99252" stroke={INK} strokeWidth="1.15" />
                  <circle cx="79.2" cy="160.5" r="0.45" fill={INK} />
                  <circle cx="80.8" cy="160.5" r="0.45" fill={INK} />
                  {/* Subtle cable-knit texture strokes */}
                  <path
                    d="M55 128 C53 132, 57 135, 55 139 M63 134 C61 138, 65 141, 63 145 M105 128 C107 132, 103 135, 105 139 M97 134 C99 138, 95 141, 97 145"
                    fill="none"
                    stroke={look.outfitShade}
                    strokeWidth="1.35"
                    strokeLinecap="round"
                    opacity="0.62"
                  />
                  {/* Cozy front pocket flaps */}
                  <path d="M51 151 Q58 149 65 151 L65 159 Q58 161 51 159 Z" fill={look.outfitShade} opacity="0.34" />
                  <path d="M95 151 Q102 149 109 151 L109 159 Q102 161 95 159 Z" fill={look.outfitShade} opacity="0.34" />
                </g>
              )}

              {look.hairStyle !== 'daniel' && look.hairStyle !== 'grace' && look.hasCollar && (
                <g>
                  {/* Slate-blue button-up shirt peeking inside teal ribbed crewneck (Finn) */}
                  <path
                    d="M64 112 Q80 124 96 112 Q80 107 64 112 Z"
                    fill={look.outfitAccent}
                    stroke={INK}
                    strokeWidth="1.5"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M61 112.5 L79.5 123.5 L72 108.5 Z"
                    fill={look.outfitAccent}
                    stroke={INK}
                    strokeWidth="1.65"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M99 112.5 L80.5 123.5 L88 108.5 Z"
                    fill={look.outfitAccent}
                    stroke={INK}
                    strokeWidth="1.65"
                    strokeLinejoin="round"
                  />
                  {/* Thick ribbed teal sweater crewneck band wrapping IN FRONT of shirt collar */}
                  <path
                    d="M59 114 Q80 128 101 114"
                    fill="none"
                    stroke={look.outfitShade}
                    strokeWidth="6.2"
                    strokeLinecap="round"
                  />
                  <path
                    d="M59 114 Q80 128 101 114"
                    fill="none"
                    stroke={INK}
                    strokeWidth="1.45"
                    strokeLinecap="round"
                  />
                  {/* Subtle knit rib lines on collar & chest */}
                  <path
                    d="M66 116 L65 120.5 M73 118.5 L72.5 123 M80 119.5 L80 124 M87 118.5 L87.5 123 M94 116 L95 120.5"
                    fill="none"
                    stroke={INK}
                    strokeWidth="1.0"
                    opacity="0.34"
                    strokeLinecap="round"
                  />
                  <path d="M56 136 Q59 144 55 152 M104 136 Q101 144 105 152" fill="none" stroke={INK} strokeWidth="1.15" opacity="0.2" strokeLinecap="round" />
                </g>
              )}

              {look.hairStyle !== 'daniel' && look.hairStyle !== 'grace' && !look.hasCollar && (
                <path
                  d="M66 112.5 Q80 120 94 112.5"
                  fill="none"
                  stroke={INK}
                  strokeWidth="2.0"
                  strokeLinecap="round"
                />
              )}

              {look.hasBackpack && (
                <g>
                  {/* Stitched vintage canvas-leather backpack straps with cross-box & brass buckles */}
                  <path d="M51 112 C48.5 133, 48.5 150, 52 167.5" fill="none" stroke="#B6956C" strokeWidth="9.0" strokeLinecap="round" />
                  <path d="M51 112 C48.5 133, 48.5 150, 52 167.5" fill="none" stroke={INK} strokeWidth="1.8" strokeLinecap="round" />
                  <rect x="46" y="131" width="9.5" height="8" rx="1" fill="#A07F56" stroke={INK} strokeWidth="0.9" opacity="0.7" />
                  <path d="M46.8 131.8 L54.7 138.2 M54.7 131.8 L46.8 138.2" stroke={INK} strokeWidth="0.7" opacity="0.45" />
                  <rect x="46.2" y="143" width="9.0" height="5.0" rx="1.2" fill="#8C735B" stroke={INK} strokeWidth="1.15" />
                  <rect x="48.2" y="144.4" width="5.0" height="2.2" rx="0.5" fill="#D4C2A5" />

                  <path d="M109 112 C111.5 133, 111.5 150, 108 167.5" fill="none" stroke="#B6956C" strokeWidth="9.0" strokeLinecap="round" />
                  <path d="M109 112 C111.5 133, 111.5 150, 108 167.5" fill="none" stroke={INK} strokeWidth="1.8" strokeLinecap="round" />
                  <rect x="104.5" y="131" width="9.5" height="8" rx="1" fill="#A07F56" stroke={INK} strokeWidth="0.9" opacity="0.7" />
                  <path d="M105.3 131.8 L113.2 138.2 M113.2 131.8 L105.3 138.2" stroke={INK} strokeWidth="0.7" opacity="0.45" />
                  <rect x="104.8" y="143" width="9.0" height="5.0" rx="1.2" fill="#8C735B" stroke={INK} strokeWidth="1.15" />
                  <rect x="106.8" y="144.4" width="5.0" height="2.2" rx="0.5" fill="#D4C2A5" />
                </g>
              )}

              {/* Contextual Lesson Outfit Accents */}
              {outfitTheme === 'sporty' && (
                <g pointerEvents="none">
                  <path d="M46 132 L114 148" stroke="#FDE047" strokeWidth="5.5" opacity="0.88" />
                  <circle cx="98" cy="134" r="4.8" fill="#FFFDF8" stroke={INK} strokeWidth="1.4" />
                </g>
              )}
              {outfitTheme === 'artistic' && (
                <g pointerEvents="none">
                  <rect x="64" y="138" width="32" height="20" rx="4" fill="#FEF3D2" stroke={INK} strokeWidth="1.5" opacity="0.92" />
                  <circle cx="72" cy="148" r="2.7" fill="#E0524D" />
                  <circle cx="80" cy="148" r="2.7" fill="#3B82C4" />
                  <circle cx="88" cy="148" r="2.7" fill="#2CA17A" />
                </g>
              )}
              {outfitTheme === 'cozy' && (
                <g pointerEvents="none">
                  {/* Scarf wraps smoothly IN FRONT of neck base */}
                  <path d="M56 112.5 Q80 124 104 112.5" fill="none" stroke="#E5A235" strokeWidth="9.0" strokeLinecap="round" />
                  <path d="M56 112.5 Q80 124 104 112.5" fill="none" stroke={INK} strokeWidth="1.5" strokeLinecap="round" opacity="0.4" />
                  <path d="M90 116.5 L95 142" stroke="#D98B26" strokeWidth="6.5" strokeLinecap="round" />
                  <line x1="92" y1="142" x2="92" y2="146" stroke={INK} strokeWidth="1.4" strokeLinecap="round" />
                  <line x1="95" y1="142" x2="95" y2="146" stroke={INK} strokeWidth="1.4" strokeLinecap="round" />
                  <line x1="98" y1="142" x2="98" y2="146" stroke={INK} strokeWidth="1.4" strokeLinecap="round" />
                </g>
              )}

              {showSkeleton && (
                <g pointerEvents="none">
                  {/* Articulated Spine: Pelvis -> Lumbar L3 -> Thorax T6 -> Sternum Manubrium */}
                  <line x1="80" y1="170" x2="80" y2="152" stroke="#FDE047" strokeWidth="3.4" strokeLinecap="round" />
                  <line x1="80" y1="152" x2="80" y2="134" stroke="#38BDF8" strokeWidth="3.4" strokeLinecap="round" />
                  <line x1="80" y1="134" x2="80" y2="120" stroke="#38BDF8" strokeWidth="3.4" strokeLinecap="round" />
                  {/* Subtle ribcage breathing contour guide */}
                  <ellipse cx="80" cy="136" rx="18" ry="12" fill="none" stroke="#FDE047" strokeWidth="1.2" strokeDasharray="3 2" opacity="0.55" />
                  <circle cx="80" cy="152" r="3.2" fill="#38BDF8" stroke="#0F172A" strokeWidth="1.35" />
                  <circle cx="80" cy="134" r="3.4" fill="#34D399" stroke="#0F172A" strokeWidth="1.35" />
                  <circle cx="80" cy="120" r="4.0" fill="#FDE047" stroke="#0F172A" strokeWidth="1.5" />
                </g>
              )}

              {/* Right Continuous 2-Pass IK Arm + Held Prop */}
              <SeamlessBezArm
                side="right"
                shoulderX={113}
                shoulderY={123}
                sleeveColor={lightFrom === 'right' ? look.outfitPrimary : look.outfitShade}
                cuffColor={outfitTheme === 'sporty' ? '#EAB308' : look.outfitShade}
                skinFill={look.skinBase}
                skinShade={look.skinShadow}
                rimColor={rimColor}
                showRim={lightFrom === 'right'}
                gesture={gesture}
                isTalking={isTalking}
                isEntering={isEntering}
                facing={facing}
                swing={swing}
                tempo={tempo}
                handPose={rightHandPose}
                hasWristband={look.hairStyle === 'daniel'}
                handProp={isActive ? handProp : 'none'}
                speechEnergy={speechEnergy}
                showSkeleton={showSkeleton}
              />

              {/* In-front action accents */}
              {gesture === 'clap' && (
                <svg x="80" y="154" width="1" height="1" overflow="visible">
                  <motion.g
                    animate={{ scale: [0.85, 1.18, 0.85], opacity: [0.35, 1, 0.35] }}
                    transition={{ repeat: Infinity, duration: 0.38, ease: 'easeInOut' }}
                    style={{ originX: '0px', originY: '0px', transformBox: 'view-box' }}
                  >
                    <line x1="-22" y1="-10" x2="-13" y2="-4" stroke="#F59E0B" strokeWidth="2.8" strokeLinecap="round" />
                    <line x1="22" y1="-10" x2="13" y2="-4" stroke="#F59E0B" strokeWidth="2.8" strokeLinecap="round" />
                    <line x1="0" y1="-18" x2="0" y2="-10" stroke="#FDE047" strokeWidth="2.8" strokeLinecap="round" />
                  </motion.g>
                </svg>
              )}

              {gesture === 'write' && (
                <g transform="translate(60, 145)">
                  <rect x="0" y="0" width="24" height="30" rx="3" fill="#FFFDF7" stroke={INK} strokeWidth="1.9" />
                  <line x1="4" y1="8" x2="19" y2="8" stroke="#BCA994" strokeWidth="1.5" strokeLinecap="round" />
                  <line x1="4" y1="14" x2="17" y2="14" stroke="#BCA994" strokeWidth="1.5" strokeLinecap="round" />
                  <line x1="4" y1="20" x2="14" y2="20" stroke="#BCA994" strokeWidth="1.5" strokeLinecap="round" />
                  <motion.line
                    x1="12"
                    y1="18"
                    x2="25"
                    y2="6"
                    stroke="#E59824"
                    strokeWidth="3.2"
                    strokeLinecap="round"
                    animate={{ x: [-2, 3, -1, 2, -2], y: [1, -1, 0, -2, 1] }}
                    transition={{ repeat: Infinity, duration: 0.58, ease: 'easeInOut' }}
                  />
                </g>
              )}

              {/* === EXPRESSIVE STORYBOOK HEAD & FACE === */}
              <motion.g
                animate={{
                  rotate:
                    gesture === 'nod'
                      ? [headTilt, headTilt + listenerNodAngle * 1.35, headTilt - 1.2, headTilt + listenerNodAngle * 1.15, headTilt]
                      : gesture === 'dance'
                      ? [headTilt - 5, headTilt + 5, headTilt - 5]
                      : isTalking
                      ? [headTilt - 1.4, headTilt + 2.0, headTilt - 1.1, headTilt + 1.4, headTilt - 1.4]
                      : !isActive
                      ? [headTilt, headTilt + listenerNodAngle, headTilt]
                      : headTilt,
                }}
                transition={
                  gesture === 'nod'
                    ? { repeat: Infinity, duration: 0.98 * tempo, ease: 'easeInOut' }
                    : gesture === 'dance'
                    ? { repeat: Infinity, duration: 0.68 * tempo, ease: 'easeInOut' }
                    : isTalking
                    ? { repeat: Infinity, duration: 1.35 * tempo, ease: 'easeInOut' }
                    : !isActive
                    ? { repeat: Infinity, duration: (3.4 + slotIndex * 0.35) * tempo, ease: 'easeInOut' }
                    : { duration: 0.3 }
                }
                style={{ transformBox: 'view-box', originX: '80px', originY: '99px' }}
              >
                {/* Detailed Ears with inner helix curve + Grace's tiny silver stud earrings */}
                <motion.g animate={earTurnAnim} transition={bodyTurnTransition}>
                  <ellipse cx="42.5" cy="68" rx="6.6" ry="9.5" fill={look.skinShadow} stroke={INK} strokeWidth="1.9" />
                  <path d="M41.5 64 Q44.2 67 42.5 72" fill="none" stroke="#C58863" strokeWidth="1.35" strokeLinecap="round" />
                  <ellipse cx="117.5" cy="68" rx="6.6" ry="9.5" fill={look.skinBase} stroke={INK} strokeWidth="1.9" />
                  <path d="M118.5 64 Q115.8 67 117.5 72" fill="none" stroke="#C58863" strokeWidth="1.35" strokeLinecap="round" />
                  {look.hairStyle === 'grace' && (
                    <g>
                      <circle cx="42.8" cy="74.5" r="1.45" fill="#E2E8F0" stroke={INK} strokeWidth="0.7" />
                      <circle cx="117.2" cy="74.5" r="1.45" fill="#E2E8F0" stroke={INK} strokeWidth="0.7" />
                    </g>
                  )}
                </motion.g>

                {/* Softer tapered storybook head & jawline contour */}
                <path
                  d="M44.5 57 C44.5 29.5, 115.5 29.5, 115.5 57 C115.5 82, 102.5 101.5, 80 102.5 C57.5 101.5, 44.5 82, 44.5 57 Z"
                  fill={`url(#${gradId}-skin)`}
                  stroke={INK}
                  strokeWidth="2.05"
                />
                <path
                  d={
                    lightFrom === 'right'
                      ? 'M112.5 58 C112.5 76, 105 90, 93 97'
                      : 'M47.5 58 C47.5 76, 55 90, 67 97'
                  }
                  fill="none"
                  stroke={rimColor}
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  opacity="0.45"
                />

                {/* Tidy trimmed beard for adult teacher character (Mr. Carter) */}
                {look.hasBeard && (
                  <path
                    d="M49 71 C49 91, 61 102, 80 103 C99 102, 111 91, 111 71 C107 79, 101 84, 96 86 C93 93, 87 96, 80 96 C73 96, 67 93, 64 86 C59 84, 53 79, 49 71 Z"
                    fill={look.hairBase}
                    stroke={INK}
                    strokeWidth="1.5"
                    opacity="0.88"
                  />
                )}

                {/* Sweat drop when worried */}
                {mood === 'worried' && (
                  <motion.path
                    d="M111 42 C115 48, 115 53, 111 54 C107 53, 107 48, 111 42 Z"
                    fill="#7DD3FC"
                    stroke="#075985"
                    strokeWidth="1.4"
                    animate={{ y: [0, 5, 0], opacity: [0.65, 1, 0.65] }}
                    transition={{ repeat: Infinity, duration: 1.15, ease: 'easeInOut' }}
                  />
                )}

                {/* Unified Facial Plane */}
                <motion.g animate={faceTurnAnim} transition={bodyTurnTransition}>
                  {/* Soft radial cheek blush + delicate freckles */}
                  <ellipse
                    cx="55.5"
                    cy="76"
                    rx={mood === 'excited' || mood === 'laugh' ? 11 : 9.2}
                    ry={mood === 'excited' || mood === 'laugh' ? 6.2 : 5.2}
                    fill={`url(#${gradId}-blush)`}
                    opacity={Math.min(
                      0.82,
                      (mood === 'excited' || mood === 'laugh' || mood === 'happy' ? 0.72 : 0.42) * p.blushBoost
                    )}
                  />
                  <ellipse
                    cx="104.5"
                    cy="76"
                    rx={mood === 'excited' || mood === 'laugh' ? 11 : 9.2}
                    ry={mood === 'excited' || mood === 'laugh' ? 6.2 : 5.2}
                    fill={`url(#${gradId}-blush)`}
                    opacity={Math.min(
                      0.82,
                      (mood === 'excited' || mood === 'laugh' || mood === 'happy' ? 0.72 : 0.42) * p.blushBoost
                    )}
                  />
                  {look.freckles && (
                    <g fill="#A86036" opacity="0.48">
                      <circle cx="55" cy="73.5" r="0.95" />
                      <circle cx="59" cy="75.5" r="0.9" />
                      <circle cx="62" cy="72.5" r="0.85" />
                      <circle cx="98" cy="72.5" r="0.85" />
                      <circle cx="101.5" cy="75.5" r="0.9" />
                      <circle cx="105" cy="73.5" r="0.95" />
                    </g>
                  )}

                  {/* Expressive Layered Storybook Eyes */}
                  {mood === 'laugh' ? (
                    <g fill="none" stroke={INK} strokeWidth="3.0" strokeLinecap="round">
                      <path d="M55.5 66 Q64 56.5 72.5 66" />
                      <path d="M87.5 66 Q96 56.5 104.5 66" />
                    </g>
                  ) : (
                    <motion.g
                      animate={{ scaleY: [1, 1, 0.08, 1, 1] }}
                      transition={{
                        repeat: Infinity,
                        duration: p.blinkIntervalSec + slotIndex * 0.28,
                        times: [0, 0.92, 0.95, 0.98, 1],
                      }}
                      style={{ transformBox: 'view-box', originX: '80px', originY: '64px' }}
                    >
                      {/* Left Eye */}
                      <ellipse cx="64" cy="64" rx={eyeRx} ry={eyeRy} fill="#FFFDFC" stroke={INK} strokeWidth="1.8" />
                      <g clipPath={`url(#${gradId}-eye-l)`}>
                        {/* Soft upper eyelid shadow on sclera */}
                        <ellipse cx="64" cy="56" rx={eyeRx + 1} ry="4.5" fill="#94A3B8" opacity="0.22" />
                        <motion.g animate={eyeShiftAnim} transition={eyeShiftTransition}>
                          <circle cx="64" cy="64.5" r={mood === 'surprised' ? 3.4 : 4.7} fill={`url(#${gradId}-iris)`} />
                          <circle cx="64" cy="64.8" r={mood === 'surprised' ? 1.6 : 2.25} fill="#231712" />
                          <circle cx="62.2" cy="62" r="1.75" fill="#FFFFFF" />
                          <circle cx="65.7" cy="66.6" r="0.95" fill={mood === 'excited' ? '#FDE047' : '#FFFFFF'} opacity="0.85" />
                        </motion.g>
                      </g>
                      {/* Tapered Upper Lash Line */}
                      <path
                        d={`M${64 - eyeRx - 0.6} 61.8 Q64 ${64 - eyeRy - 2.2} ${64 + eyeRx + 0.5} 61.8`}
                        fill="none"
                        stroke={INK}
                        strokeWidth={look.eyelashes ? '2.9' : '2.35'}
                        strokeLinecap="round"
                      />

                      {/* Right Eye */}
                      <ellipse cx="96" cy="64" rx={eyeRx} ry={eyeRy} fill="#FFFDFC" stroke={INK} strokeWidth="1.8" />
                      <g clipPath={`url(#${gradId}-eye-r)`}>
                        <ellipse cx="96" cy="56" rx={eyeRx + 1} ry="4.5" fill="#94A3B8" opacity="0.22" />
                        <motion.g animate={eyeShiftAnim} transition={eyeShiftTransition}>
                          <circle cx="96" cy="64.5" r={mood === 'surprised' ? 3.4 : 4.7} fill={`url(#${gradId}-iris)`} />
                          <circle cx="96" cy="64.8" r={mood === 'surprised' ? 1.6 : 2.25} fill="#231712" />
                          <circle cx="94.2" cy="62" r="1.75" fill="#FFFFFF" />
                          <circle cx="97.7" cy="66.6" r="0.95" fill={mood === 'excited' ? '#FDE047' : '#FFFFFF'} opacity="0.85" />
                        </motion.g>
                      </g>
                      <path
                        d={`M${96 - eyeRx - 0.5} 61.8 Q96 ${64 - eyeRy - 2.2} ${96 + eyeRx + 0.6} 61.8`}
                        fill="none"
                        stroke={INK}
                        strokeWidth={look.eyelashes ? '2.9' : '2.35'}
                        strokeLinecap="round"
                      />

                      {look.eyelashes && (
                        <g stroke={INK} strokeWidth="2.1" strokeLinecap="round">
                          <path d="M56.2 60.5 L53 57.5 M57.8 58 L55.4 55.2" />
                          <path d="M103.8 60.5 L107 57.5 M102.2 58 L104.6 55.2" />
                        </g>
                      )}
                    </motion.g>
                  )}

                  {/* Tortoiseshell Round Glasses with warm mottled amber spots & crisp reflections (Finn) */}
                  {look.glasses && (
                    <g>
                      <circle cx="64" cy="64" r="11.4" fill="#E0F2FE" opacity="0.16" />
                      <circle cx="96" cy="64" r="11.4" fill="#E0F2FE" opacity="0.16" />
                      <path d="M57 58.5 L62.5 64 M89 58.5 L94.5 64" stroke="#FFFFFF" strokeWidth="1.8" opacity="0.62" strokeLinecap="round" />
                      <path d="M59.5 56.8 L61.5 58.8 M91.5 56.8 L93.5 58.8" stroke="#FFFFFF" strokeWidth="1.1" opacity="0.45" strokeLinecap="round" />
                      <g fill="none" stroke="#6B3A1D" strokeWidth="2.75">
                        <circle cx="64" cy="64" r="11.5" />
                        <circle cx="96" cy="64" r="11.5" />
                        <path d="M75.5 62.6 Q80 60.2 84.5 62.6" strokeWidth="2.5" />
                        <line x1="44.8" y1="62" x2="52.5" y2="63" />
                        <line x1="107.5" y1="63" x2="115.2" y2="62" />
                      </g>
                      {/* Subtle tortoiseshell flecks along frame rims */}
                      <g fill="#B87338" opacity="0.72">
                        <circle cx="55.5" cy="56" r="1.25" />
                        <circle cx="72" cy="72.5" r="1.15" />
                        <circle cx="88" cy="56" r="1.2" />
                        <circle cx="104.5" cy="72" r="1.15" />
                      </g>
                    </g>
                  )}

                  {/* Soft sculpted nose + tiny nostril shading + warm bridge highlight */}
                  <ellipse cx="78.8" cy="75.8" rx="3.4" ry="1.8" fill={look.skinShadow} opacity="0.42" />
                  <path
                    d="M78.6 71.2 Q82.2 76.2 77.2 77.1"
                    fill="none"
                    stroke="#B36E48"
                    strokeWidth="1.95"
                    strokeLinecap="round"
                  />
                  <ellipse cx="78.5" cy="74.4" rx="1.8" ry="1.0" fill="#FFF2E6" opacity="0.72" />

                  {/* Animated Tapered Feathered Eyebrows */}
                  <motion.g
                    animate={
                      mood === 'surprised' || mood === 'excited'
                        ? { y: -2.2 }
                        : isTalking
                        ? { y: [0, -1.2, 0] }
                        : { y: 0 }
                    }
                    transition={isTalking ? { repeat: Infinity, duration: 0.72 } : { duration: 0.22 }}
                  >
                    <path
                      d={
                        mood === 'surprised'
                          ? 'M54.5 46 Q64 39.5 72.5 45.8'
                          : mood === 'question'
                          ? 'M54.5 50 Q64 41.5 72.5 49'
                          : mood === 'worried'
                          ? 'M54.5 54 Q64 48.8 72.5 46.8'
                          : mood === 'thinking'
                          ? 'M54.5 52 Q64 53 72.5 50'
                          : 'M54.5 50.6 Q64 46.8 72.5 50.2'
                      }
                      fill="none"
                      stroke={look.hairStyle === 'finn' ? '#9B6E38' : look.hairBase}
                      strokeWidth="3.05"
                      strokeLinecap="round"
                    />
                    <path
                      d={
                        mood === 'surprised'
                          ? 'M87.5 45.8 Q96 39.5 105.5 46'
                          : mood === 'question'
                          ? 'M87.5 49.8 Q96 47 105.5 51'
                          : mood === 'worried'
                          ? 'M87.5 46.8 Q96 48.8 105.5 54'
                          : mood === 'thinking'
                          ? 'M87.5 50 Q96 53 105.5 53'
                          : 'M87.5 50.2 Q96 46.8 105.5 50.6'
                      }
                      fill="none"
                      stroke={look.hairStyle === 'finn' ? '#9B6E38' : look.hairBase}
                      strokeWidth="3.05"
                      strokeLinecap="round"
                    />
                  </motion.g>

                  {/* Warm Phonetic Multi-Viseme Mouth */}
                  {isTalking ? (
                    <g transform="translate(80, 86)">
                      {viseme === 'closed' ? (
                        <path
                          d={
                            mood === 'worried'
                              ? 'M-8.5 2 Q0 -2.8 8.5 2'
                              : mood === 'happy' || mood === 'excited' || mood === 'laugh'
                              ? 'M-10.5 -1 Q0 5.8 10.5 -1'
                              : 'M-8.5 0 Q0 2.8 8.5 0'
                          }
                          fill="none"
                          stroke={INK}
                          strokeWidth="2.2"
                          strokeLinecap="round"
                        />
                      ) : viseme === 'round' ? (
                        <g>
                          <ellipse cx="0" cy="0.5" rx="5.0" ry="6.0" fill="#6E1F2E" stroke={INK} strokeWidth="1.75" />
                          <ellipse cx="0" cy="3.1" rx="2.7" ry="1.9" fill="#E87D8A" />
                        </g>
                      ) : viseme === 'wide' ? (
                        <g>
                          <path
                            d="M-9.8 -3.8 Q0 -6.6 9.8 -3.8 Q8.2 6.8 0 7.8 Q-8.2 6.8 -9.8 -3.8 Z"
                            fill="#6E1F2E"
                            stroke={INK}
                            strokeWidth="1.75"
                            strokeLinejoin="round"
                          />
                          <path d="M-7.2 -3.3 Q0 -4.8 7.2 -3.3 L6.2 -0.8 Q0 0 -6.2 -0.8 Z" fill="#FFFDFC" />
                          <ellipse cx="0" cy="4.0" rx="4.8" ry="2.4" fill="#E87D8A" />
                        </g>
                      ) : viseme === 'teeth' ? (
                        <g>
                          <rect x="-8.2" y="-2.4" width="16.4" height="4.8" rx="2.1" fill="#FFFDFC" stroke={INK} strokeWidth="1.65" />
                          <line x1="-6.8" y1="0.2" x2="6.8" y2="0.2" stroke="#D5C8BC" strokeWidth="0.9" />
                        </g>
                      ) : viseme === 'mid' ? (
                        <g>
                          <path
                            d="M-8.8 -2.3 Q0 -4.2 8.8 -2.3 Q7 5.0 0 5.6 Q-7 5.0 -8.8 -2.3 Z"
                            fill="#6E1F2E"
                            stroke={INK}
                            strokeWidth="1.7"
                            strokeLinejoin="round"
                          />
                          <path d="M-6.6 -2 Q0 -3 6.6 -2 L5.6 0 Q0 0.5 -5.6 0 Z" fill="#FFFDFC" />
                          <ellipse cx="0" cy="3.1" rx="4.0" ry="1.7" fill="#E87D8A" />
                        </g>
                      ) : (
                        <g>
                          <ellipse cx="0" cy="0" rx="6.5" ry="3.2" fill="#6E1F2E" stroke={INK} strokeWidth="1.7" />
                          <path d="M-4.3 -1.6 Q0 -0.9 4.3 -1.6" stroke="#FFFDFC" strokeWidth="1.35" strokeLinecap="round" />
                        </g>
                      )}
                    </g>
                  ) : mood === 'laugh' || mood === 'excited' ? (
                    <g>
                      <path
                        d="M66.5 83 Q80 98.5 93.5 83 Z"
                        fill="#6E1F2E"
                        stroke={INK}
                        strokeWidth="1.95"
                        strokeLinejoin="round"
                      />
                      <path d="M69 83.6 Q80 87.5 91 83.6" fill="#FFFDFC" />
                      <ellipse cx="80" cy="91.5" rx="5.2" ry="2.8" fill="#E87D8A" opacity="0.9" />
                    </g>
                  ) : mood === 'happy' ? (
                    <g>
                      <path
                        d="M68 83.8 Q80 95.5 92 83.8 Z"
                        fill="#FFFDFC"
                        stroke={INK}
                        strokeWidth="1.95"
                        strokeLinejoin="round"
                      />
                      {/* Gentle warm lower lip tint + tiny smile corner dimples */}
                      <path d="M66.4 82.8 Q67.6 84.4 69 83.8 M93.6 82.8 Q92.4 84.4 91 83.8" fill="none" stroke={INK} strokeWidth="1.25" strokeLinecap="round" opacity="0.6" />
                      <path d="M74 91.2 Q80 93.4 86 91.2" fill="none" stroke="#DF8B86" strokeWidth="1.5" strokeLinecap="round" opacity="0.65" />
                    </g>
                  ) : mood === 'surprised' ? (
                    <ellipse cx="80" cy="87" rx="5.4" ry="6.3" fill="#6E1F2E" stroke={INK} strokeWidth="1.9" />
                  ) : mood === 'question' ? (
                    <ellipse cx="80" cy="87" rx="3.8" ry="4.3" fill="#6E1F2E" stroke={INK} strokeWidth="1.8" />
                  ) : mood === 'worried' ? (
                    <path d="M71 90 Q80 83.5 89 90" fill="none" stroke={INK} strokeWidth="2.2" strokeLinecap="round" />
                  ) : mood === 'thinking' ? (
                    <path d="M72 88 Q80 85.2 88 88" fill="none" stroke={INK} strokeWidth="2.2" strokeLinecap="round" />
                  ) : (
                    <g>
                      <path d="M69.5 84.5 Q80 91.8 90.5 84.5" fill="none" stroke={INK} strokeWidth="2.15" strokeLinecap="round" />
                      <path d="M68 83.6 L70 85 M92 83.6 L90 85" stroke={INK} strokeWidth="1.15" strokeLinecap="round" opacity="0.5" />
                      <path d="M75 90 Q80 91.6 85 90" fill="none" stroke="#DF8B86" strokeWidth="1.4" strokeLinecap="round" opacity="0.5" />
                    </g>
                  )}
                </motion.g>

                {/* Portrait-Matched Layered Hairstyles with Organic Curls, Waves & Strand Depth */}
                <motion.g animate={hairTurnAnim} transition={bodyTurnTransition}>
                  {look.hairStyle === 'daniel' && (
                    <g>
                      {/* Tousled chestnut wavy crown with soft side tufts & curved bangs (matches portrait!) */}
                      <path
                        d="M42 63 C35 58, 34 49, 41 44 C33 38, 37 26, 48 25 C46 17, 56 11, 66 15 C71 9, 84 9, 90 15 C101 11, 112 18, 112 28 C122 29, 126 39, 119 46 C126 52, 123 62, 116 66 C113 50, 102 41, 88 38 C87 43, 81 48, 76 47 C73 41, 70 38, 65 37 C55 39, 46 49, 42 63 Z"
                        fill={`url(#${gradId}-hair)`}
                        stroke={INK}
                        strokeWidth="2.05"
                        strokeLinejoin="round"
                      />
                      {/* Sweeping tousled center comma lock */}
                      <path
                        d="M73 31 C76 39, 73 47, 79 51 C70 50, 65 42, 68 32"
                        fill={`url(#${gradId}-hair)`}
                        stroke={INK}
                        strokeWidth="1.7"
                        strokeLinejoin="round"
                      />
                      {/* Warm sunlit curl highlights & internal strand lines */}
                      <path
                        d="M52 29 Q68 20 88 23 M92 26 Q104 28 112 37"
                        fill="none"
                        stroke={look.hairHighlight}
                        strokeWidth="3.6"
                        strokeLinecap="round"
                        opacity="0.72"
                      />
                      <path
                        d="M62 20 Q58 29 53 36 M84 18 Q87 28 84 36 M103 24 Q107 32 106 40"
                        fill="none"
                        stroke={INK}
                        strokeWidth="1.2"
                        opacity="0.32"
                        strokeLinecap="round"
                      />
                      <path
                        d={lightFrom === 'right' ? 'M98 18 Q112 25 117 39' : 'M48 23 Q60 15 74 16'}
                        fill="none"
                        stroke={rimColor}
                        strokeWidth="1.6"
                        strokeLinecap="round"
                        opacity="0.48"
                      />
                    </g>
                  )}

                  {look.hairStyle === 'grace' && (
                    <g>
                      {/* Flowing wavy chestnut side-parted curtain locks framing temples */}
                      <path
                        d="M39 67 C33 50, 41 25, 62 19 C70 15, 90 15, 98 19 C119 25, 127 50, 121 67 C116 53, 110 43, 98 37 C90 33, 83 34, 80 39 C76 34, 68 34, 60 39 C49 46, 43 56, 39 67 Z"
                        fill={`url(#${gradId}-hair)`}
                        stroke={INK}
                        strokeWidth="2.05"
                        strokeLinejoin="round"
                      />
                      {/* Soft face-framing wavy curl wisps on left & right temples */}
                      <path
                        d="M44 49 C37 54, 34 62, 37 69 C39 62, 43 57, 46 53 M116 49 C123 54, 126 62, 123 69 C121 62, 117 57, 114 53"
                        fill="none"
                        stroke={INK}
                        strokeWidth="1.5"
                        strokeLinecap="round"
                        opacity="0.48"
                      />
                      {/* Glossy chestnut wave sheen */}
                      <path
                        d="M52 34 Q67 23 80 26 Q93 23 108 34"
                        fill="none"
                        stroke={look.hairHighlight}
                        strokeWidth="3.6"
                        strokeLinecap="round"
                        opacity="0.68"
                      />
                      {/* Signature coral-salmon knotted fabric headband nestled in waves */}
                      <path
                        d="M44.5 46 Q80 22 115.5 46"
                        fill="none"
                        stroke="#EC7D74"
                        strokeWidth="7.4"
                        strokeLinecap="round"
                      />
                      <path
                        d="M44.5 46 Q80 22 115.5 46"
                        fill="none"
                        stroke={INK}
                        strokeWidth="1.65"
                        strokeLinecap="round"
                      />
                      {/* Soft fabric twist knot center */}
                      <path
                        d="M73 30.5 C76 26.5, 84 26.5, 87 30.5 C84 35.5, 76 35.5, 73 30.5 Z"
                        fill="#E56860"
                        stroke={INK}
                        strokeWidth="1.5"
                        strokeLinejoin="round"
                      />
                      <path d="M77 29.5 Q80 32 83 29.5" fill="none" stroke={INK} strokeWidth="1.15" opacity="0.55" strokeLinecap="round" />
                      {/* Headband fold highlights */}
                      <path d="M52 40 Q62 32 71 30 M89 30 Q98 32 108 40" fill="none" stroke="#FFC4BD" strokeWidth="1.4" opacity="0.55" strokeLinecap="round" />
                    </g>
                  )}

                  {look.hairStyle === 'finn' && (
                    <g>
                      {/* Warm honey-blonde feathered side-swept hair (matches portrait!) */}
                      <path
                        d="M42.5 61 C38.5 49, 39.5 34, 48 25 C46 21, 51 17, 56 19 C67 12, 86 12, 98 18 C108 17, 117 24, 117 31 C124 31, 126 39, 119.5 45 C120.5 52, 118.5 58, 116 62 C112 46, 104 37, 94 35 C90 42, 82 46, 75 44 C78 39, 77 36, 73 35 C66 43, 56 47, 48 45 C45 50, 44 55, 42.5 61 Z"
                        fill={`url(#${gradId}-hair)`}
                        stroke={INK}
                        strokeWidth="2.05"
                        strokeLinejoin="round"
                      />
                      {/* Glossy blonde feather highlights */}
                      <path
                        d="M54 28 Q74 18 99 28"
                        fill="none"
                        stroke={look.hairHighlight}
                        strokeWidth="4.2"
                        strokeLinecap="round"
                        opacity="0.82"
                      />
                      <path
                        d="M66 22 Q63 32 58 41 M83 20 Q82 31 76 41 M99 24 Q103 33 102 41"
                        fill="none"
                        stroke={INK}
                        strokeWidth="1.15"
                        opacity="0.28"
                        strokeLinecap="round"
                      />
                      <path
                        d={lightFrom === 'right' ? 'M94 21 Q109 27 115 41' : 'M51 24 Q64 17 77 17'}
                        fill="none"
                        stroke={rimColor}
                        strokeWidth="1.7"
                        strokeLinecap="round"
                        opacity="0.52"
                      />
                    </g>
                  )}

                  {look.hairStyle === 'bob' && (
                    <g>
                      <path
                        d="M40.5 70 C39.5 30, 57.5 17.5, 80 17.5 C102.5 17.5, 120.5 30, 119.5 70 C110 47, 96 40.5, 80 40.5 C64 40.5, 50 47, 40.5 70 Z"
                        fill={`url(#${gradId}-hair)`}
                        stroke={INK}
                        strokeWidth="2.1"
                      />
                      <path d="M56 31 Q80 22 104 31" fill="none" stroke={look.hairHighlight} strokeWidth="4.0" strokeLinecap="round" opacity="0.65" />
                    </g>
                  )}

                  {look.hairStyle === 'ponytail' && (
                    <g>
                      {/* Sleek black crown & airy side bangs matching Emma's portrait */}
                      <path
                        d="M41.5 64 C38 35, 54 18, 80 18 C106 18, 122 35, 118.5 64 C113 48, 105 40, 95 37 C90 44, 84 46, 80 45 C75 47, 68 46, 62 39 C52 43, 45 52, 41.5 64 Z"
                        fill={`url(#${gradId}-hair)`}
                        stroke={INK}
                        strokeWidth="2.0"
                        strokeLinejoin="round"
                      />
                      <path d="M56 31 Q78 21 102 31" fill="none" stroke={look.hairHighlight} strokeWidth="3.2" strokeLinecap="round" opacity="0.72" />
                      {/* Mint-green ribbon bow tying ponytail */}
                      <path d="M98 22 C106 16, 113 21, 107 28 C102 31, 96 28, 98 22 Z" fill="#86C8B2" stroke={INK} strokeWidth="1.4" />
                      <path d="M108 25 C115 20, 121 26, 115 32 C110 34, 106 31, 108 25 Z" fill="#70B49D" stroke={INK} strokeWidth="1.4" />
                      <circle cx="107" cy="26" r="2.8" fill="#A3DEC9" stroke={INK} strokeWidth="1.3" />
                    </g>
                  )}

                  {look.hairStyle === 'teacher' && (
                    <g>
                      {/* Neat salt-and-pepper swept wavy hair matching Mr. Carter's portrait */}
                      <path
                        d="M42.5 58 C39 38, 49 20, 68 17 C78 13, 98 14, 108 22 C118 29, 121 44, 117.5 58 C113 42, 102 35, 88 33 C76 31, 61 36, 48 44 C45 48, 43.5 53, 42.5 58 Z"
                        fill={`url(#${gradId}-hair)`}
                        stroke={INK}
                        strokeWidth="2.0"
                        strokeLinejoin="round"
                      />
                      <path d="M56 26 Q78 18 103 26" fill="none" stroke={look.hairHighlight} strokeWidth="3.2" strokeLinecap="round" opacity="0.72" />
                      <path d="M68 20 Q65 28 60 35 M88 18 Q91 25 89 32" fill="none" stroke={INK} strokeWidth="1.15" opacity="0.32" strokeLinecap="round" />
                    </g>
                  )}

                  {look.hairStyle === 'cap' && (
                    <g>
                      {/* Dark hair peek at temples */}
                      <path d="M43 58 C42 46, 48 42, 52 46 L48 61 Z M117 58 C118 46, 112 42, 108 46 L112 61 Z" fill={`url(#${gradId}-hair)`} stroke={INK} strokeWidth="1.5" />
                      {/* Sporty red baseball cap */}
                      <path
                        d="M41 44 C40 20, 62 15, 80 15 C98 15, 120 20, 119 44 Z"
                        fill={look.outfitPrimary}
                        stroke={INK}
                        strokeWidth="2.1"
                      />
                      <path
                        d="M40 43 Q80 35 124 44 C121 49, 102 51, 80 48 C58 46, 42 48, 40 43 Z"
                        fill={look.outfitShade}
                        stroke={INK}
                        strokeWidth="2.0"
                        strokeLinejoin="round"
                      />
                      <path d="M60 28 Q80 20 100 28" fill="none" stroke={look.outfitAccent} strokeWidth="2.6" strokeLinecap="round" opacity="0.75" />
                    </g>
                  )}

                  {look.hairStyle === 'curly' && (
                    <g>
                      <path
                        d="M40 59 C34 44, 42 22, 62 19 C70 11, 90 11, 98 19 C118 22, 126 44, 120 59 C113 44, 100 37, 80 36 C60 37, 47 44, 40 59 Z"
                        fill={`url(#${gradId}-hair)`}
                        stroke={INK}
                        strokeWidth="2.1"
                        strokeLinejoin="round"
                      />
                      <circle cx="64" cy="24" r="8" fill={`url(#${gradId}-hair)`} stroke={INK} strokeWidth="1.5" />
                      <circle cx="80" cy="20" r="8.5" fill={`url(#${gradId}-hair)`} stroke={INK} strokeWidth="1.5" />
                      <circle cx="96" cy="24" r="8" fill={`url(#${gradId}-hair)`} stroke={INK} strokeWidth="1.5" />
                      <path d="M58 29 Q80 22 102 29" fill="none" stroke={look.hairHighlight} strokeWidth="2.8" strokeLinecap="round" opacity="0.58" />
                    </g>
                  )}

                  {look.hairStyle === 'spiky' && (
                    <g>
                      {/* Energetic spiky auburn tufts for Oliver */}
                      <path
                        d="M42 60 C38 46, 42 30, 50 26 L47 16 L60 22 L66 10 L76 20 L86 9 L93 21 L107 14 L104 26 C115 29, 122 44, 118 60 C112 44, 102 36, 80 36 C58 36, 48 44, 42 60 Z"
                        fill={`url(#${gradId}-hair)`}
                        stroke={INK}
                        strokeWidth="2.0"
                        strokeLinejoin="round"
                      />
                      <path d="M56 29 Q78 21 102 29" fill="none" stroke={look.hairHighlight} strokeWidth="3.2" strokeLinecap="round" opacity="0.7" />
                    </g>
                  )}

                  {look.hairStyle === 'bun' && (
                    <g>
                      <path
                        d="M41.5 64 C39 36, 54 19, 80 19 C106 19, 121 36, 118.5 64 C112 46, 101 38, 80 38 C59 38, 48 46, 41.5 64 Z"
                        fill={`url(#${gradId}-hair)`}
                        stroke={INK}
                        strokeWidth="2.0"
                      />
                      <path d="M54 33 Q80 22 106 33" fill="none" stroke={look.hairHighlight} strokeWidth="3.4" strokeLinecap="round" opacity="0.68" />
                    </g>
                  )}
                </motion.g>

                {showSkeleton && (
                  <g pointerEvents="none">
                    {/* Cervical Spine & Cranium: Sternum -> C7 Neck Base -> C1 Atlas -> Jaw Hinge -> Brow/Eye Bridge -> Crown */}
                    <line x1="80" y1="120" x2="80" y2="111" stroke="#FDE047" strokeWidth="3.0" strokeLinecap="round" />
                    <line x1="80" y1="111" x2="80" y2="96" stroke="#34D399" strokeWidth="3.0" strokeLinecap="round" />
                    <line x1="80" y1="96" x2="80" y2="84" stroke="#38BDF8" strokeWidth="2.5" strokeLinecap="round" />
                    <line x1="80" y1="84" x2="80" y2="64" stroke="#38BDF8" strokeWidth="2.8" strokeLinecap="round" />
                    <line x1="80" y1="64" x2="80" y2="34" stroke="#38BDF8" strokeWidth="2.6" strokeLinecap="round" />
                    {/* Lateral ear & eye axis */}
                    <line x1="44" y1="68" x2="116" y2="68" stroke="#FDE047" strokeWidth="1.5" strokeDasharray="3 2" opacity="0.72" />
                    <line x1="56" y1="64" x2="104" y2="64" stroke="#34D399" strokeWidth="1.6" strokeDasharray="2 2" opacity="0.88" />
                    {/* Gaze vector arrow */}
                    <line
                      x1="80"
                      y1="64"
                      x2={facing === 'right' ? 98 : facing === 'left' ? 62 : 80}
                      y2={mood === 'thinking' ? 54 : 64}
                      stroke="#FDE047"
                      strokeWidth="1.8"
                      opacity="0.9"
                    />
                    <circle
                      cx={facing === 'right' ? 98 : facing === 'left' ? 62 : 80}
                      cy={mood === 'thinking' ? 54 : 64}
                      r="1.9"
                      fill="#FDE047"
                    />
                    {/* Cranial & cervical joint dots */}
                    <circle cx="80" cy="111" r="3.2" fill="#FDE047" stroke="#0F172A" strokeWidth="1.35" />
                    <circle cx="80" cy="96" r="3.6" fill="#34D399" stroke="#0F172A" strokeWidth="1.4" />
                    <circle cx="80" cy="84" r="2.7" fill="#38BDF8" stroke="#0F172A" strokeWidth="1.25" />
                    <circle cx="44" cy="68" r="2.3" fill="#F8FAFC" stroke="#0F172A" strokeWidth="1.15" />
                    <circle cx="116" cy="68" r="2.3" fill="#F8FAFC" stroke="#0F172A" strokeWidth="1.15" />
                    <circle cx="80" cy="64" r="3.2" fill="#38BDF8" stroke="#0F172A" strokeWidth="1.35" />
                    <circle cx="80" cy="34" r="2.8" fill="#F8FAFC" stroke="#0F172A" strokeWidth="1.3" />
                  </g>
                )}
              </motion.g>
            </motion.g>
          </g>
        </motion.g>
      </svg>

      {/* Nameplate sits BELOW soles without lifting the SVG off its floor anchor */}
      <span
        className={`px-2 py-0.5 rounded-full text-[9px] sm:text-[10px] font-extrabold tracking-wide shadow-sm transition-colors whitespace-nowrap ${
          positioned ? 'absolute top-[calc(100%+2px)] left-1/2 -translate-x-1/2 z-30' : 'mt-1'
        } ${
          isActive
            ? 'bg-amber-300 text-[#36241B] border-[1.5px] border-[#36241B]'
            : 'bg-[#2C1F17]/74 text-[#FFF8EE]/92 border border-[#FFF3DC]/25 backdrop-blur-xs'
        }`}
      >
        {look.name}
      </span>
    </motion.div>
  );
}

function getVisemeFromAmplitude(
  amplitude: number,
  lineText: string,
  progress: number,
  isTalking: boolean
): VisemeKind {
  if (!isTalking) return 'closed';
  if (amplitude < 0.045) return 'closed';
  const charIdx = Math.min(
    Math.max(0, Math.floor(Math.min(0.999, Math.max(0, progress)) * Math.max(1, lineText.length))),
    Math.max(0, lineText.length - 1)
  );
  const ch = (lineText[charIdx] || '').toLowerCase();
  if (amplitude < 0.14) return 'small';
  if (amplitude < 0.27) {
    if ('fvsztdnl'.includes(ch)) return 'teeth';
    return 'mid';
  }
  if (amplitude < 0.44) {
    if ('ouwy'.includes(ch)) return 'round';
    return 'mid';
  }
  return 'wide';
}

function AmbientSceneParticles({ scene }: { scene: SceneId }) {
  const particles = useMemo(() => {
    if (scene === 'outdoors' || scene === 'sports') {
      return [
        { left: '10%', top: '20%', w: 8, h: 4, dur: 9.2, delay: 0, driftX: 34, driftY: 26, rot: 45, kind: 'leaf' as const },
        { left: '28%', top: '14%', w: 4, h: 4, dur: 7.4, delay: 1.4, driftX: 16, driftY: -12, rot: 0, kind: 'pollen' as const },
        { left: '48%', top: '24%', w: 7, h: 3.5, dur: 10.6, delay: 0.7, driftX: -28, driftY: 30, rot: -55, kind: 'leaf' as const },
        { left: '68%', top: '18%', w: 4, h: 4, dur: 6.8, delay: 2.1, driftX: 14, driftY: 16, rot: 0, kind: 'pollen' as const },
        { left: '84%', top: '26%', w: 8, h: 4, dur: 8.8, delay: 1.1, driftX: -32, driftY: 24, rot: 70, kind: 'leaf' as const },
        { left: '58%', top: '42%', w: 3.5, h: 3.5, dur: 7.9, delay: 0.3, driftX: 12, driftY: -14, rot: 0, kind: 'pollen' as const },
      ];
    }
    if (scene === 'hobbies' || scene === 'cafe' || scene === 'home') {
      return [
        { left: '14%', top: '26%', w: 14, h: 14, dur: 9.5, delay: 0, driftX: 10, driftY: -14, rot: 0, kind: 'bokeh' as const },
        { left: '30%', top: '44%', w: 10, h: 10, dur: 8.1, delay: 1.5, driftX: -8, driftY: -16, rot: 0, kind: 'bokeh' as const },
        { left: '54%', top: '22%', w: 16, h: 16, dur: 11.2, delay: 0.8, driftX: 12, driftY: 10, rot: 0, kind: 'bokeh' as const },
        { left: '72%', top: '38%', w: 11, h: 11, dur: 8.6, delay: 2.0, driftX: -10, driftY: -14, rot: 0, kind: 'bokeh' as const },
        { left: '86%', top: '28%', w: 13, h: 13, dur: 9.8, delay: 0.4, driftX: -8, driftY: 12, rot: 0, kind: 'bokeh' as const },
      ];
    }
    // school / library: sunlit golden dust motes
    return [
      { left: '12%', top: '24%', w: 4, h: 4, dur: 6.4, delay: 0, driftX: 10, driftY: 14, rot: 0, kind: 'mote' as const },
      { left: '26%', top: '38%', w: 3, h: 3, dur: 7.6, delay: 1.2, driftX: 8, driftY: -10, rot: 0, kind: 'mote' as const },
      { left: '42%', top: '28%', w: 4, h: 4, dur: 6.9, delay: 0.5, driftX: 12, driftY: 10, rot: 0, kind: 'mote' as const },
      { left: '64%', top: '34%', w: 4.5, h: 4.5, dur: 7.2, delay: 1.7, driftX: -10, driftY: 12, rot: 0, kind: 'mote' as const },
      { left: '78%', top: '44%', w: 3, h: 3, dur: 8.2, delay: 0.9, driftX: 8, driftY: -12, rot: 0, kind: 'mote' as const },
      { left: '88%', top: '26%', w: 3.5, h: 3.5, dur: 6.6, delay: 2.2, driftX: -8, driftY: 14, rot: 0, kind: 'mote' as const },
    ];
  }, [scene]);

  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      {particles.map((p, i) => (
        <motion.span
          key={`${scene}-p-${i}`}
          style={{
            left: p.left,
            top: p.top,
            width: p.w,
            height: p.h,
          }}
          animate={{
            x: [0, p.driftX, 0],
            y: [0, p.driftY, 0],
            rotate: p.rot ? [0, p.rot, 0] : 0,
            opacity:
              p.kind === 'bokeh'
                ? [0.08, 0.24, 0.08]
                : p.kind === 'leaf'
                ? [0.28, 0.62, 0.28]
                : [0.16, 0.58, 0.16],
          }}
          transition={{
            repeat: Infinity,
            duration: p.dur,
            delay: p.delay,
            ease: 'easeInOut',
          }}
          className={
            p.kind === 'bokeh'
              ? 'absolute rounded-full bg-amber-200/70 blur-[2px]'
              : p.kind === 'leaf'
              ? 'absolute rounded-tl-full rounded-br-full bg-emerald-200/75'
              : p.kind === 'pollen'
              ? 'absolute rounded-full bg-yellow-100/85'
              : 'absolute rounded-full bg-amber-100/85 blur-[0.5px]'
          }
        />
      ))}
    </div>
  );
}

export type SceneTransitionStyle = 'auto' | 'iris' | 'swipe' | 'fade' | 'none';

type ResolvedTransition = 'iris' | 'swipe' | 'fade' | 'none';

function resolveSceneTransition(
  style: SceneTransitionStyle,
  scene: SceneId,
  stepDir: number
): ResolvedTransition {
  if (style === 'none') return 'none';
  if (style !== 'auto') return style;
  if (scene === 'outdoors' || scene === 'sports') return 'iris';
  if (scene === 'hobbies' || scene === 'cafe' || scene === 'library' || scene === 'home') {
    return stepDir >= 0 ? 'swipe' : 'fade';
  }
  return 'fade';
}

interface DictationCartoonStageProps {
  items: VocabItem[];
  currentIndex: number;
  isSpeaking: boolean;
  segmentProgress?: number;
  audioAmplitude?: number | null;
  cameraMode?: 'dynamic' | 'wide';
  transitionStyle?: SceneTransitionStyle;
  weatherMode?: WeatherMode;
  timeOfDayMode?: TimeOfDayMode;
  overrideSceneId?: SceneId | null;
  showViSub: boolean;
  showEnSub?: boolean;
  isRoleplayTurn?: boolean;
  accent?: AccentCode;
  deckTitle: string;
  clozeEnabled?: boolean;
  clozeMode?: CartoonClozeMode;
  onClozeModeChange?: (mode: CartoonClozeMode) => void;
  clozeSolvedMap?: Record<string, string>;
  onSolveClozeBlank?: (blankKey: string, answer: string) => void;
  onClozeWrongAttempt?: (blankKey: string) => void;
  onClozeHintUsed?: (blankKey: string) => void;
  onClozeInteract?: () => void;
  onReplayLine?: () => void;
  hideViUntilSolved?: boolean;
  clozeComplete?: boolean;
  activeStep?: ActiveListeningStep | null;
  onActiveStepChange?: (step: ActiveListeningStep) => void;
  clozeDifficulty?: ClozeDifficulty;
  presenterMode?: boolean;
  teacherRevealAll?: boolean;
}

export type ActiveListeningStep = 'listen' | 'cloze' | 'reveal';

export function DictationCartoonStage({
  items,
  currentIndex,
  isSpeaking,
  segmentProgress = 0,
  audioAmplitude = null,
  cameraMode = 'dynamic',
  transitionStyle = 'auto',
  weatherMode = 'auto',
  timeOfDayMode = 'auto',
  overrideSceneId = null,
  showViSub,
  showEnSub = true,
  isRoleplayTurn = false,
  accent = 'en-GB',
  deckTitle,
  clozeEnabled = false,
  clozeMode = 'input',
  onClozeModeChange,
  clozeSolvedMap = {},
  onSolveClozeBlank,
  onClozeWrongAttempt,
  onClozeHintUsed,
  onClozeInteract,
  onReplayLine,
  hideViUntilSolved = false,
  clozeComplete = false,
  activeStep = null,
  onActiveStepChange,
  clozeDifficulty = 'medium',
  presenterMode = false,
  teacherRevealAll = false,
}: DictationCartoonStageProps) {
  const safeIndex = Math.min(Math.max(0, currentIndex), Math.max(0, items.length - 1));
  const currentItem = items[safeIndex];
  const [bgFailed, setBgFailed] = useState<Record<string, boolean>>({});
  const [revealRoleplay, setRevealRoleplay] = useState(false);
  const [peekVi, setPeekVi] = useState(false);
  const [sceneBanner, setSceneBanner] = useState<{
    key: number;
    badge: string;
    label: string;
    style: ResolvedTransition;
    dir: number;
  } | null>(null);

  const prevSceneRef = useRef<SceneId | null>(null);
  const prevIndexRef = useRef<number>(safeIndex);
  const bannerTimerRef = useRef<number | null>(null);

  useEffect(() => {
    setRevealRoleplay(false);
    setPeekVi(false);
  }, [currentItem?.id, isRoleplayTurn]);

  useEffect(() => {
    return () => {
      if (bannerTimerRef.current !== null && typeof window !== 'undefined') {
        window.clearTimeout(bannerTimerRef.current);
      }
    };
  }, []);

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

  const directed = useMemo(() => {
    if (!currentItem) return null;
    const visibleCast = cast.filter((char, idx) => {
      if (idx < 2) return true;
      const firstIdx = firstAppearanceIndex[char.name.toLowerCase()] ?? 0;
      return safeIndex >= firstIdx;
    });
    return directSceneLine({
      lineText: currentItem.en,
      lineVi: currentItem.vi,
      contextHint: deckTitle,
      activeSpeakerName,
      visibleCast,
      lineIndex: safeIndex,
      isSpeaking,
      segmentProgress,
      firstAppearanceIndex,
      overrideSceneId,
    });
  }, [
    currentItem,
    cast,
    firstAppearanceIndex,
    safeIndex,
    deckTitle,
    activeSpeakerName,
    isSpeaking,
    segmentProgress,
    overrideSceneId,
  ]);

  const currentSceneId = directed?.sceneCtx.scene ?? null;
  const currentBadge = directed?.sceneCtx.meta.ambientBadge ?? '';
  const currentSceneLabel = directed ? directed.sceneCtx.topicTag || directed.sceneCtx.meta.label : '';
  const stepDir = safeIndex >= prevIndexRef.current ? 1 : -1;

  useEffect(() => {
    if (!currentSceneId) return;
    const prevScene = prevSceneRef.current;
    const dir = safeIndex >= prevIndexRef.current ? 1 : -1;
    prevIndexRef.current = safeIndex;
    if (prevScene === null) {
      prevSceneRef.current = currentSceneId;
      return;
    }
    if (prevScene !== currentSceneId) {
      prevSceneRef.current = currentSceneId;
      if (transitionStyle === 'none') {
        setSceneBanner(null);
        return;
      }
      const resolved = resolveSceneTransition(transitionStyle, currentSceneId, dir);
      setSceneBanner({
        key: Date.now(),
        badge: currentBadge,
        label: currentSceneLabel,
        style: resolved,
        dir,
      });
      if (bannerTimerRef.current !== null) {
        window.clearTimeout(bannerTimerRef.current);
      }
      bannerTimerRef.current = window.setTimeout(() => {
        setSceneBanner(null);
      }, 1150);
    }
  }, [safeIndex, currentBadge, currentSceneLabel, currentSceneId, transitionStyle]);

  if (!currentItem || !directed) return null;

  const { sceneCtx, visibleActiveIdx, actors: directedActors } = directed;
  const lighting = SCENE_LIGHTING[sceneCtx.scene] ?? SCENE_LIGHTING.school;
  const activeTransition = resolveSceneTransition(transitionStyle, sceneCtx.scene, stepDir);
  const activeWeather = resolveWeather(
    weatherMode,
    currentItem.en,
    currentItem.vi,
    sceneCtx.scene,
    deckTitle
  );
  const indoorScene = isSceneIndoor(sceneCtx.scene);
  const activeTimeOfDay = resolveTimeOfDay(
    timeOfDayMode,
    currentItem.en,
    currentItem.vi,
    deckTitle,
    sceneCtx.scene
  );

  const clampedProg = Math.min(1, Math.max(0, segmentProgress));
  const activeWordIndex =
    isSpeaking && words.length > 0
      ? Math.min(words.length - 1, Math.floor(clampedProg * words.length))
      : -1;

  const activeSpot = getFloorSpot(sceneCtx.scene, directedActors.length, visibleActiveIdx);
  const isDynamicCamera = cameraMode === 'dynamic';
  const cameraScale = isDynamicCamera ? (isSpeaking && !isRoleplayTurn ? 1.14 : 1.05) : 1;
  // Smooth GPU-composited pan clamped inside safe bounds: maxShift = ((s-1)/(2*s))*100 guarantees ZERO exposed edges!
  const focusX = Math.min(82, Math.max(18, activeSpot.x));
  const focusY = Math.min(72, Math.max(30, activeSpot.footY - activeSpot.heightPct * 0.54));
  const maxShiftPct = cameraScale > 1 ? ((cameraScale - 1) / (2 * cameraScale)) * 100 : 0;
  const cameraPanX = Number((((50 - focusX) / 50) * maxShiftPct).toFixed(2));
  const cameraPanY = Number((((50 - focusY) / 50) * maxShiftPct * 0.72).toFixed(2));

  const bubbleLeftPct = Math.min(72, Math.max(28, activeSpot.x));
  const bubbleArrowOffsetPct = Math.min(82, Math.max(18, 50 + (activeSpot.x - bubbleLeftPct) * 1.4));
  const hasRealAmplitude = typeof audioAmplitude === 'number' && isSpeaking && !isRoleplayTurn;
  const eqBase = hasRealAmplitude ? Math.min(1, Math.max(0.18, audioAmplitude * 1.25)) : 0;

  const getBackdropMotion = (style: ResolvedTransition, dir: number) => {
    if (style === 'none') {
      return {
        initial: { opacity: 1 },
        animate: { opacity: 1 },
        exit: { opacity: 0 },
        transition: { duration: 0.01 },
      };
    }
    if (style === 'iris') {
      return {
        initial: { opacity: 1, clipPath: 'circle(0% at 50% 50%)', scale: 1.06 },
        animate: { opacity: 1, clipPath: 'circle(105% at 50% 50%)', scale: 1 },
        exit: { opacity: 0.4 },
        transition: { duration: 0.78, ease: [0.22, 1, 0.36, 1] as const },
      };
    }
    if (style === 'swipe') {
      return {
        initial: { opacity: 0.92, x: dir >= 0 ? '100%' : '-100%' },
        animate: { opacity: 1, x: '0%' },
        exit: { opacity: 0.4, x: dir >= 0 ? '-28%' : '28%' },
        transition: { duration: 0.62, ease: [0.22, 1, 0.36, 1] as const },
      };
    }
    return {
      initial: { opacity: 0, scale: 1.045 },
      animate: { opacity: 1, scale: 1 },
      exit: { opacity: 0, scale: 0.99 },
      transition: { duration: 0.65, ease: [0.22, 1, 0.36, 1] as const },
    };
  };

  const bgMotion = getBackdropMotion(activeTransition, stepDir);

  return (
    <MotionConfig reducedMotion="user">
      <div className="relative w-full flex flex-col bg-[#2D2118] select-none overflow-hidden">
        {/* === EXACT 1376x768 NATIVE 2D STAGE (guarantees calibrated floor spots never drift!) === */}
        <div className="relative w-full aspect-[1376/768] overflow-hidden bg-[#2D2118]">
          {/* GPU-composited smooth camera zoom + pan between speakers */}
          <motion.div
            animate={{ scale: cameraScale, x: `${cameraPanX}%`, y: `${cameraPanY}%` }}
            transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
            style={{ transformOrigin: '50% 50%' }}
            className="absolute inset-0 will-change-transform"
          >
            {/* Hand-Painted 2D Watercolor Backdrop with multi-style scene transitions */}
            <AnimatePresence mode="sync" initial={false}>
              <motion.div
                key={sceneCtx.scene}
                initial={bgMotion.initial}
                animate={bgMotion.animate}
                exit={bgMotion.exit}
                transition={bgMotion.transition}
                className="absolute inset-0 will-change-transform"
              >
                {!bgFailed[sceneCtx.scene] ? (
                  <img
                    src={sceneCtx.meta.backdropSrc}
                    alt={sceneCtx.meta.label}
                    referrerPolicy="no-referrer"
                    onError={() => setBgFailed((prev) => ({ ...prev, [sceneCtx.scene]: true }))}
                    className="w-full h-full object-fill"
                  />
                ) : (
                  <div className="w-full h-full bg-gradient-to-br from-[#3D2C1F] via-[#7A593E] to-[#D4B082]" />
                )}
              </motion.div>
            </AnimatePresence>

            {/* Hand-painted living world: birds, clouds, swaying plants, cats, steam, and background extras */}
            <motion.div
              key={`living-${sceneCtx.scene}`}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.48, ease: 'easeOut' }}
              className="pointer-events-none absolute inset-0"
            >
              <SceneLivingWorld scene={sceneCtx.scene} />
            </motion.div>

            {/* Directional Window/Sunlight Rays connecting characters & backdrop */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0"
              style={{ background: lighting.sunrayGradient }}
            />

            {/* Subtle warm ambient floor grounding wash */}
            <div
              aria-hidden="true"
              className={`pointer-events-none absolute inset-0 bg-gradient-to-t transition-colors duration-500 ${lighting.ambientWash}`}
            />

            {/* Scene-aware subtle ambient floating particles */}
            <AmbientSceneParticles scene={sceneCtx.scene} />

            {/* === CALIBRATED FULL-BODY CHARACTERS (smoothly re-block on scene/cast switches!) === */}
            {directedActors.map((actorState) => {
              const spot = getFloorSpot(sceneCtx.scene, directedActors.length, actorState.slotIndex);
              const depthZ = Math.round(spot.footY);
              const activeScale = actorState.isActive ? 1.03 : 1.0;
              const heightPct = spot.heightPct * activeScale;
              const effectiveTalking = actorState.isTalking && !isRoleplayTurn;
              const resolvedViseme: VisemeKind =
                actorState.isActive && hasRealAmplitude && typeof audioAmplitude === 'number'
                  ? getVisemeFromAmplitude(audioAmplitude, currentItem.en, clampedProg, effectiveTalking)
                  : isRoleplayTurn
                  ? 'closed'
                  : actorState.viseme;
              return (
                <motion.div
                  key={actorState.look.name}
                  initial={{ opacity: 0, x: '-50%', y: 12 }}
                  animate={{
                    opacity: 1,
                    x: '-50%',
                    y: 0,
                    left: `${spot.x}%`,
                    bottom: `${100 - spot.footY}%`,
                    height: `${heightPct}%`,
                  }}
                  transition={{
                    opacity: { duration: 0.35 },
                    y: { duration: 0.45, ease: [0.22, 1, 0.36, 1] },
                    left: { duration: 0.65, ease: [0.22, 1, 0.36, 1] },
                    bottom: { duration: 0.65, ease: [0.22, 1, 0.36, 1] },
                    height: { duration: 0.5, ease: [0.22, 1, 0.36, 1] },
                  }}
                  style={{
                    position: 'absolute',
                    aspectRatio: '180 / 266',
                    zIndex: depthZ,
                  }}
                >
                  <FullBodyCartoonCharacter
                    look={actorState.look}
                    slotIndex={actorState.slotIndex}
                    turnKey={currentItem.id}
                    isActive={actorState.isActive}
                    isTalking={effectiveTalking}
                    isEntering={actorState.isEntering}
                    mood={actorState.mood}
                    gesture={actorState.gesture}
                    facing={actorState.facing}
                    gazeY={actorState.gazeY}
                    depthOffsetY={0}
                    handProp={actorState.handProp}
                    outfitTheme={actorState.outfitTheme}
                    viseme={resolvedViseme}
                    lightFrom={lighting.lightFrom}
                    rimColor={lighting.rimColor}
                    floorShadowColor={lighting.floorShadowColor}
                    speechEnergy={actorState.isActive ? audioAmplitude : null}
                    positioned
                  />
                </motion.div>
              );
            })}

            {/* Ultra-subtle corner foreground grass & falling petals framing the outdoor stage */}
            <SceneForegroundFoliage scene={sceneCtx.scene} />
          </motion.div>

          {/* Day / Sunset / Night atmospheric grading overlay */}
          <div className="pointer-events-none absolute inset-0 z-[14]">
            <SceneTimeOfDayLayer
              timeOfDay={activeTimeOfDay}
              scene={sceneCtx.scene}
              indoor={indoorScene}
              variant="cartoon"
            />
          </div>

          {/* Dynamic weather overlay: outdoor effects are completely hidden on indoor scenes */}
          {(!indoorScene || activeWeather === 'sunny') && (
            <div className="pointer-events-none absolute inset-0 z-[15]">
              <SceneWeatherLayer
                weather={activeWeather}
                variant="cartoon"
                indoor={indoorScene}
                scene={sceneCtx.scene}
              />
            </div>
          )}

          {/* Cinematic Scene Transition Overlay (warm wipe ribbon / sunlight bloom / iris ring + brief location card) */}
          <AnimatePresence>
            {sceneBanner && (
              <motion.div
                key={sceneBanner.key}
                aria-hidden="true"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.25 }}
                className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center overflow-hidden"
              >
                {sceneBanner.style === 'swipe' ? (
                  <motion.div
                    initial={{ x: sceneBanner.dir >= 0 ? '110%' : '-110%', opacity: 0.9 }}
                    animate={{ x: sceneBanner.dir >= 0 ? '-120%' : '120%', opacity: 0.0 }}
                    transition={{ duration: 0.68, ease: [0.22, 1, 0.36, 1] }}
                    className="absolute inset-y-0 w-1/3 bg-gradient-to-r from-transparent via-[#FFF0C8]/75 to-transparent"
                  />
                ) : sceneBanner.style === 'iris' ? (
                  <motion.div
                    initial={{ scale: 0.15, opacity: 0.85 }}
                    animate={{ scale: 2.8, opacity: 0 }}
                    transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
                    className="absolute w-[60%] aspect-square rounded-full border-[6px] border-amber-200/80 shadow-[0_0_40px_rgba(253,230,138,0.55)]"
                  />
                ) : (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: [0, 0.42, 0] }}
                    transition={{ duration: 0.72, ease: 'easeInOut' }}
                    className="absolute inset-0 bg-gradient-to-br from-amber-100/70 via-[#FFF5DC]/50 to-[#D4B082]/40"
                  />
                )}

                <motion.div
                  initial={{ opacity: 0, y: 10, scale: 0.92 }}
                  animate={{ opacity: [0, 1, 1, 0], y: [10, 0, 0, -6], scale: [0.92, 1, 1, 0.96] }}
                  transition={{ duration: 1.05, times: [0, 0.2, 0.75, 1], ease: 'easeOut' }}
                  className="px-4 py-1.5 rounded-xl bg-[#2C1F17]/86 backdrop-blur-sm border border-amber-200/45 text-[#FFF8E8] shadow-xl text-center"
                >
                  <p className="text-[10px] font-bold uppercase tracking-widest text-amber-200/90">
                    Chuyển bối cảnh
                  </p>
                  <p className="text-xs sm:text-sm font-extrabold leading-tight">
                    {sceneBanner.badge} · {sceneBanner.label}
                  </p>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Scene badge & timestamp positioned cleanly below overlay header on desktop/tablet */}
          <div className="hidden sm:flex absolute top-[54px] inset-x-0 z-20 items-center justify-between gap-2 px-5 pointer-events-none">
            <div className="flex items-center gap-1.5">
              <span className="px-2.5 py-0.5 rounded-md bg-[#2C1F17]/74 backdrop-blur-xs text-[11px] font-semibold text-[#FFF4DC] border border-amber-100/20 shadow-xs">
                {sceneCtx.meta.ambientBadge} · {sceneCtx.topicTag || sceneCtx.meta.label}
              </span>
              {activeWeather !== 'clear' && (
                <span className="px-2 py-0.5 rounded-md bg-[#2C1F17]/74 backdrop-blur-xs text-[11px] font-semibold text-amber-100 border border-amber-200/25 shadow-xs">
                  {WEATHER_BADGES[activeWeather]}
                </span>
              )}
              {activeTimeOfDay !== 'day' && (
                <span className="px-2 py-0.5 rounded-md bg-[#2C1F17]/78 backdrop-blur-xs text-[11px] font-semibold text-indigo-100 border border-indigo-200/25 shadow-xs">
                  {TIME_OF_DAY_BADGES[activeTimeOfDay]}
                </span>
              )}
            </div>

            <div className="flex items-center gap-1.5">
              {currentItem.clozeWords &&
                currentItem.clozeWords.slice(0, 2).map((word) => (
                  <motion.span
                    key={`${currentItem.id}-${word}`}
                    initial={{ opacity: 0, y: -4, scale: 0.92 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    className="px-2 py-0.5 rounded-md bg-amber-300/95 text-[#36241B] border border-[#36241B]/30 text-[11px] font-bold shadow-xs"
                  >
                    {word}
                  </motion.span>
                ))}
              {typeof currentItem.startSec === 'number' &&
                typeof currentItem.endSec === 'number' &&
                currentItem.endSec > currentItem.startSec && (
                  <span className="px-2 py-0.5 rounded-md bg-[#2C1F17]/74 backdrop-blur-xs text-[#FFF4DC] font-mono text-[11px] tabular-nums border border-amber-100/20">
                    {formatSecLabel(currentItem.startSec)} – {formatSecLabel(currentItem.endSec)}
                  </span>
                )}
            </div>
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
                className="hidden sm:block absolute top-[88px] right-5 z-20 px-3.5 py-1 rounded-xl bg-amber-200 text-[#36241B] border-2 border-[#36241B] shadow-md font-mono font-extrabold text-xs sm:text-sm tracking-wide"
              >
                {sceneCtx.propCard}
              </motion.div>
            )}
          </AnimatePresence>

          {/* Desktop/Tablet Speech Bubble floating cleanly in upper sky/ceiling area above the speaker */}
          {(showEnSub || showViSub || activeStep !== null) && (
            <div
              className={`hidden sm:block absolute ${
                clozeEnabled || activeStep !== null || presenterMode ? 'z-40' : 'z-30'
              } ${
                presenterMode ? 'w-[74%] max-w-[760px]' : 'w-[56%] max-w-[540px]'
              } pointer-events-auto`}
              style={{
                left: presenterMode ? '50%' : `${bubbleLeftPct}%`,
                bottom: presenterMode
                  ? 'auto'
                  : `${Math.min(72, 100 - (activeSpot.footY - activeSpot.heightPct) + 3.5)}%`,
                top: presenterMode ? '3.5rem' : 'auto',
                transform: 'translateX(-50%)',
              }}
            >
              <AnimatePresence mode="wait">
                <motion.div
                  key={currentItem.id}
                  initial={{ opacity: 0, y: 8, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -6, scale: 0.97 }}
                  transition={{ type: 'spring', stiffness: 280, damping: 24 }}
                  className="relative"
                >
                  <div
                    className={`rounded-2xl bg-[#FFFDF8]/96 backdrop-blur-sm border-2 border-[#36241B] shadow-[0_10px_26px_rgba(44,31,23,0.34)] ${
                      presenterMode ? 'px-6 py-3.5' : 'px-4 py-2'
                    } text-center ${
                      isRoleplayTurn && !revealRoleplay ? 'cursor-pointer' : ''
                    }`}
                    onClick={() => {
                      if (isRoleplayTurn && !revealRoleplay) setRevealRoleplay(true);
                    }}
                  >
                    <div className="flex items-center justify-center gap-2 mb-0.5">
                      <span
                        className={`${
                          presenterMode ? 'text-xs' : 'text-[10px]'
                        } font-extrabold uppercase tracking-wider text-[#9A4E1C]`}
                      >
                        {activeSpeakerName}
                        {isRoleplayTurn ? ' · Lượt của em' : ''}
                      </span>
                      {teacherRevealAll && (
                        <span className="px-1.5 py-0.5 rounded bg-emerald-100 border border-emerald-400 text-emerald-900 text-[10px] font-extrabold">
                          Đáp án GV
                        </span>
                      )}
                      {isSpeaking && !isRoleplayTurn && (
                        <span className="inline-flex items-end gap-0.5 h-2.5" aria-hidden="true">
                          {hasRealAmplitude ? (
                            <>
                              <span
                                style={{
                                  transformOrigin: 'bottom',
                                  transform: `scaleY(${Math.max(0.22, Math.min(1, eqBase * 0.85))})`,
                                }}
                                className="w-1 h-2.5 rounded-full bg-[#D97706] transition-transform duration-75"
                              />
                              <span
                                style={{
                                  transformOrigin: 'bottom',
                                  transform: `scaleY(${Math.max(0.28, Math.min(1, eqBase * 1.12))})`,
                                }}
                                className="w-1 h-2.5 rounded-full bg-[#36241B] transition-transform duration-75"
                              />
                              <span
                                style={{
                                  transformOrigin: 'bottom',
                                  transform: `scaleY(${Math.max(0.2, Math.min(1, eqBase * 0.72))})`,
                                }}
                                className="w-1 h-2.5 rounded-full bg-[#D97706] transition-transform duration-75"
                              />
                            </>
                          ) : (
                            <>
                              <motion.span
                                animate={{ scaleY: [0.35, 1, 0.45] }}
                                transition={{ repeat: Infinity, duration: 0.45 }}
                                style={{ originY: '100%' }}
                                className="w-1 h-2.5 rounded-full bg-[#D97706]"
                              />
                              <motion.span
                                animate={{ scaleY: [0.85, 0.35, 1] }}
                                transition={{ repeat: Infinity, duration: 0.4 }}
                                style={{ originY: '100%' }}
                                className="w-1 h-2.5 rounded-full bg-[#36241B]"
                              />
                              <motion.span
                                animate={{ scaleY: [0.45, 0.95, 0.35] }}
                                transition={{ repeat: Infinity, duration: 0.5 }}
                                style={{ originY: '100%' }}
                                className="w-1 h-2.5 rounded-full bg-[#D97706]"
                              />
                            </>
                          )}
                        </span>
                      )}
                      {(clozeEnabled || activeStep !== null || presenterMode) && onReplayLine && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onReplayLine();
                          }}
                          title="Nghe lại câu này (R)"
                          aria-label="Nghe lại câu này"
                          className={`inline-flex items-center justify-center w-6 h-6 rounded-full border transition-all cursor-pointer shadow-2xs shrink-0 ${
                            isSpeaking
                              ? 'bg-amber-200 border-[#36241B]/40 text-[#78350F]'
                              : 'bg-sky-100 hover:bg-sky-200 border-[#36241B]/25 text-[#07539b] hover:scale-105 active:scale-95'
                          }`}
                        >
                          <Volume2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>

                    {activeStep !== null && onActiveStepChange && !teacherRevealAll && (
                      <div className="flex items-center justify-center gap-1 mb-1.5">
                        {(
                          [
                            { id: 'listen', label: '1. Nghe mù' },
                            { id: 'cloze', label: '2. Điền từ' },
                            { id: 'reveal', label: '3. Mở full' },
                          ] as const
                        ).map((st) => {
                          const isCurrent = activeStep === st.id;
                          const isDone =
                            (st.id === 'listen' && (activeStep === 'cloze' || activeStep === 'reveal')) ||
                            (st.id === 'cloze' && (clozeComplete || activeStep === 'reveal'));
                          return (
                            <button
                              key={st.id}
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onActiveStepChange(st.id);
                              }}
                              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold border transition-colors cursor-pointer whitespace-nowrap ${
                                isCurrent
                                  ? st.id === 'reveal'
                                    ? 'bg-emerald-600 text-white border-emerald-700'
                                    : st.id === 'cloze'
                                    ? 'bg-[#1769AA] text-white border-[#0f4c7c]'
                                    : 'bg-[#36241B] text-[#FFFDF8] border-[#36241B]'
                                  : isDone
                                  ? 'bg-emerald-50 text-emerald-800 border-emerald-300 hover:bg-emerald-100'
                                  : 'bg-amber-50/70 text-[#78350F] border-[#36241B]/20 hover:bg-amber-100'
                              }`}
                            >
                              {isDone && !isCurrent && <CheckCircle2 className="w-2.5 h-2.5 shrink-0" />}
                              <span>{st.label}</span>
                            </button>
                          );
                        })}
                      </div>
                    )}

                    {activeStep === 'listen' && !teacherRevealAll ? (
                      <div className="py-1 space-y-1.5">
                        <p className="inline-flex items-center justify-center gap-1.5 text-xs md:text-[13px] font-bold text-[#4F3629]">
                          <Headphones className="w-4 h-4 text-[#9A4E1C] shrink-0" />
                          <span>Nghe kỹ câu thoại không nhìn chữ nhé!</span>
                        </p>
                        <div className="flex items-center justify-center gap-2">
                          {onReplayLine && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onReplayLine();
                              }}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-sky-100 hover:bg-sky-200 border border-[#36241B]/25 text-[#07539b] text-[11px] font-extrabold cursor-pointer transition-colors"
                            >
                              <Volume2 className="w-3.5 h-3.5" />
                              <span>Nghe lại</span>
                            </button>
                          )}
                          {onActiveStepChange && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onActiveStepChange('cloze');
                              }}
                              className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-amber-400 hover:bg-amber-300 border border-[#36241B] text-[#36241B] text-[11px] font-extrabold shadow-[0_2px_0_#36241B] cursor-pointer transition-colors"
                            >
                              <span>Điền từ</span>
                              <ArrowRight className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    ) : (
                      <>
                        {(showEnSub || activeStep !== null || teacherRevealAll) && (
                          <div
                            className={`${
                              presenterMode ? 'text-xl md:text-2xl' : 'text-sm md:text-[15px]'
                            } font-extrabold leading-snug [text-wrap:balance] text-[#36241B] transition-[filter] duration-150 ${
                              isRoleplayTurn && !revealRoleplay && !teacherRevealAll ? 'blur-sm opacity-70' : ''
                            }`}
                          >
                            {isRoleplayTurn && !revealRoleplay && !teacherRevealAll ? (
                              currentItem.en
                            ) : !teacherRevealAll &&
                              (activeStep === 'cloze' || (activeStep === null && clozeEnabled)) ? (
                              onSolveClozeBlank ? (
                                <CartoonClozeSentence
                                  item={currentItem}
                                  allItems={items}
                                  accent={accent}
                                  mode={clozeMode}
                                  onModeChange={onClozeModeChange}
                                  solvedMap={clozeSolvedMap}
                                  onSolveBlank={onSolveClozeBlank}
                                  onWrongAttempt={onClozeWrongAttempt}
                                  onHintUsed={onClozeHintUsed}
                                  onBlankInteract={onClozeInteract}
                                  onReplayLine={onReplayLine}
                                  placement="floating"
                                  difficulty={clozeDifficulty}
                                />
                              ) : (
                                currentItem.en
                              )
                            ) : (
                              <ClickableSentence
                                text={currentItem.en}
                                accent={accent}
                                isSpeaking={isSpeaking}
                                activeWordIndex={activeWordIndex}
                                wordClassName="hover:bg-amber-200/80 hover:text-[#78350F]"
                                activeWordClassName="text-[#78350F] bg-amber-200/90"
                                spokenWordClassName="text-[#36241B]"
                                upcomingWordClassName="text-[#36241B]/52"
                              />
                            )}
                          </div>
                        )}
                        {isRoleplayTurn && !revealRoleplay && !teacherRevealAll && showEnSub && (
                          <p className="text-[10px] font-bold text-violet-700 mt-0.5">
                            Bấm để xem gợi ý câu thoại
                          </p>
                        )}
                        {(showViSub || activeStep === 'reveal' || teacherRevealAll) && currentItem.vi && (
                          hideViUntilSolved &&
                          !teacherRevealAll &&
                          activeStep !== 'reveal' &&
                          (clozeEnabled || activeStep === 'cloze') &&
                          !clozeComplete &&
                          !peekVi ? (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setPeekVi(true);
                              }}
                              className="mt-1 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-100/90 hover:bg-amber-200/90 border border-[#36241B]/20 text-[10px] font-bold text-[#78350F] transition-colors cursor-pointer"
                            >
                              <EyeOff className="w-3 h-3 shrink-0" />
                              <span>Ẩn nghĩa Việt lúc điền · Bấm để xem</span>
                            </button>
                          ) : (
                            <p
                              className={`mt-1 ${
                                presenterMode ? 'text-sm md:text-base' : 'text-xs'
                              } font-semibold text-[#9A4E1C] leading-snug [text-wrap:balance]`}
                            >
                              {currentItem.vi}
                            </p>
                          )
                        )}
                      </>
                    )}
                  </div>
                  {!presenterMode && (
                    <div
                      aria-hidden="true"
                      style={{ left: `${bubbleArrowOffsetPct}%` }}
                      className="absolute -bottom-2 -translate-x-1/2 w-3.5 h-3.5 rotate-45 bg-[#FFFDF8] border-r-2 border-b-2 border-[#36241B]"
                    />
                  )}
                </motion.div>
              </AnimatePresence>
            </div>
          )}

        </div>

        {/* Mobile Dialogue Subtitle Bar cleanly BELOW the 16:9 stage so characters & feet are never covered! */}
        <div className="sm:hidden bg-[#FFFDF8] border-t-2 border-[#36241B] px-3.5 py-2.5 text-[#36241B] space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 min-w-0">
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#9A4E1C] truncate">
                {activeSpeakerName}
                {isRoleplayTurn ? ' · Lượt của em' : ''}
              </span>
              {(clozeEnabled || activeStep !== null) && onReplayLine && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onReplayLine();
                  }}
                  title="Nghe lại câu này (R)"
                  aria-label="Nghe lại câu này"
                  className={`inline-flex items-center justify-center w-6 h-6 rounded-full border transition-all cursor-pointer shadow-2xs shrink-0 ${
                    isSpeaking
                      ? 'bg-amber-200 border-[#36241B]/40 text-[#78350F]'
                      : 'bg-sky-100 hover:bg-sky-200 border-[#36241B]/25 text-[#07539b] active:scale-95'
                  }`}
                >
                  <Volume2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
            <span className="text-[10px] font-semibold text-[#78350F] shrink-0">
              {sceneCtx.meta.ambientBadge}
            </span>
          </div>

          {activeStep !== null && onActiveStepChange && (
            <div className="flex items-center gap-1">
              {(
                [
                  { id: 'listen', label: '1. Nghe' },
                  { id: 'cloze', label: '2. Điền' },
                  { id: 'reveal', label: '3. Full' },
                ] as const
              ).map((st) => {
                const isCurrent = activeStep === st.id;
                const isDone =
                  (st.id === 'listen' && (activeStep === 'cloze' || activeStep === 'reveal')) ||
                  (st.id === 'cloze' && (clozeComplete || activeStep === 'reveal'));
                return (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => onActiveStepChange(st.id)}
                    className={`flex-1 inline-flex items-center justify-center gap-1 px-2 py-1 rounded-md text-[11px] font-extrabold border transition-colors ${
                      isCurrent
                        ? st.id === 'reveal'
                          ? 'bg-emerald-600 text-white border-emerald-700'
                          : st.id === 'cloze'
                          ? 'bg-[#1769AA] text-white border-[#0f4c7c]'
                          : 'bg-[#36241B] text-[#FFFDF8] border-[#36241B]'
                        : isDone
                        ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                        : 'bg-amber-50/70 text-[#78350F] border-[#36241B]/20'
                    }`}
                  >
                    {isDone && !isCurrent && <CheckCircle2 className="w-3 h-3 shrink-0" />}
                    <span>{st.label}</span>
                  </button>
                );
              })}
            </div>
          )}

          {activeStep === 'listen' ? (
            <div className="flex items-center justify-between gap-2 py-1">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#4F3629]">
                <Headphones className="w-4 h-4 text-[#9A4E1C] shrink-0" />
                <span>Nghe không nhìn chữ</span>
              </span>
              {onActiveStepChange && (
                <button
                  type="button"
                  onClick={() => onActiveStepChange('cloze')}
                  className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-amber-400 border border-[#36241B] text-[#36241B] text-xs font-extrabold shadow-[0_2px_0_#36241B] shrink-0"
                >
                  <span>Điền từ</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          ) : !showEnSub && !showViSub && activeStep === null ? (
            <p className="text-xs italic text-[#78350F]/70">
              Chế độ nghe mù — đang ẩn phụ đề
            </p>
          ) : (
            <>
              {(showEnSub || activeStep !== null || teacherRevealAll) && (
                <div
                  onClick={() => {
                    if (isRoleplayTurn && !revealRoleplay && !teacherRevealAll) setRevealRoleplay(true);
                  }}
                  className={`text-sm font-extrabold leading-snug ${
                    isRoleplayTurn && !revealRoleplay && !teacherRevealAll
                      ? 'blur-sm opacity-70 cursor-pointer'
                      : ''
                  }`}
                >
                  {isRoleplayTurn && !revealRoleplay && !teacherRevealAll ? (
                    currentItem.en
                  ) : !teacherRevealAll &&
                    (activeStep === 'cloze' || (activeStep === null && clozeEnabled)) ? (
                    onSolveClozeBlank ? (
                      <CartoonClozeSentence
                        item={currentItem}
                        allItems={items}
                        accent={accent}
                        mode={clozeMode}
                        onModeChange={onClozeModeChange}
                        solvedMap={clozeSolvedMap}
                        onSolveBlank={onSolveClozeBlank}
                        onWrongAttempt={onClozeWrongAttempt}
                        onHintUsed={onClozeHintUsed}
                        onBlankInteract={onClozeInteract}
                        onReplayLine={onReplayLine}
                        placement="mobile"
                        difficulty={clozeDifficulty}
                      />
                    ) : (
                      currentItem.en
                    )
                  ) : (
                    <ClickableSentence
                      text={currentItem.en}
                      accent={accent}
                      isSpeaking={isSpeaking}
                      activeWordIndex={activeWordIndex}
                      wordClassName="hover:bg-amber-200/80 hover:text-[#78350F]"
                      activeWordClassName="bg-amber-200 text-[#78350F]"
                    />
                  )}
                </div>
              )}
              {(showViSub || activeStep === 'reveal' || teacherRevealAll) && currentItem.vi && (
                hideViUntilSolved &&
                !teacherRevealAll &&
                activeStep !== 'reveal' &&
                (clozeEnabled || activeStep === 'cloze') &&
                !clozeComplete &&
                !peekVi ? (
                  <button
                    type="button"
                    onClick={() => setPeekVi(true)}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-100/90 border border-[#36241B]/20 text-[11px] font-bold text-[#78350F]"
                  >
                    <EyeOff className="w-3 h-3 shrink-0" />
                    <span>Ẩn nghĩa Việt · Bấm để xem</span>
                  </button>
                ) : (
                  <p className="text-xs font-semibold text-[#9A4E1C] leading-snug">{currentItem.vi}</p>
                )
              )}
            </>
          )}
        </div>
      </div>
    </MotionConfig>
  );
}
