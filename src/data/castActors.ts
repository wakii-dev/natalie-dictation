import danielPortrait from '../assets/images/cartoon_char_daniel_1797439479821.jpg';
import gracePortrait from '../assets/images/cartoon_char_grace_1797439479249.jpg';
import finnPortrait from '../assets/images/cartoon_char_finn_1797439476468.jpg';

export type ActorId = 'daniel' | 'grace' | 'finn';

export type MoodKind =
  | 'happy'
  | 'excited'
  | 'laugh'
  | 'question'
  | 'surprised'
  | 'thinking'
  | 'worried'
  | 'neutral';

export type GestureKind =
  | 'talk'
  | 'explain'
  | 'wave'
  | 'doubleWave'
  | 'shrug'
  | 'point'
  | 'cheer'
  | 'dance'
  | 'sport'
  | 'think'
  | 'write'
  | 'clap'
  | 'nod'
  | 'reactSurprise'
  | 'turnBody'
  | 'crossArms'
  | 'handsOnHips'
  | 'scratchHead'
  | 'thumbsUp'
  | 'handOnHeart'
  | 'lookAtWatch'
  | 'countFingers'
  | 'leanIn'
  | 'idle';

export type PropKind =
  | 'none'
  | 'art'
  | 'music'
  | 'chess'
  | 'phone'
  | 'email'
  | 'sports'
  | 'book'
  | 'cup';
export type VisemeKind = 'closed' | 'small' | 'mid' | 'wide' | 'round' | 'teeth';

export interface ActorPersonalityProfile {
  archetype: string;
  tagline: string;
  bio: string;
  traits: string[];
  accentColor: string;
  badgeClass: string;
  ringClass: string;
  /** Lower = faster, livelier animations (e.g. 0.84 for energetic Daniel, 1.18 for calm Finn). */
  tempoMultiplier: number;
  /** Scales vertical hop/bounce intensity during talking, cheering, laughing. */
  bounceScale: number;
  /** Scales arm/body gesture swing range. */
  armSwingScale: number;
  /** Natural blink period in seconds (keeps each actor asynchronous). */
  blinkIntervalSec: number;
  /** Multiplier for expressive head tilts. */
  headTiltBias: number;
  /** Multiplier for cheek blush opacity. */
  blushBoost: number;
  /** Actions this character naturally leans toward. */
  signatureGestures: GestureKind[];
  /** Preferred reaction when listening to friends. */
  listenerStyle: 'eager' | 'warm' | 'thoughtful';
  /** Sample line used when testing lip-sync in the Cast Studio preview. */
  sampleLine: string;
}

export interface ActorSpriteManifest {
  /** High-res anime portrait used in Video MP4 cutscenes and Actor Studio cards. */
  portraitUrl: string;
  /** Optional future transparent full-body sprite sheet URL (drop-in upgrade slot). */
  spriteSheetUrl?: string;
  /** Optional per-action transparent PNG overrides for custom hand-drawn sprites. */
  actionPoses?: Partial<Record<GestureKind, string>>;
  /** Optional per-expression transparent face layer overrides. */
  faceLayers?: {
    eyes?: Partial<Record<'open' | 'blink' | 'laugh' | 'surprised', string>>;
    mouths?: Partial<Record<VisemeKind | 'grin' | 'worried', string>>;
  };
}

export interface CharacterLook {
  id: string;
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
  pantsColor: string;
  pantsShade: string;
  shoePrimary: string;
  shoeAccent: string;
  isSkirt?: boolean;
  hasCollar?: boolean;
  hasBackpack?: boolean;
  glasses?: boolean;
  freckles?: boolean;
  eyelashes?: boolean;
  personality: ActorPersonalityProfile;
}

export interface ActorDefinition {
  id: ActorId;
  name: string;
  roleLabel: string;
  look: CharacterLook;
  sprites: ActorSpriteManifest;
}

