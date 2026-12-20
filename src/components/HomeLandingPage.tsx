import { FormEvent, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import {
  AlertCircle,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ClipboardPaste,
  Flame,
  Headphones,
  Link2,
  RotateCcw,
  Sparkles,
  Trash2,
  Volume2,
} from 'lucide-react';
import bgCampus from '../assets/images/cartoon_bg_campus_1797765631332.jpg';
import { FIXED_CAST_ACTORS, type ActorId } from '../data/castActors';
import { type VocabItem } from '../data/flyersDecks';
import { SCENE_CATALOG, type SceneId } from '../data/sceneDirector';
import { DictationCartoonStage } from './DictationCartoonStage';
import { SceneTimeOfDayLayer } from './SceneTimeOfDayLayer';
import { speakEnglishPromise, stopSpeaking } from '../utils/speech';
import { type RecentDeckLink, parseDeckLinkInput } from '../utils/recentDeckLinks';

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
    speaker: 'Ms. Như',
    en: 'Good morning, class! Ready for our new English sitcom episode today?',
    vi: 'Chào buổi sáng cả lớp! Sẵn sàng cho tập phim tiếng Anh vui nhộn hôm nay chưa nào?',
  },
  {
    id: 'sitcom-2',
    speaker: 'Oliver',
    en: 'Oops, Ms. Như... I think my pencil case ran away before the bell rang!',
    vi: 'Ôi cô Như ơi... hình như hộp bút của em chạy mất trước khi chuông reo rồi!',
  },
  {
    id: 'sitcom-3',
    speaker: 'Grace',
    en: 'Haha, Oliver! It is right on top of your notebook on the front desk!',
    vi: 'Haha, Oliver ơi! Nó đang nằm ngay trên quyển vở bàn đầu của cậu kìa!',
  },
  {
    id: 'sitcom-4',
    speaker: 'Daniel',
    en: 'Classic Oliver! Let us head to the library and sports field after class!',
    vi: 'Đúng là Oliver! Học xong tụi mình ghé thư viện rồi ra sân thể thao nhé!',
  },
  {
    id: 'sitcom-5',
    speaker: 'Ms. Như',
    en: 'Great teamwork everyone! Paste your lesson link and let the show begin!',
    vi: 'Cả lớp phối hợp tuyệt lắm! Dán đường dẫn bài học vào thẻ và bắt đầu tập phim thôi!',
  },
];

interface StudentCardSpec {
  id: ActorId;
  nickname: string;
  favoriteScene: SceneId;
  quote: string;
  accent: string;
}

