import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  BarChart3,
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  CloudUpload,
  Copy,
  Download,
  ExternalLink,
  FileText,
  Headphones,
  ImagePlus,
  Loader2,
  Lock,
  LogOut,
  Pencil,
  Play,
  Plus,
  RefreshCw,
  Search,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  Trophy,
  Unlock,
  Upload,
  Users,
  Volume2,
} from 'lucide-react';
import { type AccentCode, type DeckType, VocabDeck, VocabItem } from '../data/flyersDecks';
import { playItemSegment, stopDictationAudio } from '../utils/audioPlayer';
import { buildDeckUrl, isAiStudioDevHost, toShareUrl } from '../utils/deckCodec';
import { AdminPresetModal } from './AdminPresetModal';
import { WorksheetExportModal } from './WorksheetExportModal';
import { VocabWorksheetModal } from './VocabWorksheetModal';
import {
  estimateProportionalTimestamps,
  formatSecLabel,
  parsePassagePair,
  parseSrtOrVtt,
  prepareCompactAudioForAI,
  readAudioDuration,
  refineTimestampsWithSilenceDetection,
} from '../utils/passageParser';
import { formatPos } from '../utils/speech';
import {
  Classroom,
  DeckProgressRecord,
  deleteClassFromFirestore,
  deleteDeckProgressFromFirestore,
  deleteStudentFromFirestore,
  listClassesFromFirestore,
  listDeckProgressFromFirestore,
  listStudentsFromFirestore,
  MAX_CLASS_DESC_LEN,
  MAX_CLASS_NAME_LEN,
  MAX_DECK_GRADE_LEN,
  MAX_DECK_ITEMS,
  MAX_DECK_SUBTITLE_LEN,
  MAX_DECK_TITLE_LEN,
  MAX_STUDENT_DISPLAY_NAME_LEN,
  MAX_STUDENT_USERNAME_LEN,
  normalizeUsername,
  removeLeaderboardRecord,
  saveClassToFirestore,
  saveDeckToFirestore,
  saveDictationAudio,
  saveStudentToFirestore,
  STUDENT_USERNAME_PATTERN,
  StudentMember,
  syncClassLeaderboardsFromProgress,
  TrackedMode,
} from '../services/deckStore';

interface AdminPageProps {
  builtInDecks: VocabDeck[];
  customDecks: VocabDeck[];
  firebaseUser: User;
  onGoogleSignOut: () => Promise<void>;
  onSaveCustomDeck: (deck: VocabDeck, isEdit: boolean) => void;
  onDeleteCustomDeck: (deckId: string) => void;
  onHideBuiltInDeck: (deckId: string) => void;
  onOpenDeckLink: (deck: VocabDeck, presetUrl?: string) => void;
}

type AdminTab = 'list' | 'editor' | 'classes' | 'tracking';
type DictationInputMethod = 'passage' | 'audio' | 'subtitle';

const SAMPLE_PAIRS = `Phòng khách | living room | n | /ˈlɪvɪŋ ruːm/ | My family watches TV in the living room. | Gia đình tôi xem TV trong phòng khách.
Ban công | balcony
Tủ lạnh | fridge`;

const SAMPLE_PASSAGE_EN = `Tom: Good morning, Lucy! Did you [finish] your homework yesterday?
Lucy: Yes, I wrote a short [story] about our school trip.
Tom: That sounds awesome! Let's read it during the [break].`;

const SAMPLE_PASSAGE_VI = `Tom: Chào buổi sáng Lucy! Hôm qua bạn đã làm xong bài tập về nhà chưa?
Lucy: Rồi, mình đã viết một câu chuyện ngắn về chuyến đi của trường mình.
Tom: Nghe tuyệt quá! Giờ ra chơi cùng đọc nhé.`;

const MODE_ORDER: TrackedMode[] = [
  'typing',
  'dictation',
  'cloze',
  'scramble',
  'choice',
  'flashcards',
  'wordbank',
  'video',
  'game',
];

const MODE_LABELS: Record<TrackedMode, string> = {
  typing: 'Gõ từ',
  dictation: 'Nghe chính tả',
  cloze: 'Nghe điền từ',
  scramble: 'Nghe ghép câu',
  choice: 'Trắc nghiệm',
  flashcards: 'Thẻ ghi nhớ',
  wordbank: 'Danh sách từ',
  video: 'Video',
  game: 'Game',
};

const MODE_BADGE_CLASSES: Record<TrackedMode, string> = {
  typing: 'border-[#0878d1] bg-[#e4f5ff] text-[#07539b]',
  dictation: 'border-[#ed2455] bg-[#fff0f4] text-[#a51439]',
  cloze: 'border-[#0284c7] bg-[#e0f2fe] text-[#0369a1]',
  scramble: 'border-[#16a34a] bg-[#dcfce7] text-[#15803d]',
  choice: 'border-[#e8a400] bg-[#fff8dc] text-[#805400]',
  flashcards: 'border-[#25bd42] bg-[#edfff0] text-[#087526]',
  wordbank: 'border-[#9635ed] bg-[#f6edff] text-[#53149a]',
  video: 'border-[#0891b2] bg-[#ecfeff] text-[#155e75]',
  game: 'border-[#ea580c] bg-[#fff7ed] text-[#9a3412]',
};

function parseDeckLines(raw: string, deckId: string): VocabItem[] {
  return raw
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .reduce<VocabItem[]>((acc, line, index) => {
      const parts = line.split('|').map((p) => p.trim());
      if (parts.length < 2 || !parts[0] || !parts[1]) {
        return acc;
      }
      acc.push({
        id: `${deckId}-${index + 1}`,
        vi: parts[0],
        en: parts[1],
        pos: parts[2] || undefined,
        ipa: parts[3] || undefined,
        example: parts[4] || undefined,
        exampleVi: parts[5] || undefined,
      });
      return acc;
    }, []);
}

function serializeDeckLines(items: VocabItem[]): string {
  return items
    .map((item) => {
      const cols = [item.vi, item.en];
      if (item.pos || item.ipa || item.example || item.exampleVi) {
        cols.push(item.pos || '');
      }
      if (item.ipa || item.example || item.exampleVi) {
        cols.push(item.ipa || '');
      }
      if (item.example || item.exampleVi) {
        cols.push(item.example || '');
      }
      if (item.exampleVi) {
        cols.push(item.exampleVi);
      }
      return cols.join(' | ');
    })
    .join('\n');
}

function formatDate(iso?: string): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function parseBulkStudents(raw: string): Array<{ username: string; displayName: string }> {
  return raw
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .reduce<Array<{ username: string; displayName: string }>>((acc, line) => {
      const parts = line.split('|').map((p) => p.trim());
      const username = normalizeUsername(parts[0] || '');
      if (!username || !STUDENT_USERNAME_PATTERN.test(username) || username.length > MAX_STUDENT_USERNAME_LEN) {
        return acc;
      }
      const displayName = (parts[1] || '').slice(0, MAX_STUDENT_DISPLAY_NAME_LEN);
      if (!acc.some((item) => item.username === username)) {
        acc.push({ username, displayName });
      }
      return acc;
    }, []);
}