export const MOOD_OPTIONS: Array<{ id: MoodKind; label: string; glyph: string }> = [
  { id: 'happy', label: 'Vui vẻ', glyph: '😊' },
  { id: 'excited', label: 'Hào hứng', glyph: '✨' },
  { id: 'laugh', label: 'Cười tít', glyph: '😆' },
  { id: 'question', label: 'Thắc mắc', glyph: '❓' },
  { id: 'surprised', label: 'Ngạc nhiên', glyph: '😲' },
  { id: 'thinking', label: 'Suy nghĩ', glyph: '🤔' },
  { id: 'worried', label: 'Lo lắng', glyph: '💧' },
  { id: 'neutral', label: 'Bình thường', glyph: '🙂' },
];

export const GESTURE_OPTIONS: Array<{ id: GestureKind; label: string }> = [
  { id: 'wave', label: 'Vẫy tay' },
  { id: 'doubleWave', label: 'Chào 2 tay' },
  { id: 'cheer', label: 'Reo vui' },
  { id: 'clap', label: 'Vỗ tay' },
  { id: 'dance', label: 'Nhảy múa' },
  { id: 'sport', label: 'Thể thao' },
  { id: 'point', label: 'Chỉ tay' },
  { id: 'explain', label: 'Giải thích' },
  { id: 'write', label: 'Ghi chép' },
  { id: 'think', label: 'Suy nghĩ' },
  { id: 'shrug', label: 'Nhún vai' },
  { id: 'nod', label: 'Gật đầu' },
  { id: 'reactSurprise', label: 'Giật mình' },
  { id: 'turnBody', label: 'Quay người' },
  { id: 'crossArms', label: 'Khoanh tay' },
  { id: 'handsOnHips', label: 'Chống nạnh' },
  { id: 'scratchHead', label: 'Gãi đầu' },
  { id: 'thumbsUp', label: 'Giơ ngón cái' },
  { id: 'handOnHeart', label: 'Tay đặt ngực' },
  { id: 'lookAtWatch', label: 'Xem đồng hồ' },
  { id: 'countFingers', label: 'Đếm ngón tay' },
  { id: 'leanIn', label: 'Nghiêng nghe' },
  { id: 'talk', label: 'Trò chuyện' },
];

export const VISEME_OPTIONS: Array<{ id: VisemeKind; label: string; sounds: string }> = [
  { id: 'closed', label: 'Ngậm môi', sounds: 'M, B, P' },
  { id: 'small', label: 'Hé nhẹ', sounds: 'Phụ âm' },
  { id: 'mid', label: 'Mở vừa', sounds: 'E, I' },
  { id: 'wide', label: 'Mở to', sounds: 'A' },
  { id: 'round', label: 'Tròn môi', sounds: 'O, U, W' },
  { id: 'teeth', label: 'Khép răng', sounds: 'F, V, S, T' },
];

