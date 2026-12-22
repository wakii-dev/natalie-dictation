import danielPortrait from '../assets/images/cartoon_char_daniel_1797439479821.jpg';
import gracePortrait from '../assets/images/cartoon_char_grace_1797439479249.jpg';
import finnPortrait from '../assets/images/cartoon_char_finn_1797439476468.jpg';
import emmaPortrait from '../assets/images/cartoon_char_emma_1797759808989.jpg';
import carterPortrait from '../assets/images/cartoon_char_carter_1797759808613.jpg';
import msNhuPortrait from '../assets/images/cartoon_char_ms_nhu_1797765628982.jpg';
import leoPortrait from '../assets/images/cartoon_char_leo_1797765628245.jpg';
import mayaPortrait from '../assets/images/cartoon_char_maya_1797765629314.jpg';
import oliverPortrait from '../assets/images/cartoon_char_oliver_1797765629616.jpg';
import chloePortrait from '../assets/images/cartoon_char_chloe_1797766751936.jpg';
import whitakerPortrait from '../assets/images/cartoon_char_whitaker_1797770798377.jpg';
import samPortrait from '../assets/images/cartoon_char_sam_1797770798411.jpg';
import clairePortrait from '../assets/images/cartoon_char_claire_1797770800009.jpg';
import masonPortrait from '../assets/images/cartoon_char_mason_1797770799699.jpg';
import hanaPortrait from '../assets/images/cartoon_char_hana_1797770800090.jpg';
import rosePortrait from '../assets/images/cartoon_char_rose_1797770801216.jpg';

export type ActorId =
  | 'msnhu'
  | 'daniel'
  | 'grace'
  | 'finn'
  | 'emma'
  | 'carter'
  | 'leo'
  | 'maya'
  | 'oliver'
  | 'chloe'
  | 'whitaker'
  | 'sam'
  | 'claire'
  | 'mason'
  | 'hana'
  | 'rose';

export type ActorGroup = 'core' | 'students' | 'adults';

export type HairStyleKind =
  | 'daniel'
  | 'grace'
  | 'finn'
  | 'bob'
  | 'ponytail'
  | 'teacher'
  | 'cap'
  | 'curly'
  | 'spiky'
  | 'bun';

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
  /** High-res watercolor portrait URL when available; otherwise rendered via full-body SVG portrait. */
  portraitUrl?: string;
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
  hairStyle: HairStyleKind;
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
  hasBeard?: boolean;
  glasses?: boolean;
  freckles?: boolean;
  eyelashes?: boolean;
  personality: ActorPersonalityProfile;
}

