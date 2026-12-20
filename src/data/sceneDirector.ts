import bgHobbies from '../assets/images/cartoon_bg_hobbies_1797439477738.jpg';
import bgOutdoors from '../assets/images/cartoon_bg_outdoors_1797439476944.jpg';
import bgSchool from '../assets/images/cartoon_bg_school_1797439476856.jpg';
import bgCafe from '../assets/images/cartoon_bg_cafe_1797759710734.jpg';
import bgLibrary from '../assets/images/cartoon_bg_library_1797759712174.jpg';
import bgHome from '../assets/images/cartoon_bg_home_1797759713348.jpg';
import bgSports from '../assets/images/cartoon_bg_sports_1797759710846.jpg';
import bgClassroom from '../assets/images/cartoon_bg_classroom_1797759805924.jpg';
import bgBeach from '../assets/images/cartoon_bg_beach_1797759807916.jpg';
import bgMarket from '../assets/images/cartoon_bg_market_1797759808901.jpg';
import bgBedroom from '../assets/images/cartoon_bg_bedroom_1797759809021.jpg';
import {
  type CharacterLook,
  GESTURE_OPTIONS,
  type GestureKind,
  MOOD_OPTIONS,
  type MoodKind,
  type PropKind,
  type VisemeKind,
  detectListenerReaction,
  detectMood,
  detectSpeakerGesture,
  getVisemeAtProgress,
} from './castActors';

export type SceneId =
  | 'school'
  | 'classroom'
  | 'library'
  | 'hobbies'
  | 'cafe'
  | 'home'
  | 'bedroom'
  | 'outdoors'
  | 'sports'
  | 'beach'
  | 'market';

export type SceneCategory = 'indoor' | 'outdoor';

export type OutfitTheme = 'school' | 'sporty' | 'artistic' | 'cozy';

export interface SceneVisualMeta {
  id: SceneId;
  label: string;
  description: string;
  backdropSrc: string;
  tintClass: string;
  outfitTheme: OutfitTheme;
  ambientBadge: string;
  category: SceneCategory;
  indoor: boolean;
  /** Keywords shown in the Scene Library so teachers/authors know which lines trigger it automatically. */
  triggerKeywords: string[];
  /** Default time of day suggestion when browsing or testing this backdrop. */
  suggestedTime: 'day' | 'sunset' | 'night';
}

