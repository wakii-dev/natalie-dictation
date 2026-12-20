import type { ActorId } from '../data/castActors';

export interface CharacterVoiceProfile {
  actorId: ActorId;
  gender: 'female' | 'male';
  labelVi: string;
  /** Short ordered patterns matched against SpeechSynthesisVoice.name */
  preferredVoices: RegExp[];
  /** Applied when a gendered voice match is found */
  pitch: number;
  /** Stronger separation used only if the browser falls back to an ungendered/opposite voice */
  fallbackPitch: number;
  /** Multiplies the caller's requested speaking rate */
  rateMultiplier: number;
}

export const CHARACTER_VOICE_PROFILES: Record<ActorId, CharacterVoiceProfile> = {
  msnhu: {
    actorId: 'msnhu',
    gender: 'female',
    labelVi: 'Giọng nữ · Ấm áp & rõ ràng',
    preferredVoices: [/libby/i, /hazel/i, /serena/i, /google uk english female/i, /samantha/i, /aria/i],
    pitch: 1.0,
    fallbackPitch: 1.12,
    rateMultiplier: 0.94,
  },
  grace: {
    actorId: 'grace',
    gender: 'female',
    labelVi: 'Giọng nữ · Tươi vui & sáng tạo',
    preferredVoices: [/maisie/i, /sonia/i, /aria/i, /jenny/i, /ava/i, /kate/i],
    pitch: 1.14,
    fallbackPitch: 1.24,
    rateMultiplier: 1.02,
  },
  emma: {
    actorId: 'emma',
    gender: 'female',
    labelVi: 'Giọng nữ · Thân thiện & hoạt bát',
    preferredVoices: [/sonia/i, /samantha/i, /zira/i, /stephanie/i, /google us english/i, /libby/i],
    pitch: 1.08,
    fallbackPitch: 1.18,
    rateMultiplier: 1.03,
  },
  maya: {
    actorId: 'maya',
    gender: 'female',
    labelVi: 'Giọng nữ · Dịu dàng & tò mò',
    preferredVoices: [/moira/i, /fiona/i, /tessa/i, /karen/i, /susan/i, /victoria/i],
    pitch: 1.12,
    fallbackPitch: 1.22,
    rateMultiplier: 0.99,
  },
  chloe: {
    actorId: 'chloe',
    gender: 'female',
    labelVi: 'Giọng nữ · Nhẹ nhàng & rành mạch',
    preferredVoices: [/serena/i, /kate/i, /martha/i, /libby/i, /allison/i, /nicky/i],
    pitch: 1.04,
    fallbackPitch: 1.14,
    rateMultiplier: 0.95,
  },
  daniel: {
    actorId: 'daniel',
    gender: 'male',
    labelVi: 'Giọng nam · Tự tin & rõ ràng',
    preferredVoices: [/ryan/i, /daniel/i, /google uk english male/i, /george/i, /thomas/i],
    pitch: 0.98,
    fallbackPitch: 0.9,
    rateMultiplier: 1.02,
  },
  finn: {
    actorId: 'finn',
    gender: 'male',
    labelVi: 'Giọng nam · Điềm đạm & thông thái',
    preferredVoices: [/arthur/i, /george/i, /david/i, /mark/i, /daniel/i],
    pitch: 0.93,
    fallbackPitch: 0.85,
    rateMultiplier: 0.95,
  },
  leo: {
    actorId: 'leo',
    gender: 'male',
    labelVi: 'Giọng nam · Khỏe khoắn & năng động',
    preferredVoices: [/alfie/i, /guy/i, /alex/i, /ryan/i, /mark/i],
    pitch: 1.02,
    fallbackPitch: 0.92,
    rateMultiplier: 1.06,
  },
  oliver: {
    actorId: 'oliver',
    gender: 'male',
    labelVi: 'Giọng nam · Hóm hỉnh & lém lỉnh',
    preferredVoices: [/oliver/i, /alex/i, /thomas/i, /alfie/i, /ryan/i],
    pitch: 1.09,
    fallbackPitch: 0.98,
    rateMultiplier: 1.04,
  },
  carter: {
    actorId: 'carter',
    gender: 'male',
    labelVi: 'Giọng nam · Trầm ấm & chững chạc',
    preferredVoices: [/george/i, /david/i, /arthur/i, /google uk english male/i, /daniel/i],
    pitch: 0.86,
    fallbackPitch: 0.78,
    rateMultiplier: 0.92,
  },
};

const SPEAKER_ALIAS_TO_ACTOR: Array<{ actorId: ActorId; patterns: string[] }> = [
  { actorId: 'msnhu', patterns: ['ms natalie', 'miss natalie', 'co natalie', 'cô natalie', 'natalie', 'ms như', 'ms nhu', 'miss như', 'miss nhu', 'co như', 'cô như', 'co nhu', 'như', 'nhu'] },
  { actorId: 'carter', patterns: ['mr carter', 'carter', 'thầy carter', 'thay carter'] },
  { actorId: 'grace', patterns: ['grace'] },
  { actorId: 'emma', patterns: ['emma'] },
  { actorId: 'maya', patterns: ['maya'] },
  { actorId: 'chloe', patterns: ['chloe'] },
  { actorId: 'daniel', patterns: ['daniel'] },
  { actorId: 'finn', patterns: ['finn'] },
  { actorId: 'leo', patterns: ['leo'] },
  { actorId: 'oliver', patterns: ['oliver'] },
];

export function resolveCharacterVoiceProfile(speaker?: string): CharacterVoiceProfile | null {
  if (!speaker) return null;
  const clean = speaker
    .trim()
    .toLowerCase()
    .replace(/[.,!?]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!clean) return null;

  for (const entry of SPEAKER_ALIAS_TO_ACTOR) {
    if (
      entry.patterns.some(
        (p) => clean === p || clean.startsWith(`${p} `) || clean.endsWith(` ${p}`)
      )
    ) {
      return CHARACTER_VOICE_PROFILES[entry.actorId];
    }
  }
  return null;
}