export interface ActorDefinition {
  id: ActorId;
  name: string;
  roleLabel: string;
  shortTag: string;
  group: ActorGroup;
  /** Season 1 episode number (1..6) when this character is first unlocked for students. */
  unlockEpisode: number;
  /** Alternative speaker names in future transcripts that automatically map to this actor. */
  aliases: string[];
  /** Recommended lesson topics for reusing this character. */
  bestFor: string[];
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
  msnhu: {
    id: 'msnhu',
    name: 'Ms. Natalie',
    roleLabel: 'Giáo viên Tiếng Anh · Chủ nhiệm trường',
    shortTag: 'Ms. Natalie',
    group: 'adults',
    unlockEpisode: 1,
    aliases: [
      'ms natalie',
      'ms. natalie',
      'miss natalie',
      'cô natalie',
      'co natalie',
      'natalie',
      'ms như',
      'ms. như',
      'ms nhu',
      'ms. nhu',
      'miss nhu',
      'miss như',
      'cô như',
      'co nhu',
      'như',
      'nhu',
      'teacher',
      'ms',
      'miss',
    ],
    bestFor: ['Lớp học', 'Hành lang trường', 'Thư viện'],
    sprites: {
      portraitUrl: msNhuPortrait,
    },
    look: {
      id: 'msnhu',
      name: 'Ms. Natalie',
      skinBase: '#FCE4D0',
      skinShadow: '#E5BD9E',
      eyeColor: '#563928',
      hairBase: '#2B2220',
      hairHighlight: '#5A4741',
      hairStyle: 'bun',
      outfitPrimary: '#2D7A72',
      outfitShade: '#1D5650',
      outfitAccent: '#F2B93B',
      pantsColor: '#2E3A48',
      pantsShade: '#1C2430',
      shoePrimary: '#3D2B22',
      shoeAccent: '#F2B93B',
      isSkirt: true,
      hasCollar: true,
      glasses: true,
      eyelashes: true,
      personality: {
        archetype: 'Tận tâm & Truyền cảm hứng',
        tagline: 'Luôn mỉm cười, giảng bài dễ hiểu và cổ vũ từng học sinh tự tin nói tiếng Anh.',
        bio: 'Ms. Natalie là cô giáo tiếng Anh chủ nhiệm của trường: đeo kính tròn vàng thanh lịch, áo cardigan xanh ngọc gắn ngôi sao nhỏ, luôn biến mỗi tiết nghe chép và từ vựng thành một câu chuyện đáng nhớ.',
        traits: ['Tận tâm', 'Dịu dàng', 'Truyền cảm hứng'],
        accentColor: '#0F766E',
        badgeClass: 'bg-teal-50 text-teal-800 border-teal-200',
        ringClass: 'ring-teal-500/40 border-teal-400',
        tempoMultiplier: 1.04,
        bounceScale: 0.92,
        armSwingScale: 0.96,
        blinkIntervalSec: 3.8,
        headTiltBias: 1.02,
        blushBoost: 1.06,
        signatureGestures: ['explain', 'wave', 'handOnHeart', 'thumbsUp', 'nod'],
        listenerStyle: 'warm',
        sampleLine: 'Welcome to our English school, everyone! Let us enjoy a wonderful story today!',
      },
    },
  },
  daniel: {
    id: 'daniel',
    name: 'Daniel',
    roleLabel: 'Nam chính · Người kết nối',
    shortTag: 'Chính',
    group: 'core',
    unlockEpisode: 1,
    aliases: ['dan', 'danny', 'boy', 'brother', 'narrator'],
    bestFor: ['Trường học', 'Thể thao', 'Hội thoại nhóm'],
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
        signatureGestures: ['doubleWave', 'handsOnHips', 'point', 'thumbsUp', 'turnBody'],
        listenerStyle: 'eager',
        sampleLine: 'Hey Grace! What activities are you going to choose for your award?',
      },
    },
  },
  grace: {
    id: 'grace',
    name: 'Grace',
    roleLabel: 'Nữ chính · Người sáng tạo',
    shortTag: 'Sáng tạo',
    group: 'core',
    unlockEpisode: 1,
    aliases: ['girl', 'sister', 'artist'],
    bestFor: ['Câu lạc bộ', 'Quán cà phê', 'Mỹ thuật & Âm nhạc'],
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
        signatureGestures: ['dance', 'cheer', 'clap', 'explain', 'handOnHeart'],
        listenerStyle: 'warm',
        sampleLine: 'I love painting and music! That sounds absolutely brilliant, thank you!',
      },
    },
  },
  finn: {
    id: 'finn',
    name: 'Finn',
    roleLabel: 'Bạn đồng hành · Người hướng dẫn',
    shortTag: 'Hướng dẫn',
    group: 'core',
    unlockEpisode: 2,
    aliases: ['classmate', 'helper', 'student'],
    bestFor: ['Thư viện', 'Ôn thi', 'Chỉ đường & Thông tin'],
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
        signatureGestures: ['think', 'crossArms', 'countFingers', 'point', 'scratchHead'],
        listenerStyle: 'thoughtful',
        sampleLine: 'No problem! I live at 33 Alloway Road, just around the corner from school.',
      },
    },
  },
  emma: {
    id: 'emma',
    name: 'Emma',
    roleLabel: 'Bạn cùng lớp · Hoạt bát',
    shortTag: 'Mới · Chân dung',
    group: 'students',
    unlockEpisode: 4,
    aliases: ['em', 'emily', 'anna', 'amy', 'sophie', 'mia', 'sarah'],
    bestFor: ['Phố chợ', 'Bãi biển', 'Mua sắm & Du lịch'],
    sprites: {
      portraitUrl: emmaPortrait,
    },
    look: {
      id: 'emma',
      name: 'Emma',
      skinBase: '#FCE1CD',
      skinShadow: '#E6B79A',
      eyeColor: '#694426',
      hairBase: '#2A2322',
      hairHighlight: '#524442',
      hairStyle: 'ponytail',
      outfitPrimary: '#E38E78',
      outfitShade: '#BE6B56',
      outfitAccent: '#86C8B2',
      pantsColor: '#485A72',
      pantsShade: '#313F52',
      shoePrimary: '#FFF9F5',
      shoeAccent: '#78B9A3',
      isSkirt: true,
      freckles: true,
      eyelashes: true,
      personality: {
        archetype: 'Hòa đồng & Tinh tế',
        tagline: 'Tự tin, nói chuyện rành mạch và rất thích đi dã ngoại.',
        bio: 'Emma có mái tóc đuôi ngựa buộc nơ xanh bạc hà, luôn tươi cười rạng rỡ. Cử chỉ nhanh nhẹn, thân thiện, rất hợp với các bài hội thoại mua sắm, du lịch và dã ngoại.',
        traits: ['Hòa đồng', 'Tự tin', 'Vui tươi'],
        accentColor: '#EA580C',
        badgeClass: 'bg-orange-50 text-orange-700 border-orange-200',
        ringClass: 'ring-orange-500/40 border-orange-400',
        tempoMultiplier: 0.9,
        bounceScale: 1.16,
        armSwingScale: 1.1,
        blinkIntervalSec: 3.4,
        headTiltBias: 1.2,
        blushBoost: 1.14,
        signatureGestures: ['doubleWave', 'cheer', 'talk', 'thumbsUp', 'clap'],
        listenerStyle: 'eager',
        sampleLine: 'Let us visit the market and buy fresh fruit before going to the beach!',
      },
    },
  },
  carter: {
    id: 'carter',
    name: 'Mr. Carter',
    roleLabel: 'Giáo viên · Người dẫn dắt',
    shortTag: 'Mới · Giáo viên',
    group: 'adults',
    unlockEpisode: 5,
    aliases: ['mr carter', 'mr. carter', 'teacher', 'sir', 'dad', 'father', 'guide', 'waiter', 'shopkeeper', 'coach', 'interviewer'],
    bestFor: ['Lớp học', 'Thư viện', 'Phỏng vấn & Hướng dẫn'],
    sprites: {
      portraitUrl: carterPortrait,
    },
    look: {
      id: 'carter',
      name: 'Mr. Carter',
      skinBase: '#F2C7A4',
      skinShadow: '#D7A47F',
      eyeColor: '#6C5930',
      hairBase: '#57504A',
      hairHighlight: '#8B827A',
      hairStyle: 'teacher',
      outfitPrimary: '#7C8966',
      outfitShade: '#5C6849',
      outfitAccent: '#8FC0E3',
      pantsColor: '#4B433B',
      pantsShade: '#342E28',
      shoePrimary: '#6E4C36',
      shoeAccent: '#422B1D',
      hasCollar: true,
      hasBeard: true,
      glasses: true,
      personality: {
        archetype: 'Tận tâm & Khích lệ',
        tagline: 'Giảng bài rõ ràng, bình tĩnh và luôn lắng nghe học sinh.',
        bio: 'Thầy Carter là nhân vật giáo viên, phụ huynh hoặc người hướng dẫn trong các bài thi nghe. Tác phong điềm đạm, hay đếm ý bằng ngón tay và gật đầu tán thưởng.',
        traits: ['Tận tâm', 'Điềm tĩnh', 'Rõ ràng'],
        accentColor: '#4D7C0F',
        badgeClass: 'bg-lime-50 text-lime-800 border-lime-200',
        ringClass: 'ring-lime-600/35 border-lime-500',
        tempoMultiplier: 1.24,
        bounceScale: 0.68,
        armSwingScale: 0.85,
        blinkIntervalSec: 4.5,
        headTiltBias: 0.78,
        blushBoost: 0.75,
        signatureGestures: ['explain', 'countFingers', 'write', 'lookAtWatch', 'nod'],
        listenerStyle: 'thoughtful',
        sampleLine: 'Welcome back everyone! Today we are opening our notebooks to chapter four.',
      },
    },
  },
  leo: {
    id: 'leo',
    name: 'Leo',
    roleLabel: 'Bạn cùng lớp · Đam mê thể thao',
    shortTag: 'Thể thao',
    group: 'students',
    unlockEpisode: 3,
    aliases: ['sam', 'ben', 'tom', 'jack', 'max', 'harry', 'charlie', 'mike'],
    bestFor: ['Sân thể thao', 'Bãi biển', 'Hoạt động ngoài trời'],
    sprites: {
      portraitUrl: leoPortrait,
    },
    look: {
      id: 'leo',
      name: 'Leo',
      skinBase: '#E9BA94',
      skinShadow: '#CF9A72',
      eyeColor: '#4D3828',
      hairBase: '#3A281E',
      hairHighlight: '#694C3C',
      hairStyle: 'cap',
      outfitPrimary: '#C85245',
      outfitShade: '#9B3A30',
      outfitAccent: '#F8E3B5',
      pantsColor: '#2F4052',
      pantsShade: '#1E2A37',
      shoePrimary: '#FAF8F4',
      shoeAccent: '#C85245',
      personality: {
        archetype: 'Nhiệt huyết & Bền bỉ',
        tagline: 'Thích chạy nhảy, cổ vũ đồng đội và luôn tràn đầy năng lượng.',
        bio: 'Leo đội chiếc mũ lưỡi trai năng động, rất hợp cho các bài hội thoại bóng đá, bơi lội, trại hè và rủ nhau vận động ngoài trời.',
        traits: ['Nhiệt huyết', 'Mạnh mẽ', 'Đồng đội'],
        accentColor: '#DC2626',
        badgeClass: 'bg-red-50 text-red-700 border-red-200',
        ringClass: 'ring-red-500/40 border-red-400',
        tempoMultiplier: 0.8,
        bounceScale: 1.3,
        armSwingScale: 1.22,
        blinkIntervalSec: 3.1,
        headTiltBias: 1.05,
        blushBoost: 0.92,
        signatureGestures: ['sport', 'cheer', 'handsOnHips', 'thumbsUp', 'doubleWave'],
        listenerStyle: 'eager',
        sampleLine: 'Pass the ball over here! Our football match starts in ten minutes!',
      },
    },
  },
  maya: {
    id: 'maya',
    name: 'Maya',
    roleLabel: 'Bạn mới · Yêu thiên nhiên',
    shortTag: 'Tò mò',
    group: 'students',
    unlockEpisode: 4,
    aliases: ['zoe', 'chlo', 'sophia', 'ella', 'nina', 'lisa', 'katie', 'mum', 'mom', 'mother', 'aunt'],
    bestFor: ['Công viên', 'Bãi biển', 'Phố chợ'],
    sprites: {
      portraitUrl: mayaPortrait,
    },
    look: {
      id: 'maya',
      name: 'Maya',
      skinBase: '#C99570',
      skinShadow: '#A97552',
      eyeColor: '#3C281E',
      hairBase: '#2E1F1A',
      hairHighlight: '#5A3F35',
      hairStyle: 'curly',
      outfitPrimary: '#D6A13C',
      outfitShade: '#AD7B25',
      outfitAccent: '#FFF5DC',
      pantsColor: '#415950',
      pantsShade: '#2C3D37',
      shoePrimary: '#FFFBF2',
      shoeAccent: '#D6A13C',
      isSkirt: true,
      hasCollar: true,
      eyelashes: true,
      personality: {
        archetype: 'Tò mò & Quan sát giỏi',
        tagline: 'Hay để ý chi tiết xung quanh và đặt câu hỏi thú vị.',
        bio: 'Maya có mái tóc xoăn bồng bềnh ấm áp, tính cách cởi mở và rất thích tìm hiểu về thiên nhiên, động vật, ẩm thực và văn hóa.',
        traits: ['Tò mò', 'Ấm áp', 'Tinh ý'],
        accentColor: '#CA8A04',
        badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
        ringClass: 'ring-amber-500/40 border-amber-400',
        tempoMultiplier: 0.96,
        bounceScale: 1.08,
        armSwingScale: 1.05,
        blinkIntervalSec: 3.5,
        headTiltBias: 1.24,
        blushBoost: 1.08,
        signatureGestures: ['point', 'turnBody', 'leanIn', 'reactSurprise', 'wave'],
        listenerStyle: 'warm',
        sampleLine: 'Look at that red lighthouse by the sea! Can we walk down the boardwalk?',
      },
    },
  },
  oliver: {
    id: 'oliver',
    name: 'Oliver',
    roleLabel: 'Bạn cùng lớp · Hài hước',
    shortTag: 'Vui tính',
    group: 'students',
    unlockEpisode: 1,
    aliases: ['ollie', 'alex', 'george', 'harry', 'noah', 'lucas', 'toby', 'peter', 'uncle'],
    bestFor: ['Phòng ngủ', 'Câu lạc bộ', 'Quán cà phê'],
    sprites: {
      portraitUrl: oliverPortrait,
    },
    look: {
      id: 'oliver',
      name: 'Oliver',
      skinBase: '#F7D7BC',
      skinShadow: '#DEB492',
      eyeColor: '#4E7D61',
      hairBase: '#8A4F2B',
      hairHighlight: '#BD7748',
      hairStyle: 'spiky',
      outfitPrimary: '#5B6FA8',
      outfitShade: '#3F4F7D',
      outfitAccent: '#F3C969',
      pantsColor: '#4D473F',
      pantsShade: '#332F29',
      shoePrimary: '#FAF8F5',
      shoeAccent: '#5B6FA8',
      hasBackpack: true,
      freckles: true,
      personality: {
        archetype: 'Hài hước & Phóng khoáng',
        tagline: 'Hay kể chuyện vui, nhún vai hóm hỉnh và giúp cả nhóm thư giãn.',
        bio: 'Oliver là cậu bạn tóc nâu đỏ dựng nhẹ, chuyên tạo tiếng cười trong những đoạn hội thoại đời thường, phòng học tập hoặc trò chuyện ở nhà.',
        traits: ['Hài hước', 'Thoải mái', 'Nhanh trí'],
        accentColor: '#4F46E5',
        badgeClass: 'bg-indigo-50 text-indigo-700 border-indigo-200',
        ringClass: 'ring-indigo-500/40 border-indigo-400',
        tempoMultiplier: 0.92,
        bounceScale: 1.15,
        armSwingScale: 1.12,
        blinkIntervalSec: 3.3,
        headTiltBias: 1.18,
        blushBoost: 0.96,
        signatureGestures: ['shrug', 'scratchHead', 'reactSurprise', 'lookAtWatch', 'dance'],
        listenerStyle: 'eager',
        sampleLine: 'Oops, I forgot my pencil case in my bedroom again! Wait a second!',
      },
    },
  },
  chloe: {
    id: 'chloe',
    name: 'Chloe',
    roleLabel: 'Bạn cùng lớp · Gọn gàng',
    shortTag: 'Dịu dàng',
    group: 'adults',
    unlockEpisode: 4,
    aliases: ['claire', 'lucy', 'molly', 'lily', 'mrs', 'grandma', 'librarian'],
    bestFor: ['Thư viện', 'Phòng khách', 'Lớp học'],
    sprites: {
      portraitUrl: chloePortrait,
    },
    look: {
      id: 'chloe',
      name: 'Chloe',
      skinBase: '#FBE4D1',
      skinShadow: '#E5BF9F',
      eyeColor: '#566E7A',
      hairBase: '#4B362C',
      hairHighlight: '#7B5C4E',
      hairStyle: 'bun',
      outfitPrimary: '#638A78',
      outfitShade: '#456456',
      outfitAccent: '#F3D2C1',
      pantsColor: '#3C4654',
      pantsShade: '#282F3A',
      shoePrimary: '#FFFBF7',
      shoeAccent: '#638A78',
      isSkirt: true,
      hasCollar: true,
      glasses: true,
      eyelashes: true,
      personality: {
        archetype: 'Dịu dàng & Ngăn nắp',
        tagline: 'Ghi chép cẩn thận, lắng nghe chu đáo và rất thích đọc sách.',
        bio: 'Chloe buộc tóc búi cao gọn gàng và đeo kính tròn thanh lịch, rất phù hợp khi xuất hiện trong bối cảnh thư viện, lớp học, hoặc làm thủ thư/chị gái.',
        traits: ['Dịu dàng', 'Ngăn nắp', 'Chăm chỉ'],
        accentColor: '#0F766E',
        badgeClass: 'bg-teal-50 text-teal-700 border-teal-200',
        ringClass: 'ring-teal-500/40 border-teal-400',
        tempoMultiplier: 1.12,
        bounceScale: 0.84,
        armSwingScale: 0.9,
        blinkIntervalSec: 4.0,
        headTiltBias: 0.96,
        blushBoost: 1.04,
        signatureGestures: ['write', 'lookAtWatch', 'leanIn', 'countFingers', 'nod'],
        listenerStyle: 'thoughtful',
        sampleLine: 'This quiet library corner is perfect for reviewing our vocabulary notes.',
      },
    },
  },
  whitaker: {
    id: 'whitaker',
    name: 'Mr. Whitaker',
    roleLabel: 'Thầy Hiệu trưởng · Lịch lãm & hay bối rối',
    shortTag: 'Hiệu trưởng',
    group: 'adults',
    unlockEpisode: 6,
    aliases: ['mr whitaker', 'mr. whitaker', 'principal', 'headmaster', 'headteacher', 'thầy hiệu trưởng', 'hiệu trưởng'],
    bestFor: ['Hội trường', 'Sân trường', 'Phòng giáo viên'],
    sprites: {
      portraitUrl: whitakerPortrait,
    },
    look: {
      id: 'whitaker',
      name: 'Mr. Whitaker',
      skinBase: '#F6D3B8',
      skinShadow: '#DEB190',
      eyeColor: '#5B4535',
      hairBase: '#CFCBC6',
      hairHighlight: '#ECE9E4',
      hairStyle: 'teacher',
      outfitPrimary: '#364A63',
      outfitShade: '#223145',
      outfitAccent: '#8C3546',
      pantsColor: '#2E3440',
      pantsShade: '#1D222B',
      shoePrimary: '#3B2B24',
      shoeAccent: '#261A15',
      hasCollar: true,
      hasBeard: true,
      glasses: true,
      personality: {
        archetype: 'Trang trọng & Đáng mến',
        tagline: 'Nói chuyện hùng hồn trên sân khấu nhưng lại mềm lòng trước tiếng cười học trò.',
        bio: 'Thầy hiệu trưởng Whitaker luôn thắt nơ đỏ rượu và đeo huy hiệu ngôi sao vàng. Thầy mê phát biểu dài đầy cảm hứng nhưng hễ có sự cố bất ngờ là cuống quýt dễ thương.',
        traits: ['Trang trọng', 'Hào sảng', 'Tốt bụng'],
        accentColor: '#7F1D1D',
        badgeClass: 'bg-rose-50 text-rose-800 border-rose-200',
        ringClass: 'ring-rose-500/35 border-rose-400',
        tempoMultiplier: 1.26,
        bounceScale: 0.64,
        armSwingScale: 0.88,
        blinkIntervalSec: 4.4,
        headTiltBias: 0.72,
        blushBoost: 0.85,
        signatureGestures: ['explain', 'handOnHeart', 'handsOnHips', 'nod', 'reactSurprise'],
        listenerStyle: 'thoughtful',
        sampleLine: 'Welcome, students and teachers, to a truly historic new school year!',
      },
    },
  },
  sam: {
    id: 'sam',
    name: 'Mr. Sam',
    roleLabel: 'Bác bảo vệ & Quản trường · "Kho bí mật"',
    shortTag: 'Bảo vệ',
    group: 'adults',
    unlockEpisode: 1,
    aliases: ['mr sam', 'mr. sam', 'uncle sam', 'guard', 'caretaker', 'janitor', 'security', 'bác sam', 'bác bảo vệ', 'chú bảo vệ'],
    bestFor: ['Cổng trường', 'Sân trường', 'Hành lang'],
    sprites: {
      portraitUrl: samPortrait,
    },
    look: {
      id: 'sam',
      name: 'Mr. Sam',
      skinBase: '#F2C8A5',
      skinShadow: '#D6A47E',
      eyeColor: '#563F30',
      hairBase: '#8A8783',
      hairHighlight: '#B8B4AF',
      hairStyle: 'cap',
      outfitPrimary: '#465F76',
      outfitShade: '#2F4356',
      outfitAccent: '#C9A45C',
      pantsColor: '#3A3E42',
      pantsShade: '#26292C',
      shoePrimary: '#4A392E',
      shoeAccent: '#2E231C',
      hasCollar: true,
      personality: {
        archetype: 'Điềm tĩnh & Biết tuốt',
        tagline: 'Nắm giữ chùm chìa khóa vạn năng và biết mọi món đồ thất lạc trong trường.',
        bio: 'Bác bảo vệ Sam luôn đội mũ phẳng xanh sẫm, cười hóm hỉnh và hay xuất hiện đúng lúc với chiếc micro dự phòng hoặc món đồ Oliver vừa đánh rơi.',
        traits: ['Hóm hỉnh', 'Chu đáo', 'Đáng tin'],
        accentColor: '#334155',
        badgeClass: 'bg-slate-100 text-slate-800 border-slate-300',
        ringClass: 'ring-slate-500/35 border-slate-400',
        tempoMultiplier: 1.2,
        bounceScale: 0.72,
        armSwingScale: 0.82,
        blinkIntervalSec: 4.2,
        headTiltBias: 0.9,
        blushBoost: 0.95,
        signatureGestures: ['thumbsUp', 'shrug', 'wave', 'point', 'nod'],
        listenerStyle: 'warm',
        sampleLine: 'Looking for this blue pencil case? I found it by the school gate at seven o’clock.',
      },
    },
  },
  claire: {
    id: 'claire',
    name: 'Ms. Claire',
    roleLabel: 'Cô giáo Mỹ thuật & Âm nhạc · Bạn thân cô Natalie',
    shortTag: 'Mỹ thuật',
    group: 'adults',
    unlockEpisode: 2,
    aliases: ['ms claire', 'ms. claire', 'miss claire', 'cô claire', 'art teacher', 'music teacher'],
    bestFor: ['Phòng câu lạc bộ', 'Hội trường', 'Phòng giáo viên'],
    sprites: {
      portraitUrl: clairePortrait,
    },
    look: {
      id: 'claire',
      name: 'Ms. Claire',
      skinBase: '#FCE0CB',
      skinShadow: '#E5B796',
      eyeColor: '#694326',
      hairBase: '#8A4B2C',
      hairHighlight: '#BF7348',
      hairStyle: 'grace',
      outfitPrimary: '#D2A138',
      outfitShade: '#A87C22',
      outfitAccent: '#E07F6B',
      pantsColor: '#44505E',
      pantsShade: '#2C3540',
      shoePrimary: '#FFF7F2',
      shoeAccent: '#D2A138',
      isSkirt: true,
      hasCollar: true,
      freckles: true,
      eyelashes: true,
      personality: {
        archetype: 'Phóng khoáng & Nghệ sĩ',
        tagline: 'Bạn cà phê ăn ý nhất của Ms. Natalie, cài cọ vẽ trên tóc và ngập tràn ý tưởng bay bổng.',
        bio: 'Ms. Claire phụ trách mỹ thuật và âm nhạc của trường. Cô luôn làm sân khấu đẹp lung linh nhưng hay lấm lem màu nước lên tay áo ngay trước giờ khai giảng.',
        traits: ['Nghệ sĩ', 'Vui tính', 'Nhiệt tình'],
        accentColor: '#B45309',
        badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
        ringClass: 'ring-amber-500/40 border-amber-400',
        tempoMultiplier: 0.94,
        bounceScale: 1.12,
        armSwingScale: 1.12,
        blinkIntervalSec: 3.5,
        headTiltBias: 1.26,
        blushBoost: 1.15,
        signatureGestures: ['dance', 'cheer', 'clap', 'explain', 'thumbsUp'],
        listenerStyle: 'warm',
        sampleLine: 'Quick, everyone! Help me hang these pastel flags before the curtains open!',
      },
    },
  },
  mason: {
    id: 'mason',
    name: 'Coach Mason',
    roleLabel: 'Thầy Thể dục · Năng lượng không giới hạn',
    shortTag: 'Thể dục',
    group: 'adults',
    unlockEpisode: 3,
    aliases: ['coach mason', 'mr mason', 'mr. mason', 'mason', 'pe teacher', 'thầy mason', 'thầy thể dục', 'coach'],
    bestFor: ['Sân thể thao', 'Sân trường', 'Cổng trường'],
    sprites: {
      portraitUrl: masonPortrait,
    },
    look: {
      id: 'mason',
      name: 'Coach Mason',
      skinBase: '#F3C9A8',
      skinShadow: '#D7A37E',
      eyeColor: '#593D2B',
      hairBase: '#6B442A',
      hairHighlight: '#9A6844',
      hairStyle: 'spiky',
      outfitPrimary: '#30496B',
      outfitShade: '#1E314A',
      outfitAccent: '#B54442',
      pantsColor: '#2B3748',
      pantsShade: '#1B2330',
      shoePrimary: '#FAF8F5',
      shoeAccent: '#B54442',
      personality: {
        archetype: 'Hừng hực & Truyền lửa',
        tagline: 'Đeo còi quanh cổ suốt ngày và biến cả giờ giải lao thành trận chung kết.',
        bio: 'Thầy Mason là thần tượng của Leo: lúc nào cũng vỗ vai động viên đồng nghiệp, hô khẩu hiệu cực sung và coi việc chạy vào lớp kịp giờ như thi chạy tiếp sức.',
        traits: ['Năng nổ', 'Lạc quan', 'Đồng đội'],
        accentColor: '#1D4ED8',
        badgeClass: 'bg-blue-50 text-blue-800 border-blue-200',
        ringClass: 'ring-blue-500/40 border-blue-400',
        tempoMultiplier: 0.82,
        bounceScale: 1.28,
        armSwingScale: 1.24,
        blinkIntervalSec: 3.3,
        headTiltBias: 1.0,
        blushBoost: 1.02,
        signatureGestures: ['sport', 'cheer', 'clap', 'thumbsUp', 'handsOnHips'],
        listenerStyle: 'eager',
        sampleLine: 'Alright team! Stretch those shoulders — opening day starts in five minutes!',
      },
    },
  },
  hana: {
    id: 'hana',
    name: 'Ms. Hana',
    roleLabel: 'Cô giáo Khoa học · "Nhà phát minh" vui tính',
    shortTag: 'Khoa học',
    group: 'adults',
    unlockEpisode: 6,
    aliases: ['ms hana', 'ms. hana', 'miss hana', 'cô hana', 'science teacher', 'dr hana'],
    bestFor: ['Phòng thí nghiệm', 'Lớp học', 'Phòng giáo viên'],
    sprites: {
      portraitUrl: hanaPortrait,
    },
    look: {
      id: 'hana',
      name: 'Ms. Hana',
      skinBase: '#FCE3D2',
      skinShadow: '#E4BC9E',
      eyeColor: '#3E6F6D',
      hairBase: '#2F2624',
      hairHighlight: '#5E4D49',
      hairStyle: 'bob',
      outfitPrimary: '#F0F1F4',
      outfitShade: '#D0D6DE',
      outfitAccent: '#BFA7D8',
      pantsColor: '#455162',
      pantsShade: '#2C3542',
      shoePrimary: '#FAF8F5',
      shoeAccent: '#709C9A',
      hasCollar: true,
      glasses: true,
      eyelashes: true,
      personality: {
        archetype: 'Sắc sảo & Hơi lập dị',
        tagline: 'Nói nhanh, mắt sáng rực mỗi khi nghĩ ra thí nghiệm "an toàn... chắc thế!".',
        bio: 'Ms. Hana mặc áo blouse trắng phối len tím pastel. Cô luôn muốn thêm bong bóng khói cầu vồng vào mọi buổi lễ trường học khiến thầy hiệu trưởng đứng tim nhẹ.',
        traits: ['Thông minh', 'Tò mò', 'Lém lỉnh'],
        accentColor: '#7E22CE',
        badgeClass: 'bg-purple-50 text-purple-800 border-purple-200',
        ringClass: 'ring-purple-500/40 border-purple-400',
        tempoMultiplier: 0.9,
        bounceScale: 1.05,
        armSwingScale: 1.08,
        blinkIntervalSec: 3.4,
        headTiltBias: 1.2,
        blushBoost: 1.05,
        signatureGestures: ['explain', 'countFingers', 'point', 'reactSurprise', 'thumbsUp'],
        listenerStyle: 'eager',
        sampleLine: 'Fun fact! If we mix vinegar and baking soda, our stage gets instant bubbles!',
      },
    },
  },
  rose: {
    id: 'rose',
    name: 'Mrs. Rose',
    roleLabel: 'Cô bếp trưởng Căn-tin · Trái tim ấm áp',
    shortTag: 'Căn-tin',
    group: 'adults',
    unlockEpisode: 5,
    aliases: ['mrs rose', 'mrs. rose', 'cô rose', 'chef rose', 'cook', 'canteen lady'],
    bestFor: ['Căn-tin', 'Phòng giáo viên', 'Phố chợ'],
    sprites: {
      portraitUrl: rosePortrait,
    },
    look: {
      id: 'rose',
      name: 'Mrs. Rose',
      skinBase: '#F9DAC1',
      skinShadow: '#E2B492',
      eyeColor: '#5B402D',
      hairBase: '#7D6D63',
      hairHighlight: '#ACA098',
      hairStyle: 'bun',
      outfitPrimary: '#C97B59',
      outfitShade: '#9F593B',
      outfitAccent: '#7AAFD1',
      pantsColor: '#3F4B58',
      pantsShade: '#2A333D',
      shoePrimary: '#4D372B',
      shoeAccent: '#2F2018',
      isSkirt: true,
      hasCollar: true,
      eyelashes: true,
      personality: {
        archetype: 'Hậu thuẫn & Dịu dàng',
        tagline: 'Nấu ngon nhất trường, nhớ hết khẩu vị từng học sinh và luôn giấu bánh quế cho ai buồn.',
        bio: 'Cô Rose đeo khăn chấm bi kem và tạp dề nâu đất. Quầy căn-tin của cô là nơi mọi tin đồn dễ thương bắt đầu và cũng là nơi học sinh tìm lại bình yên.',
        traits: ['Ấm áp', 'Hào phóng', 'Tâm lý'],
        accentColor: '#C2410C',
        badgeClass: 'bg-orange-50 text-orange-800 border-orange-200',
        ringClass: 'ring-orange-500/40 border-orange-400',
        tempoMultiplier: 1.15,
        bounceScale: 0.85,
        armSwingScale: 0.92,
        blinkIntervalSec: 4.1,
        headTiltBias: 1.04,
        blushBoost: 1.12,
        signatureGestures: ['handOnHeart', 'wave', 'nod', 'thumbsUp', 'leanIn'],
        listenerStyle: 'warm',
        sampleLine: 'Take an extra apple slice, dear — you always think better after lunch!',
      },
    },
  },
};