export const SCENE_CATALOG: Record<SceneId, SceneVisualMeta> = {
  school: {
    id: 'school',
    label: 'Hành lang trường học',
    description: 'Hành lang tủ đồ sáng nắng, phù hợp hội thoại giữa giờ và trao đổi liên hệ.',
    backdropSrc: bgSchool,
    tintClass: 'from-slate-950/70 via-slate-950/8 to-slate-950/42',
    outfitTheme: 'school',
    ambientBadge: '🏫 Trường học',
    category: 'indoor',
    indoor: true,
    triggerKeywords: ['school', 'award', 'dofe', 'email', 'number', 'hallway', 'locker'],
    suggestedTime: 'day',
  },
  classroom: {
    id: 'classroom',
    label: 'Lớp học sáng sủa',
    description: 'Bảng xanh, bản đồ thế giới và cửa sổ vòm đón nắng sáng cho bài giảng.',
    backdropSrc: bgClassroom,
    tintClass: 'from-emerald-950/66 via-slate-950/8 to-slate-950/38',
    outfitTheme: 'school',
    ambientBadge: '🧑‍🏫 Lớp học',
    category: 'indoor',
    indoor: true,
    triggerKeywords: ['classroom', 'teacher', 'lesson', 'board', 'class', 'desk', 'map', 'geography'],
    suggestedTime: 'day',
  },
  library: {
    id: 'library',
    label: 'Thư viện & Góc học tập',
    description: 'Kệ sách gỗ sồi cao, đèn bàn xanh và cửa sổ nhìn ra sân vườn yên tĩnh.',
    backdropSrc: bgLibrary,
    tintClass: 'from-slate-950/72 via-sky-950/16 to-indigo-950/44',
    outfitTheme: 'school',
    ambientBadge: '📚 Thư viện',
    category: 'indoor',
    indoor: true,
    triggerKeywords: ['library', 'study', 'homework', 'textbook', 'exam', 'test', 'book', 'read', 'notebook'],
    suggestedTime: 'day',
  },
  hobbies: {
    id: 'hobbies',
    label: 'Phòng câu lạc bộ',
    description: 'Không gian nghệ thuật với giá vẽ, cờ vua, trống và dây đèn vàng ấm cúng.',
    backdropSrc: bgHobbies,
    tintClass: 'from-indigo-950/68 via-amber-950/10 to-slate-950/42',
    outfitTheme: 'artistic',
    ambientBadge: '🎨 Câu lạc bộ',
    category: 'indoor',
    indoor: true,
    triggerKeywords: ['art', 'paint', 'draw', 'music', 'guitar', 'drums', 'dance', 'chess', 'club'],
    suggestedTime: 'day',
  },
  cafe: {
    id: 'cafe',
    label: 'Quán cà phê & Căn-tin',
    description: 'Quầy bánh gỗ, máy pha cà phê hơi nước bốc nhẹ và cửa kính vòm ngập nắng.',
    backdropSrc: bgCafe,
    tintClass: 'from-amber-950/72 via-orange-950/16 to-stone-950/44',
    outfitTheme: 'cozy',
    ambientBadge: '☕ Quán cà phê',
    category: 'indoor',
    indoor: true,
    triggerKeywords: ['cafe', 'coffee', 'tea', 'hot chocolate', 'cake', 'menu', 'order', 'breakfast', 'lunch'],
    suggestedTime: 'day',
  },
  home: {
    id: 'home',
    label: 'Phòng khách ấm cúng',
    description: 'Ghế sofa hai tông màu, thảm dệt sáng và cửa sổ nhìn ra vườn hoa gia đình.',
    backdropSrc: bgHome,
    tintClass: 'from-rose-950/64 via-amber-950/12 to-slate-950/40',
    outfitTheme: 'cozy',
    ambientBadge: '🏠 Phòng khách',
    category: 'indoor',
    indoor: true,
    triggerKeywords: ['home', 'living room', 'house', 'mum', 'dad', 'family', 'sofa', 'kitchen', 'dinner'],
    suggestedTime: 'sunset',
  },
  bedroom: {
    id: 'bedroom',
    label: 'Phòng ngủ học tập',
    description: 'Góc bàn học ấm áp có đèn bàn vàng, dây đèn lấp lánh và thảm dệt rộng rãi.',
    backdropSrc: bgBedroom,
    tintClass: 'from-indigo-950/68 via-amber-950/14 to-slate-950/46',
    outfitTheme: 'cozy',
    ambientBadge: '🛏️ Phòng ngủ',
    category: 'indoor',
    indoor: true,
    triggerKeywords: ['bedroom', 'sleep', 'night', 'bed', 'wake up', 'morning', 'diary', 'lamp', 'room'],
    suggestedTime: 'night',
  },
  outdoors: {
    id: 'outdoors',
    label: 'Đường phố & Công viên',
    description: 'Lối đi gạch dạo mát cạnh công viên, hàng rào hoa và đèn đường cổ điển.',
    backdropSrc: bgOutdoors,
    tintClass: 'from-emerald-950/64 via-sky-950/8 to-slate-950/36',
    outfitTheme: 'cozy',
    ambientBadge: '🌳 Ngoài trời',
    category: 'outdoor',
    indoor: false,
    triggerKeywords: ['address', 'street', 'road', 'walk', 'neighbourhood', 'corner', 'rain', 'weather'],
    suggestedTime: 'day',
  },
  sports: {
    id: 'sports',
    label: 'Sân thể thao & Bóng đá',
    description: 'Thảm cỏ xanh rộng, khung thành bóng đá, đường chạy sỏi và nhà thể chất xa xa.',
    backdropSrc: bgSports,
    tintClass: 'from-sky-950/62 via-emerald-900/10 to-slate-950/34',
    outfitTheme: 'sporty',
    ambientBadge: '⚽ Thể thao',
    category: 'outdoor',
    indoor: false,
    triggerKeywords: ['football', 'soccer', 'running', 'race', 'sport', 'hockey', 'park', 'match', 'ball'],
    suggestedTime: 'day',
  },
  beach: {
    id: 'beach',
    label: 'Bãi biển & Hải đăng',
    description: 'Bờ cát vàng phẳng, sóng xanh êm, ngọn hải đăng xa xa và ô sọc rực rỡ.',
    backdropSrc: bgBeach,
    tintClass: 'from-sky-950/58 via-cyan-900/8 to-amber-950/28',
    outfitTheme: 'sporty',
    ambientBadge: '🏖️ Bãi biển',
    category: 'outdoor',
    indoor: false,
    triggerKeywords: ['beach', 'sea', 'ocean', 'sand', 'holiday', 'summer', 'swim', 'boat', 'lighthouse', 'island'],
    suggestedTime: 'day',
  },
  market: {
    id: 'market',
    label: 'Phố chợ & Tiệm hoa',
    description: 'Quầy trái cây mái sọc, tiệm hoa rực rỡ và quảng trường đá cuội châu Âu.',
    backdropSrc: bgMarket,
    tintClass: 'from-amber-950/64 via-orange-950/10 to-slate-950/36',
    outfitTheme: 'cozy',
    ambientBadge: '🛍️ Phố chợ',
    category: 'outdoor',
    indoor: false,
    triggerKeywords: ['market', 'shop', 'shopping', 'buy', 'price', 'fruit', 'flower', 'apple', 'orange', 'town'],
    suggestedTime: 'sunset',
  },
};

