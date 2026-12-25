import { FormEvent, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import {
  AlertCircle,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  ClipboardPaste,
  Flame,
  Gamepad2,
  Headphones,
  Keyboard,
  Layers,
  Link2,
  PlayCircle,
  RotateCcw,
  Trash2,
  Trophy,
  Volume2,
} from 'lucide-react';
import { Swiper, SwiperSlide } from 'swiper/react';
import { A11y, Autoplay, FreeMode, Keyboard as SwiperKeyboard, Mousewheel, Pagination } from 'swiper/modules';
import type { Swiper as SwiperInstance } from 'swiper';
import 'swiper/css';
import 'swiper/css/free-mode';
import 'swiper/css/pagination';
import bgCampus from '../assets/images/cartoon_bg_school_gate_1797770598150.jpg';
import { FIXED_CAST_ACTORS, type ActorId } from '../data/castActors';
import { DEFAULT_DECKS, type VocabItem } from '../data/flyersDecks';
import { SITCOM_ENABLED, isSitcomDeckId } from '../data/sitcomEpisodes';
import { SCENE_CATALOG, type SceneId } from '../data/sceneDirector';
import { DictationCartoonStage } from './DictationCartoonStage';
import { CharacterIntroModal, type CharacterIntroSpec } from './CharacterIntroModal';
import { SceneTimeOfDayLayer } from './SceneTimeOfDayLayer';
import { speakEnglishPromise, stopSpeaking } from '../utils/speech';
import { type RecentDeckLink, parseDeckLinkInput } from '../utils/recentDeckLinks';
import { buildAdminUrl } from '../utils/deckCodec';

interface HomeLandingPageProps {
  recentLinks: RecentDeckLink[];
  onOpenPath: (path: string) => void;
  onRemoveRecent: (id: string) => void;
  onClearRecent: () => void;
}

const LINE_DURATION_MS = 5600;

const SITCOM_PILOT_SCRIPT: VocabItem[] = [
  {
    id: 'sitcom-1',
    speaker: 'Daniel',
    en: 'Good morning, everyone! Long time no see! Welcome back to the school gate!',
    vi: 'Chào buổi sáng mọi người! Lâu quá không gặp! Chào mừng quay lại cổng trường nhé!',
  },
  {
    id: 'sitcom-2',
    speaker: 'Oliver',
    en: 'Wait a second! Did I forget my alarm again? I’m running late!',
    vi: 'Khoan đã! Mình lại quên báo thức nữa rồi hả? Mình sắp trễ giờ rồi!',
  },
  {
    id: 'sitcom-3',
    speaker: 'Mr. Sam',
    en: 'Easy there, young man! You’re just in time—the bell rings in ten minutes.',
    vi: 'Bình tĩnh nào chàng trai! Cháu tới đúng giờ lắm—mười phút nữa chuông mới reo cơ.',
  },
  {
    id: 'sitcom-4',
    speaker: 'Ms. Natalie',
    en: 'Welcome back to our campus courtyard, class! Are you ready to kick off the year?',
    vi: 'Chào mừng cả lớp quay lại sân trường nhé! Các em sẵn sàng mở màn năm học mới chưa?',
  },
  {
    id: 'sitcom-5',
    speaker: 'Grace',
    en: 'Mr. Sam, you saved the day! Come on, let’s give him a big hand!',
    vi: 'Bác Sam cứu cả đội rồi! Mọi người vỗ tay thật lớn cảm ơn bác đi nào!',
  },
  {
    id: 'sitcom-6',
    speaker: 'Oliver',
    en: 'Hang on... did the loudspeaker just say we’re having a pop quiz tomorrow?',
    vi: 'Khoan đã... loa thông báo vừa bảo ngày mai lớp mình có bài kiểm tra bất ngờ hả?',
  },
];

interface StudentCardSpec {
  id: ActorId;
  nickname: string;
  favoriteScene: SceneId;
  quote: string;
  greetingEn: string;
  greetingVi: string;
  scriptLineIndex: number;
  accent: string;
  nicknameColor: string;
}

const MS_NHU_GREETING = {
  id: 'msnhu' as ActorId,
  nickname: 'Giáo viên chủ nhiệm',
  favoriteScene: 'classroom' as SceneId,
  greetingEn:
    'Hello there! Welcome to Ms. Natalie English School — I am so happy to learn with you today!',
  greetingVi:
    'Xin chào em! Chào mừng đến Ms. Natalie English School — cô rất vui được cùng em học hôm nay!',
  scriptLineIndex: 0,
  nicknameColor: '#2EC4B6',
};

const SCHOOL_STUDENTS: StudentCardSpec[] = [
  {
    id: 'daniel',
    nickname: 'Lớp trưởng năng động',
    favoriteScene: 'school',
    quote: 'Luôn xung phong bắt chuyện đầu tiên ở hành lang lớp.',
    greetingEn:
      "Hi! I'm Daniel. Ready to chat and have fun in English with our whole class?",
    greetingVi:
      'Chào cậu! Tớ là Daniel. Sẵn sàng trò chuyện tiếng Anh thật vui cùng cả lớp chưa nào?',
    scriptLineIndex: 3,
    accent: '#2563EB',
    nicknameColor: '#60A5FA',
  },
  {
    id: 'grace',
    nickname: 'Cô bạn sáng tạo',
    favoriteScene: 'hobbies',
    quote: 'Mê vẽ tranh, âm nhạc và luôn nghĩ ra trò chơi mới.',
    greetingEn:
      "Hello friend! I'm Grace. Let's paint, listen to music, and turn every lesson into a story!",
    greetingVi:
      'Chào bạn nha! Tớ là Grace. Tụi mình cùng vẽ tranh, nghe nhạc và biến bài học thành câu chuyện nhé!',
    scriptLineIndex: 2,
    accent: '#DB2777',
    nicknameColor: '#F472B6',
  },
  {
    id: 'finn',
    nickname: 'Thủ thư thông thái',
    favoriteScene: 'library',
    quote: 'Ghi nhớ từ mới cực nhanh và hay giúp bạn giải đố.',
    greetingEn:
      "Good to see you! I'm Finn. Need help remembering new words? I know a few cool tricks!",
    greetingVi:
      'Rất vui được gặp cậu! Tớ là Finn. Cần mẹo nhớ từ mới nhanh hơn cứ hỏi tớ nhé!',
    scriptLineIndex: 4,
    accent: '#059669',
    nicknameColor: '#34D399',
  },
  {
    id: 'emma',
    nickname: 'Bạn thân nhiệt tình',
    favoriteScene: 'classroom',
    quote: 'Năng lượng tươi vui giúp mọi câu thoại thêm sống động.',
    greetingEn:
      "Hey there! I'm Emma. Shall we go to the market and practice speaking together?",
    greetingVi:
      'Này cậu ơi! Tớ là Emma. Mình cùng ghé khu chợ và luyện nói tiếng Anh thật tự nhiên nhé!',
    scriptLineIndex: 0,
    accent: '#EA580C',
    nicknameColor: '#FB923C',
  },
  {
    id: 'leo',
    nickname: 'Đội trưởng thể thao',
    favoriteScene: 'sports',
    quote: 'Không bao giờ bỏ lỡ giờ ra chơi ngoài sân bóng.',
    greetingEn:
      "Yo! I'm Leo. Let's warm up our ears and score full points before the bell rings!",
    greetingVi:
      'Chào nha! Tớ là Leo. Khởi động đôi tai rồi ghi trọn điểm trước khi chuông reo thôi!',
    scriptLineIndex: 3,
    accent: '#DC2626',
    nicknameColor: '#F87171',
  },
  {
    id: 'maya',
    nickname: 'Cô bạn tò mò',
    favoriteScene: 'outdoors',
    quote: 'Thích khám phá cây cỏ, thời tiết và những chuyến đi.',
    greetingEn:
      "Hi! I'm Maya. Come explore the park and the seaside with me — there's so much to discover!",
    greetingVi:
      'Chào cậu! Tớ là Maya. Cùng tớ khám phá công viên và bãi biển — có bao nhiêu điều thú vị luôn!',
    scriptLineIndex: 0,
    accent: '#CA8A04',
    nicknameColor: '#FACC15',
  },
  {
    id: 'oliver',
    nickname: 'Cây hài của lớp',
    favoriteScene: 'classroom',
    quote: 'Chuyên gia quên hộp bút và tạo tiếng cười mỗi tiết học.',
    greetingEn:
      "Oops, hello! I'm Oliver. Have you seen my pencil case? Oh well, let's learn and laugh!",
    greetingVi:
      'Ối, chào cậu! Tớ là Oliver. Cậu có thấy hộp bút của tớ không? Thôi kệ, học và cười thả ga nào!',
    scriptLineIndex: 1,
    accent: '#4F46E5',
    nicknameColor: '#A5B4FC',
  },
  {
    id: 'chloe',
    nickname: 'Cô bạn ngăn nắp',
    favoriteScene: 'library',
    quote: 'Ghi chép cẩn thận, lắng nghe chu đáo và rất thích đọc sách.',
    greetingEn:
      "Hello! I'm Chloe. I kept our vocabulary notes neat and ready in the quiet library!",
    greetingVi:
      'Chào cậu! Tớ là Chloe. Tớ đã ghi chép gọn gàng sổ từ vựng ở góc thư viện cho cả lớp rồi nè!',
    scriptLineIndex: 4,
    accent: '#0F766E',
    nicknameColor: '#5EEAD4',
  },
];

interface CampusSpot {
  id: string;
  label: string;
  subtitle: string;
  imageSrc: string;
  stageSceneId: SceneId;
  indoor: boolean;
  group: 'campus' | 'trip';
}

const CAMPUS_SPOTS: CampusSpot[] = [
  {
    id: 'school-gate',
    label: 'Cổng trường khai giảng',
    subtitle: 'Đón nắng sáng & cờ lễ hội',
    imageSrc: SCENE_CATALOG.school_gate.backdropSrc,
    stageSceneId: 'school_gate',
    indoor: false,
    group: 'campus',
  },
  {
    id: 'campus-yard',
    label: 'Sân trường nắng sớm',
    subtitle: 'Tháp đồng hồ & hàng hoa nở',
    imageSrc: bgCampus,
    stageSceneId: 'campus',
    indoor: false,
    group: 'campus',
  },
  {
    id: 'auditorium',
    label: 'Hội trường & Sân khấu',
    subtitle: 'Nơi diễn ra lễ khai giảng',
    imageSrc: SCENE_CATALOG.auditorium.backdropSrc,
    stageSceneId: 'auditorium',
    indoor: true,
    group: 'campus',
  },
  {
    id: 'classroom',
    label: 'Lớp học Ms. Natalie',
    subtitle: 'Bảng xanh & bản đồ thế giới',
    imageSrc: SCENE_CATALOG.classroom.backdropSrc,
    stageSceneId: 'classroom',
    indoor: true,
    group: 'campus',
  },
  {
    id: 'school',
    label: 'Hành lang tủ đồ',
    subtitle: 'Góc gặp gỡ giờ ra chơi',
    imageSrc: SCENE_CATALOG.school.backdropSrc,
    stageSceneId: 'school',
    indoor: true,
    group: 'campus',
  },
  {
    id: 'library',
    label: 'Thư viện gỗ sồi',
    subtitle: 'Góc đọc sách & giải đố',
    imageSrc: SCENE_CATALOG.library.backdropSrc,
    stageSceneId: 'library',
    indoor: true,
    group: 'campus',
  },
  {
    id: 'science-lab',
    label: 'Phòng thí nghiệm',
    subtitle: 'Kính hiển vi & ống nghiệm vui',
    imageSrc: SCENE_CATALOG.science_lab.backdropSrc,
    stageSceneId: 'science_lab',
    indoor: true,
    group: 'campus',
  },
  {
    id: 'hobbies',
    label: 'CLB Sáng tạo',
    subtitle: 'Hội họa, cờ vua & âm nhạc',
    imageSrc: SCENE_CATALOG.hobbies.backdropSrc,
    stageSceneId: 'hobbies',
    indoor: true,
    group: 'campus',
  },
  {
    id: 'staffroom',
    label: 'Phòng giáo viên',
    subtitle: 'Góc bàn trà của thầy cô',
    imageSrc: SCENE_CATALOG.staffroom.backdropSrc,
    stageSceneId: 'staffroom',
    indoor: true,
    group: 'campus',
  },
  {
    id: 'canteen',
    label: 'Căn-tin trường học',
    subtitle: 'Bữa trưa & chuyện phiếm',
    imageSrc: SCENE_CATALOG.canteen.backdropSrc,
    stageSceneId: 'canteen',
    indoor: true,
    group: 'campus',
  },
  {
    id: 'sports',
    label: 'Sân thể thao',
    subtitle: 'Năng động ngoài trời',
    imageSrc: SCENE_CATALOG.sports.backdropSrc,
    stageSceneId: 'sports',
    indoor: false,
    group: 'campus',
  },
  {
    id: 'rooftop',
    label: 'Sân thượng lộng gió',
    subtitle: 'Ngắm hoàng hôn & tâm sự',
    imageSrc: SCENE_CATALOG.rooftop.backdropSrc,
    stageSceneId: 'rooftop',
    indoor: false,
    group: 'campus',
  },
  {
    id: 'outdoors',
    label: 'Công viên cạnh trường',
    subtitle: 'Nắng vàng, mưa rơi & lá thu',
    imageSrc: SCENE_CATALOG.outdoors.backdropSrc,
    stageSceneId: 'outdoors',
    indoor: false,
    group: 'trip',
  },
  {
    id: 'beach',
    label: 'Dã ngoại bãi biển',
    subtitle: 'Chuyến đi mùa hè của lớp',
    imageSrc: SCENE_CATALOG.beach.backdropSrc,
    stageSceneId: 'beach',
    indoor: false,
    group: 'trip',
  },
  {
    id: 'market',
    label: 'Chợ cuối tuần',
    subtitle: 'Thực hành mua sắm tiếng Anh',
    imageSrc: SCENE_CATALOG.market.backdropSrc,
    stageSceneId: 'market',
    indoor: false,
    group: 'trip',
  },
  {
    id: 'cafe',
    label: 'Quán bánh sau giờ học',
    subtitle: 'Trò chuyện cùng nhóm bạn',
    imageSrc: SCENE_CATALOG.cafe.backdropSrc,
    stageSceneId: 'cafe',
    indoor: true,
    group: 'trip',
  },
];

interface MiniPuzzle {
  id: string;
  speakerName: string;
  sceneId: SceneId;
  before: string;
  answer: string;
  after: string;
  viHint: string;
  options: string[];
  fullEn: string;
}

const MINI_PUZZLES: MiniPuzzle[] = [
  {
    id: 's1',
    speakerName: 'Ms. Natalie',
    sceneId: 'classroom',
    before: 'Good morning, class! Please open your',
    answer: 'notebooks',
    after: 'to page ten.',
    viHint: 'Chào buổi sáng cả lớp! Hãy mở quyển vở của các em ra trang 10 nhé.',
    options: ['notebooks', 'umbrellas', 'bicycles'],
    fullEn: 'Good morning, class! Please open your notebooks to page ten.',
  },
  {
    id: 's2',
    speakerName: 'Oliver',
    sceneId: 'school',
    before: 'Wait for me! I left my lucky',
    answer: 'pencil',
    after: 'near the lockers.',
    viHint: 'Chờ tớ với! Tớ để quên chiếc bút chì may mắn gần tủ đồ rồi.',
    options: ['pencil', 'sandwich', 'pillow'],
    fullEn: 'Wait for me! I left my lucky pencil near the lockers.',
  },
  {
    id: 's3',
    speakerName: 'Finn',
    sceneId: 'library',
    before: 'We can read this adventure',
    answer: 'story',
    after: 'together after school.',
    viHint: 'Tụi mình có thể cùng đọc câu chuyện phiêu lưu này sau giờ học.',
    options: ['story', 'window', 'jacket'],
    fullEn: 'We can read this adventure story together after school.',
  },
];

const STUDY_MODES = [
  {
    id: 'dictation',
    title: 'Nghe chính tả',
    description: 'Nghe từng câu theo tốc độ phù hợp, gõ lại và xem chấm lỗi chi tiết từng từ.',
    icon: Headphones,
    accent: '#FB7185',
  },
  {
    id: 'typing',
    title: 'Gõ từ & Điền từ',
    description: 'Luyện nhớ mặt chữ, chính tả và điền từ còn thiếu ngay trong ngữ cảnh câu thoại.',
    icon: Keyboard,
    accent: '#60A5FA',
  },
  {
    id: 'choice',
    title: 'Trắc nghiệm nhanh',
    description: 'Ôn phản xạ nghĩa từ và nghe chọn đáp án giúp ghi nhớ nhẹ nhàng, hiệu quả.',
    icon: CheckSquare,
    accent: '#FACC15',
  },
  {
    id: 'flashcards',
    title: 'Thẻ ghi nhớ',
    description: 'Flashcard lật hai mặt kèm phiên âm, câu ví dụ và phát âm tiếng Anh rõ ràng.',
    icon: Layers,
    accent: '#34D399',
  },
  {
    id: 'video',
    title: 'Video & Sân khấu hoạt hình',
    description: 'Hội thoại bài học được diễn lại sống động với phụ đề Anh–Việt đồng bộ từng câu.',
    icon: PlayCircle,
    accent: '#2EC4B6',
  },
  {
    id: 'games',
    title: 'Mini-game & Xếp hạng',
    description: 'Ôn bài qua các trò chơi tương tác và theo dõi tiến độ trên bảng xếp hạng lớp.',
    icon: Gamepad2,
    accent: '#FB923C',
  },
] as const;

const AMBIENT_MOTES = Array.from({ length: 8 }, (_, idx) => ({
  id: idx,
  left: `${(idx * 37 + 11) % 94}%`,
  top: `${(idx * 43 + 15) % 88}%`,
  size: idx % 2 === 0 ? 4 : 3,
  dur: 5.5 + (idx % 3) * 1.4,
  delay: (idx % 4) * 0.5,
}));

function formatRelativeDate(timestamp: number): string {
  const diffMs = Date.now() - timestamp;
  const diffMin = Math.floor(diffMs / 60000);
  if (diffMin < 1) return 'Vừa mở';
  if (diffMin < 60) return `${diffMin} phút trước`;
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) return `${diffHours} giờ trước`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 7) return `${diffDays} ngày trước`;
  try {
    return new Intl.DateTimeFormat('vi-VN', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    }).format(new Date(timestamp));
  } catch {
    return 'Đã mở';
  }
}

