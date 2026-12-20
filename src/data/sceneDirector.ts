import bgHobbies from '../assets/images/cartoon_bg_hobbies_1797439477738.jpg';
import bgOutdoors from '../assets/images/cartoon_bg_outdoors_1797439476944.jpg';
import bgSchool from '../assets/images/cartoon_bg_school_1797439476856.jpg';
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
  | 'hobbies'
  | 'outdoors'
  | 'sports'
  | 'cafe'
  | 'library'
  | 'home';

export type OutfitTheme = 'school' | 'sporty' | 'artistic' | 'cozy';

export interface SceneVisualMeta {
  id: SceneId;
  label: string;
  backdropSrc: string;
  tintClass: string;
  outfitTheme: OutfitTheme;
  ambientBadge: string;
}

export const SCENE_CATALOG: Record<SceneId, SceneVisualMeta> = {
  school: {
    id: 'school',
    label: 'Hành lang trường học',
    backdropSrc: bgSchool,
    tintClass: 'from-slate-950/70 via-slate-950/8 to-slate-950/42',
    outfitTheme: 'school',
    ambientBadge: '🏫 Trường học',
  },
  hobbies: {
    id: 'hobbies',
    label: 'Phòng câu lạc bộ',
    backdropSrc: bgHobbies,
    tintClass: 'from-indigo-950/68 via-amber-950/10 to-slate-950/42',
    outfitTheme: 'artistic',
    ambientBadge: '🎨 Câu lạc bộ',
  },
  outdoors: {
    id: 'outdoors',
    label: 'Đường phố & Công viên',
    backdropSrc: bgOutdoors,
    tintClass: 'from-emerald-950/68 via-sky-950/8 to-slate-950/38',
    outfitTheme: 'cozy',
    ambientBadge: '🌳 Ngoài trời',
  },
  sports: {
    id: 'sports',
    label: 'Sân thể thao & Công viên',
    backdropSrc: bgOutdoors,
    tintClass: 'from-sky-950/70 via-cyan-900/12 to-slate-950/35',
    outfitTheme: 'sporty',
    ambientBadge: '⚽ Thể thao',
  },
  cafe: {
    id: 'cafe',
    label: 'Quán cà phê & Căn-tin',
    backdropSrc: bgHobbies,
    tintClass: 'from-amber-950/75 via-orange-950/18 to-stone-950/48',
    outfitTheme: 'cozy',
    ambientBadge: '☕ Quán cà phê',
  },
  library: {
    id: 'library',
    label: 'Thư viện & Góc học tập',
    backdropSrc: bgSchool,
    tintClass: 'from-slate-950/74 via-sky-950/18 to-indigo-950/48',
    outfitTheme: 'school',
    ambientBadge: '📚 Học tập',
  },
  home: {
    id: 'home',
    label: 'Góc nhà ấm cúng',
    backdropSrc: bgHobbies,
    tintClass: 'from-rose-950/65 via-amber-950/14 to-slate-950/42',
    outfitTheme: 'cozy',
    ambientBadge: '🏠 Ở nhà',
  },
};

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
  script: string;
}

export const SCRIPT_PRESETS: ScriptPreset[] = [
  {
    id: 'dofe-school',
    title: 'Dự án trường học (DofE)',
    settingLabel: '🏫 Trường học',
    script: [
      'Daniel: Hey Grace! What activities are you going to choose for your award?',
      "Grace: Hi Daniel! I love painting and music, so I'm excited about art club!",
      'Daniel: Awesome! This is Finn, he already finished his award last year.',
      'Finn: No problem! Let me write down my email: f.townsend56@facemail.com.',
    ].join('\n'),
  },
  {
    id: 'park-sports',
    title: 'Rủ nhau tập thể thao',
    settingLabel: '⚽ Công viên & Thể thao',
    script: [
      'Daniel: Race you to the park! Running and football are my favourite sports!',
      'Grace: Haha, wait for me! I am practicing modern dance too.',
      'Finn: Hold on you two, remember to stretch first so there is no problem!',
      'Daniel: Good thinking Finn! Let us cheer and start together!',
    ].join('\n'),
  },
  {
    id: 'cafe-study',
    title: 'Hẹn quán cà phê ôn thi',
    settingLabel: '☕ Quán cà phê',
    script: [
      'Grace: Hello everyone! Would you like hot chocolate or coffee at this cafe?',
      "Finn: Thanks Grace! I brought my notebook and textbook so we can study together.",
      'Daniel: Wait, really? Is the English test tomorrow difficult?',
      "Finn: Don't worry, let me explain step by step. You will do great!",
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
  if (/\b(cafe|coffee|tea|hot chocolate|order|menu|cake|cup|lunch|dinner|breakfast)\b/.test(lower)) {
    return build('cafe', { topicTag: 'Quán cà phê · Trò chuyện', handProp: 'cup' });
  }
  if (/\b(library|study|homework|textbook|exam|test|book|read|chapter|notebook)\b/.test(lower)) {
    return build('library', { topicTag: 'Thư viện · Ôn bài', handProp: 'book' });
  }
  if (/\b(allow?ay|address|where do you live|corner from school|come round to my house)\b/.test(lower)) {
    return build('outdoors', {
      topicTag: 'Địa chỉ nhà Finn',
      propCard: /double l-o-w-a-y/i.test(lower)
        ? 'A · L · L · O · W · A · Y'
        : '33 Alloway Road',
    });
  }
  if (/\b(running|swimming|stretch|race|park)\b/.test(lower)) {
    return build('sports', { topicTag: 'Thể lực · Chạy bộ & Vận động', handProp: 'sports' });
  }
  if (/\b(hockey|team sports?|football|soccer|basketball|tennis)\b/.test(lower)) {
    return build('sports', { topicTag: 'Thể lực · Thể thao đồng đội', handProp: 'sports' });
  }
  if (/\b(art|paint|draw|painting)\b/.test(lower)) {
    return build('hobbies', { topicTag: 'Kỹ năng · Mỹ thuật', handProp: 'art' });
  }
  if (/\b(modern dance|dance)\b/.test(lower)) {
    return build('hobbies', { topicTag: 'Thể lực · Nhảy hiện đại', handProp: 'music' });
  }
  if (/\b(drums|guitar|keyboard|instruments?|music|sing)\b/.test(lower)) {
    return build('hobbies', { topicTag: 'Kỹ năng · Âm nhạc', handProp: 'music' });
  }
  if (/\b(chess|computer games|website)\b/.test(lower)) {
    return build('hobbies', { topicTag: 'Kỹ năng · Cờ vua & CLB', handProp: 'chess' });
  }
  if (/\b(home|living room|bedroom|mum|dad|kitchen)\b/.test(lower)) {
    return build('home', { topicTag: 'Sinh hoạt ở nhà' });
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
}): {
  sceneCtx: SceneContext;
  mood: MoodKind;
  gesture: GestureKind;
  visibleActiveIdx: number;
  actors: DirectedActorState[];
} {
  // Prioritize the current line's own setting clues, fall back to lesson context hint
  const lineCtx = detectSceneContext(`${lineText} ${lineVi || ''}`);
  const sceneCtx =
    lineCtx.scene === 'school' && !lineCtx.topicTag && contextHint
      ? detectSceneContext(contextHint)
      : lineCtx;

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
    const match = line.match(/^([A-Za-zÀ-ỹ\s]{1,20}):\s*(.+)$/);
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