export const FIXED_CAST_ACTORS: Record<ActorId, ActorDefinition> = {
  daniel: {
    id: 'daniel',
    name: 'Daniel',
    roleLabel: 'Nam chính · Người kết nối',
    sprites: {
      portraitUrl: danielPortrait,
    },
    look: {
      id: 'daniel',
      name: 'Daniel',
      skinBase: '#F9D3B4',
      skinShadow: '#E3AF89',
      eyeColor: '#487496',
      hairBase: '#6C4228',
      hairHighlight: '#9C6842',
      hairStyle: 'daniel',
      outfitPrimary: '#365073',
      outfitShade: '#233652',
      outfitAccent: '#F0B638',
      pantsColor: '#2E3A4D',
      pantsShade: '#1D2635',
      shoePrimary: '#FAF6F0',
      shoeAccent: '#3B6496',
      freckles: true,
      personality: {
        archetype: 'Năng động & Tò mò',
        tagline: 'Hay bắt chuyện, phản ứng nhanh và thích khám phá.',
        bio: 'Daniel là bạn khởi xướng cuộc trò chuyện: cử động tay chân nhanh nhẹn, hay vẫy chào hào hứng, đặt câu hỏi sôi nổi và nhiệt tình cổ vũ bạn bè.',
        traits: ['Nhanh nhẹn', 'Hoạt bát', 'Ham hỏi'],
        accentColor: '#2563EB',
        badgeClass: 'bg-sky-50 text-sky-700 border-sky-200',
        ringClass: 'ring-sky-500/40 border-sky-400',
        tempoMultiplier: 0.84,
        bounceScale: 1.24,
        armSwingScale: 1.18,
        blinkIntervalSec: 3.2,
        headTiltBias: 1.15,
        blushBoost: 1.0,
        signatureGestures: ['wave', 'thumbsUp', 'handsOnHips', 'point', 'talk'],
        listenerStyle: 'eager',
        sampleLine: 'Hey Grace! What activities are you going to choose for your award?',
      },
    },
  },
  grace: {
    id: 'grace',
    name: 'Grace',
    roleLabel: 'Nữ chính · Người sáng tạo',
    sprites: {
      portraitUrl: gracePortrait,
    },
    look: {
      id: 'grace',
      name: 'Grace',
      skinBase: '#FBE0CA',
      skinShadow: '#E7B999',
      eyeColor: '#7A5624',
      hairBase: '#724124',
      hairHighlight: '#A8673D',
      hairStyle: 'grace',
      outfitPrimary: '#BC4D6B',
      outfitShade: '#91344E',
      outfitAccent: '#F2C98A',
      pantsColor: '#3B4658',
      pantsShade: '#262E3C',
      shoePrimary: '#FFF7F5',
      shoeAccent: '#C24D68',
      isSkirt: true,
      hasCollar: true,
      freckles: true,
      eyelashes: true,
      personality: {
        archetype: 'Sáng tạo & Giàu cảm xúc',
        tagline: 'Ấm áp, biểu cảm rõ nét và luôn khích lệ nhóm bạn.',
        bio: 'Grace yêu nghệ thuật và âm nhạc: động tác uyển chuyển, ánh mắt sáng, má hồng rõ khi vui, thích vỗ tay tán thưởng và nghiêng đầu lắng nghe.',
        traits: ['Ấm áp', 'Biểu cảm', 'Sáng tạo'],
        accentColor: '#DB2777',
        badgeClass: 'bg-rose-50 text-rose-700 border-rose-200',
        ringClass: 'ring-rose-500/40 border-rose-400',
        tempoMultiplier: 0.98,
        bounceScale: 1.06,
        armSwingScale: 1.04,
        blinkIntervalSec: 3.6,
        headTiltBias: 1.25,
        blushBoost: 1.18,
        signatureGestures: ['handOnHeart', 'explain', 'clap', 'countFingers', 'talk'],
        listenerStyle: 'warm',
        sampleLine: 'I love painting and music! That sounds absolutely brilliant, thank you!',
      },
    },
  },
  finn: {
    id: 'finn',
    name: 'Finn',
    roleLabel: 'Bạn đồng hành · Người hướng dẫn',
    sprites: {
      portraitUrl: finnPortrait,
    },
    look: {
      id: 'finn',
      name: 'Finn',
      skinBase: '#F9D9BC',
      skinShadow: '#E2B48F',
      eyeColor: '#765D29',
      hairBase: '#D4A157',
      hairHighlight: '#ECC982',
      hairStyle: 'finn',
      outfitPrimary: '#3D827F',
      outfitShade: '#2B615F',
      outfitAccent: '#4C6B8D',
      pantsColor: '#6D604B',
      pantsShade: '#4F4434',
      shoePrimary: '#F7F3EC',
      shoeAccent: '#3D827F',
      hasCollar: true,
      hasBackpack: true,
      glasses: true,
      freckles: true,
      personality: {
        archetype: 'Điềm đạm & Thông minh',
        tagline: 'Chu đáo, giải thích mạch lạc và luôn sẵn lòng giúp đỡ.',
        bio: 'Finn là người bạn điềm tĩnh và đáng tin cậy: cử chỉ gọn gàng, nhịp chuyển động vững vàng, thích chỉ dẫn rõ ràng, suy nghĩ cẩn thận và ghi chép thông tin.',
        traits: ['Điềm đạm', 'Chu đáo', 'Rõ ràng'],
        accentColor: '#0D9488',
        badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
        ringClass: 'ring-emerald-500/40 border-emerald-400',
        tempoMultiplier: 1.18,
        bounceScale: 0.78,
        armSwingScale: 0.86,
        blinkIntervalSec: 4.3,
        headTiltBias: 0.82,
        blushBoost: 0.88,
        signatureGestures: ['think', 'crossArms', 'countFingers', 'explain', 'point'],
        listenerStyle: 'thoughtful',
        sampleLine: 'No problem! I live at 33 Alloway Road, just around the corner from school.',
      },
    },
  },
};