const REVEAL_EASE = [0.16, 1, 0.3, 1] as const;
const REVEAL_VIEWPORT = { once: true, amount: 'some' as const };

const CORE_PRACTICE_MODES = [
  { label: 'Nghe chính tả', icon: Headphones, chip: 'bg-[#fff0f4] text-[#a51439] border-[#ed2455]/40' },
  { label: 'Nghe điền từ', icon: CheckSquare, chip: 'bg-[#e4f5ff] text-[#07539b] border-[#0878d1]/40' },
  { label: 'Nghe ghép câu', icon: Layers, chip: 'bg-[#edfff0] text-[#087526] border-[#25bd42]/40' },
  { label: 'Gõ từ vựng', icon: Keyboard, chip: 'bg-[#e4f5ff] text-[#07539b] border-[#0878d1]/40' },
  { label: 'Trắc nghiệm', icon: CheckCircle2, chip: 'bg-[#fff8dc] text-[#805400] border-[#e8a400]/40' },
  { label: 'Thẻ ghi nhớ', icon: BookOpen, chip: 'bg-[#edfff0] text-[#087526] border-[#25bd42]/40' },
  { label: 'Game ôn tập', icon: Gamepad2, chip: 'bg-[#fff7ed] text-[#9a3412] border-[#ea580c]/40' },
  { label: 'Bảng xếp hạng', icon: Trophy, chip: 'bg-[#fffbeb] text-[#92400e] border-[#d97706]/40' },
];