export const SCENE_LIST: SceneVisualMeta[] = Object.values(SCENE_CATALOG);

export interface SceneContext {
  scene: SceneId;
  meta: SceneVisualMeta;
  topicTag?: string;
  propCard?: string;
  handProp: PropKind;
  outfitTheme: OutfitTheme;
}

export interface DirectedActorState {
  look: CharacterLook;
  slotIndex: number;
  isActive: boolean;
  isTalking: boolean;
  isEntering: boolean;
  mood: MoodKind;
  gesture: GestureKind;
  facing: 'left' | 'right' | 'center';
  gazeTargetName: string | null;
  gazeY: number;
  depthOffsetY: number;
  handProp: PropKind;
  outfitTheme: OutfitTheme;
  viseme: VisemeKind;
  directionNote: string;
}

export interface ScriptLineInput {
  id?: string;
  speaker: string;
  en: string;
  vi?: string;
}

export interface ScriptPreset {
  id: string;
  title: string;
  settingLabel: string;
  sceneId: SceneId;
  script: string;
}

export const SCRIPT_PRESETS: ScriptPreset[] = [
  {
    id: 'dofe-school',
    title: 'Dự án trường học',
    settingLabel: '🏫 Trường học',
    sceneId: 'school',
    script: [
      'Daniel: Hey Grace! What activities are you going to choose for your award?',
      "Grace: Hi Daniel! I love painting and music, so I'm excited about art club!",
      'Daniel: Awesome! This is Finn, he already finished his award last year.',
      'Finn: No problem! Let me write down my email: f.townsend56@facemail.com.',
    ].join('\n'),
  },
  {
    id: 'classroom-lesson',
    title: 'Giờ học trên lớp',
    settingLabel: '🧑‍🏫 Lớp học',
    sceneId: 'classroom',
    script: [
      'Mr. Carter: Good morning class! Look at the world map on the board.',
      'Emma: I love geography, Mr. Carter! Can we study Europe today?',
      'Finn: I already brought my notebook and textbook to take notes.',
      'Mr. Carter: Brilliant work! Open to chapter three together.',
    ].join('\n'),
  },
  {
    id: 'beach-holiday',
    title: 'Dã ngoại bãi biển',
    settingLabel: '🏖️ Bãi biển',
    sceneId: 'beach',
    script: [
      'Maya: Look at that red lighthouse by the sea! The beach is so sunny!',
      'Leo: Race you to the water! Swimming on summer holiday is the best!',
      'Emma: Wait for me! Let me put my bag under the striped umbrella first.',
      'Maya: Good idea! Then we can watch the sailing boats together!',
    ].join('\n'),
  },
  {
    id: 'market-shopping',
    title: 'Đi chợ & Tiệm hoa',
    settingLabel: '🛍️ Phố chợ',
    sceneId: 'market',
    script: [
      'Emma: Welcome to the street market! Look at those fresh oranges and apples.',
      'Maya: Let us buy some fruit first, then visit the flower shop across the square.',
      'Oliver: Oops, how much is a bunch of purple lavender?',
      'Emma: It is really friendly here, let us check the price together!',
    ].join('\n'),
  },
  {
    id: 'cafe-study',
    title: 'Hẹn quán cà phê',
    settingLabel: '☕ Quán cà phê',
    sceneId: 'cafe',
    script: [
      'Grace: Hello everyone! Would you like hot chocolate or coffee at this cafe?',
      'Chloe: A warm tea and a slice of cake sound lovely while we read!',
      'Daniel: Wait, really? Is the English test tomorrow difficult?',
      "Chloe: Don't worry, let me explain step by step. You will do great!",
    ].join('\n'),
  },
  {
    id: 'bedroom-evening',
    title: 'Ôn bài buổi tối',
    settingLabel: '🛏️ Phòng ngủ',
    sceneId: 'bedroom',
    script: [
      'Oliver: Tonight I need to tidy my bedroom desk before going to sleep.',
      'Finn: Turn on the warm lamp and write down tomorrow morning plans.',
      'Oliver: Good idea! I should set my alarm clock so I wake up early.',
      'Finn: Perfect! Good night and see you at school tomorrow!',
    ].join('\n'),
  },
  {
    id: 'park-sports',
    title: 'Sân bóng & Thể thao',
    settingLabel: '⚽ Thể thao',
    sceneId: 'sports',
    script: [
      'Leo: Race you to the football pitch! Running is my favourite sport!',
      'Grace: Haha, wait for me! I am practicing modern dance too.',
      'Daniel: Hold on you two, remember to stretch first before the match!',
      'Leo: Good thinking! Let us cheer and start together!',
    ].join('\n'),
  },
];