export const FIXED_CAST_LIST: ActorDefinition[] = [
  FIXED_CAST_ACTORS.daniel,
  FIXED_CAST_ACTORS.grace,
  FIXED_CAST_ACTORS.finn,
];

const FALLBACK_STYLES: Array<Omit<CharacterLook, 'id' | 'name'>> = [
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
    pantsColor: '#1E293B',
    pantsShade: '#0F172A',
    shoePrimary: '#FFFFFF',
    shoeAccent: '#2563EB',
    personality: {
      archetype: 'Thân thiện',
      tagline: 'Nhân vật khách mời đồng hành cùng nhóm.',
      bio: 'Nhân vật khách mời tham gia hội thoại.',
      traits: ['Thân thiện', 'Tự nhiên'],
      accentColor: '#2563EB',
      badgeClass: 'bg-sky-50 text-sky-700 border-sky-200',
      ringClass: 'ring-sky-500/40 border-sky-400',
      tempoMultiplier: 1.0,
      bounceScale: 1.0,
      armSwingScale: 1.0,
      blinkIntervalSec: 3.7,
      headTiltBias: 1.0,
      blushBoost: 1.0,
      signatureGestures: ['wave', 'talk', 'nod'],
      listenerStyle: 'warm',
      sampleLine: 'Hello! Nice to meet all of you today.',
    },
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
    pantsColor: '#475569',
    pantsShade: '#334155',
    shoePrimary: '#FFFBEB',
    shoeAccent: '#D97706',
    isSkirt: true,
    eyelashes: true,
    personality: {
      archetype: 'Cởi mở',
      tagline: 'Nhân vật khách mời giàu năng lượng.',
      bio: 'Nhân vật khách mời tham gia hội thoại.',
      traits: ['Cởi mở', 'Vui vẻ'],
      accentColor: '#D97706',
      badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
      ringClass: 'ring-amber-500/40 border-amber-400',
      tempoMultiplier: 0.94,
      bounceScale: 1.08,
      armSwingScale: 1.05,
      blinkIntervalSec: 3.5,
      headTiltBias: 1.1,
      blushBoost: 1.05,
      signatureGestures: ['cheer', 'wave', 'explain'],
      listenerStyle: 'eager',
      sampleLine: 'That sounds like a really fun idea!',
    },
  },
];

export function resolveActorByName(name: string): ActorDefinition | null {
  const key = name.trim().toLowerCase() as ActorId;
  return FIXED_CAST_ACTORS[key] ?? null;
}

export function getActorLook(name: string, slotIndex: number): CharacterLook {
  const fixed = resolveActorByName(name);
  if (fixed) return fixed.look;
  const fallback = FALLBACK_STYLES[slotIndex % FALLBACK_STYLES.length];
  return {
    id: name.trim().toLowerCase() || `guest-${slotIndex}`,
    name: name.trim() || `Bạn ${slotIndex + 1}`,
    ...fallback,
  };
}

export function getVisemeAtProgress(text: string, progress: number, isTalking: boolean): VisemeKind {
  if (!isTalking || !text) return 'closed';
  const clamped = Math.min(0.999, Math.max(0, progress));
  const idx = Math.min(text.length - 1, Math.floor(clamped * text.length));
  const ch = text[idx].toLowerCase();
  if (/[\s.,!?;:\-]/.test(ch)) return 'closed';
  if (/[mbp]/.test(ch)) return 'closed';
  if (/[ouw]/.test(ch)) return 'round';
  if (/[a]/.test(ch)) return 'wide';
  if (/[ei]/.test(ch)) return 'mid';
  if (/[fvsztdn]/.test(ch)) return 'teeth';
  return 'small';
}

