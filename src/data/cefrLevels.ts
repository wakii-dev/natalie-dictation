export type CefrLevel = 'A1' | 'A2' | 'B1' | 'B2' | 'C1';

export interface CefrLevelMeta {
  code: CefrLevel;
  titleVi: string;
  cambridgeTag: string;
  targetWords: string;
  sentenceStyle: string;
  recommendedRate: number;
  grammarFocusVi: string;
  sitcomGuidelineVi: string;
  badgeClass: string;
  cardClass: string;
  dotColor: string;
}

export const CEFR_ORDER: CefrLevel[] = ['A1', 'A2', 'B1', 'B2', 'C1'];

export const CEFR_LEVELS: Record<CefrLevel, CefrLevelMeta> = {
  A1: {
    code: 'A1',
    titleVi: 'Nhập môn (Beginner)',
    cambridgeTag: 'Starters · Movers đầu',
    targetWords: '500–800 từ cốt lõi',
    sentenceStyle: 'Câu đơn ngắn (5–9 từ), từ lặp rõ ràng',
    recommendedRate: 0.85,
    grammarFocusVi: 'Hiện tại đơn, danh từ số ít/nhiều, chào hỏi, đồ vật trường học',
    sitcomGuidelineVi: 'Tình huống trực quan, nói chậm, nhiều cử chỉ minh hoạ (cổng trường, lớp học).',
    badgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    cardClass: 'border-emerald-200/90 bg-emerald-50/45',
    dotColor: '#059669',
  },
  A2: {
    code: 'A2',
    titleVi: 'Cơ bản (Elementary)',
    cambridgeTag: 'Movers · Flyers · KET',
    targetWords: '1.200–1.500 từ',
    sentenceStyle: 'Hội thoại đời thường (8–14 từ), có liên từ cơ bản',
    recommendedRate: 0.94,
    grammarFocusVi: 'Quá khứ đơn, tương lai gần (be going to), so sánh, giới từ chỉ nơi chốn',
    sitcomGuidelineVi: 'Hội thoại ngắn 5–6 nhân vật (Sitcom Tập 1–2), hài nhẹ dễ hiểu từ ngữ cảnh.',
    badgeClass: 'bg-sky-50 text-sky-800 border-sky-200',
    cardClass: 'border-sky-200/90 bg-sky-50/45',
    dotColor: '#0284C7',
  },
  B1: {
    code: 'B1',
    titleVi: 'Trung cấp thấp (Intermediate)',
    cambridgeTag: 'PET (Preliminary)',
    targetWords: '2.200–2.800 từ',
    sentenceStyle: 'Câu ghép tự nhiên, có cụm động từ (phrasal verbs) thông dụng',
    recommendedRate: 1.0,
    grammarFocusVi: 'Hiện tại hoàn thành, câu điều kiện loại 1, bị động cơ bản, câu gián tiếp',
    sitcomGuidelineVi: 'Hiểu lầm nhiều lớp giữa các nhóm bạn (Tập 3–4), đùa chữ nhẹ và kể chuyện quá khứ.',
    badgeClass: 'bg-indigo-50 text-indigo-800 border-indigo-200',
    cardClass: 'border-indigo-200/90 bg-indigo-50/45',
    dotColor: '#4F46E5',
  },
  B2: {
    code: 'B2',
    titleVi: 'Trung cấp cao (Upper-Intermediate)',
    cambridgeTag: 'FCE (First)',
    targetWords: '3.500–4.500 từ',
    sentenceStyle: 'Tốc độ gần tự nhiên, nhiều thành ngữ, sắc thái cảm xúc rõ rệt',
    recommendedRate: 1.06,
    grammarFocusVi: 'Điều kiện loại 2–3, quá khứ hoàn thành, mệnh đề quan hệ, từ nối tranh luận',
    sitcomGuidelineVi: 'Tranh luận CLB, sự cố phòng thí nghiệm (Tập 5–6), châm biếm hóm hỉnh của thầy cô.',
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
    cardClass: 'border-amber-200/90 bg-amber-50/45',
    dotColor: '#D97706',
  },
  C1: {
    code: 'C1',
    titleVi: 'Nâng cao (Advanced)',
    cambridgeTag: 'CAE (Advanced)',
    targetWords: '6.000+ từ & collocations',
    sentenceStyle: 'Hội thoại nhanh, hàm ý tinh tế, deadpan humor & diễn đạt học thuật',
    recommendedRate: 1.12,
    grammarFocusVi: 'Đảo ngữ, câu chẻ, sắc thái từ đồng nghĩa, lối nói ẩn ý & mỉa mai lịch sự',
    sitcomGuidelineVi: 'Màn phát biểu của Mr. Whitaker, chơi chữ sâu của Mr. Sam & dự án liên trường.',
    badgeClass: 'bg-rose-50 text-rose-800 border-rose-200',
    cardClass: 'border-rose-200/90 bg-rose-50/45',
    dotColor: '#E11D48',
  },
};

export function getCefrMeta(level?: CefrLevel | string | null): CefrLevelMeta {
  if (level && level in CEFR_LEVELS) {
    return CEFR_LEVELS[level as CefrLevel];
  }
  return CEFR_LEVELS.A2;
}

export function inferDeckCefrLevel(deck: {
  cefrLevel?: CefrLevel;
  id?: string;
  grade?: string;
  title?: string;
}): CefrLevel {
  if (deck.cefrLevel && deck.cefrLevel in CEFR_LEVELS) {
    return deck.cefrLevel;
  }
  const hay = `${deck.id || ''} ${deck.grade || ''} ${deck.title || ''}`.toLowerCase();
  if (/\bc1\b|cae|advanced/.test(hay)) return 'C1';
  if (/\bb2\b|fce|upper/.test(hay)) return 'B2';
  if (/\bb1\b|pet|intermediate/.test(hay)) return 'B1';
  if (/\ba1\b|look 1|starters/.test(hay)) return 'A1';
  return 'A2';
}