export function detectSceneContext(text: string): SceneContext {
  const lower = text.toLowerCase();

  const build = (
    scene: SceneId,
    overrides?: { topicTag?: string; propCard?: string; handProp?: PropKind }
  ): SceneContext => {
    const meta = SCENE_CATALOG[scene];
    return {
      scene,
      meta,
      topicTag: overrides?.topicTag,
      propCard: overrides?.propCard,
      handProp: overrides?.handProp ?? 'none',
      outfitTheme: meta.outfitTheme,
    };
  };

  if (/\b(facemail|email|websites?|at facemail|townsend\s*56|townsend fifty)\b/.test(lower)) {
    return build('school', {
      topicTag: 'Email liên hệ',
      propCard: /t-o-w-n-s-e-n-d/i.test(lower)
        ? 'T · O · W · N · S · E · N · D'
        : 'f.townsend56@facemail.com',
      handProp: 'email',
    });
  }
  if (/\b(number|text or call|seven three four|double six seven)\b/.test(lower)) {
    return build('school', {
      topicTag: 'Số điện thoại',
      propCard: '0734 667 378',
      handProp: 'phone',
    });
  }
  if (/\b(beach|sea|ocean|sand|lighthouse|sailboat|sailing|island|shell|seaside|coast|swimsuit|sunbath)\b|bãi biển|biển|hải đăng/i.test(lower)) {
    return build('beach', { topicTag: 'Bãi biển · Du lịch', handProp: 'sports' });
  }
  if (/\b(market|flower shop|supermarket|bakery|fruit stall|shopping|grocer|vegetables?|lavender|price|how much|buy)\b|chợ|tiệm hoa|mua sắm/i.test(lower)) {
    return build('market', { topicTag: 'Phố chợ · Mua sắm' });
  }
  if (/\b(classroom|chalkboard|blackboard|world map|geography|whiteboard|lesson|pupil|mr\.?\s*carter|mrs\.?|miss)\b|lớp học|bảng xanh|bài giảng/i.test(lower)) {
    return build('classroom', { topicTag: 'Lớp học · Bài giảng', handProp: 'book' });
  }
  if (/\b(bedroom|bed|pillow|blanket|alarm clock|wake up|go to sleep|good night|diary|desk lamp|pajamas?)\b|phòng ngủ|giấc ngủ|bàn học/i.test(lower)) {
    return build('bedroom', { topicTag: 'Phòng ngủ · Học tập', handProp: 'book' });
  }
  if (/\b(cafe|coffee|tea|hot chocolate|order|menu|cake|cup|lunch|dinner|breakfast)\b|cà phê|căn-tin/i.test(lower)) {
    return build('cafe', { topicTag: 'Quán cà phê · Trò chuyện', handProp: 'cup' });
  }
  if (/\b(library|study|homework|textbook|exam|test|book|read|chapter|notebook)\b|thư viện|ôn bài/i.test(lower)) {
    return build('library', { topicTag: 'Thư viện · Ôn bài', handProp: 'book' });
  }
  if (/\b(allow?ay|address|where do you live|corner from school|come round to my house|rain|rainy|umbrella|storm|street)\b|đường phố|công viên/i.test(lower)) {
    return build('outdoors', {
      topicTag: /allow?ay|address/i.test(lower) ? 'Địa chỉ nhà Finn' : 'Đường phố & Công viên',
      propCard: /double l-o-w-a-y/i.test(lower)
        ? 'A · L · L · O · W · A · Y'
        : /allow?ay|33/i.test(lower)
        ? '33 Alloway Road'
        : undefined,
    });
  }
  if (/\b(running|swimming|stretch|race|park|hockey|team sports?|football|soccer|basketball|tennis|pitch|goal|match)\b|thể thao|bóng đá/i.test(lower)) {
    return build('sports', { topicTag: 'Thể lực · Thể thao', handProp: 'sports' });
  }
  if (/\b(art|paint|draw|painting)\b|mỹ thuật|vẽ/i.test(lower)) {
    return build('hobbies', { topicTag: 'Kỹ năng · Mỹ thuật', handProp: 'art' });
  }
  if (/\b(modern dance|dance|drums|guitar|keyboard|instruments?|music|sing)\b|âm nhạc|nhảy/i.test(lower)) {
    return build('hobbies', { topicTag: 'Kỹ năng · Âm nhạc', handProp: 'music' });
  }
  if (/\b(chess|computer games|website|club)\b|cờ vua|câu lạc bộ/i.test(lower)) {
    return build('hobbies', { topicTag: 'Kỹ năng · Cờ vua & CLB', handProp: 'chess' });
  }
  if (/\b(home|living room|sofa|mum|dad|kitchen|family|house)\b|ở nhà|phòng khách|gia đình/i.test(lower)) {
    return build('home', { topicTag: 'Phòng khách ấm cúng' });
  }
  if (/\b(duke of edinburgh|dofe|award)\b/.test(lower)) {
    return build('school', { topicTag: 'Giải thưởng DofE' });
  }
  return build('school');
}