export function detectMood(text: string): MoodKind {
  const lower = text.toLowerCase();
  if (/\b(haha|funny|laugh|joke|silly)\b/.test(lower)) return 'laugh';
  if (/\b(brilliant|awesome|amazing|love it|fantastic|so cool|yay)\b/.test(lower)) return 'excited';
  if (/\b(problem|can't|difficult|wrong|sorry|afraid|oh no|worry)\b/.test(lower)) return 'worried';
  if (/\b(really\?|what\?|wow|whoa|oh!|no way|wait)\b/.test(lower)) return 'surprised';
  if (/\b(not sure|don't know|maybe|let me think|hmm|spell|remember)\b/.test(lower)) return 'thinking';
  if (text.trim().endsWith('?')) return 'question';
  if (/!|\b(great|love|good|thanks|helpful|of course|nice|sounds good|yes)\b/.test(lower)) return 'happy';
  return 'neutral';
}

export function detectSpeakerGesture(
  text: string,
  isTalking: boolean,
  lineIndex: number,
  mood: MoodKind,
  personality?: ActorPersonalityProfile
): GestureKind {
  const lower = text.toLowerCase();
  if (/\b(excuse me|hi there|hello everyone|bye|see you)\b/.test(lower)) return 'doubleWave';
  if (/\b(hi\b|hello|hey|got that|no problem)\b/.test(lower)) return 'wave';
  if (/\b(thank you so much|thanks so much|thank you|appreciate|so kind|really sorry|i'm sorry|my pleasure|love it)\b/.test(lower))
    return 'handOnHeart';
  if (/\b(thumbs up|perfect|awesome|brilliant|good idea|well done|sounds great|sounds good|exactly|deal!)\b/.test(lower))
    return personality?.listenerStyle === 'thoughtful' ? 'thumbsUp' : lineIndex % 2 === 0 ? 'thumbsUp' : 'cheer';
  if (/\b(what time|o'clock|half past|quarter past|quarter to|in the morning|tonight|tomorrow|hurry|running late|wait a minute|minutes?|hours?)\b/.test(lower))
    return 'lookAtWatch';
  if (/\b(first|second|third|also|both|three|four|five|list|activities|choices|ideas|options)\b/.test(lower))
    return 'countFingers';
  if (/\b(modern dance|dance|drums|guitar|keyboard|music|sing)\b/.test(lower)) return 'dance';
  if (/\b(running|swimming|hockey|team sports?|football|race|run)\b/.test(lower)) return 'sport';
  if (/\b(spell|double l-o-w-a-y|t-o-w-n-s-e-n-d|write|email|facemail|number|phone|call me|text)\b/.test(lower))
    return 'write';
  if (/\b(forgot|oops|my bad|not sure|hard to|confus|uh|um|err)\b/.test(lower))
    return 'scratchHead';
  if (/\b(definitely|of course|ready|easy|proud|i can do|trust me|certainly)\b/.test(lower))
    return 'handsOnHips';
  if (/\b(not yet|why not|difficult|don't know|anyway|maybe)\b/.test(lower)) return 'shrug';
  if (/\b(turn around|look back|behind you|over there|meet my|this is grace|this is finn|this is daniel)\b/.test(lower))
    return 'turnBody';
  if (/\b(look|website|address|33 alloway|here on|you could|i'm daniel|my name)\b/.test(lower))
    return 'point';
  if (/\b(problem|can't|ask my mum|don't really like|hmm|remember|wonder)\b/.test(lower)) return 'think';
  if (/\b(wait|actually|well,|listen|to be honest|i think)\b/.test(lower))
    return personality?.listenerStyle === 'thoughtful' ? 'crossArms' : 'explain';
  if (mood === 'surprised') return 'reactSurprise';
  if (mood === 'laugh' || mood === 'excited') {
    return personality?.listenerStyle === 'thoughtful' ? 'thumbsUp' : 'cheer';
  }
  if (!isTalking) {
    const idleCycle: GestureKind[] = ['nod', 'leanIn', 'crossArms', 'idle'];
    return idleCycle[lineIndex % idleCycle.length];
  }
  const cycle = personality?.signatureGestures?.length
    ? personality.signatureGestures.filter((g) => g !== 'sport' && g !== 'dance')
    : (['talk', 'explain', 'countFingers', 'thumbsUp', 'nod'] as GestureKind[]);
  const safeCycle: GestureKind[] = cycle.length > 0 ? cycle : ['talk', 'explain', 'point', 'nod'];
  return safeCycle[lineIndex % safeCycle.length];
}

export function detectListenerReaction(
  speakerText: string,
  speakerMood: MoodKind,
  speakerGesture: GestureKind,
  slotIndex: number,
  lineIndex: number,
  personality?: ActorPersonalityProfile
): { mood: MoodKind; gesture: GestureKind } {
  const lower = speakerText.toLowerCase();
  const alt = (slotIndex + lineIndex) % 2 === 0;
  const pick3 = (slotIndex + lineIndex) % 3;
  const style = personality?.listenerStyle ?? 'warm';

  if (speakerGesture === 'wave' || speakerGesture === 'doubleWave') {
    return { mood: 'happy', gesture: style === 'thoughtful' ? 'nod' : 'wave' };
  }
  if (speakerGesture === 'thumbsUp') {
    return { mood: 'happy', gesture: style === 'warm' ? 'handOnHeart' : alt ? 'thumbsUp' : 'nod' };
  }
  if (speakerGesture === 'handOnHeart') {
    return { mood: 'happy', gesture: style === 'warm' ? 'handOnHeart' : 'nod' };
  }
  if (speakerGesture === 'lookAtWatch') {
    return { mood: alt ? 'surprised' : 'thinking', gesture: alt ? 'scratchHead' : 'leanIn' };
  }
  if (speakerGesture === 'countFingers') {
    return { mood: 'neutral', gesture: style === 'thoughtful' ? 'crossArms' : 'leanIn' };
  }
  if (speakerGesture === 'cheer' || speakerMood === 'excited') {
    if (style === 'thoughtful') return { mood: 'happy', gesture: 'thumbsUp' };
    return { mood: alt ? 'excited' : 'laugh', gesture: alt ? 'clap' : 'thumbsUp' };
  }
  if (speakerMood === 'laugh') {
    return { mood: style === 'thoughtful' ? 'happy' : 'laugh', gesture: alt ? 'clap' : 'handOnHeart' };
  }
  if (speakerGesture === 'dance') {
    return { mood: 'happy', gesture: style === 'warm' ? 'dance' : 'clap' };
  }
  if (speakerGesture === 'sport') {
    return { mood: style === 'eager' ? 'excited' : 'happy', gesture: style === 'thoughtful' ? 'thumbsUp' : 'clap' };
  }
  if (speakerGesture === 'write' || /\b(address|alloway|townsend|facemail|number)\b/.test(lower)) {
    return {
      mood: style === 'thoughtful' ? 'thinking' : 'neutral',
      gesture: style === 'thoughtful' || alt ? 'write' : 'leanIn',
    };
  }
  if (speakerGesture === 'turnBody') {
    return { mood: 'happy', gesture: 'turnBody' };
  }
  if (speakerGesture === 'scratchHead') {
    return { mood: 'question', gesture: alt ? 'leanIn' : 'think' };
  }
  if (speakerGesture === 'handsOnHips') {
    return { mood: 'happy', gesture: style === 'thoughtful' ? 'crossArms' : 'nod' };
  }
  if (speakerMood === 'surprised') {
    return { mood: 'surprised', gesture: style === 'thoughtful' ? 'crossArms' : 'reactSurprise' };
  }
  if (speakerMood === 'worried') {
    return { mood: alt ? 'worried' : 'thinking', gesture: alt ? 'scratchHead' : 'handOnHeart' };
  }
  if (speakerMood === 'question' || speakerGesture === 'shrug') {
    return {
      mood: style === 'thoughtful' || alt ? 'thinking' : 'question',
      gesture: pick3 === 0 ? 'leanIn' : pick3 === 1 ? 'think' : 'crossArms',
    };
  }
  if (speakerMood === 'happy') {
    return {
      mood: 'happy',
      gesture: pick3 === 0 ? 'nod' : pick3 === 1 ? 'leanIn' : 'thumbsUp',
    };
  }
  return {
    mood: style === 'warm' ? 'happy' : 'neutral',
    gesture: pick3 === 0 ? 'leanIn' : pick3 === 1 ? 'crossArms' : 'nod',
  };
}