export function AdminPage({
  builtInDecks,
  customDecks,
  firebaseUser,
  onGoogleSignOut,
  onSaveCustomDeck,
  onDeleteCustomDeck,
  onHideBuiltInDeck,
  onOpenDeckLink,
}: AdminPageProps) {
  const [activeTab, setActiveTab] = useState<AdminTab>('list');
  const [editingDeckId, setEditingDeckId] = useState<string | null>(null);
  const [editorDeckType, setEditorDeckType] = useState<DeckType>('vocab');
  const [dictationInputMethod, setDictationInputMethod] = useState<DictationInputMethod>('passage');
  const [dictationAccent, setDictationAccent] = useState<AccentCode>('en-GB');
  const [passageEnInput, setPassageEnInput] = useState(SAMPLE_PASSAGE_EN);
  const [passageViInput, setPassageViInput] = useState(SAMPLE_PASSAGE_VI);
  const [subtitleInput, setSubtitleInput] = useState('');
  const [audioUrlInput, setAudioUrlInput] = useState('');
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [audioPreviewUrl, setAudioPreviewUrl] = useState<string | null>(null);
  const [audioDurationSec, setAudioDurationSec] = useState<number | undefined>(undefined);
  const [audioTranscriptInput, setAudioTranscriptInput] = useState('');
  const [audioTranscriptViInput, setAudioTranscriptViInput] = useState('');
  const [dictationItems, setDictationItems] = useState<VocabItem[]>([]);
  const [readAloudItems, setReadAloudItems] = useState<VocabItem[]>([]);
  const [boardImagePreviewUrl, setBoardImagePreviewUrl] = useState<string | null>(null);
  const [analyzingBoard, setAnalyzingBoard] = useState(false);
  const [boardAnalyzeMsg, setBoardAnalyzeMsg] = useState('');
  const [analyzingAudio, setAnalyzingAudio] = useState(false);
  const [audioAnalyzeMsg, setAudioAnalyzeMsg] = useState('');
  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [rawLines, setRawLines] = useState(SAMPLE_PAIRS);
  const [formError, setFormError] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [lastSavedDeck, setLastSavedDeck] = useState<VocabDeck | null>(null);
  const [savedDeckUrl, setSavedDeckUrl] = useState('');
  const [deckUrls, setDeckUrls] = useState<Record<string, string>>({});
  const [deckPublishStates, setDeckPublishStates] = useState<Record<string, 'publishing' | 'published' | 'error'>>({});
  const [presetTargetDeck, setPresetTargetDeck] = useState<VocabDeck | null>(null);
  const [presetBaseUrl, setPresetBaseUrl] = useState('');
  const [worksheetTargetDeck, setWorksheetTargetDeck] = useState<VocabDeck | null>(null);
  const [vocabWorksheetTargetDeck, setVocabWorksheetTargetDeck] = useState<VocabDeck | null>(null);
  const [grade, setGrade] = useState('');
  const [gradeFilter, setGradeFilter] = useState('');
  const [page, setPage] = useState(1);

  // Classes, Students & Progress Tracking state
  const [classes, setClasses] = useState<Classroom[]>([]);
  const [students, setStudents] = useState<StudentMember[]>([]);
  const [progressRecords, setProgressRecords] = useState<DeckProgressRecord[]>([]);
  const [loadingClasses, setLoadingClasses] = useState(false);
  const [loadingProgress, setLoadingProgress] = useState(false);
  const [adminStatusMsg, setAdminStatusMsg] = useState('');
  const [adminErrorMsg, setAdminErrorMsg] = useState('');

  // Class form state
  const [editingClassId, setEditingClassId] = useState<string | null>(null);
  const [classNameInput, setClassNameInput] = useState('');
  const [classDescInput, setClassDescInput] = useState('');
  const [classFormError, setClassFormError] = useState('');
  const [savingClass, setSavingClass] = useState(false);
  const [selectedClassId, setSelectedClassId] = useState<string>('');

  // Student form state
  const [studentInputMode, setStudentInputMode] = useState<'single' | 'bulk'>('single');
  const [editingStudentUsername, setEditingStudentUsername] = useState<string | null>(null);
  const [studentUsernameInput, setStudentUsernameInput] = useState('');
  const [studentDisplayInput, setStudentDisplayInput] = useState('');
  const [studentClassIdInput, setStudentClassIdInput] = useState('');
  const [studentBulkInput, setStudentBulkInput] = useState('');
  const [studentSearch, setStudentSearch] = useState('');
  const [studentFormError, setStudentFormError] = useState('');
  const [savingStudent, setSavingStudent] = useState(false);

  // Tracking filters
  const [trackingClassFilter, setTrackingClassFilter] = useState('');
  const [trackingDeckFilter, setTrackingDeckFilter] = useState('');
  const [trackingModeFilter, setTrackingModeFilter] = useState<'' | TrackedMode>('');
  const [trackingSearch, setTrackingSearch] = useState('');
  const [trackingStatusFilter, setTrackingStatusFilter] = useState<'all' | 'completed' | 'in_progress'>('all');
  const [trackingViewMode, setTrackingViewMode] = useState<'matrix' | 'detail'>('matrix');
  const [syncingLeaderboard, setSyncingLeaderboard] = useState(false);
  const leaderboardAutoSyncedRef = useRef(false);

  const refreshClassroomData = useCallback(async () => {
    if (!firebaseUser.emailVerified) return;
    setLoadingClasses(true);
    setAdminErrorMsg('');
    try {
      const [clsList, stuList] = await Promise.all([
        listClassesFromFirestore(firebaseUser),
        listStudentsFromFirestore(firebaseUser),
      ]);
      clsList.sort((a, b) => a.name.localeCompare(b.name, 'vi'));
      stuList.sort((a, b) => a.username.localeCompare(b.username));
      setClasses(clsList);
      setStudents(stuList);
      setSelectedClassId((prev) => {
        if (prev && clsList.some((c) => c.id === prev)) return prev;
        return clsList[0]?.id || '';
      });
      setStudentClassIdInput((prev) => {
        if (prev && clsList.some((c) => c.id === prev)) return prev;
        return clsList[0]?.id || '';
      });
    } catch {
      setAdminErrorMsg('Không thể tải danh sách lớp và học sinh từ Firebase.');
    } finally {
      setLoadingClasses(false);
    }
  }, [firebaseUser]);

  const refreshProgressData = useCallback(async () => {
    if (!firebaseUser.emailVerified) return;
    setLoadingProgress(true);
    setAdminErrorMsg('');
    try {
      const list = await listDeckProgressFromFirestore(firebaseUser);
      list.sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''));
      setProgressRecords(list);
    } catch {
      setAdminErrorMsg('Không thể tải dữ liệu theo dõi làm bài từ Firebase.');
    } finally {
      setLoadingProgress(false);
    }
  }, [firebaseUser]);

  useEffect(() => {
    void refreshClassroomData();
    void refreshProgressData();
  }, [refreshClassroomData, refreshProgressData]);

  useEffect(() => {
    if (
      leaderboardAutoSyncedRef.current ||
      loadingClasses ||
      loadingProgress ||
      !firebaseUser.emailVerified ||
      students.length === 0
    ) {
      return;
    }
    leaderboardAutoSyncedRef.current = true;
    void syncClassLeaderboardsFromProgress(firebaseUser, students, progressRecords).catch(() => {});
  }, [firebaseUser, loadingClasses, loadingProgress, students, progressRecords]);

  // Mới nhất lên đầu; bộ chưa có createdAt (có sẵn) xuống cuối
  const allDecks = useMemo(
    () =>
      [...customDecks, ...builtInDecks].sort((a, b) => {
        if (!a.createdAt && !b.createdAt) return 0;
        if (!a.createdAt) return 1;
        if (!b.createdAt) return -1;
        return b.createdAt.localeCompare(a.createdAt);
      }),
    [customDecks, builtInDecks]
  );

  const distinctGrades = useMemo(
    () => Array.from(new Set(allDecks.map((d) => d.grade).filter((g): g is string => Boolean(g)))).sort(),
    [allDecks]
  );
  const classNameSuggestions = useMemo(
    () => Array.from(new Set([...classes.map((c) => c.name), ...distinctGrades])).sort((a, b) => a.localeCompare(b, 'vi')),
    [classes, distinctGrades]
  );

  const filteredDecks = useMemo(
    () => (gradeFilter ? allDecks.filter((d) => d.grade === gradeFilter) : allDecks),
    [allDecks, gradeFilter]
  );

  const totalWords = useMemo(() => allDecks.reduce((n, d) => n + d.items.length, 0), [allDecks]);
  const publishedCount = useMemo(() => allDecks.filter((d) => d.createdAt).length, [allDecks]);

  const deckAttemptCounts = useMemo(() => {
    const sets: Record<string, Set<string>> = {};
    for (const r of progressRecords) {
      if (!sets[r.deckId]) sets[r.deckId] = new Set();
      sets[r.deckId].add(r.username);
    }
    const map: Record<string, number> = {};
    for (const [deckId, set] of Object.entries(sets)) {
      map[deckId] = set.size;
    }
    return map;
  }, [progressRecords]);

  const studentAttemptCounts = useMemo(() => {
    const sets: Record<string, Set<string>> = {};
    for (const r of progressRecords) {
      if (!sets[r.username]) sets[r.username] = new Set();
      sets[r.username].add(r.deckId);
    }
    const map: Record<string, number> = {};
    for (const [username, set] of Object.entries(sets)) {
      map[username] = set.size;
    }
    return map;
  }, [progressRecords]);

  const PAGE_SIZE = 9;
  const totalPages = Math.max(1, Math.ceil(filteredDecks.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pagedDecks = useMemo(
    () => filteredDecks.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE),
    [filteredDecks, safePage]
  );

  useEffect(() => {
    if (!lastSavedDeck) {
      setSavedDeckUrl('');
      return;
    }
    let cancelled = false;
    void buildDeckUrl(lastSavedDeck, true).then((url) => {
      if (!cancelled) setSavedDeckUrl(url);
    });
    return () => {
      cancelled = true;
    };
  }, [lastSavedDeck]);

  useEffect(() => {
    let cancelled = false;
    void Promise.all(
      allDecks.map(async (deck) => [deck.id, await buildDeckUrl(deck, true)] as const)
    ).then((pairs) => {
      if (!cancelled) setDeckUrls(Object.fromEntries(pairs));
    });
    return () => {
      cancelled = true;
    };
  }, [allDecks]);

  const previewItems = useMemo(
    () => parseDeckLines(rawLines, editingDeckId || 'preview'),
    [rawLines, editingDeckId]
  );

  const bulkParsedStudents = useMemo(
    () => parseBulkStudents(studentBulkInput),
    [studentBulkInput]
  );

  const selectedClass = useMemo(
    () => classes.find((c) => c.id === selectedClassId) || null,
    [classes, selectedClassId]
  );

  const visibleStudents = useMemo(() => {
    const q = studentSearch.trim().toLowerCase();
    return students.filter((s) => {
      if (selectedClassId && s.classId !== selectedClassId) return false;
      if (!q) return true;
      return (
        s.username.includes(q) ||
        s.displayName.toLowerCase().includes(q) ||
        s.className.toLowerCase().includes(q)
      );
    });
  }, [students, selectedClassId, studentSearch]);

  const trackingClassOptions = useMemo(() => {
    const map = new Map<string, string>();
    for (const c of classes) map.set(c.id, c.name);
    for (const r of progressRecords) {
      if (r.classId && !map.has(r.classId)) {
        map.set(r.classId, r.className || r.classId);
      }
    }
    return Array.from(map.entries())
      .map(([id, name]) => ({ id, name }))
      .sort((a, b) => a.name.localeCompare(b.name, 'vi'));
  }, [classes, progressRecords]);

  const trackingDeckOptions = useMemo(() => {
    const map = new Map<string, string>();
    for (const d of allDecks) map.set(d.id, d.title);
    for (const r of progressRecords) {
      if (r.deckId && !map.has(r.deckId)) {
        map.set(r.deckId, r.deckTitle || r.deckId);
      }
    }
    return Array.from(map.entries()).map(([id, titleLabel]) => ({ id, title: titleLabel }));
  }, [allDecks, progressRecords]);

  const filteredProgress = useMemo(() => {
    const q = trackingSearch.trim().toLowerCase();
    return progressRecords.filter((r) => {
      if (trackingClassFilter && r.classId !== trackingClassFilter) return false;
      if (trackingDeckFilter && r.deckId !== trackingDeckFilter) return false;
      if (trackingModeFilter && r.lastMode !== trackingModeFilter) return false;
      if (trackingStatusFilter === 'completed' && !r.completed) return false;
      if (trackingStatusFilter === 'in_progress' && r.completed) return false;
      if (!q) return true;
      return (
        r.username.includes(q) ||
        r.displayName.toLowerCase().includes(q) ||
        r.deckTitle.toLowerCase().includes(q) ||
        r.className.toLowerCase().includes(q)
      );
    });
  }, [progressRecords, trackingClassFilter, trackingDeckFilter, trackingModeFilter, trackingStatusFilter, trackingSearch]);

  const modeCounts = useMemo(() => {
    const counts: Record<TrackedMode, number> = {
      typing: 0,
      dictation: 0,
      cloze: 0,
      scramble: 0,
      choice: 0,
      flashcards: 0,
      wordbank: 0,
      video: 0,
      game: 0,
    };
    for (const r of progressRecords) {
      if (trackingClassFilter && r.classId !== trackingClassFilter) continue;
      if (trackingDeckFilter && r.deckId !== trackingDeckFilter) continue;
      counts[r.lastMode] = (counts[r.lastMode] || 0) + 1;
    }
    return counts;
  }, [progressRecords, trackingClassFilter, trackingDeckFilter]);

  const trackingSummary = useMemo(() => {
    const total = filteredProgress.length;
    const completed = filteredProgress.filter((r) => r.completed).length;
    let totalCorrect = 0;
    let totalAnswered = 0;
    for (const r of filteredProgress) {
      totalCorrect += r.correctCount;
      totalAnswered += r.correctCount + r.wrongCount;
    }
    const avgAccuracy = totalAnswered > 0 ? Math.round((totalCorrect / totalAnswered) * 100) : 0;
    return { total, completed, avgAccuracy };
  }, [filteredProgress]);

  const groupedProgressMatrix = useMemo(() => {
    const groups = new Map<
      string,
      {
        key: string;
        username: string;
        displayName: string;
        classId: string;
        className: string;
        deckId: string;
        deckTitle: string;
        updatedAt: string;
        modes: Partial<Record<TrackedMode, DeckProgressRecord>>;
      }
    >();

    for (const r of filteredProgress) {
      const key = `${r.username}__${r.deckId}`;
      let g = groups.get(key);
      if (!g) {
        g = {
          key,
          username: r.username,
          displayName: r.displayName,
          classId: r.classId,
          className: r.className,
          deckId: r.deckId,
          deckTitle: r.deckTitle,
          updatedAt: r.updatedAt || '',
          modes: {},
        };
        groups.set(key, g);
      }
      if ((r.updatedAt || '') > g.updatedAt) {
        g.updatedAt = r.updatedAt || '';
      }
      const existing = g.modes[r.lastMode];
      const isPerModeDoc = r.id === `${r.username}__${r.deckId}__${r.lastMode}`;
      const existingIsPerMode = existing
        ? existing.id === `${existing.username}__${existing.deckId}__${existing.lastMode}`
        : false;
      if (!existing || (isPerModeDoc && !existingIsPerMode) || (isPerModeDoc === existingIsPerMode && (r.updatedAt || '') > (existing.updatedAt || ''))) {
        g.modes[r.lastMode] = r;
      }
    }

    return Array.from(groups.values()).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }, [filteredProgress]);

  const handleCopyText = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
    }
    setCopiedId(key);
    window.setTimeout(() => {
      setCopiedId((prev) => (prev === key ? null : prev));
    }, 1800);
  };

  const handleCopyLink = async (deck: VocabDeck) => {
    const url = await buildDeckUrl(deck, true);
    await handleCopyText(deck.id, url);
  };

  useEffect(() => {
    return () => {
      if (audioPreviewUrl && audioPreviewUrl.startsWith('blob:')) {
        URL.revokeObjectURL(audioPreviewUrl);
      }
      stopDictationAudio();
    };
  }, [audioPreviewUrl]);

  const clearAudioDraft = () => {
    if (audioPreviewUrl && audioPreviewUrl.startsWith('blob:')) {
      URL.revokeObjectURL(audioPreviewUrl);
    }
    setAudioFile(null);
    setAudioPreviewUrl(null);
    setAudioDurationSec(undefined);
    setAudioAnalyzeMsg('');
  };

  const handleSelectAudioFile = async (file: File | null) => {
    setFormError('');
    setAudioAnalyzeMsg('');
    if (!file) {
      clearAudioDraft();
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setFormError('File audio vượt quá 10 MB. Vui lòng nén nhỏ hơn hoặc cắt dưới 5 phút.');
      return;
    }
    const dur = await readAudioDuration(file);
    if (dur && dur > 310) {
      setFormError(`Audio dài ${formatSecLabel(dur)}, vượt mức tối đa 5 phút để xử lý nhanh miễn phí.`);
      return;
    }
    if (audioPreviewUrl && audioPreviewUrl.startsWith('blob:')) {
      URL.revokeObjectURL(audioPreviewUrl);
    }
    const previewUrl = URL.createObjectURL(file);
    setAudioFile(file);
    setAudioPreviewUrl(previewUrl);
    setAudioDurationSec(dur ? Math.round(dur * 100) / 100 : undefined);
  };

  const handleSplitPassage = async () => {
    setFormError('');
    const parsed = parsePassagePair(passageEnInput, passageViInput);
    if (parsed.length === 0) {
      setFormError('Chưa có câu tiếng Anh nào để tách.');
      return;
    }
    let finalized = parsed;
    if (audioFile && audioDurationSec) {
      const approx = estimateProportionalTimestamps(parsed, audioDurationSec);
      finalized = await refineTimestampsWithSilenceDetection(audioFile, approx);
    }
    const baseId = editingDeckId || 'preview';
    setDictationItems(
      finalized.map((seg, idx) => ({
        id: `${baseId}-${idx + 1}`,
        en: seg.en,
        vi: seg.vi,
        ...(seg.speaker ? { speaker: seg.speaker } : {}),
        ...(typeof seg.startSec === 'number' ? { startSec: seg.startSec } : {}),
        ...(typeof seg.endSec === 'number' ? { endSec: seg.endSec } : {}),
        ...(seg.clozeWords && seg.clozeWords.length > 0 ? { clozeWords: seg.clozeWords } : {}),
      }))
    );
    setAudioAnalyzeMsg(
      audioFile
        ? `Đã tách ${finalized.length} câu và tự căn mốc thời gian theo khoảng lặng audio.`
        : `Đã tách ${finalized.length} câu từ đoạn văn.`
    );
  };

  const handleOfflineAlignAudioTranscript = async () => {
    setFormError('');
    setAudioAnalyzeMsg('');
    if (!audioFile) {
      setFormError('Vui lòng chọn file audio trước.');
      return;
    }
    const parsed = parsePassagePair(audioTranscriptInput, audioTranscriptViInput);
    if (parsed.length === 0) {
      setFormError('Vui lòng dán Transcript tiếng Anh vào ô bên trên để tách câu.');
      return;
    }
    const approx = audioDurationSec
      ? estimateProportionalTimestamps(parsed, audioDurationSec)
      : parsed;
    const finalized = await refineTimestampsWithSilenceDetection(audioFile, approx);
    const baseId = editingDeckId || 'preview';
    setDictationItems(
      finalized.map((seg, idx) => ({
        id: `${baseId}-${idx + 1}`,
        en: seg.en,
        vi: seg.vi,
        ...(seg.speaker ? { speaker: seg.speaker } : {}),
        ...(typeof seg.startSec === 'number' ? { startSec: seg.startSec } : {}),
        ...(typeof seg.endSec === 'number' ? { endSec: seg.endSec } : {}),
        ...(seg.clozeWords && seg.clozeWords.length > 0 ? { clozeWords: seg.clozeWords } : {}),
      }))
    );
    setAudioAnalyzeMsg(
      `Đã tách ${finalized.length} câu & căn mốc thời gian theo khoảng lặng audio (không cần AI / GEMINI_API_KEY).`
    );
  };

  const handleParseSubtitle = () => {
    setFormError('');
    const parsed = parseSrtOrVtt(subtitleInput);
    if (parsed.length === 0) {
      setFormError('Không đọc được định dạng phụ đề .srt / .vtt. Hãy kiểm tra lại mốc thời gian "-->".');
      return;
    }
    const baseId = editingDeckId || 'preview';
    setDictationItems(
      parsed.map((seg, idx) => ({
        id: `${baseId}-${idx + 1}`,
        en: seg.en,
        vi: seg.vi,
        ...(seg.speaker ? { speaker: seg.speaker } : {}),
        ...(typeof seg.startSec === 'number' ? { startSec: seg.startSec } : {}),
        ...(typeof seg.endSec === 'number' ? { endSec: seg.endSec } : {}),
        ...(seg.clozeWords && seg.clozeWords.length > 0 ? { clozeWords: seg.clozeWords } : {}),
      }))
    );
    setAudioAnalyzeMsg(`Đã nhập ${parsed.length} câu kèm mốc thời gian từ phụ đề.`);
  };

  const handleAnalyzeAudioWithAI = async (transcriptOverrideEn?: string, transcriptOverrideVi?: string) => {
    if (!audioFile) {
      setFormError('Vui lòng chọn file audio (MP3, WAV, M4A...) trước khi phân tích.');
      return;
    }
    setFormError('');
    setAudioAnalyzeMsg('');
    setAnalyzingAudio(true);

    try {
      const idToken = await firebaseUser.getIdToken();
      const compacted = await prepareCompactAudioForAI(audioFile, audioFile.type || 'audio/mpeg');
      const base64Data = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => {
          const res = typeof reader.result === 'string' ? reader.result : '';
          const idx = res.indexOf(',');
          resolve(idx >= 0 ? res.slice(idx + 1) : res);
        };
        reader.onerror = () => reject(new Error('Không thể đọc file audio.'));
        reader.readAsDataURL(compacted.blob);
      });

      const suppliedEn = (transcriptOverrideEn ?? audioTranscriptInput).trim();
      const suppliedVi = (transcriptOverrideVi ?? audioTranscriptViInput).trim();

      const resp = await fetch('/api/admin/transcribe-audio', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({
          audioBase64: base64Data,
          mimeType: compacted.mimeType,
          durationSec: audioDurationSec,
          accentHint: dictationAccent,
          transcriptText: suppliedEn || undefined,
          transcriptViText: suppliedVi || undefined,
        }),
      });

      type TranscribeApiPayload = {
        error?: string;
        titleSuggested?: string;
        accent?: AccentCode;
        segments?: Array<{
          text: string;
          translationVi: string;
          speaker?: string;
          startSec: number;
          endSec: number;
          clozeWords?: string[];
        }>;
      };

      const rawBody = await resp.text();
      let payload: TranscribeApiPayload | null = null;

      if (rawBody) {
        try {
          payload = JSON.parse(rawBody) as TranscribeApiPayload;
        } catch {
          payload = null;
        }
      }

      if (!payload) {
        const trimmed = rawBody.trim().toLowerCase();
        if (resp.status === 413) {
          throw new Error(
            'File audio quá lớn khi gửi lên máy chủ (HTTP 413). Hãy nén nhẹ file MP3 hoặc dán transcript và bấm "Căn mốc nhanh theo khoảng lặng".'
          );
        }
        if (resp.status === 502 || resp.status === 504) {
          throw new Error(
            `Máy chủ AI phản hồi chậm hoặc bị gián đoạn (HTTP ${resp.status}). Hãy thử lại hoặc dùng nút "Căn mốc nhanh theo khoảng lặng".`
          );
        }
        if (trimmed.startsWith('<html') || trimmed.startsWith('<!doctype')) {
          throw new Error(
            `Máy chủ trả về trang HTML thay vì JSON (HTTP ${resp.status}). Nếu đang dùng URL chia sẻ hoặc Netlify không có backend AI, hãy thử trên URL dev hoặc dùng nút "Căn mốc nhanh theo khoảng lặng".`
          );
        }
        throw new Error(`Phản hồi không hợp lệ từ máy chủ (HTTP ${resp.status}).`);
      }

      if (!resp.ok || !Array.isArray(payload.segments) || payload.segments.length === 0) {
        throw new Error(payload.error || 'Không thể phân tích audio lúc này.');
      }

      const rawSegments = payload.segments.map((seg) => ({
        en: seg.text,
        vi: seg.translationVi || '',
        speaker: seg.speaker,
        startSec: seg.startSec,
        endSec: seg.endSec,
        clozeWords: seg.clozeWords,
      }));

      const snapped = await refineTimestampsWithSilenceDetection(audioFile, rawSegments);
      const baseId = editingDeckId || 'preview';

      setDictationItems(
        snapped.map((seg, idx) => ({
          id: `${baseId}-${idx + 1}`,
          en: seg.en,
          vi: seg.vi,
          ...(seg.speaker ? { speaker: seg.speaker } : {}),
          ...(typeof seg.startSec === 'number' ? { startSec: seg.startSec } : {}),
          ...(typeof seg.endSec === 'number' ? { endSec: seg.endSec } : {}),
          ...(seg.clozeWords && seg.clozeWords.length > 0 ? { clozeWords: seg.clozeWords } : {}),
        }))
      );

      if (!title.trim() && payload.titleSuggested) {
        setTitle(payload.titleSuggested);
      }
      if (payload.accent === 'en-US' || payload.accent === 'en-GB') {
        setDictationAccent(payload.accent);
      }
      setAudioAnalyzeMsg(
        suppliedEn
          ? `Đã khớp timestamp audio với transcript của bạn (${snapped.length} câu) & tinh chỉnh khoảng lặng!`
          : `AI đã tách ${snapped.length} câu, dịch tiếng Việt và căn mốc thời gian!`
      );
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Lỗi khi phân tích audio.');
    } finally {
      setAnalyzingAudio(false);
    }
  };

  const startNewDeck = () => {
    clearAudioDraft();
    setEditingDeckId(null);
    setEditorDeckType('vocab');
    setDictationInputMethod('passage');
    setDictationAccent('en-GB');
    setPassageEnInput(SAMPLE_PASSAGE_EN);
    setPassageViInput(SAMPLE_PASSAGE_VI);
    setSubtitleInput('');
    setAudioUrlInput('');
    setAudioTranscriptInput('');
    setAudioTranscriptViInput('');
    setDictationItems([]);
    setTitle('');
    setSubtitle('');
    setRawLines(SAMPLE_PAIRS);
    setFormError('');
    setLastSavedDeck(null);
    setGrade('');
    setActiveTab('editor');
  };

  const handleBoardImageChange = async (file: File | null) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setFormError('Vui lòng chọn file ảnh (PNG, JPG, WEBP).');
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      setFormError('Kích thước ảnh bảng tối đa 8 MB.');
      return;
    }
    setFormError('');
    setBoardAnalyzeMsg('');
    const previewUrl = URL.createObjectURL(file);
    setBoardImagePreviewUrl(previewUrl);
    setAnalyzingBoard(true);

    try {
      const idToken = firebaseUser ? await firebaseUser.getIdToken() : '';
      if (!idToken) {
        setFormError('Vui lòng đăng nhập tài khoản giáo viên trước khi nhận diện ảnh bảng.');
        return;
      }
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : '');
        reader.onerror = () => reject(new Error('Không thể đọc file ảnh.'));
        reader.readAsDataURL(file);
      });
      const base64Data = dataUrl.includes(',') ? dataUrl.slice(dataUrl.indexOf(',') + 1) : dataUrl;

      const resp = await fetch('/api/admin/extract-board', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({
          imageBase64: base64Data,
          mimeType: file.type || 'image/png',
          accentHint: dictationAccent,
        }),
      });

      const payload = (await resp.json()) as {
        error?: string;
        titleSuggested?: string;
        subtitleSuggested?: string;
        accent?: AccentCode;
        items?: VocabItem[];
      };

      if (!resp.ok || !payload.items || payload.items.length === 0) {
        setFormError(payload.error || 'Không nhận diện được từ vựng từ ảnh này.');
        return;
      }

      if (!title.trim() && payload.titleSuggested) setTitle(payload.titleSuggested);
      if (!subtitle.trim() && payload.subtitleSuggested) setSubtitle(payload.subtitleSuggested);
      if (payload.accent === 'en-US' || payload.accent === 'en-GB') {
        setDictationAccent(payload.accent);
      }
      setReadAloudItems(payload.items);
      setBoardAnalyzeMsg(`Đã tách thành công ${payload.items.length} từ & câu ví dụ từ ảnh bảng! Hãy rà lại trước khi lưu.`);
    } catch {
      setFormError('Lỗi kết nối khi phân tích ảnh bảng. Thầy/cô vui lòng thử lại.');
    } finally {
      setAnalyzingBoard(false);
    }
  };

  const startEditDeck = (deck: VocabDeck) => {
    clearAudioDraft();
    setEditingDeckId(deck.isCustom ? deck.id : null);
    const type: DeckType =
      deck.deckType === 'dictation'
        ? 'dictation'
        : deck.deckType === 'readaloud'
        ? 'readaloud'
        : 'vocab';
    setEditorDeckType(type);
    setTitle(deck.isCustom ? deck.title : `${deck.title} (Bản sao)`);
    setSubtitle(deck.subtitle);
    setGrade(deck.grade || '');
    setFormError('');
    setBoardAnalyzeMsg('');
    setLastSavedDeck(null);

    if (type === 'dictation') {
      setDictationAccent(deck.accent || 'en-GB');
      setAudioUrlInput(deck.audioStorageMode === 'url' ? deck.audioUrl || '' : '');
      setAudioDurationSec(deck.audioDurationSec);
      setDictationItems(deck.items.map((it) => ({ ...it })));
      setPassageEnInput(
        deck.items.map((it) => (it.speaker ? `${it.speaker}: ${it.en}` : it.en)).join('\n')
      );
      setPassageViInput(deck.items.map((it) => it.vi || '').join('\n'));
      setAudioTranscriptInput(
        deck.items.map((it) => (it.speaker ? `${it.speaker}: ${it.en}` : it.en)).join('\n')
      );
      setAudioTranscriptViInput(deck.items.map((it) => it.vi || '').join('\n'));
      setDictationInputMethod(deck.audioStorageMode && deck.audioStorageMode !== 'none' ? 'audio' : 'passage');
      setReadAloudItems([]);
      setBoardImagePreviewUrl(null);
    } else if (type === 'readaloud') {
      setDictationAccent(deck.accent || 'en-GB');
      setReadAloudItems(deck.items.map((it) => ({ ...it })));
      setBoardImagePreviewUrl(deck.boardImageUrl || null);
      setDictationItems([]);
    } else {
      setRawLines(serializeDeckLines(deck.items));
      setDictationItems([]);
      setReadAloudItems([]);
      setBoardImagePreviewUrl(null);
    }
    setActiveTab('editor');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = title.trim();
    if (!cleanTitle) {
      setFormError(
        editorDeckType === 'dictation'
          ? 'Vui lòng nhập tên bài Dictation.'
          : editorDeckType === 'readaloud'
          ? 'Vui lòng nhập tên bảng từ tập đọc.'
          : 'Vui lòng nhập tên bộ từ vựng.'
      );
      return;
    }
    if (cleanTitle.length > MAX_DECK_TITLE_LEN) {
      setFormError(`Tên bộ bài tối đa ${MAX_DECK_TITLE_LEN} ký tự.`);
      return;
    }

    const deckId = editingDeckId || crypto.randomUUID?.() || `d-${Date.now().toString(36)}`;
    const existingDeck = editingDeckId ? customDecks.find((d) => d.id === editingDeckId) : undefined;
    const cleanGrade = grade.trim().slice(0, MAX_DECK_GRADE_LEN);

    if (editorDeckType === 'dictation') {
      let sourceItems = dictationItems;
      if (sourceItems.length === 0 && passageEnInput.trim()) {
        const parsed = parsePassagePair(passageEnInput, passageViInput);
        sourceItems = parsed.map((seg, idx) => ({
          id: `${deckId}-${idx + 1}`,
          en: seg.en,
          vi: seg.vi,
          ...(seg.speaker ? { speaker: seg.speaker } : {}),
          ...(seg.clozeWords && seg.clozeWords.length > 0 ? { clozeWords: seg.clozeWords } : {}),
        }));
      }

      const normalizedItems: VocabItem[] = sourceItems
        .filter((it) => it.en.trim().length > 0)
        .slice(0, MAX_DECK_ITEMS)
        .map((it, idx) => ({
          id: `${deckId}-${idx + 1}`,
          en: it.en.trim(),
          vi: it.vi.trim(),
          ...(it.speaker?.trim() ? { speaker: it.speaker.trim() } : {}),
          ...(typeof it.startSec === 'number' ? { startSec: it.startSec } : {}),
          ...(typeof it.endSec === 'number' ? { endSec: it.endSec } : {}),
          ...(it.clozeWords && it.clozeWords.length > 0 ? { clozeWords: it.clozeWords } : {}),
        }));

      if (normalizedItems.length === 0) {
        setFormError('Vui lòng tách câu hoặc thêm ít nhất 1 câu tiếng Anh trước khi lưu.');
        return;
      }

      const cleanExternalUrl = audioUrlInput.trim();
      const hasExternalUrl = /^(https?:\/\/|\/[^/])/i.test(cleanExternalUrl);
      const cleanSubtitle = (subtitle.trim() || `Dictation · ${normalizedItems.length} câu`).slice(
        0,
        MAX_DECK_SUBTITLE_LEN
      );

      const deck: VocabDeck = {
        id: deckId,
        title: cleanTitle,
        subtitle: cleanSubtitle,
        grade: cleanGrade || undefined,
        deckType: 'dictation',
        accent: dictationAccent,
        audioUrl: hasExternalUrl ? cleanExternalUrl : existingDeck?.audioUrl,
        audioStorageMode: audioFile
          ? existingDeck?.audioStorageMode || 'none'
          : hasExternalUrl
          ? 'url'
          : existingDeck?.audioStorageMode || 'none',
        audioMimeType: audioFile?.type || existingDeck?.audioMimeType,
        audioDurationSec: audioDurationSec ?? existingDeck?.audioDurationSec,
        isCustom: true,
        items: normalizedItems,
        createdAt: existingDeck?.createdAt,
      };

      const pendingAudioFile = audioFile;
      onSaveCustomDeck(deck, Boolean(editingDeckId));
      setLastSavedDeck(deck);
      setActiveTab('list');
      publishDeck(deck, Boolean(editingDeckId), pendingAudioFile);
      return;
    }

    if (editorDeckType === 'readaloud') {
      const normalizedItems: VocabItem[] = readAloudItems
        .filter((it) => it.en.trim().length > 0 && it.vi.trim().length > 0)
        .slice(0, MAX_DECK_ITEMS)
        .map((it, idx) => ({
          id: `${deckId}-${idx + 1}`,
          en: it.en.trim(),
          vi: it.vi.trim(),
          ...(it.spokenText?.trim() ? { spokenText: it.spokenText.trim() } : {}),
          ...(it.acceptedEn?.length ? { acceptedEn: it.acceptedEn } : {}),
          ...(it.pos?.trim() ? { pos: it.pos.trim() } : {}),
          ...(it.ipa?.trim() ? { ipa: it.ipa.trim() } : {}),
          ...(it.example?.trim() ? { example: it.example.trim() } : {}),
          ...(it.exampleVi?.trim() ? { exampleVi: it.exampleVi.trim() } : {}),
        }));

      if (normalizedItems.length === 0) {
        setFormError('Vui lòng tải ảnh bảng học hoặc thêm ít nhất 1 từ vựng hợp lệ.');
        return;
      }

      const cleanSubtitle = (
        subtitle.trim() || `${normalizedItems.length} từ & cụm từ từ bảng học · Đọc 2 lần + 1 câu ví dụ`
      ).slice(0, MAX_DECK_SUBTITLE_LEN);

      const deck: VocabDeck = {
        id: deckId,
        title: cleanTitle,
        subtitle: cleanSubtitle,
        grade: cleanGrade || 'Tập đọc',
        deckType: 'readaloud',
        accent: dictationAccent,
        isCustom: true,
        items: normalizedItems,
        createdAt: existingDeck?.createdAt,
      };

      onSaveCustomDeck(deck, Boolean(editingDeckId));
      setLastSavedDeck(deck);
      setActiveTab('list');
      publishDeck(deck, Boolean(editingDeckId));
      return;
    }

    const items = parseDeckLines(rawLines, deckId);

    if (items.length === 0) {
      setFormError('Cần ít nhất 1 cặp từ đúng định dạng: Nghĩa tiếng Việt | English');
      return;
    }
    if (items.length > MAX_DECK_ITEMS) {
      setFormError(`Mỗi bộ từ tối đa ${MAX_DECK_ITEMS} từ.`);
      return;
    }

    const cleanSubtitle = (subtitle.trim() || `Bộ từ vựng · ${items.length} từ`).slice(0, MAX_DECK_SUBTITLE_LEN);

    const deck: VocabDeck = {
      id: deckId,
      title: cleanTitle,
      subtitle: cleanSubtitle,
      grade: cleanGrade || undefined,
      deckType: 'vocab',
      isCustom: true,
      items,
      createdAt: existingDeck?.createdAt,
    };

    onSaveCustomDeck(deck, Boolean(editingDeckId));
    setLastSavedDeck(deck);
    setActiveTab('list');
    publishDeck(deck, Boolean(editingDeckId));
  };

  // Publish lên Firebase Firestore (+ upload audio nếu có); merge phản hồi về localStorage
  const publishDeck = (deck: VocabDeck, isEdit: boolean, pendingAudioFile: File | null = null) => {
    if (!firebaseUser) {
      setDeckPublishStates((prev) => ({ ...prev, [deck.id]: 'error' }));
      return;
    }
    setDeckPublishStates((prev) => ({ ...prev, [deck.id]: 'publishing' }));
    saveDeckToFirestore(deck, firebaseUser)
      .then(async (saved) => {
        if (pendingAudioFile && saved.deckType === 'dictation') {
          const uploaded = await saveDictationAudio(
            saved.id,
            pendingAudioFile,
            pendingAudioFile.type || 'audio/mpeg',
            firebaseUser
          );
          const withAudio: VocabDeck = {
            ...saved,
            audioStorageMode: uploaded.audioStorageMode,
            audioUrl: uploaded.audioUrl,
            audioMimeType: uploaded.audioMimeType,
          };
          return saveDeckToFirestore(withAudio, firebaseUser);
        }
        return saved;
      })
      .then((finalSaved) => {
        onSaveCustomDeck(finalSaved, isEdit);
        setLastSavedDeck((prev) => (prev?.id === finalSaved.id ? finalSaved : prev));
        setDeckPublishStates((prev) => ({ ...prev, [deck.id]: 'published' }));
      })
      .catch(() => {
        setDeckPublishStates((prev) => ({ ...prev, [deck.id]: 'error' }));
      });
  };

  const resetClassForm = () => {
    setEditingClassId(null);
    setClassNameInput('');
    setClassDescInput('');
    setClassFormError('');
  };

  const handleSaveClass = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = classNameInput.trim();
    if (!cleanName) {
      setClassFormError('Vui lòng nhập tên lớp học.');
      return;
    }
    if (cleanName.length > MAX_CLASS_NAME_LEN) {
      setClassFormError(`Tên lớp tối đa ${MAX_CLASS_NAME_LEN} ký tự.`);
      return;
    }
    const cleanDesc = classDescInput.trim().slice(0, MAX_CLASS_DESC_LEN);

    setSavingClass(true);
    setClassFormError('');
    setAdminStatusMsg('');
    setAdminErrorMsg('');
    try {
      const saved = await saveClassToFirestore(
        { id: editingClassId || undefined, name: cleanName, description: cleanDesc },
        firebaseUser
      );
      setClasses((prev) => {
        const exists = prev.some((c) => c.id === saved.id);
        const next = exists ? prev.map((c) => (c.id === saved.id ? saved : c)) : [saved, ...prev];
        return next.sort((a, b) => a.name.localeCompare(b.name, 'vi'));
      });
      setSelectedClassId(saved.id);
      setStudentClassIdInput(saved.id);

      // Đồng bộ className mới cho các thành viên thuộc lớp vừa sửa
      if (editingClassId) {
        const affectedStudents = students.filter((s) => s.classId === saved.id && s.className !== saved.name);
        if (affectedStudents.length > 0) {
          const updatedList = await Promise.all(
            affectedStudents.map((stu) =>
              saveStudentToFirestore(
                {
                  username: stu.username,
                  displayName: stu.displayName,
                  classId: saved.id,
                  className: saved.name,
                  active: stu.active,
                },
                firebaseUser
              )
            )
          );
          const byUsername = new Map(updatedList.map((u) => [u.username, u]));
          setStudents((prev) => prev.map((s) => byUsername.get(s.username) || s));
        }
      }

      setAdminStatusMsg(editingClassId ? `Đã cập nhật lớp "${saved.name}".` : `Đã tạo lớp "${saved.name}".`);
      resetClassForm();
    } catch (err) {
      setClassFormError(err instanceof Error ? err.message : 'Không thể lưu lớp học.');
    } finally {
      setSavingClass(false);
    }
  };

  const handleDeleteClass = async (cls: Classroom) => {
    const membersInClass = students.filter((s) => s.classId === cls.id);
    const confirmMsg =
      membersInClass.length > 0
        ? `Xóa lớp "${cls.name}" và ${membersInClass.length} học sinh trong lớp này?`
        : `Xóa lớp "${cls.name}"?`;
    if (!window.confirm(confirmMsg)) return;

    setAdminErrorMsg('');
    setAdminStatusMsg('');
    try {
      if (membersInClass.length > 0) {
        await Promise.all(membersInClass.map((s) => deleteStudentFromFirestore(s.username, s.classId)));
      }
      await deleteClassFromFirestore(cls.id);
      setStudents((prev) => prev.filter((s) => s.classId !== cls.id));
      setClasses((prev) => {
        const next = prev.filter((c) => c.id !== cls.id);
        setSelectedClassId((cur) => (cur === cls.id ? next[0]?.id || '' : cur));
        setStudentClassIdInput((cur) => (cur === cls.id ? next[0]?.id || '' : cur));
        return next;
      });
      if (editingClassId === cls.id) resetClassForm();
      setAdminStatusMsg(`Đã xóa lớp "${cls.name}".`);
    } catch {
      setAdminErrorMsg('Không thể xóa lớp lúc này.');
    }
  };

  const resetStudentForm = () => {
    setEditingStudentUsername(null);
    setStudentUsernameInput('');
    setStudentDisplayInput('');
    setStudentBulkInput('');
    setStudentFormError('');
  };

  const handleSaveStudents = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetClassId = studentClassIdInput || selectedClassId;
    const targetClass = classes.find((c) => c.id === targetClassId);
    if (!targetClass) {
      setStudentFormError('Vui lòng tạo và chọn một lớp học trước khi thêm học sinh.');
      return;
    }

    setStudentFormError('');
    setAdminStatusMsg('');
    setAdminErrorMsg('');

    if (studentInputMode === 'bulk' && !editingStudentUsername) {
      if (bulkParsedStudents.length === 0) {
        setStudentFormError('Chưa có dòng hợp lệ. Mỗi dòng ghi: username | Họ tên (username chỉ gồm chữ thường không dấu, số, _ hoặc -).');
        return;
      }
      setSavingStudent(true);
      try {
        const savedList: StudentMember[] = [];
        for (const entry of bulkParsedStudents) {
          const existing = students.find((s) => s.username === entry.username);
          const saved = await saveStudentToFirestore(
            {
              username: entry.username,
              displayName: entry.displayName || existing?.displayName || '',
              classId: targetClass.id,
              className: targetClass.name,
              active: existing ? existing.active : true,
            },
            firebaseUser
          );
          savedList.push(saved);
        }
        setStudents((prev) => {
          const map = new Map(prev.map((s) => [s.username, s]));
          for (const s of savedList) map.set(s.username, s);
          return Array.from(map.values()).sort((a, b) => a.username.localeCompare(b.username));
        });
        setSelectedClassId(targetClass.id);
        setAdminStatusMsg(`Đã lưu ${savedList.length} học sinh vào lớp "${targetClass.name}".`);
        resetStudentForm();
      } catch (err) {
        setStudentFormError(err instanceof Error ? err.message : 'Không thể lưu danh sách học sinh.');
      } finally {
        setSavingStudent(false);
      }
      return;
    }

    const cleanUsername = normalizeUsername(editingStudentUsername || studentUsernameInput);
    if (
      !cleanUsername ||
      cleanUsername.length > MAX_STUDENT_USERNAME_LEN ||
      !STUDENT_USERNAME_PATTERN.test(cleanUsername)
    ) {
      setStudentFormError('Username chỉ gồm chữ thường không dấu (a-z), số (0-9), dấu gạch dưới (_) hoặc gạch ngang (-).');
      return;
    }

    setSavingStudent(true);
    try {
      const existing = students.find((s) => s.username === cleanUsername);
      const saved = await saveStudentToFirestore(
        {
          username: cleanUsername,
          displayName: studentDisplayInput.trim().slice(0, MAX_STUDENT_DISPLAY_NAME_LEN),
          classId: targetClass.id,
          className: targetClass.name,
          active: existing ? existing.active : true,
        },
        firebaseUser
      );
      setStudents((prev) => {
        const exists = prev.some((s) => s.username === saved.username);
        const next = exists ? prev.map((s) => (s.username === saved.username ? saved : s)) : [saved, ...prev];
        return next.sort((a, b) => a.username.localeCompare(b.username));
      });
      setSelectedClassId(targetClass.id);
      setAdminStatusMsg(
        editingStudentUsername
          ? `Đã cập nhật học sinh @${saved.username}.`
          : `Đã thêm học sinh @${saved.username} vào lớp "${targetClass.name}".`
      );
      resetStudentForm();
    } catch (err) {
      setStudentFormError(err instanceof Error ? err.message : 'Không thể lưu học sinh.');
    } finally {
      setSavingStudent(false);
    }
  };

  const handleToggleStudentActive = async (student: StudentMember) => {
    setAdminErrorMsg('');
    try {
      const saved = await saveStudentToFirestore(
        {
          username: student.username,
          displayName: student.displayName,
          classId: student.classId,
          className: student.className,
          active: !student.active,
        },
        firebaseUser
      );
      setStudents((prev) => prev.map((s) => (s.username === saved.username ? saved : s)));
    } catch {
      setAdminErrorMsg(`Không thể đổi trạng thái của @${student.username}.`);
    }
  };

  const handleDeleteStudent = async (student: StudentMember) => {
    if (!window.confirm(`Xóa học sinh @${student.username} khỏi lớp "${student.className}"?`)) return;
    setAdminErrorMsg('');
    try {
      await deleteStudentFromFirestore(student.username, student.classId);
      setStudents((prev) => prev.filter((s) => s.username !== student.username));
      if (editingStudentUsername === student.username) resetStudentForm();
      setAdminStatusMsg(`Đã xóa học sinh @${student.username}.`);
    } catch {
      setAdminErrorMsg(`Không thể xóa học sinh @${student.username}.`);
    }
  };

  const handleDeleteProgress = async (record: DeckProgressRecord) => {
    if (!window.confirm(`Xóa bản ghi làm bài của @${record.username} ở bộ "${record.deckTitle}"?`)) return;
    try {
      await deleteDeckProgressFromFirestore(record.id);
      await removeLeaderboardRecord(record.username, record.classId, record.deckId, record.lastMode);
      setProgressRecords((prev) => prev.filter((r) => r.id !== record.id));
    } catch {
      setAdminErrorMsg('Không thể xóa bản ghi theo dõi.');
    }
  };

  const handleSyncLeaderboard = async () => {
    if (!firebaseUser.emailVerified) return;
    setSyncingLeaderboard(true);
    setAdminErrorMsg('');
    setAdminStatusMsg('');
    try {
      const updated = await syncClassLeaderboardsFromProgress(firebaseUser, students, progressRecords);
      setAdminStatusMsg(
        updated > 0
          ? `Đã đồng bộ bảng xếp hạng cho ${updated} học sinh.`
          : 'Bảng xếp hạng các lớp đã đồng bộ đầy đủ.'
      );
    } catch {
      setAdminErrorMsg('Không thể đồng bộ bảng xếp hạng lúc này.');
    } finally {
      setSyncingLeaderboard(false);
    }
  };

  const navPill = (active: boolean) =>
    `px-4 py-1.5 text-sm rounded-full border-[2.5px] transition-colors whitespace-nowrap shrink-0 ${
      active
        ? 'bg-white border-[#1A3A5C] text-[#1769AA] font-extrabold shadow-[2.5px_2.5px_0_#1A3A5C]'
        : 'bg-transparent border-transparent text-[#5C7A99] font-bold hover:text-[#1A3A5C] hover:bg-white/60'
    }`;

  return (
    <div className="min-h-screen flex flex-col bg-[#FFF9EC] text-[#1A3A5C]">
      <header className="bg-[#FFF9EC] border-b-[2.5px] border-[#1A3A5C]">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-3.5 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => setActiveTab('list')}
            className="flex items-center gap-2.5 whitespace-nowrap shrink-0 text-left"
          >
            <span className="w-[38px] h-[38px] grid place-items-center bg-[#FFC93C] border-[2.5px] border-[#1A3A5C] rounded-[12px] shadow-[2.5px_2.5px_0_#1A3A5C] -rotate-6">
              <BookOpen className="w-5 h-5 text-[#1A3A5C]" />
            </span>
            <span className="text-lg font-extrabold tracking-tight text-[#1A3A5C]">
              Quản trị từ vựng Flyers
            </span>
          </button>

          <nav
            aria-label="Điều hướng quản trị"
            className="hidden lg:flex items-center gap-1.5 text-sm font-medium"
          >
            <button type="button" onClick={() => setActiveTab('list')} className={navPill(activeTab === 'list')}>
              Danh sách bộ từ
            </button>
            <button type="button" onClick={startNewDeck} className={navPill(activeTab === 'editor')}>
              Tạo bộ từ mới
            </button>
            <button type="button" onClick={() => setActiveTab('classes')} className={navPill(activeTab === 'classes')}>
              Lớp &amp; Học sinh
            </button>
            <button type="button" onClick={() => setActiveTab('tracking')} className={navPill(activeTab === 'tracking')}>
              Theo dõi làm bài
            </button>
            {isAiStudioDevHost() && builtInDecks[0] ? (
              <a
                href={deckUrls[builtInDecks[0].id] || toShareUrl(`/deck/${builtInDecks[0].id}`)}
                target="_blank"
                rel="noopener noreferrer"
                className={navPill(false)}
              >
                Trang học mặc định
              </a>
            ) : (
              <button
                type="button"
                disabled={!builtInDecks[0]}
                onClick={() => onOpenDeckLink(builtInDecks[0])}
                className={navPill(false) + ' disabled:opacity-40'}
              >
                Trang học mặc định
              </button>
            )}
          </nav>

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={startNewDeck}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-extrabold text-white bg-[#1769AA] border-[2.5px] border-[#1A3A5C] rounded-full shadow-[3px_3px_0_#1A3A5C] hover:bg-[#12558B] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none transition-all whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4" />
              Tạo bộ từ
            </button>
          </div>
        </div>

        <nav
          aria-label="Điều hướng quản trị trên di động"
          className="lg:hidden border-t-[2px] border-[#1A3A5C]/15 px-4 py-2 flex items-center gap-2 overflow-x-auto"
        >
          <button type="button" onClick={() => setActiveTab('list')} className={navPill(activeTab === 'list')}>
            Danh sách bộ từ
          </button>
          <button type="button" onClick={startNewDeck} className={navPill(activeTab === 'editor')}>
            Tạo bộ từ mới
          </button>
          <button type="button" onClick={() => setActiveTab('classes')} className={navPill(activeTab === 'classes')}>
            Lớp &amp; Học sinh
          </button>
          <button type="button" onClick={() => setActiveTab('tracking')} className={navPill(activeTab === 'tracking')}>
            Theo dõi làm bài
          </button>
          {isAiStudioDevHost() && builtInDecks[0] ? (
            <a
              href={deckUrls[builtInDecks[0].id] || toShareUrl(`/deck/${builtInDecks[0].id}`)}
              target="_blank"
              rel="noopener noreferrer"
              className={navPill(false)}
            >
              Trang học mặc định
            </a>
          ) : (
            <button
              type="button"
              disabled={!builtInDecks[0]}
              onClick={() => onOpenDeckLink(builtInDecks[0])}
              className={navPill(false) + ' disabled:opacity-40'}
            >
              Trang học mặc định
            </button>
          )}
        </nav>
      </header>

      <main className="flex-1 max-w-[1200px] w-full mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
        <div className="bg-white border-[2px] border-[#1A3A5C]/25 rounded-2xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-semibold text-[#5C7A99]">
            Tài khoản quản trị: <strong className="text-[#1A3A5C]">{firebaseUser.email}</strong>
          </span>
          <button
            type="button"
            onClick={() => void onGoogleSignOut()}
            className="inline-flex items-center gap-1.5 px-3 py-1 font-bold text-[#5C7A99] hover:text-[#C22568] transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" />
            Đăng xuất
          </button>
        </div>

        {adminErrorMsg && (
          <div role="alert" className="bg-[#FFE3EE] border-[2px] border-[#C22568] rounded-xl px-4 py-2.5 text-xs font-bold text-[#C22568]">
            {adminErrorMsg}
          </div>
        )}
        {adminStatusMsg && (
          <div role="status" className="bg-[#DFF6F3] border-[2px] border-[#0B7A6F] rounded-xl px-4 py-2.5 text-xs font-bold text-[#0B7A6F]">
            {adminStatusMsg}
          </div>
        )}

        {lastSavedDeck && activeTab === 'list' && (
          <div
            role="status"
            className="bg-[#DFF6F3] border-[2.5px] border-[#1A3A5C] rounded-2xl shadow-[4px_4px_0_#1A3A5C] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
          >
            <div className="text-sm text-[#1A3A5C]">
              <p className="font-extrabold flex items-center gap-2">
                <span className="w-6 h-6 grid place-items-center bg-[#2EC4B6] border-2 border-[#1A3A5C] rounded-full shrink-0">
                  <Check className="w-3.5 h-3.5 text-white" />
                </span>
                Đã lưu bộ từ "{lastSavedDeck.title}" ({lastSavedDeck.items.length} từ)
              </p>
              <p className="mt-1.5 font-mono text-xs text-[#1769AA] break-all">
                {savedDeckUrl}
              </p>
              <p className="mt-1 text-xs font-semibold text-[#0B7A6F]">
                {deckPublishStates[lastSavedDeck.id] === 'published'
                  ? 'Bộ từ đã lưu trên máy chủ — link mở được trên mọi máy.'
                  : deckPublishStates[lastSavedDeck.id] === 'error'
                    ? 'Không lưu được lên máy chủ — link này chỉ mở được trên máy này.'
                    : 'Đang lưu bộ từ lên máy chủ…'}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => handleCopyLink(lastSavedDeck)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-extrabold text-[#1A3A5C] bg-white border-[2.5px] border-[#1A3A5C] rounded-full shadow-[2.5px_2.5px_0_#1A3A5C] hover:bg-[#FFF9EC] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none transition-all whitespace-nowrap"
              >
                {copiedId === lastSavedDeck.id ? (
                  <>
                    <Check className="w-4 h-4" />
                    Đã sao chép
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4" />
                    Sao chép link học
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => {
                  void buildDeckUrl(lastSavedDeck, true).then((url) => {
                    setPresetBaseUrl(url);
                    setPresetTargetDeck(lastSavedDeck);
                  });
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-extrabold text-[#1A3A5C] bg-[#FFC93C] border-[2.5px] border-[#1A3A5C] rounded-full shadow-[2.5px_2.5px_0_#1A3A5C] hover:bg-[#FFD966] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none transition-all whitespace-nowrap"
              >
                <SlidersHorizontal className="w-4 h-4" />
                Setup link
              </button>
              {isAiStudioDevHost() ? (
                <a
                  href={savedDeckUrl || toShareUrl(`/deck/${lastSavedDeck.id}`)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-extrabold text-white bg-[#1769AA] border-[2.5px] border-[#1A3A5C] rounded-full shadow-[2.5px_2.5px_0_#1A3A5C] hover:bg-[#12558B] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none transition-all whitespace-nowrap"
                >
                  <ExternalLink className="w-4 h-4" />
                  Mở link
                </a>
              ) : (
                <button
                  type="button"
                  onClick={() => onOpenDeckLink(lastSavedDeck)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-extrabold text-white bg-[#1769AA] border-[2.5px] border-[#1A3A5C] rounded-full shadow-[2.5px_2.5px_0_#1A3A5C] hover:bg-[#12558B] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none transition-all whitespace-nowrap"
                >
                  <ExternalLink className="w-4 h-4" />
                  Mở link
                </button>
              )}
            </div>
          </div>
        )}

        {activeTab === 'list' && (
          <section>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h1 className="text-2xl font-extrabold tracking-tight">
                  Quản lý{' '}
                  <span className="relative z-0 inline-block">
                    bộ từ &amp; Đường dẫn riêng
                    <span aria-hidden="true" className="absolute left-0 right-0 bottom-[2px] h-[8px] bg-[#FFC93C] rounded -z-10" />
                  </span>
                </h1>
                <p className="mt-1.5 text-sm text-[#5C7A99] max-w-xl">
                  Mỗi bộ từ có một đường dẫn độc lập để gửi cho học sinh làm bài, không cho chuyển đổi bộ từ khác trong lúc học.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <span className="inline-block -rotate-2 px-3 py-1 rounded-full bg-[#FFE3EE] border-[2.5px] border-[#1A3A5C] shadow-[2px_2px_0_#1A3A5C] text-xs font-extrabold text-[#C22568] tabular-nums">
                  {allDecks.length} bộ từ
                </span>
                <span className="inline-block rotate-1 px-3 py-1 rounded-full bg-[#DFF6F3] border-[2.5px] border-[#1A3A5C] shadow-[2px_2px_0_#1A3A5C] text-xs font-extrabold text-[#0B7A6F] tabular-nums">
                  {totalWords} từ vựng
                </span>
                <span className="inline-block -rotate-1 px-3 py-1 rounded-full bg-[#FFF3CC] border-[2.5px] border-[#1A3A5C] shadow-[2px_2px_0_#1A3A5C] text-xs font-extrabold text-[#8A6A00] tabular-nums">
                  {publishedCount} đã xuất bản
                </span>
              </div>
            </div>

            {distinctGrades.length > 0 && (
              <div className="mt-4 flex flex-wrap items-center gap-2">
                {['', ...distinctGrades].map((g) => (
                  <button
                    key={g || 'all'}
                    type="button"
                    onClick={() => {
                      setGradeFilter(g);
                      setPage(1);
                    }}
                    className={`px-3 py-1 text-xs font-extrabold rounded-full border-2 transition-colors ${
                      gradeFilter === g
                        ? 'bg-white border-[#1A3A5C] text-[#1769AA] shadow-[2px_2px_0_#1A3A5C]'
                        : 'bg-transparent border-[#1A3A5C]/25 text-[#5C7A99] hover:border-[#1A3A5C] hover:text-[#1A3A5C]'
                    }`}
                  >
                    {g || 'Tất cả'}
                  </button>
                ))}
              </div>
            )}

            {pagedDecks.length === 0 ? (
              <p className="mt-6 text-sm font-semibold text-[#5C7A99]">
                {gradeFilter
                  ? 'Không có bộ từ nào ở lớp này.'
                  : 'Chưa có bộ từ nào. Bấm "Tạo bộ từ" để bắt đầu nhé.'}
              </p>
            ) : (
              <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
                {pagedDecks.map((deck) => {
                  const sharePath = deckUrls[deck.id] || '';
                  const isCopied = copiedId === deck.id;
                  const attemptCount = deckAttemptCounts[deck.id] || 0;
                  return (
                    <article
                      key={deck.id}
                      className="bg-white border-[2.5px] border-[#1A3A5C] rounded-2xl shadow-[4px_4px_0_#1A3A5C] p-5 flex flex-col"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span
                            className={`inline-block px-2.5 py-0.5 rounded-full border-2 border-[#1A3A5C] text-[10px] font-extrabold ${
                              deck.isCustom ? 'bg-[#FFE3EE] text-[#C22568] -rotate-[3deg]' : 'bg-[#DFF6F3] text-[#0B7A6F] rotate-[2deg]'
                            }`}
                          >
                            {deck.isCustom ? 'Tự tạo' : 'Có sẵn'}
                          </span>
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border-[1.5px] border-[#1A3A5C] text-[10px] font-extrabold ${
                              deck.deckType === 'dictation'
                                ? 'bg-[#E4F5FF] text-[#07539B]'
                                : deck.deckType === 'readaloud'
                                ? 'bg-[#DFF6F3] text-[#0B7A6F]'
                                : 'bg-[#FFF9EC] text-[#8A6A00]'
                            }`}
                          >
                            {deck.deckType === 'dictation' ? (
                              <>
                                <Headphones className="w-3 h-3" />
                                Dictation
                              </>
                            ) : deck.deckType === 'readaloud' ? (
                              <>
                                <Volume2 className="w-3 h-3" />
                                Tập đọc
                              </>
                            ) : (
                              'Từ vựng'
                            )}
                          </span>
                        </div>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => startEditDeck(deck)}
                            title={deck.isCustom ? 'Chỉnh sửa bộ từ' : 'Nhân bản thành bộ từ mới'}
                            className="p-1.5 border-2 border-[#1A3A5C]/25 text-[#5C7A99] hover:text-[#1A3A5C] hover:border-[#1A3A5C] hover:bg-[#FFF3CC] rounded-full transition-colors"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              deck.isCustom ? onDeleteCustomDeck(deck.id) : onHideBuiltInDeck(deck.id)
                            }
                            title={deck.isCustom ? 'Xóa bộ từ' : 'Xóa khỏi danh sách'}
                            className="p-1.5 border-2 border-[#1A3A5C]/25 text-[#5C7A99] hover:text-[#C22568] hover:border-[#C22568] hover:bg-[#FFE3EE] rounded-full transition-colors"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>

                      <h3 className="mt-3 text-base font-extrabold leading-snug text-[#1A3A5C]">
                        {deck.title}
                      </h3>
                      <p className="mt-1 text-xs text-[#5C7A99]">{deck.subtitle}</p>

                      <div className="mt-3 pt-3 border-t-2 border-dashed border-[#1A3A5C]/15 space-y-1.5 grow">
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-xs text-[#5C7A99]">
                            {deck.deckType === 'dictation' ? 'Số câu' : 'Số từ'}:{' '}
                            <span className="font-extrabold text-[#1A3A5C] tabular-nums">{deck.items.length}</span>
                          </p>
                          {attemptCount > 0 && (
                            <button
                              type="button"
                              onClick={() => {
                                setTrackingDeckFilter(deck.id);
                                setTrackingClassFilter('');
                                setTrackingModeFilter('');
                                setTrackingStatusFilter('all');
                                setTrackingSearch('');
                                setActiveTab('tracking');
                              }}
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#FFF3CC] border border-[#1A3A5C]/40 text-[11px] font-bold text-[#8A6A00] hover:border-[#1A3A5C] transition-colors"
                            >
                              <BarChart3 className="w-3 h-3" />
                              {attemptCount} HS đã làm
                            </button>
                          )}
                        </div>
                        <p className="text-xs text-[#5C7A99]">
                          Ngày tạo link: <span className="font-bold text-[#1A3A5C] tabular-nums">{deck.createdAt ? formatDate(deck.createdAt) : '—'}</span>
                        </p>
                        {deck.grade && (
                          <p className="text-xs text-[#5C7A99]">
                            Lớp: <span className="font-extrabold text-[#1A3A5C]">{deck.grade}</span>
                          </p>
                        )}
                        <code className="block text-[11px] font-mono text-[#1769AA] truncate" title={sharePath}>
                          {sharePath}
                        </code>
                        {deck.isCustom && (() => {
                          const st = deckPublishStates[deck.id];
                          const isPublished = st === 'published' || Boolean(deck.createdAt);
                          return (
                            <div className="mt-2 flex justify-end">
                              <button
                                type="button"
                                onClick={() => publishDeck(deck, true)}
                                disabled={st === 'publishing'}
                                title="Đăng bộ từ lên máy chủ để link mở trên mọi máy"
                                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-extrabold rounded-full border-2 border-[#1A3A5C] transition-colors whitespace-nowrap ${
                                  st === 'publishing'
                                    ? 'bg-white text-[#5C7A99] opacity-70'
                                    : st === 'error'
                                      ? 'bg-[#FFE3EE] text-[#C22568]'
                                      : isPublished
                                        ? 'bg-[#DFF6F3] text-[#0B7A6F]'
                                        : 'bg-[#FFC93C] text-[#1A3A5C] hover:bg-[#FFD966]'
                                }`}
                              >
                                {st === 'publishing' ? (
                                  'Đang lưu…'
                                ) : st === 'error' ? (
                                  'Lỗi — thử lại'
                                ) : isPublished ? (
                                  <>
                                    <Check className="w-3.5 h-3.5" />
                                    Đã publish
                                  </>
                                ) : (
                                  <>
                                    <CloudUpload className="w-3.5 h-3.5" />
                                    Publish
                                  </>
                                )}
                              </button>
                            </div>
                          );
                        })()}
                      </div>

                      <div className="mt-4 flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleCopyLink(deck)}
                          className={`flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-full border-[2px] transition-colors whitespace-nowrap ${
                            isCopied
                              ? 'bg-[#DFF6F3] border-[#1A3A5C] text-[#0B7A6F]'
                              : 'bg-white border-[#1A3A5C]/30 text-[#1A3A5C] hover:border-[#1A3A5C] hover:bg-[#FFF9EC]'
                          }`}
                        >
                          {isCopied ? (
                            <>
                              <Check className="w-3.5 h-3.5" />
                              Đã sao chép
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5" />
                              Sao chép link
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            void buildDeckUrl(deck, true).then((url) => {
                              setPresetBaseUrl(url);
                              setPresetTargetDeck(deck);
                            });
                          }}
                          title="Tạo link học có setup sẵn phụ đề, 2D/đục lỗ, góc máy, thời tiết, ánh sáng..."
                          className="inline-flex items-center justify-center gap-1 px-2.5 py-1.5 text-xs font-extrabold text-[#1A3A5C] bg-[#FFF3CC] border-[2px] border-[#1A3A5C] rounded-full hover:bg-[#FFE38A] transition-colors whitespace-nowrap"
                        >
                          <SlidersHorizontal className="w-3.5 h-3.5" />
                          Setup
                        </button>
                        {deck.deckType === 'dictation' ? (
                          <button
                            type="button"
                            onClick={() => setWorksheetTargetDeck(deck)}
                            title="Mở cửa sổ chọn từ đục lỗ & xuất phiếu bài tập điền từ"
                            className="inline-flex items-center justify-center gap-1 px-2.5 py-1.5 text-xs font-extrabold text-[#0B7A6F] bg-[#DFF6F3] border-[2px] border-[#1A3A5C] rounded-full hover:bg-[#c5efe9] transition-colors whitespace-nowrap"
                          >
                            <FileText className="w-3.5 h-3.5" />
                            Phiếu
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setVocabWorksheetTargetDeck(deck)}
                            title="Xuất phiếu bài tập từ vựng (Phần A: Chính tả, Phần B: Vận dụng)"
                            className="inline-flex items-center justify-center gap-1 px-2.5 py-1.5 text-xs font-extrabold text-[#0B7A6F] bg-[#DFF6F3] border-[2px] border-[#1A3A5C] rounded-full hover:bg-[#c5efe9] transition-colors whitespace-nowrap"
                          >
                            <FileText className="w-3.5 h-3.5" />
                            Phiếu
                          </button>
                        )}
                        {deck.deckType === 'readaloud' && deck.videoUrl && (
                          <a
                            href={deck.videoUrl}
                            download={`${deck.id}.mp4`}
                            title="Tải video tập đọc HD (.mp4) dựng sẵn"
                            className="inline-flex items-center justify-center gap-1 px-2.5 py-1.5 text-xs font-extrabold text-[#1A3A5C] bg-[#E4F5FF] border-[2px] border-[#1A3A5C] rounded-full hover:bg-[#cbe9ff] transition-colors whitespace-nowrap"
                          >
                            <Download className="w-3.5 h-3.5" />
                            Tải MP4
                          </a>
                        )}
                        {isAiStudioDevHost() ? (
                          <a
                            href={sharePath || toShareUrl(`/deck/${deck.id}`)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-extrabold text-white bg-[#1769AA] border-[2px] border-[#1A3A5C] rounded-full hover:bg-[#12558B] transition-colors whitespace-nowrap"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                            Mở bài học
                          </a>
                        ) : (
                          <button
                            type="button"
                            onClick={() => onOpenDeckLink(deck)}
                            className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-extrabold text-white bg-[#1769AA] border-[2px] border-[#1A3A5C] rounded-full hover:bg-[#12558B] transition-colors whitespace-nowrap"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                            Mở bài học
                          </button>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            )}

            {totalPages > 1 && (
              <nav
                aria-label="Phân trang bộ từ"
                className="mt-6 flex items-center justify-center gap-1.5"
              >
                <button
                  type="button"
                  onClick={() => setPage(safePage - 1)}
                  disabled={safePage <= 1}
                  className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-bold text-[#1A3A5C] bg-white border-[2px] border-[#1A3A5C]/30 rounded-full hover:border-[#1A3A5C] disabled:opacity-40 disabled:hover:border-[#1A3A5C]/30 transition-colors"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  Trước
                </button>
                {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setPage(p)}
                    aria-current={p === safePage ? 'page' : undefined}
                    className={`w-8 h-8 grid place-items-center text-xs font-extrabold rounded-full border-2 tabular-nums transition-colors ${
                      p === safePage
                        ? 'bg-[#1769AA] border-[#1A3A5C] text-white shadow-[2px_2px_0_#1A3A5C]'
                        : 'bg-white border-[#1A3A5C]/30 text-[#1A3A5C] hover:border-[#1A3A5C]'
                    }`}
                  >
                    {p}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setPage(safePage + 1)}
                  disabled={safePage >= totalPages}
                  className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-bold text-[#1A3A5C] bg-white border-[2px] border-[#1A3A5C]/30 rounded-full hover:border-[#1A3A5C] disabled:opacity-40 disabled:hover:border-[#1A3A5C]/30 transition-colors"
                >
                  Sau
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </nav>
            )}
          </section>
        )}

        {activeTab === 'editor' && (
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <form
              onSubmit={handleSubmit}
              className="lg:col-span-7 bg-white border-[2.5px] border-[#1A3A5C] rounded-2xl shadow-[4px_4px_0_#1A3A5C] p-6 sm:p-8 space-y-5"
            >
              <div className="flex items-center justify-between gap-4">
                <h1 className="text-2xl font-extrabold tracking-tight">
                  {editingDeckId
                    ? editorDeckType === 'dictation'
                      ? 'Chỉnh sửa bài Dictation'
                      : editorDeckType === 'readaloud'
                      ? 'Chỉnh sửa bảng từ tập đọc'
                      : 'Chỉnh sửa bộ từ vựng'
                    : 'Tạo học liệu mới'}
                </h1>
                <button
                  type="button"
                  onClick={() => setActiveTab('list')}
                  className="text-xs font-bold text-[#5C7A99] hover:text-[#1A3A5C] underline decoration-[#FFC93C] decoration-[3px] underline-offset-4"
                >
                  Quay lại danh sách
                </button>
              </div>

              {/* Bộ chọn loại bài: Bộ từ vựng / Bài Dictation / Bảng từ tập đọc */}
              <div>
                <p className="block text-sm font-bold text-[#1A3A5C] mb-2">
                  Loại học liệu (Giao diện học sinh tự động hiển thị theo loại này)
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      setEditorDeckType('vocab');
                      setFormError('');
                    }}
                    className={`flex items-center gap-2.5 p-3 rounded-xl border-[2.5px] text-left transition-all ${
                      editorDeckType === 'vocab'
                        ? 'bg-[#FFF3CC] border-[#1A3A5C] shadow-[3px_3px_0_#1A3A5C]'
                        : 'bg-[#FFF9EC] border-[#1A3A5C]/25 text-[#5C7A99] hover:border-[#1A3A5C]'
                    }`}
                  >
                    <BookOpen className="w-5 h-5 text-[#1769AA] shrink-0" />
                    <div>
                      <p className="text-sm font-extrabold text-[#1A3A5C]">Bộ từ vựng</p>
                      <p className="text-[11px] text-[#5C7A99]">Gõ từ, Trắc nghiệm, Flashcard…</p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setEditorDeckType('dictation');
                      setFormError('');
                    }}
                    className={`flex items-center gap-2.5 p-3 rounded-xl border-[2.5px] text-left transition-all ${
                      editorDeckType === 'dictation'
                        ? 'bg-[#E4F5FF] border-[#1A3A5C] shadow-[3px_3px_0_#1A3A5C]'
                        : 'bg-[#FFF9EC] border-[#1A3A5C]/25 text-[#5C7A99] hover:border-[#1A3A5C]'
                    }`}
                  >
                    <Headphones className="w-5 h-5 text-[#C22568] shrink-0" />
                    <div>
                      <p className="text-sm font-extrabold text-[#1A3A5C]">Bài Dictation</p>
                      <p className="text-[11px] text-[#5C7A99]">Nghe từng câu, điền từ…</p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setEditorDeckType('readaloud');
                      setFormError('');
                    }}
                    className={`flex items-center gap-2.5 p-3 rounded-xl border-[2.5px] text-left transition-all ${
                      editorDeckType === 'readaloud'
                        ? 'bg-[#DFF6F3] border-[#1A3A5C] shadow-[3px_3px_0_#1A3A5C]'
                        : 'bg-[#FFF9EC] border-[#1A3A5C]/25 text-[#5C7A99] hover:border-[#1A3A5C]'
                    }`}
                  >
                    <ImagePlus className="w-5 h-5 text-[#0B7A6F] shrink-0" />
                    <div>
                      <p className="text-sm font-extrabold text-[#1A3A5C]">Bảng tập đọc</p>
                      <p className="text-[11px] text-[#5C7A99]">Ảnh bảng → Video đọc 2 lần</p>
                    </div>
                  </button>
                </div>
              </div>

              <div>
                <label
                  htmlFor="admin-deck-title"
                  className="block text-sm font-bold text-[#1A3A5C]"
                >
                  {editorDeckType === 'dictation'
                    ? 'Tên bài Dictation'
                    : editorDeckType === 'readaloud'
                    ? 'Tên bảng từ tập đọc'
                    : 'Tên bộ từ'}
                </label>
                <input
                  id="admin-deck-title"
                  type="text"
                  value={title}
                  onChange={(e) => {
                    setTitle(e.target.value);
                    setFormError('');
                  }}
                  placeholder={
                    editorDeckType === 'dictation'
                      ? 'Ví dụ: Flyers Listening Part 1: At the Library'
                      : 'Ví dụ: Unit 5: Weather & Seasons'
                  }
                  className="mt-1.5 w-full px-3.5 py-2.5 text-sm bg-white border-2 border-[#1A3A5C]/25 rounded-xl focus:border-[#1769AA] outline-none placeholder:text-[#5C7A99]/60"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="admin-deck-subtitle"
                    className="block text-sm font-bold text-[#1A3A5C]"
                  >
                    Mô tả ngắn (không bắt buộc)
                  </label>
                  <input
                    id="admin-deck-subtitle"
                    type="text"
                    value={subtitle}
                    onChange={(e) => setSubtitle(e.target.value)}
                    placeholder="Ví dụ: Bài luyện nghe thứ Ba"
                    className="mt-1.5 w-full px-3.5 py-2.5 text-sm bg-white border-2 border-[#1A3A5C]/25 rounded-xl focus:border-[#1769AA] outline-none placeholder:text-[#5C7A99]/60"
                  />
                </div>

                <div>
                  <label
                    htmlFor="admin-deck-grade"
                    className="block text-sm font-bold text-[#1A3A5C]"
                  >
                    Lớp (không bắt buộc)
                  </label>
                  <input
                    id="admin-deck-grade"
                    type="text"
                    list="admin-class-suggestions"
                    value={grade}
                    onChange={(e) => setGrade(e.target.value)}
                    placeholder="Ví dụ: Lớp 4A"
                    className="mt-1.5 w-full px-3.5 py-2.5 text-sm bg-white border-2 border-[#1A3A5C]/25 rounded-xl focus:border-[#1769AA] outline-none placeholder:text-[#5C7A99]/60"
                  />
                  <datalist id="admin-class-suggestions">
                    {classNameSuggestions.map((name) => (
                      <option key={name} value={name} />
                    ))}
                  </datalist>
                </div>
              </div>

              {editorDeckType === 'dictation' ? (
                <div className="space-y-4 pt-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-sm font-bold text-[#1A3A5C]">Giọng đọc mặc định (khi không có Audio):</span>
                    <div className="inline-flex rounded-full border-2 border-[#1A3A5C]/25 p-0.5 bg-[#FFF9EC]">
                      {(['en-GB', 'en-US'] as AccentCode[]).map((code) => (
                        <button
                          key={code}
                          type="button"
                          onClick={() => setDictationAccent(code)}
                          className={`px-3 py-1 text-xs font-extrabold rounded-full transition-colors ${
                            dictationAccent === code
                              ? 'bg-[#1769AA] text-white'
                              : 'text-[#5C7A99] hover:text-[#1A3A5C]'
                          }`}
                        >
                          {code === 'en-GB' ? 'UK (Anh-Anh)' : 'US (Anh-Mỹ)'}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* 3 cách nhập cho Dictation */}
                  <div className="inline-flex flex-wrap rounded-2xl border-2 border-[#1A3A5C]/25 p-1 bg-[#FFF9EC] gap-1">
                    <button
                      type="button"
                      onClick={() => setDictationInputMethod('passage')}
                      className={`px-3 py-1.5 text-xs font-extrabold rounded-xl transition-colors ${
                        dictationInputMethod === 'passage'
                          ? 'bg-[#1769AA] text-white'
                          : 'text-[#5C7A99] hover:text-[#1A3A5C]'
                      }`}
                    >
                      1. Dán đoạn văn / Câu
                    </button>
                    <button
                      type="button"
                      onClick={() => setDictationInputMethod('audio')}
                      className={`px-3 py-1.5 text-xs font-extrabold rounded-xl transition-colors ${
                        dictationInputMethod === 'audio'
                          ? 'bg-[#1769AA] text-white'
                          : 'text-[#5C7A99] hover:text-[#1A3A5C]'
                      }`}
                    >
                      2. Upload Audio (&lt; 5 phút) + AI
                    </button>
                    <button
                      type="button"
                      onClick={() => setDictationInputMethod('subtitle')}
                      className={`px-3 py-1.5 text-xs font-extrabold rounded-xl transition-colors ${
                        dictationInputMethod === 'subtitle'
                          ? 'bg-[#1769AA] text-white'
                          : 'text-[#5C7A99] hover:text-[#1A3A5C]'
                      }`}
                    >
                      3. Import .srt / .vtt
                    </button>
                  </div>

                  {dictationInputMethod === 'passage' && (
                    <div className="space-y-3 bg-[#FFF9EC]/70 border-2 border-[#1A3A5C]/15 rounded-xl p-4">
                      <div>
                        <label htmlFor="dict-passage-en" className="block text-xs font-extrabold text-[#1A3A5C]">
                          Đoạn văn tiếng Anh (hỗ trợ hội thoại "Tom: ..." &amp; ngoặc [từ điền khuyết])
                        </label>
                        <textarea
                          id="dict-passage-en"
                          rows={5}
                          value={passageEnInput}
                          onChange={(e) => setPassageEnInput(e.target.value)}
                          placeholder={SAMPLE_PASSAGE_EN}
                          className="mt-1.5 w-full px-3 py-2 text-sm bg-white border-2 border-[#1A3A5C]/25 rounded-xl focus:border-[#1769AA] outline-none"
                        />
                      </div>

                      <div>
                        <label htmlFor="dict-passage-vi" className="block text-xs font-extrabold text-[#1A3A5C]">
                          Nghĩa tiếng Việt từng câu (không bắt buộc)
                        </label>
                        <textarea
                          id="dict-passage-vi"
                          rows={3}
                          value={passageViInput}
                          onChange={(e) => setPassageViInput(e.target.value)}
                          placeholder={SAMPLE_PASSAGE_VI}
                          className="mt-1.5 w-full px-3 py-2 text-sm bg-white border-2 border-[#1A3A5C]/25 rounded-xl focus:border-[#1769AA] outline-none"
                        />
                      </div>

                      <div className="pt-1 border-t border-[#1A3A5C]/10 space-y-2">
                        <label className="block text-xs font-extrabold text-[#1A3A5C]">
                          Đính kèm thêm file Audio gốc nếu có (dưới 5 phút, ≤ 10 MB — không bắt buộc)
                        </label>
                        <div className="flex flex-wrap items-center gap-2">
                          <label className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold bg-white border-2 border-[#1A3A5C]/30 rounded-full cursor-pointer hover:border-[#1A3A5C]">
                            <Upload className="w-3.5 h-3.5 text-[#1769AA]" />
                            {audioFile ? audioFile.name : 'Chọn file MP3 / WAV / M4A'}
                            <input
                              type="file"
                              accept="audio/*"
                              className="hidden"
                              onChange={(e) => void handleSelectAudioFile(e.target.files?.[0] || null)}
                            />
                          </label>
                          {audioFile && (
                            <button
                              type="button"
                              onClick={clearAudioDraft}
                              className="text-xs font-bold text-[#C22568] hover:underline"
                            >
                              Gỡ audio
                            </button>
                          )}
                          {audioDurationSec && (
                            <span className="text-xs font-mono text-[#0B7A6F] font-bold">
                              Thời lượng: {formatSecLabel(audioDurationSec)}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => void handleSplitPassage()}
                          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-extrabold text-white bg-[#1769AA] border-2 border-[#1A3A5C] rounded-full hover:bg-[#12558B] transition-colors"
                        >
                          {audioFile ? 'Tách câu & Canh nhanh theo Audio' : 'Tách thành từng câu'}
                        </button>
                        {audioFile && (
                          <button
                            type="button"
                            disabled={analyzingAudio}
                            onClick={() => void handleAnalyzeAudioWithAI(passageEnInput, passageViInput)}
                            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-extrabold text-[#1A3A5C] bg-[#FFC93C] border-2 border-[#1A3A5C] rounded-full hover:bg-[#FFD966] disabled:opacity-60 transition-colors"
                          >
                            {analyzingAudio ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <Sparkles className="w-3.5 h-3.5" />
                            )}
                            {analyzingAudio ? 'AI đang khớp Audio…' : 'AI khớp Timestamp chuẩn theo Transcript'}
                          </button>
                        )}
                      </div>
                    </div>
                  )}

                  {dictationInputMethod === 'audio' && (
                    <div className="space-y-3 bg-[#FFF9EC]/70 border-2 border-[#1A3A5C]/15 rounded-xl p-4">
                      <div>
                        <label className="block text-xs font-extrabold text-[#1A3A5C] mb-1.5">
                          Chọn file Audio tiếng Anh (dưới 5 phút, tối đa 10 MB)
                        </label>
                        <div className="flex flex-wrap items-center gap-2">
                          <label className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-extrabold bg-white border-2 border-[#1A3A5C] rounded-full cursor-pointer hover:bg-[#FFF3CC]">
                            <Upload className="w-4 h-4 text-[#1769AA]" />
                            {audioFile ? audioFile.name : 'Tải lên file Audio (MP3, WAV, M4A...)'}
                            <input
                              type="file"
                              accept="audio/*"
                              className="hidden"
                              onChange={(e) => void handleSelectAudioFile(e.target.files?.[0] || null)}
                            />
                          </label>
                          {audioFile && (
                            <button
                              type="button"
                              onClick={clearAudioDraft}
                              className="text-xs font-bold text-[#C22568] hover:underline"
                            >
                              Xóa file
                            </button>
                          )}
                          {audioDurationSec && (
                            <span className="px-2.5 py-0.5 rounded-full bg-[#DFF6F3] border border-[#1A3A5C] text-[11px] font-mono font-bold text-[#0B7A6F]">
                              {formatSecLabel(audioDurationSec)}
                            </span>
                          )}
                        </div>
                      </div>

                      <div>
                        <label htmlFor="audio-transcript-opt" className="block text-xs font-extrabold text-[#1A3A5C]">
                          Transcript tiếng Anh có sẵn (Không bắt buộc — Nếu dán sẵn, AI sẽ giữ nguyên văn bản &amp; căn giây chính xác)
                        </label>
                        <textarea
                          id="audio-transcript-opt"
                          rows={4}
                          value={audioTranscriptInput}
                          onChange={(e) => setAudioTranscriptInput(e.target.value)}
                          placeholder="Để trống nếu muốn AI tự nghe và chép Transcript từ đầu. Hoặc dán sẵn đoạn văn/các câu tiếng Anh tại đây..."
                          className="mt-1.5 w-full px-3 py-2 text-sm bg-white border-2 border-[#1A3A5C]/25 rounded-xl focus:border-[#1769AA] outline-none"
                        />
                      </div>

                      {audioTranscriptInput.trim() && (
                        <div>
                          <label htmlFor="audio-transcript-vi-opt" className="block text-xs font-extrabold text-[#1A3A5C]">
                            Bản dịch tiếng Việt có sẵn (Không bắt buộc)
                          </label>
                          <textarea
                            id="audio-transcript-vi-opt"
                            rows={2}
                            value={audioTranscriptViInput}
                            onChange={(e) => setAudioTranscriptViInput(e.target.value)}
                            placeholder="Dán nghĩa tiếng Việt nếu có (mỗi dòng tương ứng 1 câu)..."
                            className="mt-1.5 w-full px-3 py-2 text-sm bg-white border-2 border-[#1A3A5C]/25 rounded-xl focus:border-[#1769AA] outline-none"
                          />
                        </div>
                      )}

                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        <button
                          type="button"
                          disabled={!audioFile || analyzingAudio}
                          onClick={() => void handleAnalyzeAudioWithAI()}
                          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-extrabold text-white bg-[#1769AA] border-2 border-[#1A3A5C] rounded-full hover:bg-[#12558B] disabled:opacity-50 transition-colors"
                        >
                          {analyzingAudio ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : (
                            <Sparkles className="w-4 h-4" />
                          )}
                          {analyzingAudio
                            ? 'Đang phân tích Audio & tách câu…'
                            : audioTranscriptInput.trim()
                            ? 'AI căn Timestamp theo Transcript sẵn'
                            : 'AI tự tách câu & viết Transcript'}
                        </button>
                        {audioTranscriptInput.trim() && (
                          <button
                            type="button"
                            disabled={!audioFile || analyzingAudio}
                            onClick={() => void handleOfflineAlignAudioTranscript()}
                            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-extrabold text-[#1A3A5C] bg-[#DFF6F3] border-2 border-[#1A3A5C] rounded-full hover:bg-[#BBEAE4] disabled:opacity-50 transition-colors"
                          >
                            Căn mốc nhanh theo khoảng lặng (Không cần AI)
                          </button>
                        )}
                      </div>
                    </div>
                  )}

                  {dictationInputMethod === 'subtitle' && (
                    <div className="space-y-3 bg-[#FFF9EC]/70 border-2 border-[#1A3A5C]/15 rounded-xl p-4">
                      <div>
                        <label htmlFor="dict-srt-input" className="block text-xs font-extrabold text-[#1A3A5C]">
                          Dán nội dung phụ đề .SRT hoặc .VTT
                        </label>
                        <textarea
                          id="dict-srt-input"
                          rows={5}
                          value={subtitleInput}
                          onChange={(e) => setSubtitleInput(e.target.value)}
                          placeholder={`1\n00:00:01,000 --> 00:00:04,200\nTom: Hello Lucy, welcome back!\n\n2\n00:00:04,500 --> 00:00:07,800\nLucy: Thank you!`}
                          className="mt-1.5 w-full px-3 py-2 text-xs font-mono bg-white border-2 border-[#1A3A5C]/25 rounded-xl focus:border-[#1769AA] outline-none"
                        />
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <label className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold bg-white border-2 border-[#1A3A5C]/30 rounded-full cursor-pointer hover:border-[#1A3A5C]">
                          <Upload className="w-3.5 h-3.5 text-[#1769AA]" />
                          Nạp file .srt / .vtt
                          <input
                            type="file"
                            accept=".srt,.vtt,text/vtt,text/plain"
                            className="hidden"
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              if (!file) return;
                              void file.text().then((txt) => setSubtitleInput(txt));
                            }}
                          />
                        </label>
                        <button
                          type="button"
                          onClick={handleParseSubtitle}
                          className="inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-extrabold text-white bg-[#1769AA] border-2 border-[#1A3A5C] rounded-full hover:bg-[#12558B]"
                        >
                          Đọc phụ đề thành câu
                        </button>
                      </div>

                      <div className="pt-2 border-t border-[#1A3A5C]/10 space-y-2">
                        <label htmlFor="dict-audio-url" className="block text-xs font-extrabold text-[#1A3A5C]">
                          Hoặc dán Link MP3 công khai / Chọn file Audio đính kèm
                        </label>
                        <input
                          id="dict-audio-url"
                          type="url"
                          value={audioUrlInput}
                          onChange={(e) => setAudioUrlInput(e.target.value)}
                          placeholder="https://example.com/lesson-audio.mp3"
                          className="w-full px-3 py-2 text-xs bg-white border-2 border-[#1A3A5C]/25 rounded-xl focus:border-[#1769AA] outline-none"
                        />
                        <label className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold bg-white border-2 border-[#1A3A5C]/30 rounded-full cursor-pointer hover:border-[#1A3A5C]">
                          <Upload className="w-3.5 h-3.5 text-[#1769AA]" />
                          {audioFile ? audioFile.name : 'Hoặc tải lên file Audio (< 5 phút)'}
                          <input
                            type="file"
                            accept="audio/*"
                            className="hidden"
                            onChange={(e) => void handleSelectAudioFile(e.target.files?.[0] || null)}
                          />
                        </label>
                      </div>
                    </div>
                  )}

                  {audioAnalyzeMsg && (
                    <p role="status" className="px-3 py-2 rounded-xl bg-[#DFF6F3] border-2 border-[#0B7A6F] text-xs font-bold text-[#0B7A6F]">
                      {audioAnalyzeMsg}
                    </p>
                  )}
                </div>
              ) : editorDeckType === 'readaloud' ? (
                <div className="space-y-4 pt-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-sm font-bold text-[#1A3A5C]">Giọng đọc video:</span>
                    <div className="inline-flex rounded-full border-2 border-[#1A3A5C]/25 p-0.5 bg-[#FFF9EC]">
                      {(['en-GB', 'en-US'] as AccentCode[]).map((code) => (
                        <button
                          key={code}
                          type="button"
                          onClick={() => setDictationAccent(code)}
                          className={`px-3 py-1 text-xs font-extrabold rounded-full transition-colors ${
                            dictationAccent === code
                              ? 'bg-[#0B7A6F] text-white'
                              : 'text-[#5C7A99] hover:text-[#1A3A5C]'
                          }`}
                        >
                          {code === 'en-GB' ? 'Anh-Anh' : 'Anh-Mỹ'}
                        </button>
                      ))}
                    </div>
                  </div>

                  <label className="block rounded-2xl border-2 border-dashed border-[#0B7A6F]/55 bg-[#F2FBF9] hover:bg-[#E7F8F5] transition-colors p-5 text-center cursor-pointer">
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp,image/gif"
                      className="sr-only"
                      disabled={analyzingBoard}
                      onChange={(e) => {
                        const file = e.target.files?.[0] || null;
                        void handleBoardImageChange(file);
                        e.target.value = '';
                      }}
                    />
                    <div className="flex flex-col items-center gap-2">
                      {analyzingBoard ? (
                        <Loader2 className="w-7 h-7 text-[#0B7A6F] animate-spin" />
                      ) : (
                        <ImagePlus className="w-7 h-7 text-[#0B7A6F]" />
                      )}
                      <p className="text-sm font-extrabold text-[#1A3A5C]">
                        {analyzingBoard
                          ? 'Đang đọc ảnh bảng & tạo câu ví dụ…'
                          : 'Tải ảnh bảng học chi tiết lên'}
                      </p>
                      <p className="text-xs text-[#5C7A99]">
                        PNG, JPG hoặc WEBP (tối đa 8 MB). Hệ thống tự tách từ, từ loại, nghĩa, phiên âm và viết câu ví dụ dễ hiểu.
                      </p>
                    </div>
                  </label>

                  {boardImagePreviewUrl && (
                    <div className="rounded-xl border-2 border-[#1A3A5C]/20 overflow-hidden bg-white p-2">
                      <img
                        src={boardImagePreviewUrl}
                        alt="Ảnh bảng học đã tải lên"
                        className="w-full max-h-56 object-contain rounded-lg"
                      />
                    </div>
                  )}

                  {boardAnalyzeMsg && (
                    <p role="status" className="px-3 py-2 rounded-xl bg-[#DFF6F3] border-2 border-[#0B7A6F] text-xs font-bold text-[#0B7A6F]">
                      {boardAnalyzeMsg}
                    </p>
                  )}

                  <p className="text-xs text-[#5C7A99] leading-relaxed">
                    Sau khi lưu, học sinh sẽ xem <strong>slide chữ lớn</strong> tự động đọc mỗi từ <strong>2 lần</strong> + <strong>1 câu ví dụ giọng xen kẽ</strong>, có nút <strong>Tải video</strong> và <strong>In phiếu (A: Chính tả, B: Vận dụng)</strong>.
                  </p>
                </div>
              ) : (
                <div>
                  <div className="flex items-center justify-between">
                    <label
                      htmlFor="admin-deck-lines"
                      className="block text-sm font-bold text-[#1A3A5C]"
                    >
                      Danh sách từ (mỗi dòng 1 cặp)
                    </label>
                    <span className="inline-block px-2.5 py-0.5 rounded-full bg-[#DFF6F3] border-2 border-[#1A3A5C] text-[11px] font-extrabold text-[#0B7A6F] tabular-nums">
                      Hợp lệ: {previewItems.length} từ
                    </span>
                  </div>
                  <textarea
                    id="admin-deck-lines"
                    rows={10}
                    value={rawLines}
                    onChange={(e) => {
                      setRawLines(e.target.value);
                      setFormError('');
                    }}
                    placeholder={SAMPLE_PAIRS}
                    className="mt-1.5 w-full px-3.5 py-2.5 text-sm font-mono bg-white border-2 border-[#1A3A5C]/25 rounded-xl focus:border-[#1769AA] outline-none placeholder:text-[#5C7A99]/60"
                  />
                  <p className="mt-1.5 text-xs text-[#5C7A99] leading-relaxed">
                    Định dạng: <code className="font-mono font-bold text-[#1A3A5C]">Nghĩa tiếng Việt | English</code> (có thể thêm{' '}
                    <code className="font-mono font-bold text-[#1A3A5C]">| từ loại | IPA | câu ví dụ | nghĩa câu ví dụ</code>).
                  </p>
                </div>
              )}

              {formError && (
                <p role="alert" className="inline-block px-3 py-1.5 rounded-lg bg-[#FFE3EE] border-2 border-[#C22568] text-xs font-bold text-[#C22568]">
                  {formError}
                </p>
              )}

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setActiveTab('list')}
                  className="px-4 py-2.5 text-sm font-bold text-[#1A3A5C] bg-white border-[2.5px] border-[#1A3A5C]/30 hover:border-[#1A3A5C] rounded-full transition-colors"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 text-sm font-extrabold text-white bg-[#1769AA] border-[2.5px] border-[#1A3A5C] rounded-full shadow-[3px_3px_0_#1A3A5C] hover:bg-[#12558B] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none transition-all"
                >
                  {editingDeckId ? 'Cập nhật & Tạo link' : 'Lưu bài học & Lấy link'}
                </button>
              </div>
            </form>

            {editorDeckType === 'dictation' ? (
              <div className="lg:col-span-5 bg-[#FFF9EC] border-[2.5px] border-[#1A3A5C] rounded-2xl shadow-[4px_4px_0_#1A3A5C] p-5 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-sm font-extrabold text-[#1A3A5C]">
                    Xem trước &amp; Chỉnh sửa từng câu
                  </h2>
                  <span className="inline-block px-2.5 py-0.5 rounded-full bg-[#E4F5FF] border-2 border-[#1A3A5C] text-[11px] font-extrabold text-[#07539B] tabular-nums">
                    {dictationItems.length} câu
                  </span>
                </div>

                {(audioPreviewUrl || audioUrlInput.trim()) && (
                  <audio
                    controls
                    src={audioPreviewUrl || audioUrlInput.trim()}
                    className="w-full h-9"
                  />
                )}

                {dictationItems.length === 0 ? (
                  <p className="text-xs text-[#5C7A99] leading-relaxed">
                    Dán đoạn văn hoặc upload file Audio ở cột bên trái rồi bấm nút tách câu để chỉnh sửa từng câu tại đây.
                  </p>
                ) : (
                  <div className="space-y-3 max-h-[540px] overflow-y-auto pr-1">
                    {dictationItems.map((item, idx) => (
                      <div
                        key={item.id}
                        className="bg-white border-2 border-[#1A3A5C]/20 rounded-xl p-3 space-y-2 text-xs"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono font-extrabold text-[#1769AA] tabular-nums">
                            Câu #{idx + 1}
                          </span>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() =>
                                playItemSegment({
                                  item,
                                  audioUrl: audioPreviewUrl || (audioUrlInput.trim() || null),
                                  accent: dictationAccent,
                                  rate: 0.95,
                                })
                              }
                              className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-[#E4F5FF] text-[#07539B] font-bold hover:bg-[#cce9ff]"
                            >
                              <Play className="w-3 h-3" />
                              Nghe thử
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setDictationItems((prev) => prev.filter((_, i) => i !== idx))
                              }
                              aria-label={`Xóa câu ${idx + 1}`}
                              className="p-1 text-[#5C7A99] hover:text-[#C22568]"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        <div className="grid grid-cols-3 gap-2">
                          <input
                            type="text"
                            value={item.speaker || ''}
                            onChange={(e) => {
                              const val = e.target.value;
                              setDictationItems((prev) =>
                                prev.map((it, i) => (i === idx ? { ...it, speaker: val || undefined } : it))
                              );
                            }}
                            placeholder="Người nói"
                            className="px-2 py-1 border border-[#1A3A5C]/20 rounded-lg text-xs"
                          />
                          <input
                            type="number"
                            step="0.1"
                            min="0"
                            value={item.startSec ?? ''}
                            onChange={(e) => {
                              const val = e.target.value === '' ? undefined : Number(e.target.value);
                              setDictationItems((prev) =>
                                prev.map((it, i) => (i === idx ? { ...it, startSec: val } : it))
                              );
                            }}
                            placeholder="Bắt đầu (s)"
                            className="px-2 py-1 border border-[#1A3A5C]/20 rounded-lg text-xs font-mono tabular-nums"
                          />
                          <input
                            type="number"
                            step="0.1"
                            min="0"
                            value={item.endSec ?? ''}
                            onChange={(e) => {
                              const val = e.target.value === '' ? undefined : Number(e.target.value);
                              setDictationItems((prev) =>
                                prev.map((it, i) => (i === idx ? { ...it, endSec: val } : it))
                              );
                            }}
                            placeholder="Kết thúc (s)"
                            className="px-2 py-1 border border-[#1A3A5C]/20 rounded-lg text-xs font-mono tabular-nums"
                          />
                        </div>

                        <input
                          type="text"
                          value={item.en}
                          onChange={(e) => {
                            const val = e.target.value;
                            setDictationItems((prev) =>
                              prev.map((it, i) => (i === idx ? { ...it, en: val } : it))
                            );
                          }}
                          placeholder="Câu tiếng Anh..."
                          className="w-full px-2.5 py-1.5 border border-[#1A3A5C]/20 rounded-lg text-xs font-semibold text-[#1A3A5C]"
                        />

                        <input
                          type="text"
                          value={item.vi}
                          onChange={(e) => {
                            const val = e.target.value;
                            setDictationItems((prev) =>
                              prev.map((it, i) => (i === idx ? { ...it, vi: val } : it))
                            );
                          }}
                          placeholder="Nghĩa tiếng Việt (không bắt buộc)..."
                          className="w-full px-2.5 py-1.5 border border-[#1A3A5C]/20 rounded-lg text-xs text-[#5C7A99]"
                        />
                      </div>
                    ))}
                  </div>
                )}

                <button
                  type="button"
                  onClick={() =>
                    setDictationItems((prev) => [
                      ...prev,
                      {
                        id: `${editingDeckId || 'preview'}-${prev.length + 1}`,
                        en: '',
                        vi: '',
                      },
                    ])
                  }
                  className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-extrabold text-[#1769AA] bg-white border-2 border-[#1A3A5C]/30 hover:border-[#1A3A5C] rounded-xl transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Thêm câu mới
                </button>
              </div>
            ) : editorDeckType === 'readaloud' ? (
              <div className="lg:col-span-5 bg-[#FFF9EC] border-[2.5px] border-[#1A3A5C] rounded-2xl shadow-[4px_4px_0_#1A3A5C] p-5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-sm font-extrabold text-[#1A3A5C]">
                    Rà soát &amp; chỉnh sửa từ ({readAloudItems.length})
                  </h2>
                  <span className="inline-block px-2.5 py-0.5 rounded-full bg-[#DFF6F3] border-2 border-[#1A3A5C] text-[11px] font-extrabold text-[#0B7A6F] tabular-nums">
                    {readAloudItems.length} từ
                  </span>
                </div>

                {readAloudItems.length === 0 ? (
                  <p className="text-xs text-[#5C7A99] leading-relaxed">
                    Hãy tải ảnh bảng học ở cột bên trái để tự động bóc tách danh sách từ, hoặc bấm nút <strong>Thêm từ mới</strong> bên dưới để nhập tay.
                  </p>
                ) : (
                  <div className="space-y-2.5 max-h-[520px] overflow-y-auto pr-1">
                    {readAloudItems.map((item, idx) => (
                      <div
                        key={item.id}
                        className="rounded-xl bg-white border-2 border-[#1A3A5C]/15 p-3 space-y-1.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-xs font-extrabold text-[#0B7A6F]">
                            #{idx + 1}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              setReadAloudItems((prev) => prev.filter((_, i) => i !== idx))
                            }
                            aria-label={`Xóa từ ${idx + 1}`}
                            className="p-1 text-[#5C7A99] hover:text-[#C22568]"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <div className="grid grid-cols-3 gap-1.5">
                          <input
                            type="text"
                            value={item.en}
                            onChange={(e) => {
                              const val = e.target.value;
                              setReadAloudItems((prev) =>
                                prev.map((it, i) => (i === idx ? { ...it, en: val } : it))
                              );
                            }}
                            placeholder="Từ tiếng Anh"
                            className="col-span-2 px-2 py-1 border border-[#1A3A5C]/20 rounded-lg text-xs font-bold text-[#1A3A5C]"
                          />
                          <input
                            type="text"
                            value={item.pos || ''}
                            onChange={(e) => {
                              const val = e.target.value;
                              setReadAloudItems((prev) =>
                                prev.map((it, i) => (i === idx ? { ...it, pos: val || undefined } : it))
                              );
                            }}
                            placeholder="Từ loại"
                            className="px-2 py-1 border border-[#1A3A5C]/20 rounded-lg text-xs"
                          />
                        </div>

                        <div className="grid grid-cols-2 gap-1.5">
                          <input
                            type="text"
                            value={item.vi}
                            onChange={(e) => {
                              const val = e.target.value;
                              setReadAloudItems((prev) =>
                                prev.map((it, i) => (i === idx ? { ...it, vi: val } : it))
                              );
                            }}
                            placeholder="Nghĩa tiếng Việt"
                            className="px-2 py-1 border border-[#1A3A5C]/20 rounded-lg text-xs text-[#334E68]"
                          />
                          <input
                            type="text"
                            value={item.ipa || ''}
                            onChange={(e) => {
                              const val = e.target.value;
                              setReadAloudItems((prev) =>
                                prev.map((it, i) => (i === idx ? { ...it, ipa: val || undefined } : it))
                              );
                            }}
                            placeholder="IPA (tuỳ chọn)"
                            className="px-2 py-1 border border-[#1A3A5C]/20 rounded-lg text-xs font-mono text-[#5C7A99]"
                          />
                        </div>

                        <input
                          type="text"
                          value={item.example || ''}
                          onChange={(e) => {
                            const val = e.target.value;
                            setReadAloudItems((prev) =>
                              prev.map((it, i) => (i === idx ? { ...it, example: val || undefined } : it))
                            );
                          }}
                          placeholder="Câu ví dụ ngắn bằng tiếng Anh..."
                          className="w-full px-2 py-1 border border-[#1A3A5C]/20 rounded-lg text-xs text-[#1A3A5C]"
                        />

                        <input
                          type="text"
                          value={item.exampleVi || ''}
                          onChange={(e) => {
                            const val = e.target.value;
                            setReadAloudItems((prev) =>
                              prev.map((it, i) => (i === idx ? { ...it, exampleVi: val || undefined } : it))
                            );
                          }}
                          placeholder="Nghĩa câu ví dụ..."
                          className="w-full px-2 py-1 border border-[#1A3A5C]/20 rounded-lg text-xs text-[#5C7A99]"
                        />

                        <input
                          type="text"
                          value={item.spokenText || ''}
                          onChange={(e) => {
                            const val = e.target.value;
                            setReadAloudItems((prev) =>
                              prev.map((it, i) => (i === idx ? { ...it, spokenText: val || undefined } : it))
                            );
                          }}
                          placeholder="Cách đọc thành tiếng (tuỳ chọn, VD: a piece of)"
                          className="w-full px-2 py-1 border border-dashed border-[#0B7A6F]/35 rounded-lg text-[11px] font-mono text-[#0B7A6F] bg-[#F2FBF9]"
                        />
                      </div>
                    ))}
                  </div>
                )}

                <button
                  type="button"
                  onClick={() =>
                    setReadAloudItems((prev) => [
                      ...prev,
                      {
                        id: `${editingDeckId || 'ra'}-${Date.now().toString(36)}-${prev.length + 1}`,
                        en: '',
                        vi: '',
                      },
                    ])
                  }
                  className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-extrabold text-[#0B7A6F] bg-white border-2 border-[#1A3A5C]/30 hover:border-[#1A3A5C] rounded-xl transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Thêm từ mới
                </button>
              </div>
            ) : (
              <div className="lg:col-span-5 bg-[#FFF9EC] border-[2.5px] border-[#1A3A5C] rounded-2xl shadow-[4px_4px_0_#1A3A5C] p-6">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-sm font-extrabold text-[#1A3A5C]">Xem trước danh sách từ</h2>
                  <span className="inline-block px-2.5 py-0.5 rounded-full bg-[#FFE3EE] border-2 border-[#1A3A5C] text-[11px] font-extrabold text-[#C22568] tabular-nums -rotate-2">
                    {previewItems.length} từ
                  </span>
                </div>

                {previewItems.length === 0 ? (
                  <p className="mt-4 text-xs text-[#5C7A99]">
                    Chưa có dòng nào đúng định dạng Nghĩa tiếng Việt | English.
                  </p>
                ) : (
                  <div className="mt-4 divide-y divide-[#1A3A5C]/10 max-h-[420px] overflow-y-auto">
                    {previewItems.map((item, idx) => (
                      <div key={item.id} className="py-2.5 flex items-start justify-between gap-3 text-xs">
                        <div className="flex items-start gap-2 min-w-0">
                          <span className="font-mono text-[#5C7A99] tabular-nums">
                            {idx + 1}.
                          </span>
                          <div className="min-w-0">
                            <div className="flex items-baseline gap-2 flex-wrap">
                              <p className="font-bold text-[#1A3A5C]">{item.en}</p>
                              {item.ipa && (
                                <span className="font-mono text-[11px] text-[#5C7A99]">
                                  {item.ipa}
                                </span>
                              )}
                            </div>
                            <p className="text-[#5C7A99]">{item.vi}</p>
                            {item.example && (
                              <p className="mt-1 text-[11px] text-[#5C7A99]">
                                {item.example}
                              </p>
                            )}
                            {item.exampleVi && (
                              <p className="text-[11px] text-[#5C7A99]/70">
                                {item.exampleVi}
                              </p>
                            )}
                          </div>
                        </div>
                        {item.pos && (
                          <span className="text-[#5C7A99] shrink-0">({formatPos(item.pos)})</span>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </section>
        )}

        {activeTab === 'classes' && (
          <section className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h1 className="text-2xl font-extrabold tracking-tight">
                  Quản lý{' '}
                  <span className="relative z-0 inline-block">
                    Lớp học &amp; Học sinh
                    <span aria-hidden="true" className="absolute left-0 right-0 bottom-[2px] h-[8px] bg-[#FFC93C] rounded -z-10" />
                  </span>
                </h1>
                <p className="mt-1.5 text-sm text-[#5C7A99] max-w-xl">
                  Tạo lớp và cấp username riêng cho từng học sinh. Học sinh cần nhập đúng username đang mở để vào lớp làm bài.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <span className="inline-block -rotate-2 px-3 py-1 rounded-full bg-[#FFE3EE] border-[2.5px] border-[#1A3A5C] shadow-[2px_2px_0_#1A3A5C] text-xs font-extrabold text-[#C22568] tabular-nums">
                  {classes.length} lớp học
                </span>
                <span className="inline-block rotate-1 px-3 py-1 rounded-full bg-[#DFF6F3] border-[2.5px] border-[#1A3A5C] shadow-[2px_2px_0_#1A3A5C] text-xs font-extrabold text-[#0B7A6F] tabular-nums">
                  {students.length} học sinh
                </span>
                <button
                  type="button"
                  disabled={loadingClasses}
                  onClick={() => void refreshClassroomData()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-extrabold text-[#1A3A5C] bg-white border-[2px] border-[#1A3A5C] rounded-full hover:bg-[#FFF3CC] disabled:opacity-50 transition-colors"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${loadingClasses ? 'animate-spin' : ''}`} />
                  Làm mới
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Cột trái: Quản lý lớp học */}
              <div className="lg:col-span-5 space-y-5">
                <form
                  onSubmit={(e) => void handleSaveClass(e)}
                  className="bg-white border-[2.5px] border-[#1A3A5C] rounded-2xl shadow-[4px_4px_0_#1A3A5C] p-5 space-y-4"
                >
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-base font-extrabold text-[#1A3A5C]">
                      {editingClassId ? 'Chỉnh sửa lớp học' : 'Tạo lớp học mới'}
                    </h2>
                    {editingClassId && (
                      <button
                        type="button"
                        onClick={resetClassForm}
                        className="text-xs font-bold text-[#5C7A99] hover:text-[#1A3A5C] underline"
                      >
                        Hủy sửa
                      </button>
                    )}
                  </div>

                  <div>
                    <label htmlFor="class-name-input" className="block text-xs font-extrabold text-[#1A3A5C]">
                      Tên lớp học
                    </label>
                    <input
                      id="class-name-input"
                      type="text"
                      value={classNameInput}
                      onChange={(e) => {
                        setClassNameInput(e.target.value);
                        setClassFormError('');
                      }}
                      placeholder="Ví dụ: Flyers 4A"
                      className="mt-1 w-full px-3 py-2 text-sm bg-white border-2 border-[#1A3A5C]/25 rounded-xl focus:border-[#1769AA] outline-none"
                    />
                  </div>

                  <div>
                    <label htmlFor="class-desc-input" className="block text-xs font-extrabold text-[#1A3A5C]">
                      Ghi chú lớp (không bắt buộc)
                    </label>
                    <input
                      id="class-desc-input"
                      type="text"
                      value={classDescInput}
                      onChange={(e) => setClassDescInput(e.target.value)}
                      placeholder="Ví dụ: Thứ 3 - Thứ 5 · 18:00"
                      className="mt-1 w-full px-3 py-2 text-sm bg-white border-2 border-[#1A3A5C]/25 rounded-xl focus:border-[#1769AA] outline-none"
                    />
                  </div>

                  {classFormError && (
                    <p role="alert" className="text-xs font-bold text-[#C22568] bg-[#FFE3EE] border-2 border-[#C22568] rounded-lg px-3 py-1.5">
                      {classFormError}
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={savingClass}
                    className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-sm font-extrabold text-white bg-[#1769AA] border-[2.5px] border-[#1A3A5C] rounded-full shadow-[3px_3px_0_#1A3A5C] hover:bg-[#12558B] disabled:opacity-60 transition-all"
                  >
                    <Plus className="w-4 h-4" />
                    {savingClass ? 'Đang lưu…' : editingClassId ? 'Lưu tên lớp' : 'Tạo lớp mới'}
                  </button>
                </form>

                <div className="bg-white border-[2.5px] border-[#1A3A5C] rounded-2xl shadow-[4px_4px_0_#1A3A5C] p-5 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-sm font-extrabold text-[#1A3A5C]">Danh sách lớp ({classes.length})</h2>
                    {classes.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setSelectedClassId('')}
                        className={`px-2.5 py-1 text-[11px] font-extrabold rounded-full border-2 transition-colors ${
                          selectedClassId === ''
                            ? 'bg-[#FFC93C] border-[#1A3A5C] text-[#1A3A5C]'
                            : 'bg-white border-[#1A3A5C]/25 text-[#5C7A99] hover:border-[#1A3A5C]'
                        }`}
                      >
                        Xem tất cả ({students.length})
                      </button>
                    )}
                  </div>

                  {classes.length === 0 ? (
                    <p className="text-xs text-[#5C7A99] py-2">
                      Chưa có lớp học nào. Hãy tạo lớp đầu tiên ở khung trên.
                    </p>
                  ) : (
                    <div className="space-y-2.5">
                      {classes.map((cls) => {
                        const count = students.filter((s) => s.classId === cls.id).length;
                        const isSelected = selectedClassId === cls.id;
                        return (
                          <div
                            key={cls.id}
                            className={`rounded-xl border-2 p-3 transition-colors ${
                              isSelected
                                ? 'bg-[#FFF3CC] border-[#1A3A5C] shadow-[2.5px_2.5px_0_#1A3A5C]'
                                : 'bg-[#FFF9EC] border-[#1A3A5C]/25 hover:border-[#1A3A5C]'
                            }`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedClassId(cls.id);
                                  setStudentClassIdInput(cls.id);
                                }}
                                className="text-left flex-1 min-w-0"
                              >
                                <p className="text-sm font-extrabold text-[#1A3A5C] truncate">{cls.name}</p>
                                {cls.description && (
                                  <p className="text-xs text-[#5C7A99] truncate mt-0.5">{cls.description}</p>
                                )}
                                <p className="text-[11px] font-bold text-[#1769AA] mt-1 tabular-nums">
                                  {count} học sinh
                                </p>
                              </button>
                              <div className="flex items-center gap-1 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingClassId(cls.id);
                                    setClassNameInput(cls.name);
                                    setClassDescInput(cls.description);
                                    setClassFormError('');
                                  }}
                                  title="Sửa thông tin lớp"
                                  className="p-1.5 border-2 border-[#1A3A5C]/20 bg-white text-[#5C7A99] hover:text-[#1A3A5C] hover:border-[#1A3A5C] rounded-full transition-colors"
                                >
                                  <Pencil className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => void handleDeleteClass(cls)}
                                  title="Xóa lớp"
                                  className="p-1.5 border-2 border-[#1A3A5C]/20 bg-white text-[#5C7A99] hover:text-[#C22568] hover:border-[#C22568] rounded-full transition-colors"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>

              {/* Cột phải: Quản lý thành viên trong lớp */}
              <div className="lg:col-span-7 space-y-5">
                <form
                  onSubmit={(e) => void handleSaveStudents(e)}
                  className="bg-white border-[2.5px] border-[#1A3A5C] rounded-2xl shadow-[4px_4px_0_#1A3A5C] p-5 space-y-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="text-base font-extrabold text-[#1A3A5C] flex items-center gap-2">
                      <Users className="w-4 h-4 text-[#1769AA]" />
                      {editingStudentUsername
                        ? `Chỉnh sửa học sinh @${editingStudentUsername}`
                        : 'Thêm học sinh vào lớp'}
                    </h2>

                    {editingStudentUsername ? (
                      <button
                        type="button"
                        onClick={resetStudentForm}
                        className="text-xs font-bold text-[#5C7A99] hover:text-[#1A3A5C] underline"
                      >
                        Hủy sửa
                      </button>
                    ) : (
                      <div className="inline-flex rounded-full border-2 border-[#1A3A5C]/25 p-0.5 bg-[#FFF9EC]">
                        <button
                          type="button"
                          onClick={() => setStudentInputMode('single')}
                          className={`px-3 py-1 text-xs font-extrabold rounded-full transition-colors ${
                            studentInputMode === 'single' ? 'bg-[#1769AA] text-white' : 'text-[#5C7A99]'
                          }`}
                        >
                          Thêm 1 học sinh
                        </button>
                        <button
                          type="button"
                          onClick={() => setStudentInputMode('bulk')}
                          className={`px-3 py-1 text-xs font-extrabold rounded-full transition-colors ${
                            studentInputMode === 'bulk' ? 'bg-[#1769AA] text-white' : 'text-[#5C7A99]'
                          }`}
                        >
                          Thêm nhiều dòng
                        </button>
                      </div>
                    )}
                  </div>

                  <div>
                    <label htmlFor="student-class-select" className="block text-xs font-extrabold text-[#1A3A5C]">
                      Chọn lớp
                    </label>
                    <select
                      id="student-class-select"
                      value={studentClassIdInput || selectedClassId}
                      onChange={(e) => setStudentClassIdInput(e.target.value)}
                      className="mt-1 w-full px-3 py-2 text-sm bg-white border-2 border-[#1A3A5C]/25 rounded-xl focus:border-[#1769AA] outline-none font-semibold"
                    >
                      {classes.length === 0 ? (
                        <option value="">-- Chưa có lớp nào --</option>
                      ) : (
                        classes.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name}
                          </option>
                        ))
                      )}
                    </select>
                  </div>

                  {studentInputMode === 'bulk' && !editingStudentUsername ? (
                    <div>
                      <div className="flex items-center justify-between">
                        <label htmlFor="student-bulk-input" className="block text-xs font-extrabold text-[#1A3A5C]">
                          Danh sách username (mỗi dòng 1 học sinh)
                        </label>
                        <span className="text-[11px] font-extrabold text-[#0B7A6F] bg-[#DFF6F3] px-2 py-0.5 rounded-full border border-[#1A3A5C]">
                          Hợp lệ: {bulkParsedStudents.length}
                        </span>
                      </div>
                      <textarea
                        id="student-bulk-input"
                        rows={5}
                        value={studentBulkInput}
                        onChange={(e) => {
                          setStudentBulkInput(e.target.value);
                          setStudentFormError('');
                        }}
                        placeholder={`minh_anh | Nguyễn Minh Anh\ngia_bao | Trần Gia Bảo\nlinh_chi`}
                        className="mt-1 w-full px-3 py-2 text-sm font-mono bg-white border-2 border-[#1A3A5C]/25 rounded-xl focus:border-[#1769AA] outline-none"
                      />
                      <p className="mt-1 text-[11px] text-[#5C7A99]">
                        Định dạng: <code className="font-mono font-bold text-[#1A3A5C]">username | Họ tên</code> (username chỉ gồm chữ thường không dấu, số, _ hoặc -).
                      </p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label htmlFor="student-username-input" className="block text-xs font-extrabold text-[#1A3A5C]">
                          Username đăng nhập
                        </label>
                        <input
                          id="student-username-input"
                          type="text"
                          disabled={Boolean(editingStudentUsername)}
                          value={editingStudentUsername || studentUsernameInput}
                          onChange={(e) => {
                            setStudentUsernameInput(e.target.value.toLowerCase());
                            setStudentFormError('');
                          }}
                          autoCapitalize="none"
                          spellCheck={false}
                          placeholder="Ví dụ: minh_anh"
                          className="mt-1 w-full px-3 py-2 text-sm font-mono bg-white border-2 border-[#1A3A5C]/25 rounded-xl focus:border-[#1769AA] outline-none disabled:bg-slate-100"
                        />
                      </div>
                      <div>
                        <label htmlFor="student-display-input" className="block text-xs font-extrabold text-[#1A3A5C]">
                          Họ và tên học sinh
                        </label>
                        <input
                          id="student-display-input"
                          type="text"
                          value={studentDisplayInput}
                          onChange={(e) => setStudentDisplayInput(e.target.value)}
                          placeholder="Ví dụ: Nguyễn Minh Anh"
                          className="mt-1 w-full px-3 py-2 text-sm bg-white border-2 border-[#1A3A5C]/25 rounded-xl focus:border-[#1769AA] outline-none"
                        />
                      </div>
                    </div>
                  )}

                  {studentFormError && (
                    <p role="alert" className="text-xs font-bold text-[#C22568] bg-[#FFE3EE] border-2 border-[#C22568] rounded-lg px-3 py-1.5">
                      {studentFormError}
                    </p>
                  )}

                  <div className="flex justify-end">
                    <button
                      type="submit"
                      disabled={savingStudent || classes.length === 0}
                      className="inline-flex items-center gap-1.5 px-5 py-2 text-sm font-extrabold text-white bg-[#1769AA] border-[2.5px] border-[#1A3A5C] rounded-full shadow-[3px_3px_0_#1A3A5C] hover:bg-[#12558B] disabled:opacity-50 transition-all"
                    >
                      <Plus className="w-4 h-4" />
                      {savingStudent
                        ? 'Đang lưu…'
                        : editingStudentUsername
                          ? 'Cập nhật học sinh'
                          : studentInputMode === 'bulk'
                            ? 'Lưu danh sách học sinh'
                            : 'Thêm vào lớp'}
                    </button>
                  </div>
                </form>

                {/* Danh sách thành viên */}
                <div className="bg-white border-[2.5px] border-[#1A3A5C] rounded-2xl shadow-[4px_4px_0_#1A3A5C] p-5 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <h2 className="text-base font-extrabold text-[#1A3A5C]">
                        Thành viên {selectedClass ? `· ${selectedClass.name}` : 'tất cả lớp'} ({visibleStudents.length})
                      </h2>
                    </div>
                    <div className="relative sm:w-56">
                      <Search className="w-3.5 h-3.5 text-[#5C7A99] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="text"
                        value={studentSearch}
                        onChange={(e) => setStudentSearch(e.target.value)}
                        placeholder="Tìm username hoặc tên…"
                        className="w-full pl-8 pr-3 py-1.5 text-xs bg-[#FFF9EC] border-2 border-[#1A3A5C]/25 rounded-full focus:border-[#1769AA] outline-none"
                      />
                    </div>
                  </div>

                  {visibleStudents.length === 0 ? (
                    <p className="text-xs text-[#5C7A99] py-4 text-center">
                      {students.length === 0
                        ? 'Chưa có học sinh nào trong danh sách.'
                        : 'Không tìm thấy học sinh khớp điều kiện lọc.'}
                    </p>
                  ) : (
                    <div className="divide-y divide-[#1A3A5C]/10">
                      {visibleStudents.map((stu) => {
                        const attemptCount = studentAttemptCounts[stu.username] || 0;
                        const isCopied = copiedId === `stu-${stu.username}`;
                        return (
                          <div key={stu.username} className="py-3 flex flex-wrap items-center justify-between gap-3">
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="text-sm font-extrabold text-[#1A3A5C]">
                                  {stu.displayName || stu.username}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => void handleCopyText(`stu-${stu.username}`, stu.username)}
                                  title="Sao chép username"
                                  className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-mono font-bold bg-[#FFF9EC] border border-[#1A3A5C]/30 rounded-full text-[#1769AA] hover:border-[#1A3A5C]"
                                >
                                  @{stu.username}
                                  {isCopied ? <Check className="w-3 h-3 text-[#0B7A6F]" /> : <Copy className="w-3 h-3 opacity-60" />}
                                </button>
                                <span className="px-2 py-0.5 text-[11px] font-bold bg-slate-100 rounded-full text-[#5C7A99]">
                                  {stu.className}
                                </span>
                              </div>
                              {attemptCount > 0 && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setTrackingSearch(stu.username);
                                    setTrackingClassFilter('');
                                    setTrackingDeckFilter('');
                                    setTrackingModeFilter('');
                                    setTrackingStatusFilter('all');
                                    setActiveTab('tracking');
                                  }}
                                  className="mt-1 inline-flex items-center gap-1 text-[11px] font-bold text-[#1769AA] hover:underline"
                                >
                                  <BarChart3 className="w-3 h-3" />
                                  Đã luyện {attemptCount} bộ từ · Xem chi tiết
                                </button>
                              )}
                            </div>

                            <div className="flex items-center gap-1.5 shrink-0">
                              <button
                                type="button"
                                onClick={() => void handleToggleStudentActive(stu)}
                                title={stu.active ? 'Đang cho phép vào lớp (bấm để khóa)' : 'Đang bị khóa (bấm để mở lại)'}
                                className={`inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-extrabold rounded-full border-2 transition-colors ${
                                  stu.active
                                    ? 'bg-[#DFF6F3] border-[#1A3A5C] text-[#0B7A6F]'
                                    : 'bg-[#FFE3EE] border-[#C22568] text-[#C22568]'
                                }`}
                              >
                                {stu.active ? (
                                  <>
                                    <Unlock className="w-3 h-3" />
                                    Đang mở
                                  </>
                                ) : (
                                  <>
                                    <Lock className="w-3 h-3" />
                                    Đã khóa
                                  </>
                                )}
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setStudentInputMode('single');
                                  setEditingStudentUsername(stu.username);
                                  setStudentUsernameInput(stu.username);
                                  setStudentDisplayInput(stu.displayName);
                                  setStudentClassIdInput(stu.classId);
                                  setStudentFormError('');
                                }}
                                title="Sửa tên hoặc chuyển lớp"
                                className="p-1.5 border-2 border-[#1A3A5C]/25 text-[#5C7A99] hover:text-[#1A3A5C] hover:border-[#1A3A5C] rounded-full transition-colors"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => void handleDeleteStudent(stu)}
                                title="Xóa học sinh"
                                className="p-1.5 border-2 border-[#1A3A5C]/25 text-[#5C7A99] hover:text-[#C22568] hover:border-[#C22568] rounded-full transition-colors"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </section>
        )}

        {activeTab === 'tracking' && (
          <section className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h1 className="text-2xl font-extrabold tracking-tight">
                  Theo dõi{' '}
                  <span className="relative z-0 inline-block">
                    học sinh theo deck &amp; chế độ
                    <span aria-hidden="true" className="absolute left-0 right-0 bottom-[2px] h-[8px] bg-[#FFC93C] rounded -z-10" />
                  </span>
                </h1>
                <p className="mt-1.5 text-sm text-[#5C7A99] max-w-xl">
                  Mỗi chế độ luyện tập (Gõ từ, Nghe chính tả, Trắc nghiệm, Thẻ ghi nhớ, Danh sách từ, Video, Game) được lưu tiến độ và điểm số độc lập, không ghi đè lên nhau.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <span className="inline-block -rotate-2 px-3 py-1 rounded-full bg-[#FFE3EE] border-[2.5px] border-[#1A3A5C] shadow-[2px_2px_0_#1A3A5C] text-xs font-extrabold text-[#C22568] tabular-nums">
                  {trackingSummary.total} lượt bài
                </span>
                <span className="inline-block rotate-1 px-3 py-1 rounded-full bg-[#DFF6F3] border-[2.5px] border-[#1A3A5C] shadow-[2px_2px_0_#1A3A5C] text-xs font-extrabold text-[#0B7A6F] tabular-nums">
                  {trackingSummary.completed} đã xong
                </span>
                <span className="inline-block -rotate-1 px-3 py-1 rounded-full bg-[#FFF3CC] border-[2.5px] border-[#1A3A5C] shadow-[2px_2px_0_#1A3A5C] text-xs font-extrabold text-[#8A6A00] tabular-nums">
                  Đúng TB {trackingSummary.avgAccuracy}%
                </span>
                <button
                  type="button"
                  disabled={loadingProgress}
                  onClick={() => void refreshProgressData()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-extrabold text-[#1A3A5C] bg-white border-[2px] border-[#1A3A5C] rounded-full hover:bg-[#FFF3CC] disabled:opacity-50 transition-colors"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${loadingProgress ? 'animate-spin' : ''}`} />
                  Làm mới
                </button>
                <button
                  type="button"
                  disabled={syncingLeaderboard || loadingClasses || loadingProgress}
                  onClick={() => void handleSyncLeaderboard()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-extrabold text-[#92400E] bg-[#FFFBEB] border-[2px] border-[#1A3A5C] rounded-full hover:bg-[#FEF3C7] disabled:opacity-50 transition-colors"
                >
                  <Trophy className="w-3.5 h-3.5" />
                  {syncingLeaderboard ? 'Đang đồng bộ…' : 'Đồng bộ BXH'}
                </button>
              </div>
            </div>

            {/* Bộ lọc */}
            <div className="bg-white border-[2.5px] border-[#1A3A5C] rounded-2xl shadow-[4px_4px_0_#1A3A5C] p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              <div>
                <label htmlFor="track-class-filter" className="block text-[11px] font-extrabold text-[#5C7A99] mb-1">
                  Lọc theo lớp
                </label>
                <select
                  id="track-class-filter"
                  value={trackingClassFilter}
                  onChange={(e) => setTrackingClassFilter(e.target.value)}
                  className="w-full px-3 py-2 text-xs font-bold bg-[#FFF9EC] border-2 border-[#1A3A5C]/25 rounded-xl focus:border-[#1769AA] outline-none"
                >
                  <option value="">Tất cả lớp</option>
                  {trackingClassOptions.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="track-deck-filter" className="block text-[11px] font-extrabold text-[#5C7A99] mb-1">
                  Lọc theo bộ từ (Deck)
                </label>
                <select
                  id="track-deck-filter"
                  value={trackingDeckFilter}
                  onChange={(e) => setTrackingDeckFilter(e.target.value)}
                  className="w-full px-3 py-2 text-xs font-bold bg-[#FFF9EC] border-2 border-[#1A3A5C]/25 rounded-xl focus:border-[#1769AA] outline-none"
                >
                  <option value="">Tất cả bộ từ</option>
                  {trackingDeckOptions.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.title}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="track-mode-filter" className="block text-[11px] font-extrabold text-[#5C7A99] mb-1">
                  Lọc theo chế độ
                </label>
                <select
                  id="track-mode-filter"
                  value={trackingModeFilter}
                  onChange={(e) => setTrackingModeFilter(e.target.value as '' | TrackedMode)}
                  className="w-full px-3 py-2 text-xs font-bold bg-[#FFF9EC] border-2 border-[#1A3A5C]/25 rounded-xl focus:border-[#1769AA] outline-none"
                >
                  <option value="">Tất cả chế độ</option>
                  {MODE_ORDER.map((m) => (
                    <option key={m} value={m}>
                      {MODE_LABELS[m]}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="track-status-filter" className="block text-[11px] font-extrabold text-[#5C7A99] mb-1">
                  Trạng thái hoàn thành
                </label>
                <select
                  id="track-status-filter"
                  value={trackingStatusFilter}
                  onChange={(e) => setTrackingStatusFilter(e.target.value as 'all' | 'completed' | 'in_progress')}
                  className="w-full px-3 py-2 text-xs font-bold bg-[#FFF9EC] border-2 border-[#1A3A5C]/25 rounded-xl focus:border-[#1769AA] outline-none"
                >
                  <option value="all">Tất cả trạng thái</option>
                  <option value="completed">Đã hoàn thành</option>
                  <option value="in_progress">Đang làm dở</option>
                </select>
              </div>

              <div>
                <label htmlFor="track-search" className="block text-[11px] font-extrabold text-[#5C7A99] mb-1">
                  Tìm học sinh / username
                </label>
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-[#5C7A99] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="track-search"
                    type="text"
                    value={trackingSearch}
                    onChange={(e) => setTrackingSearch(e.target.value)}
                    placeholder="minh_anh, tên HS…"
                    className="w-full pl-8 pr-3 py-2 text-xs font-semibold bg-[#FFF9EC] border-2 border-[#1A3A5C]/25 rounded-xl focus:border-[#1769AA] outline-none"
                  />
                </div>
              </div>
            </div>

            {/* Thống kê nhanh theo từng chế độ + chuyển kiểu xem */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setTrackingModeFilter('')}
                  className={`px-3 py-1 text-xs font-extrabold rounded-full border-2 transition-colors ${
                    trackingModeFilter === ''
                      ? 'bg-white border-[#1A3A5C] text-[#1769AA] shadow-[2px_2px_0_#1A3A5C]'
                      : 'bg-white/70 border-[#1A3A5C]/25 text-[#5C7A99] hover:border-[#1A3A5C]'
                  }`}
                >
                  Tất cả chế độ
                </button>
                {MODE_ORDER.map((m) => {
                  const active = trackingModeFilter === m;
                  return (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setTrackingModeFilter(active ? '' : m)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1 text-xs font-extrabold rounded-full border-[1.5px] transition-all ${MODE_BADGE_CLASSES[m]} ${
                        active ? 'ring-2 ring-[#1A3A5C] ring-offset-1 shadow-[2px_2px_0_#1A3A5C]' : 'opacity-85 hover:opacity-100'
                      }`}
                    >
                      <span>{MODE_LABELS[m]}</span>
                      <span className="px-1.5 py-0.2 rounded-full bg-white/80 text-[10px] tabular-nums">
                        {modeCounts[m]}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="inline-flex rounded-full border-2 border-[#1A3A5C] p-0.5 bg-white shrink-0">
                <button
                  type="button"
                  onClick={() => setTrackingViewMode('matrix')}
                  className={`px-3 py-1 text-xs font-extrabold rounded-full transition-colors ${
                    trackingViewMode === 'matrix'
                      ? 'bg-[#1769AA] text-white'
                      : 'text-[#5C7A99] hover:text-[#1A3A5C]'
                  }`}
                >
                  Tổng hợp {MODE_ORDER.length} chế độ
                </button>
                <button
                  type="button"
                  onClick={() => setTrackingViewMode('detail')}
                  className={`px-3 py-1 text-xs font-extrabold rounded-full transition-colors ${
                    trackingViewMode === 'detail'
                      ? 'bg-[#1769AA] text-white'
                      : 'text-[#5C7A99] hover:text-[#1A3A5C]'
                  }`}
                >
                  Chi tiết từng bản ghi
                </button>
              </div>
            </div>

            {(trackingClassFilter || trackingDeckFilter || trackingModeFilter || trackingSearch || trackingStatusFilter !== 'all') && (
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    setTrackingClassFilter('');
                    setTrackingDeckFilter('');
                    setTrackingModeFilter('');
                    setTrackingSearch('');
                    setTrackingStatusFilter('all');
                  }}
                  className="text-xs font-extrabold text-[#1769AA] hover:underline"
                >
                  Xóa bộ lọc
                </button>
              </div>
            )}

            {/* Bảng kết quả */}
            {trackingViewMode === 'matrix' ? (
              groupedProgressMatrix.length === 0 ? (
                <div className="bg-white border-[2.5px] border-[#1A3A5C] rounded-2xl shadow-[4px_4px_0_#1A3A5C] p-8 text-center text-sm font-semibold text-[#5C7A99]">
                  {progressRecords.length === 0
                    ? 'Chưa có dữ liệu học sinh làm bài. Khi học sinh đăng nhập bằng username và luyện từ, tiến độ từng chế độ sẽ tự động hiện tại đây.'
                    : 'Không có bản ghi nào phù hợp bộ lọc hiện tại.'}
                </div>
              ) : (
                <div className="space-y-4">
                  {groupedProgressMatrix.map((group) => {
                    const doneModesCount = MODE_ORDER.filter((m) => Boolean(group.modes[m])).length;
                    return (
                      <article
                        key={group.key}
                        className="bg-white border-[2.5px] border-[#1A3A5C] rounded-2xl shadow-[4px_4px_0_#1A3A5C] p-4 sm:p-5 space-y-3"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b-2 border-dashed border-[#1A3A5C]/15">
                          <div className="flex flex-wrap items-center gap-2 min-w-0">
                            <span className="text-sm font-extrabold text-[#1A3A5C]">
                              {group.displayName || group.username}
                            </span>
                            <span className="font-mono text-xs font-bold text-[#1769AA]">
                              @{group.username}
                            </span>
                            <span className="px-2 py-0.5 rounded-full bg-slate-100 text-[11px] font-bold text-[#1A3A5C]">
                              {group.className}
                            </span>
                            <span className="text-xs font-extrabold text-[#1A3A5C] truncate">
                              · {group.deckTitle}
                            </span>
                          </div>
                          <div className="flex items-center gap-2 text-[11px] text-[#5C7A99] shrink-0">
                            <span className="px-2.5 py-0.5 rounded-full bg-[#FFF3CC] border border-[#1A3A5C]/30 font-extrabold text-[#8A6A00] tabular-nums">
                              {doneModesCount}/{MODE_ORDER.length} chế độ đã luyện
                            </span>
                            <span className="tabular-nums">{formatDate(group.updatedAt)}</span>
                          </div>
                        </div>

                        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">
                          {MODE_ORDER.map((m) => {
                            const rec = group.modes[m];
                            if (!rec) {
                              return (
                                <div
                                  key={m}
                                  className="rounded-xl border border-dashed border-[#1A3A5C]/20 bg-slate-50/70 p-2.5 text-center flex flex-col justify-between min-h-[82px]"
                                >
                                  <span className="text-[11px] font-bold text-[#5C7A99]">
                                    {MODE_LABELS[m]}
                                  </span>
                                  <span className="text-[11px] text-[#A9BBCC] font-semibold">
                                    Chưa làm
                                  </span>
                                </div>
                              );
                            }

                            const answered = rec.correctCount + rec.wrongCount;
                            const pct =
                              rec.totalItems > 0
                                ? Math.min(100, Math.round((answered / rec.totalItems) * 100))
                                : 0;

                            return (
                              <div
                                key={m}
                                className={`rounded-xl border-[1.5px] p-2.5 flex flex-col justify-between min-h-[82px] ${MODE_BADGE_CLASSES[m]}`}
                              >
                                <div className="flex items-center justify-between gap-1">
                                  <span className="text-[11px] font-extrabold truncate">
                                    {MODE_LABELS[m]}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => void handleDeleteProgress(rec)}
                                    title={`Xóa tiến độ ${MODE_LABELS[m]}`}
                                    className="p-0.5 opacity-55 hover:opacity-100 hover:text-[#C22568] transition-opacity shrink-0"
                                  >
                                    <Trash2 className="w-3 h-3" />
                                  </button>
                                </div>
                                <div className="mt-1 space-y-0.5 tabular-nums">
                                  <p className="text-xs font-extrabold">
                                    {rec.score} đ{' '}
                                    <span className="font-semibold opacity-75">
                                      (Max {rec.bestScore})
                                    </span>
                                  </p>
                                  <p className="text-[10px] font-bold opacity-85">
                                    {m === 'game'
                                      ? `${rec.correctCount} đúng · ${rec.wrongCount} sai`
                                      : m === 'video'
                                        ? `${answered}/${rec.totalItems} từ · ${pct}%`
                                        : `${rec.correctCount}✓ ${rec.wrongCount}✗ · ${pct}%`}
                                  </p>
                                  <span
                                    className={`inline-block px-1.5 py-0.2 rounded text-[9px] font-extrabold ${
                                      rec.completed
                                        ? 'bg-white/90 text-[#0B7A6F]'
                                        : 'bg-white/70 text-[#8A6A00]'
                                    }`}
                                  >
                                    {rec.completed ? 'Đã xong' : 'Đang làm'}
                                  </span>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </article>
                    );
                  })}
                </div>
              )
            ) : (
              <div className="bg-white border-[2.5px] border-[#1A3A5C] rounded-2xl shadow-[4px_4px_0_#1A3A5C] overflow-hidden">
                {filteredProgress.length === 0 ? (
                  <div className="p-8 text-center text-sm font-semibold text-[#5C7A99]">
                    {progressRecords.length === 0
                      ? 'Chưa có dữ liệu học sinh làm bài. Khi học sinh đăng nhập bằng username và luyện từ, tiến độ sẽ tự động hiện tại đây.'
                      : 'Không có bản ghi nào phù hợp bộ lọc hiện tại.'}
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="bg-[#FFF9EC] border-b-2 border-[#1A3A5C] text-[11px] font-extrabold text-[#5C7A99] uppercase tracking-wider">
                          <th className="py-3 px-4">Học sinh</th>
                          <th className="py-3 px-3">Lớp</th>
                          <th className="py-3 px-3">Bộ từ (Deck)</th>
                          <th className="py-3 px-3">Chế độ</th>
                          <th className="py-3 px-3">Tiến độ</th>
                          <th className="py-3 px-3">Đúng / Sai</th>
                          <th className="py-3 px-3">Điểm &amp; Thuộc</th>
                          <th className="py-3 px-3">Cập nhật</th>
                          <th className="py-3 px-3 text-right">Xóa</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#1A3A5C]/10">
                        {filteredProgress.map((r) => {
                          const answered = r.correctCount + r.wrongCount;
                          const accuracy = answered > 0 ? Math.round((r.correctCount / answered) * 100) : 0;
                          const pct = r.totalItems > 0 ? Math.min(100, Math.round((answered / r.totalItems) * 100)) : 0;
                          return (
                            <tr key={r.id} className="hover:bg-[#FFF9EC]/60 transition-colors">
                              <td className="py-3 px-4 align-top">
                                <p className="font-extrabold text-[#1A3A5C]">{r.displayName || r.username}</p>
                                <p className="font-mono text-[11px] text-[#1769AA]">@{r.username}</p>
                              </td>
                              <td className="py-3 px-3 align-top">
                                <span className="inline-block px-2 py-0.5 rounded-full bg-slate-100 font-bold text-[#1A3A5C]">
                                  {r.className}
                                </span>
                              </td>
                              <td className="py-3 px-3 align-top max-w-[200px]">
                                <p className="font-bold text-[#1A3A5C] leading-snug">{r.deckTitle}</p>
                              </td>
                              <td className="py-3 px-3 align-top whitespace-nowrap">
                                <span
                                  className={`inline-block px-2.5 py-0.5 rounded-full border-[1.5px] text-[11px] font-extrabold ${MODE_BADGE_CLASSES[r.lastMode]}`}
                                >
                                  {MODE_LABELS[r.lastMode] || r.lastMode}
                                </span>
                              </td>
                              <td className="py-3 px-3 align-top">
                                <span
                                  className={`inline-block px-2 py-0.5 rounded-full border text-[10px] font-extrabold ${
                                    r.completed
                                      ? 'bg-[#DFF6F3] border-[#0B7A6F] text-[#0B7A6F]'
                                      : 'bg-[#FFF3CC] border-[#8A6A00]/40 text-[#8A6A00]'
                                  }`}
                                >
                                  {r.completed ? 'Đã xong' : 'Đang làm'} · {pct}%
                                </span>
                                <p className="text-[11px] text-[#5C7A99] mt-1 tabular-nums">
                                  {answered}/{r.totalItems} {r.lastMode === 'video' ? 'từ đã xem' : r.lastMode === 'game' ? 'lượt' : 'từ'}
                                </p>
                              </td>
                              <td className="py-3 px-3 align-top tabular-nums">
                                <p className="font-extrabold text-[#0B7A6F]">
                                  {r.correctCount} đúng · <span className="text-[#C22568]">{r.wrongCount} sai</span>
                                </p>
                                <p className="text-[11px] text-[#5C7A99]">Chính xác {accuracy}%</p>
                              </td>
                              <td className="py-3 px-3 align-top tabular-nums">
                                <p className="font-extrabold text-[#1769AA]">
                                  {r.score} đ <span className="font-semibold text-[#5C7A99]">(Max: {r.bestScore})</span>
                                </p>
                                <p className="text-[11px] text-[#5C7A99]">
                                  Đã thuộc: {r.masteredCount}/{r.totalItems}
                                </p>
                              </td>
                              <td className="py-3 px-3 align-top text-[11px] text-[#5C7A99] tabular-nums whitespace-nowrap">
                                {formatDate(r.updatedAt)}
                              </td>
                              <td className="py-3 px-3 align-top text-right">
                                <button
                                  type="button"
                                  onClick={() => void handleDeleteProgress(r)}
                                  title="Xóa bản ghi này"
                                  className="p-1.5 border border-[#1A3A5C]/20 text-[#5C7A99] hover:text-[#C22568] hover:border-[#C22568] rounded-full transition-colors"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}
          </section>
        )}
      </main>
      <AdminPresetModal
        open={Boolean(presetTargetDeck)}
        onClose={() => setPresetTargetDeck(null)}
        deck={presetTargetDeck}
        baseDeckUrl={presetBaseUrl}
        onOpenUrl={(url) => {
          if (presetTargetDeck) {
            onOpenDeckLink(presetTargetDeck, url);
            setPresetTargetDeck(null);
          }
        }}
      />
      <WorksheetExportModal
        open={Boolean(worksheetTargetDeck)}
        onClose={() => setWorksheetTargetDeck(null)}
        deckId={worksheetTargetDeck?.id}
        deckTitle={worksheetTargetDeck?.title || ''}
        items={worksheetTargetDeck?.items || []}
        starredIds={[]}
      />
      <VocabWorksheetModal
        open={Boolean(vocabWorksheetTargetDeck)}
        onClose={() => setVocabWorksheetTargetDeck(null)}
        deckId={vocabWorksheetTargetDeck?.id}
        deckTitle={vocabWorksheetTargetDeck?.title || ''}
        deckGrade={vocabWorksheetTargetDeck?.grade}
        deckCefrLevel={vocabWorksheetTargetDeck?.cefrLevel}
        items={vocabWorksheetTargetDeck?.items || []}
        starredIds={[]}
      />
    </div>
  );
}