export const FIXED_CAST_LIST: ActorDefinition[] = [
  FIXED_CAST_ACTORS.msnhu,
  FIXED_CAST_ACTORS.daniel,
  FIXED_CAST_ACTORS.grace,
  FIXED_CAST_ACTORS.finn,
  FIXED_CAST_ACTORS.emma,
  FIXED_CAST_ACTORS.carter,
  FIXED_CAST_ACTORS.leo,
  FIXED_CAST_ACTORS.maya,
  FIXED_CAST_ACTORS.oliver,
  FIXED_CAST_ACTORS.chloe,
  FIXED_CAST_ACTORS.whitaker,
  FIXED_CAST_ACTORS.sam,
  FIXED_CAST_ACTORS.claire,
  FIXED_CAST_ACTORS.mason,
  FIXED_CAST_ACTORS.hana,
  FIXED_CAST_ACTORS.rose,
];

export const CORE_CAST_LIST: ActorDefinition[] = FIXED_CAST_LIST.slice(0, 3);

export const ACTOR_GROUP_LABELS: Record<'all' | ActorGroup, string> = {
  all: 'Tất cả nhân vật',
  core: 'Nhóm chính',
  students: 'Bạn học mở rộng',
  adults: 'Giáo viên & Nhân vật phụ',
};