export const EPISODE_CEFR_MAP: Record<number, { level: CefrLevel; label: string }> = {
  1: { level: 'A2', label: 'A1–A2 · Khai giảng & làm quen' },
  2: { level: 'A2', label: 'A2 · CLB & ghi chép thông tin' },
  3: { level: 'B1', label: 'A2–B1 · Thể thao & tinh thần đội' },
  4: { level: 'B1', label: 'B1 · Mua sắm & giải quyết vấn đề' },
  5: { level: 'B2', label: 'B1–B2 · Căn-tin & chuyện phòng giáo viên' },
  6: { level: 'C1', label: 'B2–C1 · Ngày hội Khoa học & phát biểu' },
};

export interface EpisodeLanguageBlueprint {
  episode: number;
  level: CefrLevel;
  openingCallback: string;
  endingHook: string;
  grammarTargets: string[];
  everydayPhrases: string[];
  idiomsAndSlang: string[];
}

export const EPISODE_LANGUAGE_BLUEPRINT: Record<number, EpisodeLanguageBlueprint> = {
  1: {
    episode: 1,
    level: 'A2',
    openingCallback: 'Khởi đầu năm học mới tại cổng trường.',
    endingHook: 'Loa thông báo bất ngờ về bài pop quiz ngày mai.',
    grammarTargets: ['Present Simple vs. Continuous', 'Past Simple (left, found, grabbed)', 'be going to', 'Let’s + V'],
    everydayPhrases: ['Long time no see!', 'Just in time!', 'Wait a second!', 'Let’s kick off the year!'],
    idiomsAndSlang: ['running late', 'easy there', 'no way', 'my bad', 'saved the day', 'big hand'],
  },
  2: {
    episode: 2,
    level: 'A2',
    openingCallback: 'Nối tiếp bài pop quiz ở cuối Tập 1 & nhắc lại chuyện Mr. Sam tìm hộ sổ tay của Oliver.',
    endingHook: 'Coach Mason chọn cả nhóm chạy tiếp sức vào ngày mai.',
    grammarTargets: ['be going to (plans)', 'like/love + V-ing', 'comparatives', 'Why don’t we / How about'],
    everydayPhrases: ['What’s up?', 'Save me a spot!', 'Sounds like a plan!', 'Fair enough!'],
    idiomsAndSlang: ['not my cup of tea', 'give it a shot', 'fingers crossed', 'piece of cake', 'I’m down', 'nailed it'],
  },
  3: {
    episode: 3,
    level: 'B1',
    openingCallback: 'Nối tiếp buổi chạy tiếp sức mà Coach Mason thông báo cuối Tập 2 (giới thiệu Leo & Coach Mason).',
    endingHook: 'Giải thưởng/công việc gây quỹ mua dụng cụ thể thao dẫn sang chuyến đi chợ cùng Emma, Maya & Chloe.',
    grammarTargets: ['Present Perfect (ever/already/yet)', 'First Conditional', 'Modal advice (should/ought to)'],
    everydayPhrases: ['No hard feelings!', 'Way to go!', 'Keep it up!'],
    idiomsAndSlang: ['break a leg', 'on the same page', 'call it a day', 'step up your game'],
  },
  4: {
    episode: 4,
    level: 'B1',
    openingCallback: 'Nối tiếp nhiệm vụ gây quỹ/chuẩn bị đồ hậu cần từ Tập 3 (giới thiệu Emma, Maya & Chloe).',
    endingHook: 'Món đồ/nguyên liệu bí mật được mang về giao cho Mrs. Rose ở căn-tin.',
    grammarTargets: ['Reported Speech', 'Passive Voice (basic)', 'Phrasal Verbs (run out of, figure out, pick up)'],
    everydayPhrases: ['It depends.', 'Make up your mind.', 'I’ll take it from here.'],
    idiomsAndSlang: ['cost an arm and a leg', 'hit the nail on the head', 'under the weather', 'by the way'],
  },
  5: {
    episode: 5,
    level: 'B2',
    openingCallback: 'Nối tiếp nguyên liệu bí mật & câu chuyện hiểu lầm từ Tập 4 (giới thiệu Mrs. Rose & Carter).',
    endingHook: 'Phát hiện manh mối/thư mời Ngày hội Khoa học liên trường do Ms. Hana & Mr. Whitaker chủ trì.',
    grammarTargets: ['Second Conditional', 'Past Perfect', 'Relative Clauses', 'Discourse Markers'],
    everydayPhrases: ['Fair play!', 'To be honest...', 'I wouldn’t count on it.'],
    idiomsAndSlang: ['spill the tea', 'bite off more than you can chew', 'a blessing in disguise', 'read between the lines'],
  },
  6: {
    episode: 6,
    level: 'C1',
    openingCallback: 'Nối tiếp lời mời Ngày hội Khoa học từ cuối Tập 5 (giới thiệu Ms. Hana & Mr. Whitaker).',
    endingHook: 'Khép lại Mùa 1 tại sân thượng hoàng hôn & mở hướng Mùa 2.',
    grammarTargets: ['Inversion (Never have I...)', 'Cleft Sentences', 'Subtle Hedging & Deadpan Irony'],
    everydayPhrases: ['Needless to say...', 'All things considered...', 'Against all odds...'],
    idiomsAndSlang: ['take it with a pinch of salt', 'back to the drawing board', 'steal the thunder', 'in the long run'],
  },
};