function CoreHomeLanding({
  recentLinks,
  onOpenPath,
  onRemoveRecent,
  onClearRecent,
}: HomeLandingPageProps) {
  const [linkInput, setLinkInput] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [deckFilter, setDeckFilter] = useState<'all' | 'dictation' | 'vocab'>('all');

  const coreDecks = useMemo(
    () => DEFAULT_DECKS.filter((d) => !isSitcomDeckId(d.id)),
    []
  );
  const visibleDecks = useMemo(
    () =>
      deckFilter === 'all'
        ? coreDecks
        : coreDecks.filter((d) =>
            deckFilter === 'dictation' ? d.deckType === 'dictation' : d.deckType !== 'dictation'
          ),
    [coreDecks, deckFilter]
  );
  const visibleRecentLinks = useMemo(
    () => recentLinks.filter((item) => !isSitcomDeckId(item.id)),
    [recentLinks]
  );

  const handleOpenLink = (e: FormEvent) => {
    e.preventDefault();
    const parsed = parseDeckLinkInput(linkInput);
    if ('error' in parsed) {
      setErrorMsg(parsed.error);
      return;
    }
    setErrorMsg('');
    setLinkInput('');
    onOpenPath(parsed.path);
  };

  const handlePasteLink = async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (text) {
        setLinkInput(text.trim());
        setErrorMsg('');
      }
    } catch {
      setErrorMsg('Không đọc được clipboard — hãy dán trực tiếp vào ô bên trái.');
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FFF9EC] text-[#1A3A5C]">
      <header className="sticky top-0 z-30 bg-[#081524] border-b border-white/10 text-white">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-9 h-9 rounded-xl bg-[#FFC93C] text-[#081524] inline-flex items-center justify-center shrink-0">
              <BookOpen className="w-5 h-5" aria-hidden="true" />
            </span>
            <div className="min-w-0 leading-tight">
              <p className="text-sm sm:text-base font-extrabold tracking-tight text-[#FFF9EC] truncate">
                Ms. Natalie English School
              </p>
              <p className="text-[11px] font-semibold text-sky-200/80 truncate">
                Luyện nghe chép &amp; từ vựng tiếng Anh
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onOpenPath(buildAdminUrl(false))}
            className="px-3.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 border border-white/15 text-xs sm:text-sm font-bold text-white transition-colors whitespace-nowrap shrink-0"
          >
            Trang giáo viên
          </button>
        </div>
      </header>

      <main className="flex-1 w-full">
        {/* Hero */}
        <section className="relative overflow-hidden bg-[#081524] text-[#FFF9EC] border-b-[3px] border-[#1A3A5C]">
          <img
            src={bgCampus}
            alt=""
            aria-hidden="true"
            className="absolute inset-0 w-full h-full object-cover opacity-20"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-br from-[#081524]/95 via-[#0B223C]/90 to-[#113761]/85"
          />

          <div className="relative z-10 max-w-[1200px] mx-auto px-4 sm:px-6 py-10 sm:py-14 grid grid-cols-1 lg:grid-cols-[1.15fr_0.85fr] gap-8 items-center">
            <div className="space-y-4">
              <h1 className="text-3xl sm:text-4xl lg:text-[42px] font-extrabold tracking-tight leading-[1.12] text-[#FFF9EC]">
                Luyện nghe chép chính tả &amp; từ vựng tiếng Anh mỗi ngày
              </h1>
              <p className="text-sm sm:text-base text-sky-100/85 leading-relaxed max-w-xl">
                Dán link bài học giáo viên gửi hoặc chọn ngay một bộ bài có sẵn để luyện nghe chính tả, đục lỗ, ghép câu, gõ từ, trắc nghiệm, thẻ ghi nhớ và trò chơi.
              </p>

              <div className="flex flex-wrap items-center gap-2 pt-1">
                {CORE_PRACTICE_MODES.map((m) => {
                  const Icon = m.icon;
                  return (
                    <span
                      key={m.label}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-bold ${m.chip}`}
                    >
                      <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      {m.label}
                    </span>
                  );
                })}
              </div>
            </div>

            <form
              onSubmit={handleOpenLink}
              noValidate
              className="bg-white text-[#1A3A5C] border-[2.5px] border-[#1A3A5C] rounded-2xl p-5 sm:p-6 shadow-[6px_6px_0_rgba(0,0,0,0.35)] space-y-3"
            >
              <div>
                <h2 className="text-base sm:text-lg font-extrabold text-[#1A3A5C]">
                  Mở bài học bằng link hoặc mã bài
                </h2>
                <p className="text-xs text-[#5C7A99] mt-0.5">
                  Ví dụ: <code className="font-mono text-[#1769AA]">/deck/ma-bai-hoc</code> hoặc link đầy đủ giáo viên gửi.
                </p>
              </div>

              <div className="flex items-center gap-2 bg-[#FFF9EC] border-2 border-[#1A3A5C]/30 rounded-xl px-3 h-12 focus-within:border-[#1769AA] transition-colors">
                <Link2 className="w-4 h-4 text-[#5C7A99] shrink-0" aria-hidden="true" />
                <input
                  id="core-home-link-input"
                  type="text"
                  value={linkInput}
                  onChange={(e) => {
                    setLinkInput(e.target.value);
                    if (errorMsg) setErrorMsg('');
                  }}
                  placeholder="Dán link hoặc mã bài học..."
                  autoCapitalize="none"
                  autoCorrect="off"
                  spellCheck={false}
                  className="flex-1 min-w-0 bg-transparent text-sm font-semibold text-[#1A3A5C] placeholder:text-[#5C7A99]/75 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => void handlePasteLink()}
                  title="Dán từ clipboard"
                  className="p-1.5 rounded-lg text-[#5C7A99] hover:text-[#1769AA] hover:bg-sky-50 transition-colors shrink-0"
                >
                  <ClipboardPaste className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>

              {errorMsg && (
                <p role="alert" className="flex items-center gap-1.5 text-xs font-bold text-[#C22568]">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>{errorMsg}</span>
                </p>
              )}

              <button
                type="submit"
                className="w-full h-11 rounded-xl bg-[#2EC4B6] hover:bg-[#27b2a5] text-[#081524] border-2 border-[#1A3A5C] shadow-[3px_3px_0_#1A3A5C] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none font-extrabold text-sm inline-flex items-center justify-center gap-1.5 transition-all"
              >
                Mở bài học
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </form>
          </div>
        </section>

        {/* Built-in Core Decks */}
        <section className="max-w-[1200px] mx-auto px-4 sm:px-6 py-9 sm:py-11 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-xl sm:text-2xl font-extrabold text-[#1A3A5C]">
                Bộ bài học có sẵn ({visibleDecks.length})
              </h2>
              <p className="text-xs sm:text-sm text-[#5C7A99] mt-0.5">
                Chọn bài nghe chép hoặc bộ từ vựng để bắt đầu luyện tập ngay.
              </p>
            </div>

            <div className="inline-flex items-center gap-1 bg-white border-2 border-[#1A3A5C] rounded-full p-1 shadow-[3px_3px_0_#1A3A5C]">
              {(
                [
                  { id: 'all', label: 'Tất cả' },
                  { id: 'dictation', label: 'Nghe chép' },
                  { id: 'vocab', label: 'Từ vựng' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setDeckFilter(tab.id)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-extrabold transition-all whitespace-nowrap ${
                    deckFilter === tab.id
                      ? 'bg-[#FFC93C] text-[#1A3A5C] border-2 border-[#1A3A5C]'
                      : 'text-[#5C7A99] hover:text-[#1A3A5C] border-2 border-transparent'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {visibleDecks.map((deck) => {
              const isDict = deck.deckType === 'dictation';
              return (
                <article
                  key={deck.id}
                  className="bg-white border-[2.5px] border-[#1A3A5C] rounded-2xl shadow-[4px_4px_0_#1A3A5C] hover:-translate-y-0.5 hover:shadow-[5px_6px_0_#1A3A5C] transition-all p-5 flex flex-col justify-between gap-4"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border-2 border-[#1A3A5C] text-[11px] font-extrabold ${
                          isDict
                            ? 'bg-[#DFF6F3] text-[#0B7A6F]'
                            : 'bg-[#FFF3CC] text-[#8A6A00]'
                        }`}
                      >
                        {isDict ? (
                          <Headphones className="w-3 h-3 shrink-0" aria-hidden="true" />
                        ) : (
                          <BookOpen className="w-3 h-3 shrink-0" aria-hidden="true" />
                        )}
                        {isDict ? 'Nghe chép' : 'Từ vựng'}
                      </span>
                      <span className="text-[11px] font-extrabold text-[#5C7A99] tabular-nums">
                        {deck.items.length} {isDict ? 'câu' : 'từ'}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => onOpenPath(`/deck/${deck.id}`)}
                      className="text-left text-base font-extrabold text-[#1A3A5C] hover:text-[#1769AA] leading-snug transition-colors"
                    >
                      {deck.title}
                    </button>
                    {deck.subtitle && (
                      <p className="mt-1.5 text-xs font-medium text-[#5C7A99] leading-relaxed line-clamp-2">
                        {deck.subtitle}
                      </p>
                    )}
                  </div>

                  <div className="pt-3 border-t-2 border-dashed border-[#1A3A5C]/15 flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold text-[#5C7A99]">
                      {deck.accent === 'en-US' ? 'Giọng Anh-Mỹ' : 'Giọng Anh-Anh'}
                    </span>
                    <button
                      type="button"
                      onClick={() => onOpenPath(`/deck/${deck.id}`)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#1769AA] hover:bg-[#12558B] text-white border-2 border-[#1A3A5C] shadow-[2px_2px_0_#1A3A5C] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none text-xs font-extrabold transition-all whitespace-nowrap shrink-0"
                    >
                      Bắt đầu học
                      <ArrowRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        {/* Recent Links */}
        {visibleRecentLinks.length > 0 && (
          <section className="max-w-[1200px] mx-auto px-4 sm:px-6 pb-12 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base sm:text-lg font-extrabold text-[#1A3A5C]">
                Bài học mở gần đây
              </h2>
              <button
                type="button"
                onClick={onClearRecent}
                className="text-xs font-bold text-[#5C7A99] hover:text-[#C22568] transition-colors"
              >
                Xoá lịch sử
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {visibleRecentLinks.slice(0, 6).map((item) => (
                <div
                  key={item.id}
                  className="bg-white border-2 border-[#1A3A5C] rounded-2xl shadow-[3px_3px_0_#1A3A5C] px-4 py-3 flex items-center justify-between gap-2"
                >
                  <button
                    type="button"
                    onClick={() => onOpenPath(item.url)}
                    className="flex-1 min-w-0 text-left flex items-center justify-between gap-2 group"
                  >
                    <div className="min-w-0">
                      <p className="text-xs sm:text-sm font-extrabold text-[#1A3A5C] group-hover:text-[#1769AA] truncate">
                        {item.title}
                      </p>
                      <p className="text-[11px] font-semibold text-[#5C7A99] mt-0.5">
                        {item.deckType === 'dictation' ? 'Nghe chép' : 'Từ vựng'} · {item.itemCount} mục · {formatRelativeDate(item.openedAt)}
                      </p>
                    </div>
                    <ArrowRight className="w-4 h-4 text-[#1769AA] shrink-0" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onRemoveRecent(item.id)}
                    aria-label={`Xoá ${item.title}`}
                    className="p-1.5 text-[#5C7A99] hover:text-[#C22568] rounded-full hover:bg-[#FFE3EE] transition-colors shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              ))}
            </div>
          </section>
        )}
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#5C7A99]">
          <span>Ms. Natalie English School</span>
          <button
            type="button"
            onClick={() => onOpenPath(buildAdminUrl(false))}
            className="hover:text-[#1769AA] font-semibold transition-colors"
          >
            Quản trị bộ từ (Admin)
          </button>
        </div>
      </footer>
    </div>
  );
}

export function HomeLandingPage(props: HomeLandingPageProps) {
  if (!SITCOM_ENABLED) {
    return <CoreHomeLanding {...props} />;
  }
  return <SitcomHomeLanding {...props} />;
}

function SitcomHomeLanding({
  recentLinks,
  onOpenPath,
  onRemoveRecent,
  onClearRecent,
}: HomeLandingPageProps) {
  const [linkInput, setLinkInput] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // Live animated school sitcom stage state
  const [stageSceneId, setStageSceneId] = useState<SceneId>('classroom');
  const [heroBackdropSrc, setHeroBackdropSrc] = useState<string>(bgCampus);
  const [activeSpotId, setActiveSpotId] = useState<string>('classroom');
  const [lineIndex, setLineIndex] = useState(0);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [segmentProgress, setSegmentProgress] = useState(0);
  const [spotFilter, setSpotFilter] = useState<'all' | 'campus' | 'trip'>('all');
  const [sceneFlashKey, setSceneFlashKey] = useState(0);
  const [spotNavState, setSpotNavState] = useState({ isBeginning: true, isEnd: false });
  const [spotPaginationEl, setSpotPaginationEl] = useState<HTMLDivElement | null>(null);
  const [activeGreetingId, setActiveGreetingId] = useState<ActorId>('msnhu');
  const [greetingSpeakingId, setGreetingSpeakingId] = useState<ActorId | null>(null);
  const [introModalOpen, setIntroModalOpen] = useState(false);

  const allCharacterSpecs = useMemo<CharacterIntroSpec[]>(
    () => [MS_NHU_GREETING, ...SCHOOL_STUDENTS],
    []
  );

  // Interactive mini-cloze teaser state
  const [puzzleIndex, setPuzzleIndex] = useState(0);
  const [solvedPuzzles, setSolvedPuzzles] = useState<Record<string, boolean>>({});
  const [wrongOption, setWrongOption] = useState<string | null>(null);
  const [comboCount, setComboCount] = useState(0);
  const [burstKey, setBurstKey] = useState(0);
  const [puzzleWrongFlag, setPuzzleWrongFlag] = useState(false);

  const heroRef = useRef<HTMLElement | null>(null);
  const linkInputRef = useRef<HTMLInputElement | null>(null);
  const spotSwiperRef = useRef<SwiperInstance | null>(null);
  const speechTokenRef = useRef(0);
  const progressRafRef = useRef<number | null>(null);

  const syncSpotNav = useCallback((swiper: SwiperInstance) => {
    setSpotNavState({
      isBeginning: swiper.isBeginning,
      isEnd: swiper.isEnd,
    });
  }, []);

  const stopSpeechPreview = useCallback(() => {
    speechTokenRef.current += 1;
    stopSpeaking();
    setIsSpeaking(false);
    setGreetingSpeakingId(null);
    setSegmentProgress(0);
    if (progressRafRef.current !== null) {
      cancelAnimationFrame(progressRafRef.current);
      progressRafRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      stopSpeechPreview();
    };
  }, [stopSpeechPreview]);

  useEffect(() => {
    if (isSpeaking) return;
    const timer = window.setInterval(() => {
      setLineIndex((prev) => (prev + 1) % SITCOM_PILOT_SCRIPT.length);
      setSegmentProgress(0);
    }, LINE_DURATION_MS);
    return () => window.clearInterval(timer);
  }, [isSpeaking]);

  const speakText = useCallback(
    async (text: string, syncStage: boolean, speaker?: string) => {
      stopSpeechPreview();
      const token = speechTokenRef.current;
      const cleanLine = text.trim();
      if (!cleanLine) return;

      if (syncStage) setIsSpeaking(true);
      const startedAt = performance.now();
      const approxMs = Math.max(2200, cleanLine.length * 60);
      if (syncStage) {
        const tick = (now: number) => {
          if (speechTokenRef.current !== token) return;
          const p = Math.min(0.98, (now - startedAt) / approxMs);
          setSegmentProgress(p);
          if (p < 0.98) {
            progressRafRef.current = requestAnimationFrame(tick);
          }
        };
        progressRafRef.current = requestAnimationFrame(tick);
      }

      try {
        await speakEnglishPromise(cleanLine, { rate: 0.95, accent: 'en-GB', speaker });
      } catch {
        // silent fallback
      } finally {
        if (speechTokenRef.current === token) {
          setIsSpeaking(false);
          setGreetingSpeakingId(null);
          if (syncStage) setSegmentProgress(1);
          if (progressRafRef.current !== null) {
            cancelAnimationFrame(progressRafRef.current);
            progressRafRef.current = null;
          }
        }
      }
    },
    [stopSpeechPreview]
  );

  const handlePlayGreeting = useCallback(
    (actorId: ActorId, greetingEn: string) => {
      const speakerName = FIXED_CAST_ACTORS[actorId]?.name;
      setActiveGreetingId(actorId);
      // Clear hero stage speaking, then immediately mark this character as speaking greeting
      void speakText(greetingEn, false, speakerName);
      setGreetingSpeakingId(actorId);
    },
    [speakText]
  );

  const handleOpenCharacterIntro = useCallback(
    (actorId: ActorId, autoSpeak = true) => {
      const spec = allCharacterSpecs.find((c) => c.id === actorId) ?? MS_NHU_GREETING;
      const speakerName = FIXED_CAST_ACTORS[spec.id]?.name;
      setActiveGreetingId(spec.id);
      setIntroModalOpen(true);
      if (autoSpeak) {
        void speakText(spec.greetingEn, false, speakerName);
        setGreetingSpeakingId(spec.id);
      } else {
        stopSpeechPreview();
      }
    },
    [allCharacterSpecs, speakText, stopSpeechPreview]
  );

  const handleSelectSpot = (spot: CampusSpot, scrollToHero = false) => {
    setActiveSpotId(spot.id);
    setStageSceneId(spot.stageSceneId);
    setHeroBackdropSrc(spot.imageSrc);
    setSceneFlashKey((prev) => prev + 1);
    if (scrollToHero && heroRef.current) {
      heroRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleSpotlightActor = (
    sceneId: SceneId,
    targetLineIdx?: number,
    greetLine?: string,
    speakerName?: string
  ) => {
    const matchedSpot = CAMPUS_SPOTS.find((s) => s.stageSceneId === sceneId);
    setStageSceneId(sceneId);
    if (matchedSpot) {
      setActiveSpotId(matchedSpot.id);
      setHeroBackdropSrc(matchedSpot.imageSrc);
    }
    if (typeof targetLineIdx === 'number') {
      setLineIndex(targetLineIdx);
    }
    setSceneFlashKey((prev) => prev + 1);
    if (heroRef.current) {
      heroRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    if (greetLine) {
      void speakText(greetLine, true, speakerName);
    }
  };

  const focusLinkBox = () => {
    if (linkInputRef.current) {
      linkInputRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
      window.setTimeout(() => linkInputRef.current?.focus(), 260);
    }
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const parsed = parseDeckLinkInput(linkInput);
    if ('error' in parsed) {
      setErrorMsg(parsed.error);
      return;
    }
    setErrorMsg('');
    stopSpeechPreview();
    onOpenPath(parsed.path);
  };

  const handlePasteFromClipboard = async () => {
    if (!navigator.clipboard || typeof navigator.clipboard.readText !== 'function') {
      setErrorMsg('Trình duyệt chưa hỗ trợ dán nhanh — bạn nhấn Ctrl+V vào ô nhé.');
      return;
    }
    try {
      const text = await navigator.clipboard.readText();
      if (!text.trim()) {
        setErrorMsg('Bạn chưa sao chép đường dẫn nào vào bộ nhớ tạm.');
        return;
      }
      setLinkInput(text.trim());
      setErrorMsg('');
    } catch {
      setErrorMsg('Không đọc được bộ nhớ tạm — bạn nhấn Ctrl+V vào ô nhé.');
    }
  };

  const activePuzzle = MINI_PUZZLES[puzzleIndex];
  const isPuzzleSolved = Boolean(solvedPuzzles[activePuzzle.id]);
  const totalSolved = Object.keys(solvedPuzzles).length;
  const puzzleScene = SCENE_CATALOG[activePuzzle.sceneId];

  const handlePickOption = (option: string) => {
    if (isPuzzleSolved) return;
    if (option === activePuzzle.answer) {
      setWrongOption(null);
      setSolvedPuzzles((prev) => ({ ...prev, [activePuzzle.id]: true }));
      setComboCount((prev) => (puzzleWrongFlag ? 1 : prev + 1));
      setBurstKey((prev) => prev + 1);
      setPuzzleWrongFlag(false);
      void speakText(activePuzzle.fullEn, false, activePuzzle.speakerName);
    } else {
      setWrongOption(option);
      setPuzzleWrongFlag(true);
      window.setTimeout(() => {
        setWrongOption((cur) => (cur === option ? null : cur));
      }, 450);
    }
  };

  const handleResetPuzzles = () => {
    setSolvedPuzzles({});
    setPuzzleIndex(0);
    setComboCount(0);
    setWrongOption(null);
    setPuzzleWrongFlag(false);
  };

  const filteredSpots = useMemo(() => {
    if (spotFilter === 'all') return CAMPUS_SPOTS;
    return CAMPUS_SPOTS.filter((s) => s.group === spotFilter);
  }, [spotFilter]);

  const msNhu = FIXED_CAST_ACTORS.msnhu;
  const activeStageMeta = SCENE_CATALOG[stageSceneId];
  const activeSpot = CAMPUS_SPOTS.find((s) => s.id === activeSpotId);
  const activeSpotLabel = activeSpot ? activeSpot.label : activeStageMeta.label;
  const isLoopingSpots = filteredSpots.length > 4;
  const activeLine = SITCOM_PILOT_SCRIPT[lineIndex];

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen flex flex-col bg-[#081524] text-[#FFF9EC] overflow-x-clip">
        {/* Full-Bleed Sunlit School Campus Sitcom Hero */}
        <section
          ref={heroRef}
          className="relative w-full overflow-hidden border-b border-white/10"
        >
          {/* Painted school campus backdrop */}
          <div aria-hidden="true" className="absolute inset-0 overflow-hidden">
            <AnimatePresence mode="wait">
              <motion.img
                key={heroBackdropSrc}
                src={heroBackdropSrc}
                alt=""
                referrerPolicy="no-referrer"
                initial={{ opacity: 0, scale: 1.07 }}
                animate={{ opacity: 0.5, scale: 1.01 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.75, ease: [0.16, 1, 0.3, 1] }}
                className="absolute inset-0 w-full h-full object-cover blur-[2px]"
              />
            </AnimatePresence>

            {/* Readable deep cinema scrim letting campus artwork breathe on the right */}
            <div
              className="absolute inset-0"
              style={{
                background:
                  'linear-gradient(108deg, rgba(8,21,36,0.94) 0%, rgba(10,25,44,0.80) 48%, rgba(8,21,36,0.58) 100%)',
              }}
            />

            {/* Subtle floating sunlight motes */}
            {AMBIENT_MOTES.map((mote) => (
              <motion.span
                key={mote.id}
                className="absolute rounded-full pointer-events-none"
                style={{
                  left: mote.left,
                  top: mote.top,
                  width: mote.size,
                  height: mote.size,
                  background: '#FFE082',
                }}
                animate={{
                  y: [0, -12, 0],
                  opacity: [0.12, 0.48, 0.12],
                }}
                transition={{
                  duration: mote.dur,
                  delay: mote.delay,
                  repeat: Infinity,
                  ease: 'easeInOut',
                }}
              />
            ))}

            <div
              className="absolute inset-x-0 bottom-0 h-32"
              style={{
                background: 'linear-gradient(180deg, transparent 0%, #081524 100%)',
              }}
            />

            {sceneFlashKey > 0 && (
              <motion.div
                key={sceneFlashKey}
                initial={{ opacity: 0.18 }}
                animate={{ opacity: 0 }}
                transition={{ duration: 0.45 }}
                className="absolute inset-0 bg-[#FFE082] pointer-events-none"
              />
            )}
          </div>

          {/* 3-Zone Top Navigation Bar */}
          <header className="relative z-20 max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
            <a
              href="/"
              onClick={(e) => {
                e.preventDefault();
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="text-lg sm:text-xl font-extrabold tracking-tight text-[#FFF9EC] whitespace-nowrap shrink-0"
            >
              Ms. Natalie <span className="text-[#FFC93C]">English School</span>
            </a>

            <nav
              aria-label="Điều hướng trang chủ"
              className="hidden md:flex items-center gap-6 text-sm font-semibold text-slate-200/90"
            >
              <a
                href="#che-do-hoc"
                className="hover:text-[#FFC93C] transition-colors whitespace-nowrap shrink-0"
              >
                Chế độ học
              </a>
              <a
                href="#nhan-vat"
                className="hover:text-[#FFC93C] transition-colors whitespace-nowrap shrink-0"
              >
                Nhân vật
              </a>
              <a
                href="#boi-canh"
                className="hover:text-[#FFC93C] transition-colors whitespace-nowrap shrink-0"
              >
                Bối cảnh
              </a>
              <a
                href="#thu-tai"
                className="hover:text-[#FFC93C] transition-colors whitespace-nowrap shrink-0"
              >
                Thử tài
              </a>
              {recentLinks.length > 0 && (
                <a
                  href="#gan-day"
                  className="hover:text-[#FFC93C] transition-colors whitespace-nowrap shrink-0"
                >
                  Gần đây
                </a>
              )}
            </nav>

            <div className="flex items-center shrink-0">
              <button
                type="button"
                onClick={focusLinkBox}
                className="px-4 py-2 text-xs sm:text-sm font-extrabold text-[#0B1B2E] bg-[#FFC93C] hover:bg-[#FFD76B] rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                Vào lớp học
              </button>
            </div>
          </header>

          {/* Hero Split: Sitcom Intro + Clean School Pass | Cinema Stage */}
          <div className="relative z-10 max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 pt-7 pb-14 lg:pt-10 lg:pb-18">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-9 lg:gap-11 items-center">
              <motion.div
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                className="lg:col-span-5"
              >
                <p className="text-xs sm:text-sm font-bold text-[#2EC4B6] tracking-wide mb-3">
                  Sitcom hoạt hình · Nghe chính tả &amp; từ vựng tiếng Anh
                </p>

                <h1
                  className="font-extrabold tracking-tight text-[#FFF9EC] leading-[1.08]"
                  style={{ fontSize: 'clamp(2.25rem, 4.1vw, 3.5rem)', textWrap: 'balance' }}
                >
                  Lớp học sitcom của{' '}
                  <span className="relative inline-block isolate text-[#FFC93C]">
                    Ms. Natalie!
                    <motion.span
                      aria-hidden="true"
                      initial={{ scaleX: 0 }}
                      animate={{ scaleX: 1 }}
                      transition={{ duration: 0.6, delay: 0.2, ease: [0.16, 1, 0.3, 1] }}
                      className="origin-left absolute left-0 right-0 -bottom-0.5 h-[5px] bg-[#2EC4B6] rounded-full opacity-90 -z-10"
                    />
                  </span>
                </h1>

                <p className="mt-4 text-[15px] sm:text-base text-slate-200/90 leading-relaxed max-w-[46ch]">
                  Ms. Natalie cùng Daniel, Grace, Finn, Emma, Leo, Maya, Oliver và Chloe biến mỗi đường dẫn bài học thành một tập phim tiếng Anh vui nhộn, dễ nhớ.
                </p>

                {/* Refined dark cinema lesson-link card */}
                <form
                  onSubmit={handleSubmit}
                  noValidate
                  className="mt-6 bg-[#0F223A]/85 backdrop-blur-md border border-white/12 rounded-2xl p-4 sm:p-5 shadow-[0_24px_60px_rgba(0,0,0,0.45)]"
                >
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <label
                      htmlFor="student-deck-link"
                      className="text-sm font-bold text-[#FFF9EC]"
                    >
                      Dán đường dẫn bài học của bạn
                    </label>
                    <span className="text-[11px] font-medium text-slate-400 shrink-0">
                      Mở bài qua link
                    </span>
                  </div>

                  <div className="relative flex items-center bg-[#081524]/85 border border-white/12 rounded-xl transition-[border-color,box-shadow] duration-150 focus-within:border-[#FFC93C]/70 focus-within:ring-2 focus-within:ring-[#FFC93C]/20">
                    <Link2
                      aria-hidden="true"
                      className="w-4 h-4 text-slate-400 ml-3.5 shrink-0 pointer-events-none"
                    />
                    <input
                      ref={linkInputRef}
                      id="student-deck-link"
                      type="text"
                      value={linkInput}
                      onChange={(e) => {
                        setLinkInput(e.target.value);
                        if (errorMsg) setErrorMsg('');
                      }}
                      placeholder="https://.../deck/ma-bai-hoc"
                      autoCapitalize="none"
                      autoCorrect="off"
                      spellCheck={false}
                      className="flex-1 min-w-0 h-12 px-2.5 bg-transparent text-sm font-medium text-[#FFF9EC] placeholder:text-slate-400/75 focus:outline-none focus-visible:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => void handlePasteFromClipboard()}
                      className="mr-1.5 inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#FFF9EC] bg-white/10 hover:bg-white/18 border border-white/10 rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFC93C]/50"
                    >
                      <ClipboardPaste className="w-3.5 h-3.5 text-[#FFC93C]" aria-hidden="true" />
                      Dán
                    </button>
                  </div>

                  {errorMsg && (
                    <p
                      role="alert"
                      className="mt-2.5 flex items-start gap-1.5 text-xs font-medium text-rose-300"
                    >
                      <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" aria-hidden="true" />
                      <span>{errorMsg}</span>
                    </p>
                  )}

                  <button
                    type="submit"
                    className="mt-3 w-full h-11 sm:h-12 inline-flex items-center justify-center gap-2 text-sm font-extrabold text-[#0B1B2E] bg-[#FFC93C] hover:bg-[#FFD76B] rounded-xl shadow-[0_8px_24px_rgba(255,201,60,0.2)] transition-[background-color,transform] duration-150 active:scale-[0.99] whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFC93C]/60 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0F223A]"
                  >
                    Mở cửa lớp &amp; vào tập phim
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </button>
                </form>

                {/* One-click Season 1 episode launchers (Ep 1 → Ep 6) */}
                <div className="mt-3.5 space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onOpenPath('/deck/sitcom-ep1-opening-day?mode=video&style=cartoon&autoplay=1')}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#2EC4B6] hover:bg-[#3ad3c5] text-[#081524] text-xs font-extrabold shadow-[0_8px_20px_rgba(46,196,182,0.22)] transition-colors whitespace-nowrap"
                    >
                      <PlayCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                      Tập 1: Khai Giảng
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenPath('/deck/sitcom-ep2-club-fair?mode=video&style=cartoon&autoplay=1')}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/10 hover:bg-white/16 border border-white/15 text-[#FFF9EC] text-xs font-bold transition-colors whitespace-nowrap"
                    >
                      Tập 2: Ngày Hội CLB
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenPath('/deck/sitcom-ep3-relay-race?mode=video&style=cartoon&autoplay=1')}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/10 hover:bg-white/16 border border-white/15 text-[#FFF9EC] text-xs font-bold transition-colors whitespace-nowrap"
                    >
                      Tập 3: Chạy Tiếp Sức
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenPath('/deck/sitcom-ep4-fundraiser-market?mode=video&style=cartoon&autoplay=1')}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/10 hover:bg-white/16 border border-white/15 text-[#FFF9EC] text-xs font-bold transition-colors whitespace-nowrap"
                    >
                      Tập 4: Chợ Gây Quỹ
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenPath('/deck/sitcom-ep5-canteen-secret?mode=video&style=cartoon&autoplay=1')}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/10 hover:bg-white/16 border border-white/15 text-[#FFF9EC] text-xs font-bold transition-colors whitespace-nowrap"
                    >
                      Tập 5: Bí Mật Căn-tin
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenPath('/deck/sitcom-ep6-science-fair?mode=video&style=cartoon&autoplay=1')}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/10 hover:bg-white/16 border border-white/15 text-[#FFF9EC] text-xs font-bold transition-colors whitespace-nowrap"
                    >
                      Tập 6: Ngày Hội Khoa Học
                      <ArrowRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-300/90">
                    <span className="inline-flex items-center gap-1.5 font-semibold text-slate-200/80">
                      <BookOpen className="w-3.5 h-3.5 text-[#FFC93C]" aria-hidden="true" />
                      Từ vựng đi kèm:
                    </span>
                    {[
                      { ep: 1, id: 'sitcom-ep1-vocab' },
                      { ep: 2, id: 'sitcom-ep2-vocab' },
                      { ep: 3, id: 'sitcom-ep3-vocab' },
                      { ep: 4, id: 'sitcom-ep4-vocab' },
                      { ep: 5, id: 'sitcom-ep5-vocab' },
                      { ep: 6, id: 'sitcom-ep6-vocab' },
                    ].map((v) => (
                      <button
                        key={v.id}
                        type="button"
                        onClick={() => onOpenPath(`/deck/${v.id}`)}
                        className="font-semibold text-[#7CE7DD] hover:text-[#FFF9EC] underline underline-offset-4 transition-colors whitespace-nowrap"
                      >
                        Tập {v.ep}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="mt-5 flex flex-wrap items-center gap-3.5">
                  <a
                    href="#nhan-vat"
                    aria-label="Xem tất cả 8 học sinh lớp Ms. Natalie"
                    className="group/cast flex -space-x-2 shrink-0"
                  >
                    {SCHOOL_STUDENTS.map((s) => {
                      const actor = FIXED_CAST_ACTORS[s.id];
                      return actor.sprites.portraitUrl ? (
                        <img
                          key={s.id}
                          src={actor.sprites.portraitUrl}
                          alt={actor.name}
                          referrerPolicy="no-referrer"
                          className="relative w-7 h-7 rounded-full object-cover ring-2 ring-[#081524] bg-[#152E4E] transition-[transform,box-shadow] duration-150 group-hover/cast:ring-[#FFC93C]/50 hover:-translate-y-1 hover:scale-110 hover:z-10 hover:ring-[#FFC93C]!"
                        />
                      ) : null;
                    })}
                  </a>
                  <p className="text-xs font-medium text-slate-300/95">
                    Ms. Natalie &amp; 8 học sinh
                    <span aria-hidden="true" className="mx-2 text-white/30">·</span>
                    6 chế độ học
                    <span aria-hidden="true" className="mx-2 text-white/30">·</span>
                    {CAMPUS_SPOTS.length} bối cảnh
                  </p>
                </div>
              </motion.div>

              {/* Live Animated School Sitcom Cinema Stage (dominant visual anchor) */}
              <motion.div
                initial={{ opacity: 0, scale: 0.97, y: 12 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
                className="relative lg:col-span-7"
              >
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -inset-6 rounded-3xl opacity-75 blur-2xl"
                  style={{
                    background:
                      'radial-gradient(ellipse at 50% 45%, rgba(255,201,60,0.16) 0%, rgba(46,196,182,0.10) 45%, transparent 72%)',
                  }}
                />
                <div className="relative p-2 sm:p-2.5 rounded-2xl bg-[#0B1728]/90 backdrop-blur-sm border border-white/14 shadow-[0_32px_80px_rgba(0,0,0,0.68)]">
                  {/* Top episode header strip */}
                  <div className="px-2.5 pb-2 flex items-center justify-between gap-2 text-[11px] font-semibold text-[#FFF9EC]/85">
                    <span className="truncate">
                      Tập mở màn · <strong className="text-[#FFC93C]">Chào mừng đến lớp học Ms. Natalie</strong>
                    </span>
                    <span className="font-mono text-[#2EC4B6] tabular-nums shrink-0">
                      {activeLine?.speaker}
                    </span>
                  </div>

                  {/* Real Live 2D Stage starring Ms. Natalie & students */}
                  <div className="relative rounded-xl overflow-hidden border border-white/10 bg-[#081322]">
                    <DictationCartoonStage
                      items={SITCOM_PILOT_SCRIPT}
                      currentIndex={lineIndex}
                      isSpeaking={isSpeaking}
                      segmentProgress={segmentProgress}
                      cameraMode="dynamic"
                      transitionStyle="auto"
                      weatherMode="auto"
                      timeOfDayMode="auto"
                      overrideSceneId={stageSceneId}
                      showViSub
                      showEnSub
                      deckTitle="Ms. Natalie English School"
                      onReplayLine={() => {
                        if (isSpeaking) {
                          stopSpeechPreview();
                        } else {
                          void speakText(activeLine?.en || '', true, activeLine?.speaker);
                        }
                      }}
                    />

                    {!isSpeaking && (
                      <motion.div
                        key={lineIndex}
                        initial={{ scaleX: 0 }}
                        animate={{ scaleX: 1 }}
                        transition={{ duration: LINE_DURATION_MS / 1000, ease: 'linear' }}
                        className="origin-left h-0.5 w-full bg-[#FFC93C]"
                      />
                    )}
                  </div>

                  {/* Bottom episode bar with quick line switcher */}
                  <div className="mt-2 px-2 flex items-center justify-between gap-3 text-[11px] font-medium text-[#FFF9EC]/80">
                    <span className="truncate">
                      Bối cảnh: <strong className="text-[#FFC93C]">{activeSpotLabel}</strong>
                    </span>
                    <div className="flex items-center gap-2 shrink-0">
                      {isSpeaking && (
                        <span className="inline-flex items-end gap-0.5 h-3" aria-hidden="true">
                          {[0, 0.15, 0.3].map((d) => (
                            <motion.span
                              key={d}
                              animate={{ height: ['25%', '100%', '35%'] }}
                              transition={{
                                duration: 0.6,
                                delay: d,
                                repeat: Infinity,
                                ease: 'easeInOut',
                              }}
                              className="w-0.5 bg-[#2EC4B6] rounded-full"
                            />
                          ))}
                        </span>
                      )}
                      <button
                        type="button"
                        aria-label="Câu thoại trước"
                        onClick={() => {
                          stopSpeechPreview();
                          setLineIndex(
                            (prev) => (prev - 1 + SITCOM_PILOT_SCRIPT.length) % SITCOM_PILOT_SCRIPT.length
                          );
                        }}
                        className="w-6 h-6 grid place-items-center rounded-md bg-white/[0.06] hover:bg-white/[0.14] text-[#FFF9EC]/85 transition-colors"
                      >
                        <ChevronLeft className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                      <span className="font-mono text-[#FFF9EC]/75 tabular-nums min-w-[44px] text-center">
                        {lineIndex + 1} / {SITCOM_PILOT_SCRIPT.length}
                      </span>
                      <button
                        type="button"
                        aria-label="Câu thoại tiếp theo"
                        onClick={() => {
                          stopSpeechPreview();
                          setLineIndex((prev) => (prev + 1) % SITCOM_PILOT_SCRIPT.length);
                        }}
                        className="w-6 h-6 grid place-items-center rounded-md bg-white/[0.06] hover:bg-white/[0.14] text-[#FFF9EC]/85 transition-colors"
                      >
                        <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </div>
              </motion.div>
            </div>
          </div>
        </section>

        <main className="flex-1 w-full">
          {/* Study Modes Overview — Illustrated Editorial Showcase */}
          <section
            id="che-do-hoc"
            className="bg-[#0B1829] border-t border-white/[0.06]"
          >
            <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-22">
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={REVEAL_VIEWPORT}
                transition={{ duration: 0.55, ease: REVEAL_EASE }}
                className="flex flex-col md:flex-row md:items-end justify-between gap-5 mb-11"
              >
                <div className="max-w-2xl">
                  <p className="text-xs sm:text-sm font-bold text-[#2EC4B6] mb-2">
                    Trong mỗi tập phim bài học
                  </p>
                  <h2
                    className="font-extrabold tracking-tight text-[#FFF9EC] leading-[1.13]"
                    style={{ fontSize: 'clamp(1.85rem, 3.4vw, 2.7rem)', textWrap: 'balance' }}
                  >
                    Đầy đủ chế độ luyện nghe, từ vựng &amp; trò chơi
                  </h2>
                </div>
                <p className="text-sm text-slate-300/90 max-w-[38ch] leading-relaxed">
                  Mở đường dẫn từ cô giáo để chuyển linh hoạt giữa nghe chép, nhớ từ vựng và ôn tập theo nhịp riêng.
                </p>
              </motion.div>

              {/* 2 Featured Illustrated Spotlights */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-12">
                {/* Spotlight 1: Dictation */}
                <motion.div
                  initial={{ opacity: 0, y: 24, scale: 0.985 }}
                  whileInView={{ opacity: 1, y: 0, scale: 1 }}
                  viewport={REVEAL_VIEWPORT}
                  transition={{ duration: 0.6, ease: REVEAL_EASE }}
                  className="group relative rounded-3xl overflow-hidden min-h-[260px] flex flex-col justify-between p-6 sm:p-8 bg-[#0E2036]"
                >
                  <img
                    src={SCENE_CATALOG.classroom.backdropSrc}
                    alt=""
                    aria-hidden="true"
                    referrerPolicy="no-referrer"
                    className="absolute inset-0 w-full h-full object-cover opacity-30 transition-transform duration-700 group-hover:scale-105"
                  />
                  <div
                    aria-hidden="true"
                    className="absolute inset-0"
                    style={{
                      background:
                        'linear-gradient(135deg, rgba(10,24,42,0.94) 0%, rgba(12,29,49,0.78) 60%, rgba(10,24,42,0.90) 100%)',
                    }}
                  />
                  <div className="relative z-10 flex items-center gap-3">
                    <span className="w-10 h-10 rounded-xl bg-[#FB7185]/20 text-[#FB7185] grid place-items-center shrink-0">
                      <Headphones className="w-5 h-5" aria-hidden="true" />
                    </span>
                    <span className="text-xs font-bold text-[#FDA4AF]">Chế độ trọng tâm</span>
                  </div>

                  {/* Authentic mini waveform & dictation bar preview */}
                  <div className="relative z-10 mt-6 mb-5 flex items-center gap-3 rounded-2xl bg-[#071321]/80 backdrop-blur-sm px-4 py-3 border border-white/10">
                    <div className="flex items-end gap-[3px] h-5 shrink-0" aria-hidden="true">
                      {[45, 90, 60, 100, 35, 80, 55, 95, 40].map((h, i) => (
                        <span
                          key={i}
                          className="w-[3px] rounded-full bg-[#FB7185]/85"
                          style={{ height: `${h}%` }}
                        />
                      ))}
                    </div>
                    <p className="text-xs sm:text-sm font-medium text-[#FFF9EC]/90 truncate">
                      “Open your <span className="border-b border-[#FFC93C] text-[#FFC93C]">notebooks</span> to page ten.”
                    </p>
                  </div>

                  <div className="relative z-10">
                    <h3 className="text-xl sm:text-2xl font-extrabold text-[#FFF9EC]">
                      Nghe chính tả thông minh
                    </h3>
                    <p className="mt-1.5 text-sm text-slate-300 leading-relaxed max-w-[48ch]">
                      Nghe từng câu theo tốc độ phù hợp, gõ lại và xem chấm lỗi chi tiết từng từ ngay lập tức.
                    </p>
                  </div>
                </motion.div>

                {/* Spotlight 2: Video & Cartoon Stage */}
                <motion.div
                  initial={{ opacity: 0, y: 24, scale: 0.985 }}
                  whileInView={{ opacity: 1, y: 0, scale: 1 }}
                  viewport={REVEAL_VIEWPORT}
                  transition={{ duration: 0.6, delay: 0.1, ease: REVEAL_EASE }}
                  className="group relative rounded-3xl overflow-hidden min-h-[260px] flex flex-col justify-between p-6 sm:p-8 bg-[#0E2036]"
                >
                  <img
                    src={SCENE_CATALOG.library.backdropSrc}
                    alt=""
                    aria-hidden="true"
                    referrerPolicy="no-referrer"
                    className="absolute inset-0 w-full h-full object-cover opacity-32 transition-transform duration-700 group-hover:scale-105"
                  />
                  <div
                    aria-hidden="true"
                    className="absolute inset-0"
                    style={{
                      background:
                        'linear-gradient(135deg, rgba(10,24,42,0.92) 0%, rgba(12,29,49,0.74) 60%, rgba(10,24,42,0.88) 100%)',
                    }}
                  />
                  <div className="relative z-10 flex items-center gap-3">
                    <span className="w-10 h-10 rounded-xl bg-[#2EC4B6]/20 text-[#2EC4B6] grid place-items-center shrink-0">
                      <PlayCircle className="w-5 h-5" aria-hidden="true" />
                    </span>
                    <span className="text-xs font-bold text-[#7EE8DF]">Sân khấu tương tác</span>
                  </div>

                  {/* Authentic mini dual-subtitle preview */}
                  <div className="relative z-10 mt-6 mb-5 rounded-2xl bg-[#071321]/80 backdrop-blur-sm px-4 py-3 border border-white/10">
                    <p className="text-xs sm:text-sm font-bold text-[#FFF9EC] truncate">
                      I saved our vocabulary notes in the library!
                    </p>
                    <p className="mt-0.5 text-xs text-[#7EE8DF]/90 truncate">
                      Tớ đã cất gọn sổ từ vựng ở góc thư viện rồi nè!
                    </p>
                  </div>

                  <div className="relative z-10">
                    <h3 className="text-xl sm:text-2xl font-extrabold text-[#FFF9EC]">
                      Video &amp; Sân khấu hoạt hình
                    </h3>
                    <p className="mt-1.5 text-sm text-slate-300 leading-relaxed max-w-[48ch]">
                      Hội thoại bài học được diễn lại sống động cùng Ms. Natalie &amp; các bạn với phụ đề Anh–Việt đồng bộ.
                    </p>
                  </div>
                </motion.div>
              </div>

              {/* 4 Open Editorial Numbered Columns — zero boxy card clutter */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-8 gap-y-8">
                {STUDY_MODES.filter((m) => m.id !== 'dictation' && m.id !== 'video').map(
                  (studyMode, idx) => {
                    const Icon = studyMode.icon;
                    return (
                      <motion.div
                        key={studyMode.id}
                        initial={{ opacity: 0, y: 18 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={REVEAL_VIEWPORT}
                        transition={{ duration: 0.5, delay: idx * 0.07, ease: REVEAL_EASE }}
                        className="border-t border-white/[0.12] pt-5 flex flex-col gap-2.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className="font-mono text-xs font-bold tabular-nums"
                            style={{ color: studyMode.accent }}
                          >
                            0{idx + 1}
                          </span>
                          <Icon
                            className="w-4 h-4 shrink-0 opacity-85"
                            style={{ color: studyMode.accent }}
                            aria-hidden="true"
                          />
                        </div>
                        <h3 className="text-base font-extrabold text-[#FFF9EC]">
                          {studyMode.title}
                        </h3>
                        <p className="text-sm text-slate-300/90 leading-relaxed">
                          {studyMode.description}
                        </p>
                      </motion.div>
                    );
                  }
                )}
              </div>
            </div>
          </section>

          {/* Meet Ms. Natalie & The School Cast — Borderless Editorial + Full-Bleed Posters */}
          <section
            id="nhan-vat"
            className="relative overflow-hidden border-t border-white/[0.06]"
          >
            <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-22">
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={REVEAL_VIEWPORT}
                transition={{ duration: 0.55, ease: REVEAL_EASE }}
                className="max-w-2xl mb-12"
              >
                <p className="text-xs sm:text-sm font-bold text-[#FFC93C] mb-2">
                  Dàn nhân vật của trường
                </p>
                <h2
                  className="font-extrabold tracking-tight text-[#FFF9EC] leading-[1.13]"
                  style={{ fontSize: 'clamp(1.85rem, 3.4vw, 2.7rem)', textWrap: 'balance' }}
                >
                  Gặp gỡ Ms. Natalie &amp; 8 học sinh đáng yêu
                </h2>
              </motion.div>

              {/* Open Borderless Feature Spread: Ms. Natalie */}
              <div className="relative grid grid-cols-1 md:grid-cols-12 gap-8 lg:gap-12 items-center pb-14 mb-14 border-b border-white/[0.08]">
                <motion.div
                  initial={{ opacity: 0, scale: 0.94, y: 18 }}
                  whileInView={{ opacity: 1, scale: 1, y: 0 }}
                  viewport={REVEAL_VIEWPORT}
                  transition={{ duration: 0.65, ease: REVEAL_EASE }}
                  className="md:col-span-5 lg:col-span-4 flex justify-center md:justify-start relative"
                >
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -inset-6 rounded-full opacity-55 blur-2xl"
                    style={{
                      background:
                        'radial-gradient(circle, rgba(255,201,60,0.28) 0%, rgba(46,196,182,0.12) 50%, transparent 72%)',
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => handleOpenCharacterIntro('msnhu', true)}
                    aria-label="Mở popup giới thiệu và xem animation của Ms. Natalie"
                    className="group relative w-56 h-56 sm:w-64 sm:h-64 rounded-3xl overflow-hidden shadow-[0_24px_60px_rgba(0,0,0,0.52)] ring-1 ring-[#FFC93C]/35 hover:ring-[#FFC93C] bg-[#152E4E] transition-[transform,box-shadow] duration-300 hover:-translate-y-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFC93C]"
                  >
                    {msNhu.sprites.portraitUrl ? (
                      <img
                        src={msNhu.sprites.portraitUrl}
                        alt="Chân dung cô giáo Ms. Natalie"
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                    ) : (
                      <div className="w-full h-full grid place-items-center text-4xl font-extrabold text-[#FFC93C]">
                        MN
                      </div>
                    )}
                  </button>
                </motion.div>

                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={REVEAL_VIEWPORT}
                  transition={{ duration: 0.6, delay: 0.1, ease: REVEAL_EASE }}
                  className="md:col-span-7 lg:col-span-8"
                >
                  <p className="text-xs sm:text-sm font-bold text-[#2EC4B6]">
                    {msNhu.roleLabel}
                  </p>
                  <h3 className="mt-1.5 text-3xl sm:text-4xl font-extrabold tracking-tight text-[#FFF9EC]">
                    {msNhu.name}
                  </h3>
                  <p className="mt-4 text-sm sm:text-base lg:text-[17px] text-slate-200 leading-relaxed max-w-[58ch]">
                    {msNhu.look.personality.bio}
                  </p>
                  <p className="mt-4 text-xs sm:text-sm font-semibold text-[#FFC93C]/90">
                    {msNhu.look.personality.traits.join(' · ')}
                  </p>

                  <div className="mt-7 flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={() => handleOpenCharacterIntro('msnhu', true)}
                      className="px-6 py-3 inline-flex items-center gap-2 text-sm font-extrabold text-[#071A21] bg-[#2EC4B6] hover:bg-[#49D6C9] rounded-xl transition-colors whitespace-nowrap"
                    >
                      <Volume2 className="w-4 h-4" aria-hidden="true" />
                      Giới thiệu &amp; Animation
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        handleSpotlightActor(
                          'classroom',
                          0,
                          SITCOM_PILOT_SCRIPT[0].en,
                          SITCOM_PILOT_SCRIPT[0].speaker
                        )
                      }
                      className="px-6 py-3 inline-flex items-center gap-2 text-sm font-bold text-[#FFF9EC] bg-white/[0.08] hover:bg-white/[0.15] rounded-xl transition-colors whitespace-nowrap"
                    >
                      Đưa cô lên sân khấu
                      <ArrowRight className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>
                </motion.div>
              </div>

              {/* Interactive Live Character Greeting Bar (zero layout shift) */}
              {(() => {
                const activeSpec =
                  activeGreetingId === 'msnhu'
                    ? MS_NHU_GREETING
                    : (SCHOOL_STUDENTS.find((s) => s.id === activeGreetingId) ?? MS_NHU_GREETING);
                const activeActor = FIXED_CAST_ACTORS[activeSpec.id];
                const isThisSpeaking = greetingSpeakingId === activeSpec.id;
                const activeInitials = activeActor.name
                  .split(' ')
                  .map((w) => w[0])
                  .join('')
                  .slice(0, 2)
                  .toUpperCase();

                return (
                  <div
                    aria-live="polite"
                    className="mb-8 min-h-[112px] rounded-2xl bg-[#0F223A]/80 border border-white/[0.1] px-5 py-4 sm:px-6 sm:py-5 flex flex-col md:flex-row md:items-center gap-4 md:gap-5"
                  >
                    <AnimatePresence mode="wait">
                      <motion.div
                        key={activeSpec.id}
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -6 }}
                        transition={{ duration: 0.2, ease: REVEAL_EASE }}
                        className="flex-1 min-w-0 flex items-center gap-4"
                      >
                        <button
                          type="button"
                          onClick={() => handleOpenCharacterIntro(activeSpec.id, true)}
                          aria-label={`Xem animation của ${activeActor.name}`}
                          className="w-14 h-14 sm:w-16 sm:h-16 rounded-full overflow-hidden shrink-0 bg-[#152E4E] transition-transform duration-200 hover:scale-105"
                          style={{ boxShadow: `0 0 0 2px ${activeSpec.nicknameColor}` }}
                        >
                          {activeActor.sprites.portraitUrl ? (
                            <img
                              src={activeActor.sprites.portraitUrl}
                              alt={`Chân dung ${activeActor.name}`}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover object-top"
                            />
                          ) : (
                            <div
                              className="w-full h-full grid place-items-center text-base font-extrabold"
                              style={{ color: activeSpec.nicknameColor }}
                            >
                              {activeInitials}
                            </div>
                          )}
                        </button>

                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
                            <span className="font-extrabold text-[#FFF9EC]">
                              {activeActor.name}
                            </span>
                            <span aria-hidden="true" className="text-white/25">·</span>
                            <span
                              className="font-semibold"
                              style={{ color: activeSpec.nicknameColor }}
                            >
                              {activeSpec.nickname}
                            </span>
                          </div>
                          <p className="mt-1 text-sm sm:text-base font-bold text-[#FFF9EC] leading-snug">
                            “{activeSpec.greetingEn}”
                          </p>
                          <p className="mt-0.5 text-xs sm:text-sm text-slate-300 leading-relaxed">
                            {activeSpec.greetingVi}
                          </p>
                        </div>
                      </motion.div>
                    </AnimatePresence>

                    <div className="flex items-center gap-2 shrink-0 self-start md:self-center">
                      <button
                        type="button"
                        onClick={() => handlePlayGreeting(activeSpec.id, activeSpec.greetingEn)}
                        className="h-10 px-4 inline-flex items-center gap-2 text-xs sm:text-sm font-extrabold text-[#0B1B2E] bg-[#FFC93C] hover:bg-[#FFD76B] rounded-xl transition-colors whitespace-nowrap"
                      >
                        {isThisSpeaking ? (
                          <span className="inline-flex items-end gap-0.5 h-3.5 w-4 justify-center" aria-hidden="true">
                            {[0, 0.14, 0.28].map((d) => (
                              <motion.span
                                key={d}
                                animate={{ height: ['30%', '100%', '35%'] }}
                                transition={{
                                  duration: 0.55,
                                  delay: d,
                                  repeat: Infinity,
                                  ease: 'easeInOut',
                                }}
                                className="w-[3px] bg-[#0B1B2E] rounded-full"
                              />
                            ))}
                          </span>
                        ) : (
                          <Volume2 className="w-4 h-4" aria-hidden="true" />
                        )}
                        {isThisSpeaking ? 'Đang chào...' : 'Nghe lại'}
                      </button>

                      <button
                        type="button"
                        onClick={() => handleOpenCharacterIntro(activeSpec.id, false)}
                        className="h-10 px-4 inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-[#FFF9EC] bg-white/[0.08] hover:bg-white/[0.15] rounded-xl transition-colors whitespace-nowrap"
                      >
                        Xem animation
                        <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                );
              })()}

              {/* Balanced 4x2 Full-Bleed Character Posters — tap any friend to hear their greeting */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
                {SCHOOL_STUDENTS.map((student, idx) => {
                  const actor = FIXED_CAST_ACTORS[student.id];
                  const isSelected = activeGreetingId === student.id;
                  const isThisSpeaking = greetingSpeakingId === student.id;
                  const initials = actor.name
                    .split(' ')
                    .map((w) => w[0])
                    .join('')
                    .slice(0, 2)
                    .toUpperCase();
                  return (
                    <motion.button
                      key={student.id}
                      type="button"
                      aria-pressed={isSelected}
                      initial={{ opacity: 0, y: 24 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={REVEAL_VIEWPORT}
                      transition={{
                        duration: 0.52,
                        delay: (idx % 4) * 0.06,
                        ease: REVEAL_EASE,
                      }}
                      onClick={() => handleOpenCharacterIntro(student.id, true)}
                      className="group relative aspect-[4/5] w-full text-left rounded-2xl overflow-hidden bg-[#0F223A] transition-[transform,box-shadow] duration-300 hover:-translate-y-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFC93C]"
                      style={{
                        boxShadow: isSelected
                          ? `0 0 0 2px ${student.nicknameColor}, 0 18px 40px rgba(0,0,0,0.48)`
                          : '0 14px 34px rgba(0,0,0,0.38)',
                      }}
                    >
                      {actor.sprites.portraitUrl ? (
                        <img
                          src={actor.sprites.portraitUrl}
                          alt={`Học sinh ${actor.name}`}
                          referrerPolicy="no-referrer"
                          className="absolute inset-0 w-full h-full object-cover object-top transition-transform duration-500 group-hover:scale-105"
                        />
                      ) : (
                        <div
                          className="absolute inset-0 grid place-items-center text-4xl font-extrabold"
                          style={{ color: student.nicknameColor }}
                        >
                          {initials}
                        </div>
                      )}
                      <div
                        aria-hidden="true"
                        className="absolute inset-0"
                        style={{
                          background:
                            'linear-gradient(180deg, rgba(6,17,31,0) 32%, rgba(6,17,31,0.55) 62%, rgba(6,17,31,0.95) 100%)',
                        }}
                      />
                      <span
                        aria-hidden="true"
                        className={`absolute top-3 right-3 w-8 h-8 rounded-full grid place-items-center backdrop-blur-md transition-opacity duration-200 ${
                          isThisSpeaking || isSelected
                            ? 'bg-[#081524]/80 opacity-100'
                            : 'bg-[#081524]/55 opacity-0 group-hover:opacity-100'
                        }`}
                        style={{ color: student.nicknameColor }}
                      >
                        {isThisSpeaking ? (
                          <span className="inline-flex items-end gap-0.5 h-3">
                            {[0, 0.14, 0.28].map((d) => (
                              <motion.span
                                key={d}
                                animate={{ height: ['30%', '100%', '35%'] }}
                                transition={{
                                  duration: 0.55,
                                  delay: d,
                                  repeat: Infinity,
                                  ease: 'easeInOut',
                                }}
                                className="w-[2.5px] rounded-full"
                                style={{ backgroundColor: student.nicknameColor }}
                              />
                            ))}
                          </span>
                        ) : (
                          <Volume2 className="w-3.5 h-3.5" />
                        )}
                      </span>
                      <div className="absolute inset-x-0 bottom-0 p-4 sm:p-5 flex flex-col">
                        <p
                          className="text-[11px] sm:text-xs font-bold tracking-wide"
                          style={{ color: student.nicknameColor }}
                        >
                          {student.nickname}
                        </p>
                        <h3 className="mt-0.5 text-base sm:text-lg font-extrabold text-[#FFF9EC] leading-snug">
                          {actor.name}
                        </h3>
                        <p className="mt-1 text-xs text-slate-200/90 leading-relaxed line-clamp-2">
                          {student.quote}
                        </p>
                      </div>
                    </motion.button>
                  );
                })}
              </div>
            </div>
          </section>

          {/* School Campus & Field Trips — Open Film-Strip Swiper */}
          <section
            id="boi-canh"
            className="bg-[#0B1829] border-t border-white/[0.06]"
          >
            <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-20">
              <motion.div
                initial={{ opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={REVEAL_VIEWPORT}
                transition={{ duration: 0.55, ease: REVEAL_EASE }}
                className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-7"
              >
                <div>
                  <p className="text-xs sm:text-sm font-bold text-[#2EC4B6] mb-1.5">
                    Khám phá không gian học
                  </p>
                  <h2
                    className="font-extrabold tracking-tight text-[#FFF9EC] leading-[1.15]"
                    style={{ fontSize: 'clamp(1.65rem, 2.8vw, 2.25rem)', textWrap: 'balance' }}
                  >
                    Bối cảnh trường học &amp; các chuyến dã ngoại
                  </h2>
                  <p className="mt-1.5 text-xs sm:text-sm text-slate-300">
                    Chạm để đổi cảnh sân khấu phía trên
                    <span aria-hidden="true" className="mx-2 text-white/25">·</span>
                    Đang chiếu: <strong className="text-[#FFC93C]">{activeSpotLabel}</strong>
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5 self-start sm:self-auto">
                  <div className="inline-flex items-center gap-1 p-1 bg-white/[0.06] rounded-xl">
                    {(
                      [
                        { id: 'all', label: `Tất cả (${CAMPUS_SPOTS.length})` },
                        { id: 'campus', label: 'Trong trường' },
                        { id: 'trip', label: 'Dã ngoại' },
                      ] as const
                    ).map((tab) => (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setSpotFilter(tab.id)}
                        className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-colors whitespace-nowrap ${
                          spotFilter === tab.id
                            ? 'bg-[#FFC93C] text-[#0B1B2E]'
                            : 'text-slate-300 hover:text-[#FFF9EC]'
                        }`}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>

                  <div
                    className={`inline-flex items-center gap-1.5 ${
                      isLoopingSpots ? '' : 'lg:hidden'
                    }`}
                  >
                    <button
                      type="button"
                      aria-label="Xem bối cảnh trước"
                      disabled={!isLoopingSpots && spotNavState.isBeginning}
                      onClick={() => spotSwiperRef.current?.slidePrev()}
                      className="w-9 h-9 grid place-items-center rounded-xl bg-white/[0.07] hover:bg-white/[0.15] text-[#FFF9EC] disabled:opacity-35 disabled:cursor-not-allowed transition-colors"
                    >
                      <ChevronLeft className="w-4 h-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      aria-label="Xem bối cảnh tiếp theo"
                      disabled={!isLoopingSpots && spotNavState.isEnd}
                      onClick={() => spotSwiperRef.current?.slideNext()}
                      className="w-9 h-9 grid place-items-center rounded-xl bg-white/[0.07] hover:bg-white/[0.15] text-[#FFF9EC] disabled:opacity-35 disabled:cursor-not-allowed transition-colors"
                    >
                      <ChevronRight className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 22 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={REVEAL_VIEWPORT}
                transition={{ duration: 0.6, delay: 0.08, ease: REVEAL_EASE }}
              >
              <Swiper
                key={`${spotFilter}-${spotPaginationEl ? 'ready' : 'init'}`}
                modules={[A11y, Autoplay, FreeMode, SwiperKeyboard, Mousewheel, Pagination]}
                grabCursor
                loop={isLoopingSpots}
                autoplay={
                  isLoopingSpots
                    ? {
                        delay: 3200,
                        disableOnInteraction: false,
                        pauseOnMouseEnter: true,
                      }
                    : false
                }
                preventClicks
                preventClicksPropagation
                watchSlidesProgress
                freeMode={{ enabled: true, sticky: false }}
                mousewheel={{ forceToAxis: true }}
                keyboard={{ enabled: true }}
                pagination={
                  spotPaginationEl
                    ? {
                        el: spotPaginationEl,
                        clickable: true,
                      }
                    : false
                }
                spaceBetween={18}
                slidesPerView={Math.min(1.2, filteredSpots.length)}
                breakpoints={{
                  480: { slidesPerView: Math.min(1.75, filteredSpots.length) },
                  640: { slidesPerView: Math.min(2.25, filteredSpots.length) },
                  768: { slidesPerView: Math.min(3.05, filteredSpots.length) },
                  1024: { slidesPerView: Math.min(3.35, filteredSpots.length) },
                }}
                onSwiper={(swiper) => {
                  spotSwiperRef.current = swiper;
                  syncSpotNav(swiper);
                }}
                onSlideChange={syncSpotNav}
                onProgress={syncSpotNav}
                onTransitionEnd={syncSpotNav}
                onResize={syncSpotNav}
                onReachBeginning={syncSpotNav}
                onReachEnd={syncSpotNav}
                onFromEdge={syncSpotNav}
                className="py-1.5!"
              >
                {filteredSpots.map((spot) => {
                  const isActive = spot.id === activeSpotId;
                  return (
                    <SwiperSlide key={spot.id}>
                      <button
                        type="button"
                        onClick={() => handleSelectSpot(spot, false)}
                        className={`group w-full select-none text-left rounded-2xl overflow-hidden border-2 transition-[transform,border-color,box-shadow] duration-200 ${
                          isActive
                            ? 'border-[#FFC93C] shadow-[0_14px_34px_rgba(255,201,60,0.18)]'
                            : 'border-transparent hover:border-[#2EC4B6]/70'
                        }`}
                      >
                        <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#091525]">
                          <img
                            src={spot.imageSrc}
                            alt={spot.label}
                            draggable={false}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover select-none transition-transform duration-500 group-hover:scale-105"
                          />
                          <SceneTimeOfDayLayer
                            timeOfDay="day"
                            scene={spot.stageSceneId}
                            indoor={spot.indoor}
                          />
                          <div
                            aria-hidden="true"
                            className="absolute inset-0 bg-gradient-to-t from-[#06111F]/90 via-[#06111F]/20 to-transparent"
                          />
                          <div className="absolute bottom-3 left-3.5 right-3.5">
                            {isActive && (
                              <p className="text-[11px] font-bold text-[#FFC93C] mb-0.5">
                                Đang chiếu
                              </p>
                            )}
                            <p className="text-sm font-extrabold text-[#FFF9EC] truncate">
                              {spot.label}
                            </p>
                            <p className="text-xs text-slate-200/85 truncate">
                              {spot.subtitle}
                            </p>
                          </div>
                        </div>
                      </button>
                    </SwiperSlide>
                  );
                })}
              </Swiper>

              <div className="mt-7 w-full flex justify-center">
                <div
                  ref={setSpotPaginationEl}
                  className="spot-swiper-pagination static! inset-auto! transform-none! w-fit! max-w-full m-0! px-5! py-2.5! rounded-full bg-[#0F223A]/85 border border-white/15 shadow-[0_12px_28px_rgba(0,0,0,0.38)] backdrop-blur-md flex! items-center! justify-center! gap-2.5!"
                />
              </div>
              </motion.div>
            </div>
          </section>

          {/* Recent Episodes — only shown when the student has actually opened links */}
          {recentLinks.length > 0 && (
            <section
              id="gan-day"
              className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-10 border-t border-white/10"
            >
              <motion.div
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={REVEAL_VIEWPORT}
                transition={{ duration: 0.5, ease: REVEAL_EASE }}
                className="flex items-end justify-between gap-4 mb-5"
              >
                <div>
                  <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-[#FFF9EC]">
                    Các tập phim bạn đã xem gần đây
                  </h2>
                  <p className="mt-1 text-sm text-slate-300">
                    Quay lại ngay bài học bạn đã mở trên trình duyệt này.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onClearRecent}
                  className="text-xs sm:text-sm font-semibold text-slate-300 hover:text-[#FFC93C] transition-colors whitespace-nowrap shrink-0"
                >
                  Xóa lịch sử
                </button>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={REVEAL_VIEWPORT}
                transition={{ duration: 0.55, delay: 0.06, ease: REVEAL_EASE }}
                className="bg-[#0E2038]/90 border border-white/12 rounded-2xl divide-y divide-white/10 overflow-hidden"
              >
                {recentLinks.map((item) => (
                  <div
                    key={item.id}
                    className="px-4 sm:px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-white/5 transition-colors"
                  >
                    <div className="min-w-0 flex items-start gap-3">
                      <span className="mt-0.5 w-10 h-10 rounded-xl bg-[#FFC93C]/15 text-[#FFC93C] grid place-items-center shrink-0">
                        {item.deckType === 'dictation' ? (
                          <Headphones className="w-5 h-5" aria-hidden="true" />
                        ) : (
                          <BookOpen className="w-5 h-5" aria-hidden="true" />
                        )}
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm sm:text-base font-bold text-[#FFF9EC] truncate">
                          {item.title}
                        </p>
                        <p className="mt-0.5 text-xs text-slate-300 tabular-nums">
                          {item.deckType === 'dictation' ? 'Nghe chép' : 'Từ vựng'}
                          <span aria-hidden="true" className="mx-1.5">·</span>
                          {item.itemCount} {item.deckType === 'dictation' ? 'câu' : 'từ'}
                          <span aria-hidden="true" className="mx-1.5">·</span>
                          {formatRelativeDate(item.openedAt)}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => onOpenPath(item.url)}
                        className="px-4 py-2 text-xs font-extrabold text-[#1A2B3C] bg-[#FFC93C] hover:bg-[#FFD76B] rounded-lg transition-colors whitespace-nowrap"
                      >
                        Xem tiếp
                      </button>
                      <button
                        type="button"
                        onClick={() => onRemoveRecent(item.id)}
                        aria-label={`Xóa ${item.title} khỏi lịch sử`}
                        className="w-10 h-10 grid place-items-center text-slate-300 hover:text-[#FF8FA3] hover:bg-white/10 rounded-lg transition-colors"
                      >
                        <Trash2 className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                ))}
              </motion.div>
            </section>
          )}

          {/* Interactive Mini-Sitcom Quiz — Open full-bleed cinema band */}
          <section
            id="thu-tai"
            className="relative overflow-hidden border-t border-white/[0.07]"
          >
            <div aria-hidden="true" className="absolute inset-0">
              <AnimatePresence mode="wait">
                <motion.img
                  key={puzzleScene.id}
                  src={puzzleScene.backdropSrc}
                  alt=""
                  referrerPolicy="no-referrer"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 0.16 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.45 }}
                  className="w-full h-full object-cover blur-[2px] scale-105"
                />
              </AnimatePresence>
              <div
                className="absolute inset-0"
                style={{
                  background:
                    'linear-gradient(180deg, #081524 0%, rgba(8,21,36,0.72) 22%, rgba(8,21,36,0.78) 78%, #081524 100%)',
                }}
              />
            </div>

            <AnimatePresence>
              {burstKey > 0 && (
                <div
                  key={burstKey}
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 overflow-hidden z-20"
                >
                  {Array.from({ length: 12 }, (_, i) => {
                    const angle = (i / 12) * Math.PI * 2;
                    const dist = 64 + (i % 3) * 40;
                    return (
                      <motion.span
                        key={i}
                        initial={{ x: '62%', y: '50%', opacity: 1, scale: 1 }}
                        animate={{
                          x: `calc(62% + ${Math.cos(angle) * dist}px)`,
                          y: `calc(50% + ${Math.sin(angle) * dist}px)`,
                          opacity: 0,
                          scale: 0.3,
                          rotate: i * 40,
                        }}
                        transition={{ duration: 0.75, ease: 'easeOut' }}
                        className="absolute w-2.5 h-2.5 rounded-sm"
                        style={{
                          background: ['#FFC93C', '#2EC4B6', '#F472B6', '#FFF9EC'][i % 4],
                        }}
                      />
                    );
                  })}
                </div>
              )}
            </AnimatePresence>

            <div className="relative z-10 max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-22 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
              <motion.div
                initial={{ opacity: 0, y: 22 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={REVEAL_VIEWPORT}
                transition={{ duration: 0.58, ease: REVEAL_EASE }}
                className="lg:col-span-5"
              >
                <p className="text-xs sm:text-sm font-bold text-[#FFC93C] mb-2.5">
                  Giờ ra chơi · Thử tài nhanh
                </p>
                <h2
                  className="font-extrabold tracking-tight text-[#FFF9EC] leading-[1.14]"
                  style={{ fontSize: 'clamp(1.7rem, 3vw, 2.35rem)', textWrap: 'balance' }}
                >
                  Đoán từ bí ẩn cùng Ms. Natalie &amp; các bạn
                </h2>
                <p className="mt-3.5 text-sm sm:text-[15px] text-slate-300 leading-relaxed max-w-[42ch]">
                  Nghe câu thoại ngắn trong lớp học rồi chạm vào từ đúng để mở khóa chuỗi Combo.
                </p>

                <div className="mt-6 flex flex-wrap items-center gap-5 text-sm font-semibold">
                  <span className="inline-flex items-center gap-1.5 text-[#FFC93C] tabular-nums">
                    <Flame className="w-4 h-4" aria-hidden="true" />
                    Combo ×{comboCount}
                  </span>
                  <span className="text-slate-300 tabular-nums">
                    Đã giải {totalSolved}/{MINI_PUZZLES.length} câu
                  </span>
                  {totalSolved > 0 && (
                    <button
                      type="button"
                      onClick={handleResetPuzzles}
                      className="inline-flex items-center gap-1 text-xs font-bold text-[#2EC4B6] hover:text-[#7EE8DF] transition-colors"
                    >
                      <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                      Chơi lại
                    </button>
                  )}
                </div>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={REVEAL_VIEWPORT}
                transition={{ duration: 0.6, delay: 0.1, ease: REVEAL_EASE }}
                className="lg:col-span-7 lg:pl-12 border-t border-white/[0.08] pt-8 lg:border-t-0 lg:pt-0 lg:border-l"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 mb-7">
                  <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-white/[0.06]">
                    {MINI_PUZZLES.map((p, idx) => {
                      const isCurrent = idx === puzzleIndex;
                      const isSolved = Boolean(solvedPuzzles[p.id]);
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => {
                            setPuzzleIndex(idx);
                            setWrongOption(null);
                            setPuzzleWrongFlag(false);
                          }}
                          className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-colors tabular-nums ${
                            isCurrent
                              ? 'bg-[#FFC93C] text-[#0B1B2E]'
                              : isSolved
                                ? 'text-[#5CE1D4] hover:bg-white/[0.06]'
                                : 'text-slate-300 hover:text-[#FFF9EC] hover:bg-white/[0.06]'
                          }`}
                        >
                          {isSolved && !isCurrent && (
                            <span
                              aria-hidden="true"
                              className="w-1.5 h-1.5 rounded-full bg-[#2EC4B6]"
                            />
                          )}
                          Câu {idx + 1}
                        </button>
                      );
                    })}
                  </div>

                  {(() => {
                    const speakerActor =
                      activePuzzle.speakerName === 'Oliver'
                        ? FIXED_CAST_ACTORS.oliver
                        : activePuzzle.speakerName === 'Finn'
                          ? FIXED_CAST_ACTORS.finn
                          : FIXED_CAST_ACTORS.msnhu;
                    return (
                      <button
                        type="button"
                        onClick={() =>
                          void speakText(activePuzzle.fullEn, false, activePuzzle.speakerName)
                        }
                        className="group inline-flex items-center gap-2 pl-1.5 pr-3.5 py-1 rounded-full text-xs font-bold bg-white/[0.08] hover:bg-white/[0.15] text-[#FFF9EC] transition-colors whitespace-nowrap"
                      >
                        {speakerActor.sprites.portraitUrl ? (
                          <img
                            src={speakerActor.sprites.portraitUrl}
                            alt=""
                            referrerPolicy="no-referrer"
                            className="w-7 h-7 rounded-full object-cover ring-1 ring-white/20"
                          />
                        ) : (
                          <span className="w-7 h-7 rounded-full bg-[#FFC93C]/20 grid place-items-center text-[10px] text-[#FFC93C]">
                            <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
                          </span>
                        )}
                        <Volume2
                          className="w-3.5 h-3.5 text-[#FFC93C] transition-transform group-hover:scale-110"
                          aria-hidden="true"
                        />
                        <span>Nghe {activePuzzle.speakerName}</span>
                      </button>
                    );
                  })()}
                </div>

                <div className="text-xl sm:text-2xl lg:text-[26px] font-bold leading-[1.55] text-[#FFF9EC]">
                  <span>{activePuzzle.before} </span>
                  {isPuzzleSolved ? (
                    <motion.span
                      initial={{ scale: 0.9, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      className="inline-flex items-center gap-1.5 px-2.5 pb-0.5 mx-0.5 border-b-2 border-[#2EC4B6] text-[#5CE1D4]"
                    >
                      <CheckCircle2 className="w-5 h-5 shrink-0" aria-hidden="true" />
                      {activePuzzle.answer}
                    </motion.span>
                  ) : (
                    <span
                      aria-label="Từ còn thiếu"
                      className="inline-flex items-center justify-center min-w-[104px] h-[1.15em] mx-1 border-b-2 border-[#FFC93C]/85 align-baseline text-[#FFC93C]/80 font-semibold tracking-[0.25em] text-base"
                    >
                      ···
                    </span>
                  )}
                  <span> {activePuzzle.after}</span>
                </div>

                <p className="mt-3.5 text-sm text-slate-400 leading-relaxed">
                  Gợi ý: {activePuzzle.viHint}
                </p>

                <div className="mt-7 flex flex-wrap items-center gap-2.5">
                  {activePuzzle.options.map((opt) => {
                    const isCorrect = isPuzzleSolved && opt === activePuzzle.answer;
                    const isWrong = wrongOption === opt;
                    return (
                      <motion.button
                        key={opt}
                        type="button"
                        disabled={isPuzzleSolved}
                        onClick={() => handlePickOption(opt)}
                        animate={isWrong ? { x: [-6, 6, -4, 4, 0] } : { x: 0 }}
                        transition={{ duration: 0.3 }}
                        className={`px-5 py-2.5 rounded-xl text-sm font-bold transition-[background-color,color,transform,opacity] duration-150 whitespace-nowrap ${
                          isCorrect
                            ? 'bg-[#2EC4B6] text-[#071A21] shadow-[0_8px_22px_rgba(46,196,182,0.28)]'
                            : isWrong
                              ? 'bg-[#FB7185]/22 text-[#FDA4AF] ring-1 ring-[#FB7185]/60'
                              : 'bg-white/[0.08] text-[#FFF9EC] hover:bg-white/[0.16] hover:-translate-y-0.5 disabled:opacity-35 disabled:hover:translate-y-0'
                        }`}
                      >
                        {opt}
                      </motion.button>
                    );
                  })}

                  {(() => {
                    const nextUnsolvedIdx = MINI_PUZZLES.findIndex(
                      (p, idx) => idx !== puzzleIndex && !solvedPuzzles[p.id]
                    );
                    if (isPuzzleSolved && nextUnsolvedIdx !== -1) {
                      return (
                        <button
                          type="button"
                          onClick={() => {
                            setPuzzleIndex(nextUnsolvedIdx);
                            setWrongOption(null);
                            setPuzzleWrongFlag(false);
                          }}
                          className="sm:ml-auto inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl text-sm font-extrabold bg-[#FFC93C] hover:bg-[#FFD76B] text-[#0B1B2E] transition-colors whitespace-nowrap"
                        >
                          Câu tiếp theo
                          <ArrowRight className="w-4 h-4" aria-hidden="true" />
                        </button>
                      );
                    }
                    if (totalSolved === MINI_PUZZLES.length) {
                      return (
                        <span className="sm:ml-auto inline-flex items-center gap-1.5 text-sm font-bold text-[#5CE1D4]">
                          <Trophy className="w-4 h-4" aria-hidden="true" />
                          Xuất sắc! Đã giải hết cả 3 câu
                        </span>
                      );
                    }
                    return null;
                  })()}
                </div>
              </motion.div>
            </div>
          </section>

          {/* School Sitcom Finale — Centered open cinema closing */}
          <section className="relative overflow-hidden border-t border-white/[0.07]">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  'radial-gradient(ellipse 60% 75% at 50% 50%, rgba(255,201,60,0.09) 0%, rgba(46,196,182,0.04) 45%, transparent 75%)',
              }}
            />
            <motion.div
              initial={{ opacity: 0, y: 24, scale: 0.98 }}
              whileInView={{ opacity: 1, y: 0, scale: 1 }}
              viewport={REVEAL_VIEWPORT}
              transition={{ duration: 0.65, ease: REVEAL_EASE }}
              className="relative max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-24 text-center flex flex-col items-center"
            >
              <h2
                className="font-extrabold tracking-tight leading-[1.14] text-[#FFF9EC]"
                style={{ fontSize: 'clamp(1.75rem, 3.2vw, 2.5rem)', textWrap: 'balance' }}
              >
                Chuông vào lớp reo rồi!
              </h2>
              <p className="mt-3 text-sm sm:text-base text-slate-300 leading-relaxed max-w-[46ch]">
                Dán đường dẫn bài học vào khung phía trên để bắt đầu tập phim mới cùng Ms. Natalie và cả lớp nhé.
              </p>
              <button
                type="button"
                onClick={focusLinkBox}
                className="mt-7 h-12 px-8 inline-flex items-center justify-center gap-2 text-sm sm:text-base font-extrabold text-[#0B1B2E] bg-[#FFC93C] hover:bg-[#FFD76B] rounded-xl shadow-[0_12px_32px_rgba(255,201,60,0.22)] transition-[background-color,transform] duration-150 active:scale-[0.99] whitespace-nowrap"
              >
                Dán link &amp; vào lớp
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </motion.div>
          </section>
        </main>

        <footer className="border-t border-white/[0.06] bg-[#060F1C]">
          <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs sm:text-sm text-slate-400">
            <p className="font-extrabold text-[#FFF9EC]">
              Ms. Natalie <span className="text-[#FFC93C]">English School</span>
            </p>
            <p>Sitcom hoạt hình luyện nghe &amp; từ vựng tiếng Anh</p>
          </div>
        </footer>

        <CharacterIntroModal
          open={introModalOpen}
          characters={allCharacterSpecs}
          activeCharacterId={activeGreetingId}
          isSpeakingGreeting={greetingSpeakingId === activeGreetingId}
          onClose={() => {
            setIntroModalOpen(false);
            stopSpeechPreview();
          }}
          onSelectCharacter={(actorId, autoSpeak) =>
            handleOpenCharacterIntro(actorId, Boolean(autoSpeak))
          }
          onPlayGreeting={(actorId, greetingEn) => handlePlayGreeting(actorId, greetingEn)}
          onStopGreeting={stopSpeechPreview}
          onSendToStage={(spec) => {
            setIntroModalOpen(false);
            handleSpotlightActor(
              spec.favoriteScene,
              spec.scriptLineIndex,
              spec.greetingEn,
              FIXED_CAST_ACTORS[spec.id]?.name
            );
          }}
        />
      </div>
    </MotionConfig>
  );
}