export function resolveActorByName(name: string): ActorDefinition | null {
  const cleaned = name.trim().toLowerCase();
  if (!cleaned) return null;

  const direct = FIXED_CAST_ACTORS[cleaned as ActorId];
  if (direct) return direct;

  const byDisplayName = FIXED_CAST_LIST.find(
    (a) => a.name.toLowerCase() === cleaned || a.id === cleaned.replace(/[^a-z]/g, '')
  );
  if (byDisplayName) return byDisplayName;

  // Match prefix/alias cleanly (e.g., "Teacher", "Mr Carter", "Mum", "Sam")
  const byAlias = FIXED_CAST_LIST.find((a) =>
    a.aliases.some((alias) => cleaned === alias || cleaned.startsWith(`${alias} `))
  );
  if (byAlias) return byAlias;

  if (/\b(ms|miss|mrs|teacher|cô)\b/.test(cleaned)) {
    return FIXED_CAST_ACTORS.msnhu;
  }
  if (/\b(mr|prof|coach|sir|dad|father|dr)\b/.test(cleaned)) {
    return FIXED_CAST_ACTORS.carter;
  }
  if (/\b(mum|mom|mother|aunt|grandma|woman|lady|librarian)\b/.test(cleaned)) {
    return FIXED_CAST_ACTORS.chloe;
  }
  return null;
}