function getMoodLabel(mood: MoodKind): string {
  return MOOD_OPTIONS.find((m) => m.id === mood)?.label ?? mood;
}

function getGestureLabel(gesture: GestureKind): string {
  if (gesture === 'idle') return 'Đứng nghe';
  return GESTURE_OPTIONS.find((g) => g.id === gesture)?.label ?? gesture;
}

/**
 * Core script-to-performance director:
 * Turns ANY lesson line + cast list into scene context, outfit theme, gaze blocking,
 * personality-weighted expressions/gestures, and Vietnamese direction notes.
 */
export function directSceneLine({
  lineText,
  lineVi,
  contextHint,
  activeSpeakerName,
  visibleCast,
  lineIndex,
  isSpeaking,
  segmentProgress,
  firstAppearanceIndex,
  revealAll = false,
  overrideSceneId,
}: {
  lineText: string;
  lineVi?: string;
  contextHint?: string;
  activeSpeakerName: string;
  visibleCast: CharacterLook[];
  lineIndex: number;
  isSpeaking: boolean;
  segmentProgress: number;
  firstAppearanceIndex?: Record<string, number>;
  revealAll?: boolean;
  overrideSceneId?: SceneId | null;
}): {
  sceneCtx: SceneContext;
  mood: MoodKind;
  gesture: GestureKind;
  visibleActiveIdx: number;
  actors: DirectedActorState[];
} {
  let sceneCtx: SceneContext;
  if (overrideSceneId && SCENE_CATALOG[overrideSceneId]) {
    const meta = SCENE_CATALOG[overrideSceneId];
    sceneCtx = {
      scene: overrideSceneId,
      meta,
      outfitTheme: meta.outfitTheme,
      handProp: 'none',
    };
  } else {
    const lineCtx = detectSceneContext(`${lineText} ${lineVi || ''}`);
    sceneCtx =
      lineCtx.scene === 'school' && !lineCtx.topicTag && contextHint
        ? detectSceneContext(contextHint)
        : lineCtx;
  }

  const visibleActiveIdx = Math.max(
    0,
    visibleCast.findIndex((c) => c.name.toLowerCase() === activeSpeakerName.toLowerCase())
  );
  const activeActorLook = visibleCast[visibleActiveIdx];
  const mood = detectMood(lineText);
  const gesture = detectSpeakerGesture(
    lineText,
    isSpeaking,
    lineIndex,
    mood,
    activeActorLook?.personality
  );
  const clampedProg = Math.min(1, Math.max(0, segmentProgress));

  const mentionedIdx = visibleCast.findIndex(
    (other, oIdx) =>
      oIdx !== visibleActiveIdx && lineText.toLowerCase().includes(other.name.toLowerCase())
  );
  const speakerTargetIdx =
    mentionedIdx >= 0
      ? mentionedIdx
      : visibleCast.length > 1
      ? visibleActiveIdx === 0
        ? 1
        : visibleActiveIdx === visibleCast.length - 1
        ? visibleActiveIdx - 1
        : lineIndex % 2 === 0
        ? 0
        : visibleCast.length - 1
      : visibleActiveIdx;

  const actors: DirectedActorState[] = visibleCast.map((char, idx) => {
    const isActive = idx === visibleActiveIdx;
    const targetIdx = isActive ? speakerTargetIdx : visibleActiveIdx;
    const gazeTargetName =
      visibleCast.length > 1 && targetIdx !== idx ? visibleCast[targetIdx]?.name ?? null : null;

    const facing: 'left' | 'right' | 'center' =
      targetIdx < idx ? 'left' : targetIdx > idx ? 'right' : 'center';
    const firstIdx = firstAppearanceIndex?.[char.name.toLowerCase()] ?? 0;
    const isEntering = !revealAll && idx >= 2 && lineIndex === firstIdx;
    const depthOffsetY = visibleCast.length >= 3 && idx === 1 ? -10 : 0;
    const targetDepthY = visibleCast.length >= 3 && targetIdx === 1 ? -10 : 0;
    const gazeY = targetDepthY < depthOffsetY ? -1.4 : targetDepthY > depthOffsetY ? 1.2 : 0;

    const reaction = isActive
      ? { mood, gesture }
      : detectListenerReaction(lineText, mood, gesture, idx, lineIndex, char.personality);

    const viseme = isActive
      ? getVisemeAtProgress(lineText, clampedProg, isSpeaking)
      : 'closed';

    const lookPhrase = gazeTargetName ? `nhìn ${gazeTargetName}` : 'nhìn phía trước';
    const directionNote = isActive
      ? `Nói · ${getMoodLabel(reaction.mood)} · ${getGestureLabel(reaction.gesture)} (${lookPhrase})`
      : `Nghe (${char.personality.archetype.split('&')[0].trim()}) · ${getGestureLabel(reaction.gesture)} (${lookPhrase})`;

    return {
      look: char,
      slotIndex: idx,
      isActive,
      isTalking: isActive && isSpeaking,
      isEntering,
      mood: reaction.mood,
      gesture: reaction.gesture,
      facing,
      gazeTargetName,
      gazeY,
      depthOffsetY,
      handProp: isActive ? sceneCtx.handProp : 'none',
      outfitTheme: sceneCtx.outfitTheme,
      viseme,
      directionNote,
    };
  });

  return { sceneCtx, mood, gesture, visibleActiveIdx, actors };
}

/** Parses free-form "Name: dialogue" script lines for the live Cast Director sandbox. */
export function parseDialogueScript(raw: string): ScriptLineInput[] {
  const lines = raw
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  return lines.map((line, i) => {
    const match = line.match(/^([A-Za-zÀ-ỹ.\s]{1,22}):\s*(.+)$/);
    if (match) {
      return {
        id: `sandbox-${i}`,
        speaker: match[1].trim(),
        en: match[2].trim(),
      };
    }
    const defaultCast = ['Daniel', 'Grace', 'Finn'];
    return {
      id: `sandbox-${i}`,
      speaker: defaultCast[i % defaultCast.length],
      en: line,
    };
  });
}