const SCHOOL_STUDENTS: StudentCardSpec[] = [
  {
    id: 'daniel',
    nickname: 'Lớp trưởng năng động',
    favoriteScene: 'school',
    quote: 'Luôn xung phong bắt chuyện đầu tiên ở hành lang lớp.',
    accent: '#2563EB',
  },
  {
    id: 'grace',
    nickname: 'Cô bạn sáng tạo',
    favoriteScene: 'hobbies',
    quote: 'Mê vẽ tranh, âm nhạc và luôn nghĩ ra trò chơi mới.',
    accent: '#DB2777',
  },
  {
    id: 'finn',
    nickname: 'Thủ thư thông thái',
    favoriteScene: 'library',
    quote: 'Ghi nhớ từ mới cực nhanh và hay giúp bạn giải đố.',
    accent: '#059669',
  },
  {
    id: 'emma',
    nickname: 'Bạn thân nhiệt tình',
    favoriteScene: 'classroom',
    quote: 'Năng lượng tươi vui giúp mọi câu thoại thêm sống động.',
    accent: '#EA580C',
  },
  {
    id: 'leo',
    nickname: 'Đội trưởng thể thao',
    favoriteScene: 'sports',
    quote: 'Không bao giờ bỏ lỡ giờ ra chơi ngoài sân bóng.',
    accent: '#DC2626',
  },
  {
    id: 'maya',
    nickname: 'Cô bạn tò mò',
    favoriteScene: 'outdoors',
    quote: 'Thích khám phá cây cỏ, thời tiết và những chuyến đi.',
    accent: '#CA8A04',
  },
  {
    id: 'oliver',
    nickname: 'Cây hài của lớp',
    favoriteScene: 'classroom',
    quote: 'Chuyên gia quên hộp bút và tạo tiếng cười mỗi tiết học.',
    accent: '#4F46E5',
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
    id: 'campus-yard',
    label: 'Sân trường nắng sớm',
    subtitle: 'Cổng chính & tháp đồng hồ',
    imageSrc: bgCampus,
    stageSceneId: 'outdoors',
    indoor: false,
    group: 'campus',
  },
  {
    id: 'classroom',
    label: 'Lớp học Ms. Như',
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
    id: 'hobbies',
    label: 'CLB Sáng tạo',
    subtitle: 'Hội họa, cờ vua & âm nhạc',
    imageSrc: SCENE_CATALOG.hobbies.backdropSrc,
    stageSceneId: 'hobbies',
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
    speakerName: 'Ms. Như',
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

const AMBIENT_MOTES = Array.from({ length: 18 }, (_, idx) => ({
  id: idx,
  left: `${(idx * 41 + 7) % 97}%`,
  top: `${(idx * 49 + 13) % 92}%`,
  size: idx % 3 === 0 ? 5 : 3.5,
  dur: 4.5 + (idx % 4) * 1.2,
  delay: (idx % 6) * 0.4,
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

export function HomeLandingPage({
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

  // Interactive mini-cloze teaser state
  const [puzzleIndex, setPuzzleIndex] = useState(0);
  const [solvedPuzzles, setSolvedPuzzles] = useState<Record<string, boolean>>({});
  const [wrongOption, setWrongOption] = useState<string | null>(null);
  const [comboCount, setComboCount] = useState(0);
  const [burstKey, setBurstKey] = useState(0);
  const [puzzleWrongFlag, setPuzzleWrongFlag] = useState(false);

  const heroRef = useRef<HTMLElement | null>(null);
  const linkInputRef = useRef<HTMLInputElement | null>(null);
  const speechTokenRef = useRef(0);
  const progressRafRef = useRef<number | null>(null);

  const stopSpeechPreview = useCallback(() => {
    speechTokenRef.current += 1;
    stopSpeaking();
    setIsSpeaking(false);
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
    async (text: string, syncStage: boolean) => {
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
        await speakEnglishPromise(cleanLine, { rate: 0.95, accent: 'en-GB' });
      } catch {
        // silent fallback
      } finally {
        if (speechTokenRef.current === token) {
          setIsSpeaking(false);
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

  const handleSelectSpot = (spot: CampusSpot, scrollToHero = false) => {
    setActiveSpotId(spot.id);
    setStageSceneId(spot.stageSceneId);
    setHeroBackdropSrc(spot.imageSrc);
    setSceneFlashKey((prev) => prev + 1);
    if (scrollToHero && heroRef.current) {
      heroRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleSpotlightActor = (sceneId: SceneId, targetLineIdx?: number, greetLine?: string) => {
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
      void speakText(greetLine, true);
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
      void speakText(activePuzzle.fullEn, false);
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
                initial={{ opacity: 0, scale: 1.09 }}
                animate={{ opacity: 0.52, scale: 1.02 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.85, ease: [0.16, 1, 0.3, 1] }}
                className="absolute inset-0 w-full h-full object-cover blur-[6px]"
              />
            </AnimatePresence>

            {/* Morning sunlight wash */}
            <motion.div
              animate={{ x: ['-10%', '10%', '-10%'] }}
              transition={{ duration: 20, repeat: Infinity, ease: 'easeInOut' }}
              className="absolute -inset-y-20 -inset-x-40 opacity-35 pointer-events-none"
              style={{
                background:
                  'linear-gradient(115deg, transparent 22%, rgba(255,220,120,0.22) 38%, rgba(46,196,182,0.12) 48%, transparent 64%)',
              }}
            />

            {/* Readable navy scrim */}
            <div
              className="absolute inset-0"
              style={{
                background:
                  'linear-gradient(108deg, rgba(7,18,34,0.94) 0%, rgba(11,26,48,0.82) 50%, rgba(9,22,40,0.68) 100%)',
              }}
            />

            {/* Soft floating sunlight motes */}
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
                  boxShadow: '0 0 10px rgba(255,224,130,0.7)',
                }}
                animate={{
                  y: [0, -16, 0],
                  opacity: [0.16, 0.72, 0.16],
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
              className="absolute inset-x-0 bottom-0 h-36"
              style={{
                background: 'linear-gradient(180deg, transparent 0%, #081524 100%)',
              }}
            />

            {sceneFlashKey > 0 && (
              <motion.div
                key={sceneFlashKey}
                initial={{ opacity: 0.25 }}
                animate={{ opacity: 0 }}
                transition={{ duration: 0.55 }}
                className="absolute inset-0 bg-[#FFE082] pointer-events-none"
              />
            )}
          </div>

          {/* Minimal Header */}
          <header className="relative z-20 max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
            <a
              href="/"
              onClick={(e) => {
                e.preventDefault();
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="text-lg sm:text-xl font-extrabold tracking-tight text-[#FFF9EC] whitespace-nowrap shrink-0"
            >
              Ms. Như <span className="text-[#FFC93C]">English School</span>
            </a>

            <div className="flex items-center gap-6 shrink-0">
              {recentLinks.length > 0 && (
                <a
                  href="#gan-day"
                  className="hidden sm:inline-block text-sm font-semibold text-slate-200 hover:text-[#FFC93C] transition-colors whitespace-nowrap shrink-0"
                >
                  Gần đây
                </a>
              )}
              <button
                type="button"
                onClick={focusLinkBox}
                className="px-4 py-2 text-xs sm:text-sm font-extrabold text-[#1A2B3C] bg-[#FFC93C] hover:bg-[#FFD76B] rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                Vào lớp học
              </button>
            </div>
          </header>

          {/* Hero Split: Sitcom Intro + School Pass Ticket | Live Classroom Stage */}
          <div className="relative z-10 max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 pt-7 pb-14 lg:pt-11 lg:pb-20">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-9 lg:gap-11 items-center">
              <motion.div
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
                className="lg:col-span-5"
              >
                <p className="text-xs sm:text-sm font-bold text-[#2EC4B6] tracking-wide mb-3">
                  Series hoạt hình học đường · Tập mới mỗi đường dẫn
                </p>

                <h1
                  className="font-extrabold tracking-tight text-[#FFF9EC] leading-[1.08]"
                  style={{ fontSize: 'clamp(2.25rem, 4.1vw, 3.55rem)', textWrap: 'balance' }}
                >
                  Lớp học sitcom của{' '}
                  <span className="relative inline-block isolate text-[#FFC93C]">
                    Ms. Như!
                    <motion.span
                      aria-hidden="true"
                      initial={{ scaleX: 0 }}
                      animate={{ scaleX: 1 }}
                      transition={{ duration: 0.65, delay: 0.25, ease: [0.16, 1, 0.3, 1] }}
                      className="origin-left absolute left-0 right-0 -bottom-0.5 h-[6px] bg-[#2EC4B6] rounded-full opacity-95 -z-10"
                    />
                  </span>
                </h1>

                <p className="mt-5 text-[15px] sm:text-base text-slate-100/90 leading-relaxed max-w-[46ch]">
                  Chào mừng đến ngôi trường ngập nắng nơi Ms. Như cùng Daniel, Grace, Finn, Emma, Leo, Maya và Oliver biến mỗi bài học tiếng Anh thành một tập phim sitcom hài hước!
                </p>

                {/* Perforated School Pass Ticket */}
                <form
                  onSubmit={handleSubmit}
                  noValidate
                  className="relative mt-7 bg-[#FFF9EC] text-[#36241B] border-[3px] border-[#36241B] rounded-2xl shadow-[7px_7px_0_#FFC93C] overflow-hidden"
                >
                  <div className="px-4 sm:px-5 py-2.5 bg-[#FFE38A] border-b-2 border-dashed border-[#36241B]/45 flex items-center justify-between gap-2">
                    <span className="font-mono text-[11px] font-extrabold tracking-wider text-[#36241B]">
                      THẺ HỌC SINH · SCHOOL PASS
                    </span>
                    <span className="font-mono text-[11px] font-bold text-[#6E5344]">
                      EPISODE LINK
                    </span>
                  </div>

                  <span
                    aria-hidden="true"
                    className="absolute top-[33px] -left-2.5 w-5 h-5 rounded-full bg-[#0A1A30] border-2 border-[#36241B]"
                  />
                  <span
                    aria-hidden="true"
                    className="absolute top-[33px] -right-2.5 w-5 h-5 rounded-full bg-[#0A1A30] border-2 border-[#36241B]"
                  />

                  <div className="p-4 sm:p-5">
                    <label
                      htmlFor="student-deck-link"
                      className="block text-sm font-extrabold text-[#36241B] mb-2"
                    >
                      Dán đường dẫn tập phim (bài học) của bạn
                    </label>

                    <div className="relative">
                      <Link2
                        aria-hidden="true"
                        className="w-4 h-4 text-[#7D6354] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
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
                        className="w-full h-12 pl-10 pr-20 bg-white border-[2.5px] border-[#36241B] rounded-xl text-sm font-semibold text-[#36241B] placeholder:text-[#9A8577] placeholder:font-normal focus:outline-none focus:ring-2 focus:ring-[#1769AA]/35"
                      />
                      <button
                        type="button"
                        onClick={() => void handlePasteFromClipboard()}
                        className="absolute right-2 top-1/2 -translate-y-1/2 inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-bold text-[#36241B] hover:bg-[#F3E8D2] rounded-lg transition-colors whitespace-nowrap"
                      >
                        <ClipboardPaste className="w-3.5 h-3.5" aria-hidden="true" />
                        Dán
                      </button>
                    </div>

                    {errorMsg && (
                      <p
                        role="alert"
                        className="mt-2 flex items-start gap-1.5 text-xs font-bold text-[#B92B47]"
                      >
                        <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" aria-hidden="true" />
                        <span>{errorMsg}</span>
                      </p>
                    )}

                    <button
                      type="submit"
                      className="mt-3 w-full h-12 inline-flex items-center justify-center gap-2 text-sm font-extrabold text-white bg-[#1769AA] hover:bg-[#1B7BC5] border-[2.5px] border-[#36241B] rounded-xl shadow-[3px_3px_0_#36241B] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none transition-[transform,box-shadow,background-color] whitespace-nowrap"
                    >
                      Mở cửa lớp &amp; vào tập phim
                      <ArrowRight className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>
                </form>

                <p className="mt-4 text-xs font-semibold text-slate-300">
                  Ms. Như &amp; 7 học sinh
                  <span aria-hidden="true" className="mx-2 text-white/30">·</span>
                  Sân trường, lớp học &amp; thư viện
                  <span aria-hidden="true" className="mx-2 text-white/30">·</span>
                  Tập phim mới mỗi link
                </p>
              </motion.div>

              {/* Live Animated School Sitcom TV Frame */}
              <motion.div
                initial={{ opacity: 0, scale: 0.96, y: 12 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                transition={{ duration: 0.55, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
                className="lg:col-span-7"
              >
                <div className="relative p-2 sm:p-2.5 rounded-[22px] bg-[#1D1510] border-[3px] border-[#36241B] shadow-[0_30px_80px_rgba(0,0,0,0.65),10px_10px_0_rgba(255,201,60,0.92)]">
                  {/* Top episode header strip */}
                  <div className="px-2.5 pb-2 flex items-center justify-between gap-2 text-[11px] font-bold text-[#FFF9EC]/85">
                    <span className="truncate">
                      Tập mở màn · <strong className="text-[#FFC93C]">Chào mừng đến lớp học Ms. Như</strong>
                    </span>
                    <span className="font-mono text-[#2EC4B6] tabular-nums shrink-0">
                      {activeLine?.speaker}
                    </span>
                  </div>

                  {/* Real Live 2D Stage starring Ms. Như & students */}
                  <div className="relative rounded-xl overflow-hidden border-2 border-[#36241B] bg-[#0B1526]">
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
                      deckTitle="Ms. Như English School"
                      onReplayLine={() => {
                        if (isSpeaking) {
                          stopSpeechPreview();
                        } else {
                          void speakText(activeLine?.en || '', true);
                        }
                      }}
                    />

                    {!isSpeaking && (
                      <motion.div
                        key={lineIndex}
                        initial={{ scaleX: 0 }}
                        animate={{ scaleX: 1 }}
                        transition={{ duration: LINE_DURATION_MS / 1000, ease: 'linear' }}
                        className="origin-left h-1 w-full bg-[#FFC93C]"
                      />
                    )}
                  </div>

                  {/* Bottom episode ticker bar */}
                  <div className="h-5 mt-2 px-2 flex items-center justify-between gap-3 text-[11px] font-semibold text-[#FFF9EC]/80">
                    <span className="truncate">
                      Bối cảnh: <strong className="text-[#FFC93C]">{activeStageMeta.label}</strong>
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
                      <span className="font-mono text-[#FFF9EC]/65 tabular-nums">
                        Cảnh {lineIndex + 1}/{SITCOM_PILOT_SCRIPT.length}
                      </span>
                    </div>
                  </div>
                </div>
              </motion.div>
            </div>
          </div>
        </section>

        <main className="flex-1 w-full">
          {/* Meet Ms. Như & The School Cast */}
          <section className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-16">
            <div className="max-w-2xl mb-9">
              <p className="text-xs sm:text-sm font-bold text-[#FFC93C] mb-1.5">
                Dàn nhân vật của trường
              </p>
              <h2
                className="font-extrabold tracking-tight text-[#FFF9EC] leading-[1.15]"
                style={{ fontSize: 'clamp(1.85rem, 3.4vw, 2.7rem)', textWrap: 'balance' }}
              >
                Gặp gỡ Ms. Như &amp; hội học sinh đáng yêu
              </h2>
            </div>

            {/* Featured Spotlight Card: Ms. Như */}
            <div className="bg-[#FFF9EC] text-[#36241B] border-[3px] border-[#36241B] rounded-3xl p-6 sm:p-8 shadow-[9px_9px_0_#2EC4B6] grid grid-cols-1 md:grid-cols-12 gap-7 items-center mb-10">
              <div className="md:col-span-4 lg:col-span-3 flex justify-center">
                <div className="relative w-44 h-44 sm:w-52 sm:h-52 rounded-3xl overflow-hidden border-[3.5px] border-[#36241B] bg-[#EEF6F4] shadow-[5px_5px_0_#0F766E]">
                  <img
                    src={msNhu.sprites.portraitUrl}
                    alt="Chân dung cô giáo Ms. Như"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </div>
              </div>

              <div className="md:col-span-8 lg:col-span-9">
                <p className="text-xs sm:text-sm font-extrabold text-[#0F766E]">
                  {msNhu.roleLabel}
                </p>
                <h3 className="mt-1 text-2xl sm:text-3xl font-extrabold tracking-tight text-[#36241B]">
                  {msNhu.name}
                </h3>
                <p className="mt-3 text-sm sm:text-base text-[#5C4436] leading-relaxed max-w-[60ch]">
                  {msNhu.look.personality.bio}
                </p>
                <p className="mt-3 text-xs sm:text-sm font-bold text-[#36241B]">
                  {msNhu.look.personality.traits.join(' · ')}
                </p>

                <div className="mt-5 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => void speakText(msNhu.look.personality.sampleLine, false)}
                    className="px-5 py-2.5 inline-flex items-center gap-2 text-sm font-extrabold text-white bg-[#0F766E] hover:bg-[#115E59] border-[2.5px] border-[#36241B] rounded-xl shadow-[3px_3px_0_#36241B] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none transition-[transform,box-shadow,background-color] whitespace-nowrap"
                  >
                    <Volume2 className="w-4 h-4" aria-hidden="true" />
                    Nghe Ms. Như chào
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      handleSpotlightActor('classroom', 0, SITCOM_PILOT_SCRIPT[0].en)
                    }
                    className="px-5 py-2.5 inline-flex items-center gap-2 text-sm font-extrabold text-[#36241B] bg-[#FFE38A] hover:bg-[#FFD76B] border-[2.5px] border-[#36241B] rounded-xl shadow-[3px_3px_0_#36241B] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none transition-[transform,box-shadow,background-color] whitespace-nowrap"
                  >
                    Đưa cô lên sân khấu
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </div>

            {/* Yearbook Grid of All 7 School Students */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-5">
              {SCHOOL_STUDENTS.map((student) => {
                const actor = FIXED_CAST_ACTORS[student.id];
                return (
                  <button
                    key={student.id}
                    type="button"
                    onClick={() =>
                      handleSpotlightActor(
                        student.favoriteScene,
                        student.id === 'oliver'
                          ? 1
                          : student.id === 'grace'
                            ? 2
                            : student.id === 'daniel'
                              ? 3
                              : 0
                      )
                    }
                    className="group text-left bg-[#0F223A] hover:bg-[#152E4E] border-2 border-white/12 hover:border-[#FFC93C] rounded-2xl p-3.5 sm:p-4 transition-[transform,border-color,background-color] duration-200 hover:-translate-y-1 flex flex-col"
                  >
                    <div
                      className="relative aspect-square w-full rounded-xl overflow-hidden bg-[#FFF9EC] border-2 border-[#36241B]"
                    >
                      {actor.sprites.portraitUrl ? (
                        <img
                          src={actor.sprites.portraitUrl}
                          alt={`Học sinh ${actor.name}`}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                        />
                      ) : null}
                    </div>
                    <p
                      className="mt-3 text-[11px] font-bold"
                      style={{ color: student.accent === '#4F46E5' ? '#A5B4FC' : '#FFC93C' }}
                    >
                      {student.nickname}
                    </p>
                    <h3 className="text-base font-extrabold text-[#FFF9EC] leading-snug">
                      {actor.name}
                    </h3>
                    <p className="mt-1 text-xs text-slate-300 leading-relaxed">
                      {student.quote}
                    </p>
                  </button>
                );
              })}
            </div>
          </section>

          {/* School Campus Map / Film Reel */}
          <section className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-12 border-t border-white/10">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-5">
              <div>
                <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-[#FFF9EC]">
                  Bối cảnh trường học &amp; các chuyến dã ngoại
                </h2>
                <p className="mt-0.5 text-xs sm:text-sm text-slate-300">
                  Chạm vào bất kỳ góc trường nào để chiếu thẳng lên sân khấu phía trên.
                </p>
              </div>

              <div className="inline-flex items-center gap-1 p-1 bg-white/8 rounded-lg self-start sm:self-auto">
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
                    className={`px-3 py-1.5 text-xs font-bold rounded-md transition-colors whitespace-nowrap ${
                      spotFilter === tab.id
                        ? 'bg-[#FFC93C] text-[#1A2B3C]'
                        : 'text-slate-200 hover:text-[#FFF9EC]'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="bg-[#120D0A] border-2 border-[#36241B] rounded-2xl p-3 shadow-[0_14px_34px_rgba(0,0,0,0.4)]">
              <div
                aria-hidden="true"
                className="flex justify-between gap-3 mb-2.5 px-1 overflow-hidden opacity-45"
              >
                {Array.from({ length: 24 }, (_, idx) => (
                  <span key={idx} className="w-5 h-2 rounded-[2px] bg-[#FFF9EC]/40 shrink-0" />
                ))}
              </div>

              <div className="flex gap-3.5 overflow-x-auto pb-1 snap-x snap-mandatory">
                {filteredSpots.map((spot) => {
                  const isActive = spot.id === activeSpotId;
                  return (
                    <button
                      key={spot.id}
                      type="button"
                      onClick={() => handleSelectSpot(spot, true)}
                      className={`group shrink-0 snap-start w-[225px] sm:w-[250px] text-left rounded-xl overflow-hidden transition-[transform,border-color,box-shadow] duration-200 ${
                        isActive
                          ? 'border-[2.5px] border-[#FFC93C] -translate-y-1 bg-[#1A2C47]'
                          : 'border border-white/15 bg-[#0D1E36] hover:border-[#2EC4B6] hover:-translate-y-1'
                      }`}
                    >
                      <div className="relative aspect-[16/9] w-full overflow-hidden bg-[#091525]">
                        <img
                          src={spot.imageSrc}
                          alt={spot.label}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                        />
                        <SceneTimeOfDayLayer
                          timeOfDay="day"
                          scene={spot.stageSceneId}
                          indoor={spot.indoor}
                        />
                        <div
                          aria-hidden="true"
                          className="absolute inset-0 bg-gradient-to-t from-[#07111F]/85 via-transparent to-transparent"
                        />
                        <div className="absolute bottom-2 left-2.5 right-2.5">
                          <p className="text-xs font-extrabold text-[#FFF9EC] truncate">
                            {spot.label}
                          </p>
                          <p className="text-[11px] text-slate-200/90 truncate">
                            {spot.subtitle}
                          </p>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>

              <div
                aria-hidden="true"
                className="flex justify-between gap-3 mt-2.5 px-1 overflow-hidden opacity-45"
              >
                {Array.from({ length: 24 }, (_, idx) => (
                  <span key={idx} className="w-5 h-2 rounded-[2px] bg-[#FFF9EC]/40 shrink-0" />
                ))}
              </div>
            </div>
          </section>

          {/* Recent Episodes — only shown when the student has actually opened links */}
          {recentLinks.length > 0 && (
            <section
              id="gan-day"
              className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-10 border-t border-white/10"
            >
              <div className="flex items-end justify-between gap-4 mb-5">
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
              </div>

              <div className="bg-[#0E2038]/90 border border-white/12 rounded-2xl divide-y divide-white/10 overflow-hidden">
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
                        className="p-2 text-slate-300 hover:text-[#FF8FA3] hover:bg-white/10 rounded-lg transition-colors"
                      >
                        <Trash2 className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Interactive Mini-Sitcom Quiz Teaser with Ms. Như */}
          <section className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-16 border-t border-white/10">
            <div className="relative rounded-3xl overflow-hidden border-[3px] border-[#36241B] shadow-[0_24px_54px_rgba(0,0,0,0.48),8px_8px_0_#2EC4B6]">
              <div aria-hidden="true" className="absolute inset-0">
                <AnimatePresence mode="wait">
                  <motion.img
                    key={puzzleScene.id}
                    src={puzzleScene.backdropSrc}
                    alt=""
                    referrerPolicy="no-referrer"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 0.4 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.45 }}
                    className="w-full h-full object-cover blur-[4px] scale-105"
                  />
                </AnimatePresence>
                <div
                  className="absolute inset-0"
                  style={{
                    background:
                      'linear-gradient(125deg, rgba(10,24,46,0.92) 0%, rgba(16,38,68,0.86) 55%, rgba(13,34,58,0.90) 100%)',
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
                    {Array.from({ length: 14 }, (_, i) => {
                      const angle = (i / 14) * Math.PI * 2;
                      const dist = 70 + (i % 3) * 45;
                      return (
                        <motion.span
                          key={i}
                          initial={{ x: '50%', y: '55%', opacity: 1, scale: 1 }}
                          animate={{
                            x: `calc(50% + ${Math.cos(angle) * dist}px)`,
                            y: `calc(55% + ${Math.sin(angle) * dist}px)`,
                            opacity: 0,
                            scale: 0.3,
                            rotate: i * 45,
                          }}
                          transition={{ duration: 0.85, ease: 'easeOut' }}
                          className="absolute w-3 h-3 rounded-sm"
                          style={{
                            background: ['#FFC93C', '#2EC4B6', '#FF8FA3', '#FFF9EC'][i % 4],
                          }}
                        />
                      );
                    })}
                  </div>
                )}
              </AnimatePresence>

              <div className="relative z-10 p-6 sm:p-10 lg:p-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                <div className="lg:col-span-5">
                  <p className="text-xs sm:text-sm font-bold text-[#FFC93C] mb-2">
                    Giờ ra chơi · Thử tài nhanh
                  </p>
                  <h2
                    className="font-extrabold tracking-tight text-[#FFF9EC] leading-[1.15]"
                    style={{ fontSize: 'clamp(1.65rem, 3vw, 2.35rem)', textWrap: 'balance' }}
                  >
                    Đoán từ bí ẩn cùng Ms. Như &amp; các bạn
                  </h2>
                  <p className="mt-3 text-sm sm:text-[15px] text-slate-200 leading-relaxed max-w-[44ch]">
                    Nghe câu thoại ngắn trong lớp học rồi chạm vào từ đúng để mở khóa chuỗi Combo.
                  </p>

                  <div className="mt-5 flex flex-wrap items-center gap-4 text-sm font-extrabold">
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
                </div>

                <div className="lg:col-span-7">
                  <div className="bg-[#FFF9EC] text-[#36241B] border-[3px] border-[#36241B] rounded-2xl p-5 sm:p-7 shadow-[6px_6px_0_#FFC93C]">
                    <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                      <div className="flex items-center gap-1.5">
                        {MINI_PUZZLES.map((p, idx) => (
                          <button
                            key={p.id}
                            type="button"
                            onClick={() => {
                              setPuzzleIndex(idx);
                              setWrongOption(null);
                              setPuzzleWrongFlag(false);
                            }}
                            className={`px-3 py-1 rounded-lg text-xs font-extrabold transition-colors tabular-nums ${
                              idx === puzzleIndex
                                ? 'bg-[#1769AA] text-white'
                                : solvedPuzzles[p.id]
                                  ? 'bg-[#DFF6F3] text-[#0B7A6F]'
                                  : 'bg-[#F0E5CF] text-[#6E5344] hover:bg-[#E7D8BA]'
                            }`}
                          >
                            Câu {idx + 1}
                          </button>
                        ))}
                      </div>

                      <button
                        type="button"
                        onClick={() => void speakText(activePuzzle.fullEn, false)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-extrabold bg-[#FFE38A] hover:bg-[#FFD452] text-[#36241B] border-2 border-[#36241B] transition-colors whitespace-nowrap"
                      >
                        <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
                        Nghe {activePuzzle.speakerName}
                      </button>
                    </div>

                    <div className="text-lg sm:text-2xl font-extrabold leading-relaxed text-[#36241B]">
                      <span>{activePuzzle.before} </span>
                      {isPuzzleSolved ? (
                        <motion.span
                          initial={{ scale: 0.75, opacity: 0 }}
                          animate={{ scale: 1, opacity: 1 }}
                          className="inline-flex items-center gap-1 px-3 py-0.5 mx-0.5 rounded-lg bg-[#DFF6F3] border-2 border-[#0B7A6F] text-[#0B7A6F]"
                        >
                          <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                          {activePuzzle.answer}
                        </motion.span>
                      ) : (
                        <span className="inline-flex items-center justify-center min-w-[96px] px-3 py-0.5 mx-0.5 rounded-lg bg-[#FFF3CC] border-2 border-dashed border-[#36241B] text-[#8A6A00]">
                          ? ? ?
                        </span>
                      )}
                      <span> {activePuzzle.after}</span>
                    </div>

                    <p className="mt-2.5 text-xs sm:text-sm font-semibold text-[#6E5344]">
                      Gợi ý: {activePuzzle.viHint}
                    </p>

                    <div className="mt-5 flex flex-wrap items-center gap-2.5">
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
                            className={`px-5 py-2.5 rounded-xl text-sm font-extrabold border-[2.5px] transition-[transform,box-shadow,background-color] whitespace-nowrap ${
                              isCorrect
                                ? 'bg-[#2EC4B6] border-[#36241B] text-[#0B2027]'
                                : isWrong
                                  ? 'bg-[#FFE3EE] border-[#C22568] text-[#C22568]'
                                  : 'bg-white border-[#36241B] text-[#36241B] shadow-[3px_3px_0_#36241B] hover:bg-[#FFF3CC] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none disabled:opacity-50'
                            }`}
                          >
                            {opt}
                          </motion.button>
                        );
                      })}

                      {isPuzzleSolved && puzzleIndex < MINI_PUZZLES.length - 1 && (
                        <button
                          type="button"
                          onClick={() => {
                            setPuzzleIndex((prev) => prev + 1);
                            setWrongOption(null);
                            setPuzzleWrongFlag(false);
                          }}
                          className="ml-auto inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-sm font-extrabold bg-[#1769AA] hover:bg-[#1B7BC5] text-white border-[2.5px] border-[#36241B] shadow-[3px_3px_0_#36241B] transition-colors whitespace-nowrap"
                        >
                          Câu tiếp theo
                          <ArrowRight className="w-4 h-4" aria-hidden="true" />
                        </button>
                      )}

                      {totalSolved === MINI_PUZZLES.length && (
                        <span className="ml-auto inline-flex items-center gap-1.5 text-sm font-extrabold text-[#0B7A6F]">
                          <Sparkles className="w-4 h-4" aria-hidden="true" />
                          Xuất sắc! Cả lớp vỗ tay nào!
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* School Sitcom Finale Ticket Banner */}
          <section className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 pb-16 sm:pb-20">
            <div className="relative bg-[#FFF9EC] text-[#36241B] border-[3px] border-[#36241B] rounded-3xl overflow-hidden shadow-[10px_10px_0_#FFC93C]">
              <div className="h-3 bg-[#FFE38A] border-b-2 border-dashed border-[#36241B]/35" />
              <div className="p-7 sm:p-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div className="max-w-xl">
                  <h2
                    className="font-extrabold tracking-tight leading-[1.16] text-[#36241B]"
                    style={{ fontSize: 'clamp(1.55rem, 2.9vw, 2.2rem)', textWrap: 'balance' }}
                  >
                    Chuông vào lớp reo rồi!
                  </h2>
                  <p className="mt-2 text-sm sm:text-base text-[#5C4436] leading-relaxed">
                    Dán đường dẫn bài học vào Thẻ học sinh phía trên để bắt đầu tập phim mới cùng Ms. Như và cả lớp nhé!
                  </p>
                </div>
                <button
                  type="button"
                  onClick={focusLinkBox}
                  className="h-13 px-7 inline-flex items-center justify-center gap-2 text-sm sm:text-base font-extrabold text-white bg-[#1769AA] hover:bg-[#1B7BC5] border-[2.5px] border-[#36241B] rounded-xl shadow-[4px_4px_0_#36241B] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none transition-[transform,box-shadow,background-color] whitespace-nowrap shrink-0 self-start md:self-auto"
                >
                  Dán link &amp; vào lớp
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          </section>
        </main>

        <footer className="border-t border-white/10 bg-[#050C17]">
          <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs sm:text-sm text-slate-300">
            <p className="font-extrabold text-[#FFF9EC]">
              Ms. Như <span className="text-[#FFC93C]">English School</span>
            </p>
            <p>Sitcom hoạt hình luyện nghe &amp; từ vựng tiếng Anh</p>
          </div>
        </footer>
      </div>
    </MotionConfig>
  );
}