export function getActorLook(name: string, slotIndex: number): CharacterLook {
  const fixed = resolveActorByName(name);
  if (fixed) {
    return {
      ...fixed.look,
      name: name.trim() || fixed.look.name,
    };
  }
  // Cycle cleanly across extended reusable cast so any future guest name gets a distinct look!
  const cyclePool = FIXED_CAST_LIST.slice(3);
  const picked = cyclePool[slotIndex % cyclePool.length] ?? FIXED_CAST_ACTORS.emma;
  return {
    ...picked.look,
    id: name.trim().toLowerCase() || `guest-${slotIndex}`,
    name: name.trim() || picked.look.name,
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
  if (/\b(modern dance|dance|drums|guitar|keyboard|instruments?|music|sing)\b/.test(lower)) return 'dance';
  if (/\b(running|swimming|hockey|team sports?|football|race|run)\b/.test(lower)) return 'sport';
  if (/\b(spell|double l-o-w-a-y|t-o-w-n-s-e-n-d|write|email|facemail|number|phone|call me|text)\b/.test(lower))
    return 'write';
  if (/\b(forgot|oops|my bad|not sure|hard to|confus|uh|um|err)\b/.test(lower))
    return 'scratchHead';
  if (/\b(definitely|of course|ready|easy|proud|i can do|trust me|certainly)\b/.test(lower))
    return 'handsOnHips';
  if (/\b(not yet|why not|difficult|don't know|anyway|maybe)\b/.test(lower)) return 'shrug';
  if (/\b(turn around|look back|behind you|over there|meet my|this is grace|this is finn|this is daniel|this is emma)\b/.test(lower))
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
