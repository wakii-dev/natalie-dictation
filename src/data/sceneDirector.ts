import bgCampus from '../assets/images/cartoon_bg_school_gate_1797770598150.jpg';
import bgSchoolGate from '../assets/images/cartoon_bg_school_gate_1797770598150.jpg';
import bgAuditorium from '../assets/images/cartoon_bg_school_1797439476856.jpg';
import bgStaffroom from '../assets/images/cartoon_bg_staffroom_1797770600344.jpg';
import bgCanteen from '../assets/images/cartoon_bg_hobbies_1797439477738.jpg';
import bgScienceLab from '../assets/images/cartoon_bg_science_lab_1797770601008.jpg';
import bgRooftop from '../assets/images/cartoon_bg_rooftop_1797770601951.jpg';
import bgHobbies from '../assets/images/cartoon_bg_hobbies_1797439477738.jpg';
import bgOutdoors from '../assets/images/cartoon_bg_outdoors_1797439476944.jpg';
import bgSchool from '../assets/images/cartoon_bg_school_1797439476856.jpg';
import bgCafe from '../assets/images/cartoon_bg_hobbies_1797439477738.jpg';
import bgLibrary from '../assets/images/cartoon_bg_staffroom_1797770600344.jpg';
import bgHome from '../assets/images/cartoon_bg_hobbies_1797439477738.jpg';
import bgSports from '../assets/images/cartoon_bg_sports_1797759710846.jpg';
import bgClassroom from '../assets/images/cartoon_bg_staffroom_1797770600344.jpg';
import bgBeach from '../assets/images/cartoon_bg_outdoors_1797439476944.jpg';
import bgMarket from '../assets/images/cartoon_bg_market_1797759808901.jpg';
import bgBedroom from '../assets/images/cartoon_bg_hobbies_1797439477738.jpg';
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
  | 'school_gate'
  | 'campus'
  | 'auditorium'
  | 'school'
  | 'classroom'
  | 'library'
  | 'science_lab'
  | 'hobbies'
  | 'staffroom'
  | 'canteen'
  | 'rooftop'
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
  school_gate: {
    id: 'school_gate',
    label: 'Cổng trường khai giảng',
    description: 'Cổng sắt uốn nghệ thuật, trụ gạch đỏ treo đèn và dây cờ lễ hội đón học sinh buổi sáng.',
    backdropSrc: bgSchoolGate,
    tintClass: 'from-sky-950/60 via-slate-950/6 to-slate-950/34',
    outfitTheme: 'school',
    ambientBadge: '🚩 Cổng trường',
    category: 'outdoor',
    indoor: false,
    triggerKeywords: ['gate', 'entrance', 'arrive', 'late', 'morning bell', 'welcome back', 'first day'],
    suggestedTime: 'day',
  },
  campus: {
    id: 'campus',
    label: 'Sân trường & Tháp đồng hồ',
    description: 'Khuôn viên gạch lát rộng rãi, hoa nở rộ, dây cờ nhiều màu và tháp đồng hồ trường học.',
    backdropSrc: bgCampus,
    tintClass: 'from-sky-950/58 via-amber-950/6 to-slate-950/34',
    outfitTheme: 'school',
    ambientBadge: '🏛️ Sân trường',
    category: 'outdoor',
    indoor: false,
    triggerKeywords: ['campus', 'courtyard', 'clock tower', 'yard', 'schoolyard', 'flag', 'recess', 'break time'],
    suggestedTime: 'day',
  },
  auditorium: {
    id: 'auditorium',
    label: 'Hội trường & Sân khấu',
    description: 'Sân khấu gỗ sồi ấm áp, rèm nhung xanh ngọc - vàng, bục phát biểu và dây cờ khai giảng.',
    backdropSrc: bgAuditorium,
    tintClass: 'from-teal-950/68 via-slate-950/8 to-slate-950/42',
    outfitTheme: 'school',
    ambientBadge: '🎤 Hội trường',
    category: 'indoor',
    indoor: true,
    triggerKeywords: ['auditorium', 'stage', 'ceremony', 'assembly', 'opening day', 'speech', 'microphone', 'curtain', 'show'],
    suggestedTime: 'day',
  },
  school: {
    id: 'school',
    label: 'Hành lang trường học',
    description: 'Hành lang tủ đồ sáng nắng, phù hợp hội thoại giữa giờ và trao đổi liên hệ.',
    backdropSrc: bgSchool,
    tintClass: 'from-slate-950/70 via-slate-950/8 to-slate-950/42',
    outfitTheme: 'school',
    ambientBadge: '🏫 Hành lang',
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
  science_lab: {
    id: 'science_lab',
    label: 'Phòng thí nghiệm',
    description: 'Bàn gỗ bày ống nghiệm pastel, kính hiển vi đồng và bảng xanh vẽ hành tinh, nguyên tử.',
    backdropSrc: bgScienceLab,
    tintClass: 'from-emerald-950/66 via-teal-950/10 to-slate-950/40',
    outfitTheme: 'school',
    ambientBadge: '🧪 Thí nghiệm',
    category: 'indoor',
    indoor: true,
    triggerKeywords: ['science', 'lab', 'laboratory', 'experiment', 'microscope', 'planet', 'atom', 'chemistry'],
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
  staffroom: {
    id: 'staffroom',
    label: 'Phòng giáo viên',
    description: 'Góc bàn trà ấm cúng, tủ hồ sơ giáo án, bảng ghim thông báo và ghế bành êm ái.',
    backdropSrc: bgStaffroom,
    tintClass: 'from-stone-950/68 via-amber-950/10 to-slate-950/42',
    outfitTheme: 'school',
    ambientBadge: '🍵 Phòng giáo viên',
    category: 'indoor',
    indoor: true,
    triggerKeywords: ['staffroom', 'teachers room', 'office', 'principal', 'meeting', 'schedule', 'plan'],
    suggestedTime: 'day',
  },
  canteen: {
    id: 'canteen',
    label: 'Căn-tin trường học',
    description: 'Nhà ăn sáng thoáng với bàn gỗ dài, quầy trái cây tươi và nước ép đầy màu sắc.',
    backdropSrc: bgCanteen,
    tintClass: 'from-amber-950/66 via-orange-950/12 to-stone-950/38',
    outfitTheme: 'school',
    ambientBadge: '🥪 Căn-tin',
    category: 'indoor',
    indoor: true,
    triggerKeywords: ['canteen', 'cafeteria', 'dining hall', 'sandwich', 'juice', 'tray', 'snack', 'lunchtime'],
    suggestedTime: 'day',
  },
  rooftop: {
    id: 'rooftop',
    label: 'Sân thượng trường học',
    description: 'Ban công đá nhìn ra tháp đồng hồ, giàn nho dây đèn và hàng hoa cúc - oải hương lộng gió.',
    backdropSrc: bgRooftop,
    tintClass: 'from-rose-950/58 via-amber-900/10 to-slate-950/36',
    outfitTheme: 'school',
    ambientBadge: '🌇 Sân thượng',
    category: 'outdoor',
    indoor: false,
    triggerKeywords: ['rooftop', 'roof', 'terrace', 'balcony', 'sky', 'view', 'sunset', 'breeze'],
    suggestedTime: 'sunset',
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
    id: 'opening-day',
    title: 'Starters Tập 1 · Lễ khai giảng',
    settingLabel: '🚩 Cổng trường',
    sceneId: 'school_gate',
    script: [
      'Daniel: Hello, everyone! I am Daniel. Welcome back to our school gate!',
      'Grace: Hi, Daniel! I am Grace. Look—the flags are red, yellow, and blue!',
      'Oliver: Good morning! Sorry, I am late! Is this my classroom?',
      'Mr. Sam: No, Oliver! You are early. The gate is open and the clock is right there.',
      'Ms. Natalie: Welcome to class, children! I am Ms. Natalie. Today is our first school day.',
    ].join('\n'),
  },
  {
    id: 'club-fair',
    title: 'Starters Tập 2 · Ngày hội CLB',
    settingLabel: '🎨 Mỹ thuật & Âm nhạc',
    sceneId: 'hobbies',
    script: [
      'Daniel: Today is Club Fair Day! Hi, I am Daniel. Can you see all the club tables?',
      'Finn: Hi! I am Finn. I can take cool photos with my small black camera.',
      'Ms. Claire: Welcome to the club room! Here are brushes and colours. Who can paint?',
      'Grace: I can paint flowers and cute cats! Look at my bright yellow poster.',
      'Oliver: Can I draw a funny picture too? I cannot paint very well, but I can draw!',
    ].join('\n'),
  },
  {
    id: 'relay-race',
    title: 'Starters Tập 3 · Chạy tiếp sức',
    settingLabel: '🏃 Sân thể thao',
    sceneId: 'sports',
    script: [
      'Coach Mason: Good morning, team! Look at the sunny sports field. Everyone is smiling today!',
      'Leo: Hi! I am Leo. Coach Mason is blowing his whistle—it is time for the race!',
      'Daniel: Look over there! Grace is painting a big banner on the grass.',
      'Finn: Now Daniel is passing the baton to Leo! Leo is catching it cleanly!',
      'Coach Mason: Well done, Blue Team! You are winning second place—and first place for smiles!',
    ].join('\n'),
  },
  {
    id: 'fundraiser-market',
    title: 'Movers Tập 4 · Phố chợ',
    settingLabel: '🛍️ Phố chợ',
    sceneId: 'market',
    script: [
      'Emma: Good morning, everyone! Welcome to the sunny street market after yesterday’s race.',
      'Chloe: Hi, I am Chloe! How many apples do we need for the whole class?',
      'Emma: We need ten red apples and some yellow bananas. Are there any oranges here?',
      'Leo: We have some milk in two glass bottles, but we don’t have any cheese yet.',
      'Ms. Natalie: Well done! Let’s carry these bags to Mrs. Rose’s canteen before lunchtime!',
    ].join('\n'),
  },
  {
    id: 'canteen-secret',
    title: 'Movers Tập 5 · Giờ ăn trưa',
    settingLabel: '🍱 Căn-tin trường',
    sceneId: 'canteen',
    script: [
      'Mrs. Rose: Welcome to my canteen! I always open the kitchen at seven every morning.',
      'Emma: Thank you, Mrs. Rose! We usually buy fruit from the market on Fridays.',
      'Chloe: Yum! I always feel hungry before lunch, so I eat a big cheese sandwich.',
      'Ms. Natalie: I often drink warm tea in the staffroom after my morning class.',
      'Mr. Carter: Have a good dinner tonight, class—tomorrow Ms. Hana and Mr. Whitaker are waiting!',
    ].join('\n'),
  },
  {
    id: 'science-fair',
    title: 'Movers Tập 6 · Ngày hội Khoa học',
    settingLabel: '🧪 Phòng thí nghiệm',
    sceneId: 'science_lab',
    script: [
      'Ms. Hana: Welcome to the science lab! Yesterday our class prepared an exciting volcano project.',
      'Mr. Whitaker: Good afternoon! I was very happy when I saw all sixteen students yesterday!',
      'Finn: Hello, Mr. Whitaker! Yesterday I painted our model volcano brown and red.',
      'Ms. Natalie: Three, two, one! Look—the bright orange foam climbed right out of the top!',
      'Mr. Whitaker: Before we go home—wait! Did someone lock the school gate for next term’s adventure?',
    ].join('\n'),
  },
  {
    id: 'locked-gate',
    title: 'Sitcom Tập 7 · Cánh cổng khoá sớm',
    settingLabel: '🚪 Cổng trường',
    sceneId: 'school_gate',
    script: [
      'Mr. Whitaker: Well, good morning! While I was joking about the school gate last term, somebody actually locked it early.',
      'Mr. Sam: Easy there, sir! I was watering the pink blossoms when the spare padlock clicked shut.',
      'Oliver: Uh-oh! I was eating a warm croissant when I heard the big clank!',
      'Grace: Look—while you were panicking, a folded paper note slipped through the bars.',
      'Ms. Natalie: Good news, class—I was carrying the master key in my green coat pocket the whole time!',
    ].join('\n'),
  },
  {
    id: 'library-map',
    title: 'Sitcom Tập 8 · Bản đồ thư viện cổ',
    settingLabel: '📚 Thư viện',
    sceneId: 'library',
    script: [
      'Finn: Shh—keep it down, Oliver! We’re hunting inside the quietest room in school.',
      'Ms. Claire: That brown atlas is definitely the oldest book on this wooden shelf.',
      'Finn: Bingo! Inside page forty-two—here’s the rolled leather map Mr. Sam spotted last week!',
      'Mr. Carter: That folded map is the most exciting treasure chart I’ve checked all year!',
    ].join('\n'),
  },
  {
    id: 'cafe-clue',
    title: 'Flyers Tập 9 · Kế hoạch quán cà phê',
    settingLabel: '☕ Quán cà phê',
    sceneId: 'cafe',
    script: [
      'Emma: Welcome to the corner cafe! Show us the map—where are we going to go tomorrow?',
      'Maya: Look at the photo beside the window! We are going to visit Sunny Bay beach!',
      'Mrs. Rose: How lovely! I am going to bake two boxes of warm honey muffins for your trip.',
      'Chloe: Awesome! And Coach Mason is going to drive the yellow school minibus at six.',
    ].join('\n'),
  },
  {
    id: 'sleepover-pack',
    title: 'Sitcom Tập 10 · Đêm soạn vali',
    settingLabel: '🛏️ Phòng ngủ',
    sceneId: 'bedroom',
    script: [
      'Daniel: Okay, team—we must pack everything neatly before bedtime.',
      'Oliver: Do I really have to leave my desk lamp and giant cushion in my bedroom?',
      'Grace: You mustn’t cram your whole bedroom into one backpack—it’s only a day trip!',
      'Coach Mason: Sleep tight, explorers! At six sharp, the minibus rolls straight out to Sunny Bay beach!',
    ].join('\n'),
  },
  {
    id: 'beach-camp',
    title: 'Sitcom Tập 11 · Dã ngoại bãi biển',
    settingLabel: '🏖️ Bãi biển',
    sceneId: 'beach',
    script: [
      'Coach Mason: Good morning, Sunny Bay! Everyone who set two alarms last night deserves a medal!',
      'Leo: Look—there’s the white lighthouse that marks the northern edge of the bay.',
      'Ms. Hana: Hold on—hear that metallic knock? You just uncovered the steel time capsule!',
      'Emma: All aboard! Next stop is the auditorium stage where we finally crack open the time capsule!',
    ].join('\n'),
  },
  {
    id: 'time-capsule',
    title: 'Key Tập 12 · Mở hộp thời gian',
    settingLabel: '🎭 Hội trường',
    sceneId: 'auditorium',
    script: [
      'Mr. Whitaker: Good evening, everyone! We have finally arrived on stage with the steel time capsule!',
      'Grace: No, I haven’t! Look—Finn has already lifted the brass lid carefully!',
      'Mr. Sam: Ha! I have kept a secret for ten years—I wrote that letter in the first Adventure Club!',
      'Ms. Natalie: Congratulations, class! You have finished your first two seasons of English adventures!',
    ].join('\n'),
  },
  {
    id: 'dofe-school',
    title: 'Dự án trường học',
    settingLabel: '🏫 Hành lang',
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
  if (/\b(auditorium|stage|ceremony|assembly|opening day|speech|microphone|curtain)\b|hội trường|sân khấu|khai giảng/i.test(lower)) {
    return build('auditorium', { topicTag: 'Hội trường · Lễ khai giảng' });
  }
  if (/\b(school gate|gate|entrance|first day|welcome back|running late)\b|cổng trường/i.test(lower)) {
    return build('school_gate', { topicTag: 'Cổng trường · Buổi sáng' });
  }
  if (/\b(campus|courtyard|clock tower|schoolyard|recess|break time)\b|sân trường|tháp đồng hồ|khuôn viên/i.test(lower)) {
    return build('campus', { topicTag: 'Sân trường · Khuôn viên' });
  }
  if (/\b(staffroom|teachers'? room|principal|office|faculty)\b|phòng giáo viên|hiệu trưởng/i.test(lower)) {
    return build('staffroom', { topicTag: 'Phòng giáo viên', handProp: 'book' });
  }
  if (/\b(science|lab|laboratory|experiment|experiments|microscope|chemistry|beaker|test tube|atom|planet|volcano|goggles|science fair|bubbles|foam|ms\.?\s*hana)\b|phòng thí nghiệm|thí nghiệm/i.test(lower)) {
    return build('science_lab', { topicTag: 'Phòng thí nghiệm', handProp: 'book' });
  }
  if (/\b(canteen|cafeteria|dining hall|lunchtime|sandwich|sandwiches|tray|trays|soup|mascot|pancake|mrs\.?\s*rose)\b|căn-tin|nhà ăn/i.test(lower)) {
    return build('canteen', { topicTag: 'Căn-tin trường học', handProp: 'cup' });
  }
  if (/\b(rooftop|roof terrace|terrace|balcony|sunset|skyline|next term)\b|sân thượng|hoàng hôn/i.test(lower)) {
    return build('rooftop', { topicTag: 'Sân thượng · Hoàng hôn' });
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
  if (/\b(running|swimming|stretch|race|relay|baton|track|sprint|warm up|finish line|whistle|trophy|medal|lap|shoelace|trainers|coach mason|park|hockey|team sports?|football|soccer|basketball|tennis|pitch|goal|match)\b|thể thao|bóng đá|chạy tiếp sức|đường chạy/i.test(lower)) {
    return build('sports', { topicTag: 'Thể lực · Thể thao', handProp: 'sports' });
  }
  if (/\b(art|paint|draw|drawing|painting|brush|sketch|poster|posters|artists?|ms\.?\s*claire)\b|mỹ thuật|vẽ|áp phích|phác hoạ/i.test(lower)) {
    return build('hobbies', { topicTag: 'Kỹ năng · Mỹ thuật', handProp: 'art' });
  }
  if (/\b(modern dance|dance|drums|guitar|keyboard|instruments?|music|sing|choir)\b|âm nhạc|nhảy|hợp xướng/i.test(lower)) {
    return build('hobbies', { topicTag: 'Kỹ năng · Âm nhạc', handProp: 'music' });
  }
  if (/\b(chess|computer games|website|club|club fair|photography|noticeboard)\b|cờ vua|câu lạc bộ|bảng tin/i.test(lower)) {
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
