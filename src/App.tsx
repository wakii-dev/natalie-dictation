import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { ArrowLeft, ArrowRight, Shuffle, TriangleAlert, UserRound, Volume2, VolumeX } from 'lucide-react';
import bgCampus from './assets/images/cartoon_bg_school_gate_1797770598150.jpg';
import { getCefrMeta, inferDeckCefrLevel } from './data/cefrLevels';
import { DEFAULT_DECKS, VocabDeck, VocabItem } from './data/flyersDecks';
import { Header, PracticeMode } from './components/Header';
import { Direction, TypingQuiz } from './components/TypingQuiz';
import { MultipleChoiceQuiz } from './components/MultipleChoiceQuiz';
import { FlashcardDeck } from './components/FlashcardDeck';
import { WordBankView } from './components/WordBankView';
import { type ClozeItemProgress, VocabVideoPlayer } from './components/VocabVideoPlayer';
import { ReadAloudVideoPlayer } from './components/ReadAloudVideoPlayer';
import { LessonVideoView } from './components/LessonVideoView';
import { DictationPassageQuiz } from './components/DictationPassageQuiz';
import { SentenceScrambleQuiz } from './components/SentenceScrambleQuiz';
import { GameHub, type GameProgressPayload } from './components/GameHub';
import { ClassLeaderboard } from './components/ClassLeaderboard';
import { ControlSidebar } from './components/ControlSidebar';
import { EpisodeListModal } from './components/EpisodeListModal';
import { AdminPage } from './components/AdminPage';
import { LinkOnlyGate } from './components/LinkOnlyGate';
import { GrammarLessonView } from './components/GrammarLessonView';
import { getGrammarLessonForDeck } from './data/grammarLessons';
import {
  SITCOM_ENABLED,
  buildEpisodeGrammarPath,
  buildEpisodeWatchPath,
  isSitcomDeckId,
} from './data/sitcomEpisodes';
import { auth, googleProvider, isAdminEmail } from './firebase';
import {
  type MistakeMap,
  type MistakeSource,
  dismissMistakeEntry,
  getReviewListForDeck,
  loadMistakesMap,
  recordCorrectReviewEntry,
  recordMistakeEntry,
  saveMistakesMap,
} from './utils/reviewMistakesStorage';
import { loadVideoStudyPrefs } from './utils/videoStudyStorage';
import {
  deleteDeckAudioChunks,
  deleteDeckFromFirestore,
  fetchSharedDeckById,
  listDecksFromFirestore,
  loadDictationAudioUrl,
  loadUserProgressFromFirestore,
  recordStudentDeckProgress,
  saveUserProgressToFirestore,
  type StudentMember,
  type TrackedMode,
  verifyStudentUsername,
} from './services/deckStore';
import {
  AppRoute,
  buildAdminUrl,
  buildDeckUrl,
  decodeDeckPayload,
  getBasePath,
  normalizeAppUrl,
  readAppRoute,
} from './utils/deckCodec';
import { hasAnyPlayerPreset, parsePlayerPreset } from './utils/playerPreset';
import {
  type RecentDeckLink,
  clearRecentDeckLinks,
  loadRecentDeckLinks,
  removeRecentDeckLink,
  saveRecentDeckLink,
} from './utils/recentDeckLinks';

const STORAGE_KEYS = {
  customDecks: 'flyers_custom_decks_v1',
  hiddenBuiltIns: 'flyers_hidden_decks_v1',
  mastery: 'flyers_mastery_v1',
  bestScores: 'flyers_best_scores_v1',
  settings: 'flyers_settings_v3',
};

const LOCAL_DEMO_STUDENT: StudentMember = {
  username: 'demo',
  displayName: 'Học sinh Demo',
  classId: 'local-demo',
  className: 'Lớp trải nghiệm',
  active: true,
  ownerId: 'local',
};

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function shuffleArray<T>(list: T[]): T[] {
  const arr = [...list];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function getGoogleSignInError(error: unknown): string {
  const code = typeof error === 'object' && error && 'code' in error ? error.code : undefined;

  switch (code) {
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
      return '';
    case 'auth/unauthorized-domain':
      return `Firebase chưa cho phép đăng nhập Google từ ${window.location.hostname}. Hãy thêm tên miền này vào Authorized domains trong Firebase Authentication.`;
    case 'auth/operation-not-allowed':
      return 'Dự án Firebase chưa bật phương thức đăng nhập bằng Google.';
    case 'auth/popup-blocked':
      return 'Trình duyệt đã chặn cửa sổ đăng nhập. Hãy cho phép cửa sổ bật lên cho trang này rồi thử lại.';
    case 'auth/web-storage-unsupported':
      return 'Trình duyệt không cho phép Google lưu phiên đăng nhập. Hãy cho phép cookie của bên thứ ba cho trang này rồi thử lại.';
    case 'auth/operation-not-supported-in-this-environment':
      return 'Trình duyệt hiện tại không hỗ trợ cửa sổ đăng nhập Google. Hãy mở trang này trong một trình duyệt khác.';
    case 'auth/network-request-failed':
      return 'Không thể kết nối với dịch vụ đăng nhập. Hãy kiểm tra kết nối mạng rồi thử lại.';
    default:
      return 'Không thể đăng nhập Google lúc này. Vui lòng thử lại.';
  }
}

export default function App() {
  const [route, setRoute] = useState<AppRoute>(() => readAppRoute());
  const [recentLinks, setRecentLinks] = useState<RecentDeckLink[]>(() => loadRecentDeckLinks());

  const [customDecks, setCustomDecks] = useState<VocabDeck[]>(() =>
    readStorage<VocabDeck[]>(STORAGE_KEYS.customDecks, [])
  );
  const [hiddenBuiltInIds, setHiddenBuiltInIds] = useState<string[]>(() =>
    readStorage<string[]>(STORAGE_KEYS.hiddenBuiltIns, [])
  );
  const [masteryMap, setMasteryMap] = useState<Record<string, boolean>>(() =>
    readStorage<Record<string, boolean>>(STORAGE_KEYS.mastery, {})
  );
  const [bestScores, setBestScores] = useState<Record<string, number>>(() =>
    readStorage<Record<string, number>>(STORAGE_KEYS.bestScores, {})
  );

  const savedSettings = useMemo(
    () =>
      readStorage<{
        direction: Direction;
        autoSpeak: boolean;
      }>(STORAGE_KEYS.settings, {
        direction: 'vi-to-en',
        autoSpeak: true,
      }),
    []
  );

interface ModeSessionState {
  sessionItems: VocabItem[] | null;
  currentIndex: number;
  score: number;
  streak: number;
  answeredIds: Record<string, 'correct' | 'wrong'>;
}

const EMPTY_MODE_SESSION: ModeSessionState = {
  sessionItems: null,
  currentIndex: 0,
  score: 0,
  streak: 0,
  answeredIds: {},
};

  const [mode, setMode] = useState<PracticeMode>(() => {
    const preset = parsePlayerPreset(window.location.search);
    if (SITCOM_ENABLED && preset.mode === 'grammar') {
      return 'grammar';
    }
    if (preset.mode === 'video' || hasAnyPlayerPreset(preset)) {
      return 'video';
    }
    return 'typing';
  });
  const [direction, setDirection] = useState<Direction>(savedSettings.direction);
  const [autoSpeak, setAutoSpeak] = useState<boolean>(savedSettings.autoSpeak);
  const [shuffled, setShuffled] = useState<boolean>(false);
  const [shuffleSeed, setShuffleSeed] = useState<number>(0);

  const [modeSessions, setModeSessions] = useState<Partial<Record<PracticeMode, ModeSessionState>>>({});
  const [videoProgress, setVideoProgress] = useState<{ watchedCount: number; completed: boolean } | null>(null);
  const [gameStats, setGameStats] = useState<GameProgressPayload | null>(null);
  const [wordbankTick, setWordbankTick] = useState<number>(0);
  const [wordbankFocusReview, setWordbankFocusReview] = useState<boolean>(false);
  const [reviewToast, setReviewToast] = useState<string | null>(null);
  const reviewToastTimerRef = useRef<number | null>(null);
  const [flashcardSeenIds, setFlashcardSeenIds] = useState<string[]>([]);
  const [leaderboardSyncRev, setLeaderboardSyncRev] = useState<number>(0);
  const [authRole, setAuthRole] = useState(
    () => sessionStorage.getItem('flyers_role') || ''
  );
  const [studentProfile, setStudentProfile] = useState<StudentMember | null>(() => {
    try {
      const raw = sessionStorage.getItem('flyers_student_profile');
      return raw ? (JSON.parse(raw) as StudentMember) : null;
    } catch {
      return null;
    }
  });
  const [authInput, setAuthInput] = useState('');
  const [authError, setAuthError] = useState('');
  const [checkingUsername, setCheckingUsername] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [googleError, setGoogleError] = useState('');
  const [googleBusy, setGoogleBusy] = useState(false);
  const reviewUserKey = studentProfile?.username || firebaseUser?.uid || 'guest';
  const [mistakesMap, setMistakesMap] = useState<MistakeMap>(() =>
    loadMistakesMap(reviewUserKey)
  );
  useEffect(() => {
    setMistakesMap(loadMistakesMap(reviewUserKey));
  }, [reviewUserKey]);
  useEffect(() => {
    saveMistakesMap(reviewUserKey, mistakesMap);
  }, [reviewUserKey, mistakesMap]);
  useEffect(() => {
    return () => {
      if (reviewToastTimerRef.current !== null) {
        window.clearTimeout(reviewToastTimerRef.current);
      }
    };
  }, []);
  const [episodesModalOpen, setEpisodesModalOpen] = useState(false);
  const hydratedUidRef = useRef<string | null>(null);
  const practicedModesRef = useRef<Partial<Record<PracticeMode, boolean>>>({});
  const modeTimersRef = useRef<Partial<Record<PracticeMode, number>>>({});
  const pendingPayloadsRef = useRef<
    Partial<
      Record<
        TrackedMode,
        {
          student: StudentMember;
          payload: Parameters<typeof recordStudentDeckProgress>[1];
        }
      >
    >
  >({});

  const activeSession = modeSessions[mode] || EMPTY_MODE_SESSION;
  const sessionItems = activeSession.sessionItems;
  const currentIndex = activeSession.currentIndex;
  const score = activeSession.score;
  const streak = activeSession.streak;
  const answeredIds = activeSession.answeredIds;

  const setCurrentIndex = useCallback(
    (nextIndex: number) => {
      setModeSessions((prev) => {
        const cur = prev[mode] || EMPTY_MODE_SESSION;
        return {
          ...prev,
          [mode]: { ...cur, currentIndex: nextIndex },
        };
      });
    },
    [mode]
  );

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setFirebaseUser(user);
      setAuthReady(true);
      if (user) {
        if (isAdminEmail(user.email)) {
          sessionStorage.setItem('flyers_role', 'admin');
          setAuthRole('admin');
        } else {
          setAuthRole((prev) => {
            if (!prev) {
              sessionStorage.setItem('flyers_role', 'user');
              return 'user';
            }
            return prev;
          });
        }
      } else {
        hydratedUidRef.current = null;
      }
    });
    return unsubscribe;
  }, []);

  const handleGoogleSignIn = async () => {
    setGoogleError('');
    setGoogleBusy(true);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      if (isAdminEmail(cred.user.email)) {
        sessionStorage.setItem('flyers_role', 'admin');
        setAuthRole('admin');
      } else {
        setAuthRole((prev) => {
          if (!prev) {
            sessionStorage.setItem('flyers_role', 'user');
            return 'user';
          }
          return prev;
        });
      }
    } catch (error) {
      setGoogleError(getGoogleSignInError(error));
    } finally {
      setGoogleBusy(false);
    }
  };

  const handleGoogleSignOut = async () => {
    await signOut(auth);
    sessionStorage.removeItem('flyers_role');
    setAuthRole('');
  };

  useEffect(() => {
    const onPopState = () => {
      setRoute(readAppRoute());
      practicedModesRef.current = {};
      setModeSessions({});
      setVideoProgress(null);
      setGameStats(null);
      setFlashcardSeenIds([]);
      const preset = parsePlayerPreset(window.location.search);
      if (preset.mode === 'grammar') {
        setMode('grammar');
      } else if (preset.mode === 'video' || hasAnyPlayerPreset(preset)) {
        setMode('video');
      }
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const flushPendingWrites = useCallback((onlyMode?: TrackedMode): Promise<void> => {
    const targets: TrackedMode[] = onlyMode
      ? [onlyMode]
      : (Object.keys(pendingPayloadsRef.current) as TrackedMode[]);
    const tasks: Promise<void>[] = [];
    for (const m of targets) {
      const timer = modeTimersRef.current[m];
      if (typeof timer === 'number') {
        window.clearTimeout(timer);
        delete modeTimersRef.current[m];
      }
      const pending = pendingPayloadsRef.current[m];
      if (pending) {
        delete pendingPayloadsRef.current[m];
        if (pending.student.ownerId === 'local') {
          continue;
        }
        tasks.push(
          recordStudentDeckProgress(pending.student, pending.payload).catch(() => {
            // ignore transient offline tracking error
          })
        );
      }
    }
    return Promise.all(tasks).then(() => undefined);
  }, []);

  useEffect(() => {
    const onPageHide = () => flushPendingWrites();
    const onVisibilityChange = () => {
      if (document.visibilityState === 'hidden') flushPendingWrites();
    };
    window.addEventListener('pagehide', onPageHide);
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => {
      window.removeEventListener('pagehide', onPageHide);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      flushPendingWrites();
    };
  }, [flushPendingWrites]);

  const [resolvedDeckResult, setResolvedDeckResult] = useState<{
    deck: VocabDeck | null;
    notFound: boolean;
    decoding: boolean;
  }>(() => {
    if (!route.deckId) {
      return { deck: null, notFound: false, decoding: false };
    }

    const builtInMatch = DEFAULT_DECKS.find(
      (d) => d.id === route.deckId && (SITCOM_ENABLED || !isSitcomDeckId(d.id))
    );
    if (builtInMatch) {
      return { deck: builtInMatch, notFound: false, decoding: false };
    }

    if (route.encodedData) {
      return { deck: null, notFound: false, decoding: true };
    }

    const localMatch = customDecks.find((d) => d.id === route.deckId);
    if (localMatch) {
      return { deck: localMatch, notFound: false, decoding: false };
    }

    return { deck: null, notFound: true, decoding: false };
  });

  useEffect(() => {
    const deckId = route.deckId;
    if (!deckId) {
      setResolvedDeckResult({ deck: null, notFound: false, decoding: false });
      return;
    }

    const builtInMatch = DEFAULT_DECKS.find(
      (d) => d.id === deckId && (SITCOM_ENABLED || !isSitcomDeckId(d.id))
    );
    if (builtInMatch) {
      setResolvedDeckResult({ deck: builtInMatch, notFound: false, decoding: false });
      return;
    }

    let cancelled = false;
    const resolveAsync = async () => {
      let result: { deck: VocabDeck | null; notFound: boolean; decoding: boolean } = {
        deck: null,
        notFound: true,
        decoding: false,
      };
      if (route.encodedData) {
        const decoded = await decodeDeckPayload(route.encodedData, deckId);
        if (cancelled) return;
        if (decoded) {
          result = { deck: decoded, notFound: false, decoding: false };
        }
      }
      if (result.notFound) {
        const localMatch = customDecks.find((d) => d.id === deckId);
        if (localMatch) {
          result = { deck: localMatch, notFound: false, decoding: false };
        }
      }
      if (result.notFound) {
        try {
          const remoteDeck = await fetchSharedDeckById(deckId);
          if (cancelled) return;
          if (remoteDeck) {
            result = { deck: remoteDeck, notFound: false, decoding: false };
          }
        } catch {
          // offline or permission denied — stays notFound
        }
      }
      if (!cancelled) {
        setResolvedDeckResult(result);
      }
    };

    if (route.encodedData) {
      setResolvedDeckResult({ deck: null, notFound: false, decoding: true });
    } else {
      setResolvedDeckResult({ deck: null, notFound: true, decoding: false });
    }
    void resolveAsync();
    return () => {
      cancelled = true;
    };
  }, [route.deckId, route.encodedData, customDecks]);

  const activeDeck = resolvedDeckResult.deck;
  const activeGrammarLesson = useMemo(
    () => (SITCOM_ENABLED && activeDeck ? getGrammarLessonForDeck(activeDeck.id) : null),
    [activeDeck?.id]
  );
  const isDictationDeck = activeDeck?.deckType === 'dictation';
  const isReadAloudDeck = activeDeck?.deckType === 'readaloud';
  const [resolvedAudioUrl, setResolvedAudioUrl] = useState<string | null>(null);
  const [deckStarredIds, setDeckStarredIds] = useState<string[]>(() =>
    activeDeck ? loadVideoStudyPrefs(activeDeck.id).starredIds : []
  );
  const [deckClozeProgress, setDeckClozeProgress] = useState<Record<string, ClozeItemProgress>>({});

  useEffect(() => {
    setDeckStarredIds(activeDeck ? loadVideoStudyPrefs(activeDeck.id).starredIds : []);
    setDeckClozeProgress({});
  }, [activeDeck?.id]);

  useEffect(() => {
    if (!route.deckId || !activeDeck || typeof window === 'undefined') return;
    const nextUrl = `${window.location.pathname}${window.location.search}`;
    setRecentLinks(
      saveRecentDeckLink({
        id: activeDeck.id,
        title: activeDeck.title,
        deckType:
          activeDeck.deckType === 'dictation'
            ? 'dictation'
            : activeDeck.deckType === 'readaloud'
            ? 'readaloud'
            : 'vocab',
        itemCount: activeDeck.items.length,
        url: nextUrl,
      })
    );
  }, [route.deckId, activeDeck]);

  useEffect(() => {
    if (!activeDeck || activeDeck.deckType !== 'dictation') {
      setResolvedAudioUrl(null);
      return;
    }
    let cancelled = false;
    let createdObjectUrl: string | null = null;
    void loadDictationAudioUrl(activeDeck)
      .then((result) => {
        if (cancelled) {
          if (result?.revokeOnCleanup && result.url) URL.revokeObjectURL(result.url);
          return;
        }
        if (result?.revokeOnCleanup && result.url) {
          createdObjectUrl = result.url;
        }
        setResolvedAudioUrl(result?.url ?? activeDeck.audioUrl ?? null);
      })
      .catch(() => {
        if (!cancelled) setResolvedAudioUrl(activeDeck.audioUrl || null);
      });

    return () => {
      cancelled = true;
      if (createdObjectUrl) {
        URL.revokeObjectURL(createdObjectUrl);
      }
    };
  }, [activeDeck?.id, activeDeck?.updatedAt, activeDeck?.audioUrl, activeDeck?.audioStorageMode]);

  useEffect(() => {
    if (!activeDeck) return;
    const deckHasVideo = Boolean(activeDeck.videoUrl);
    const deckHasGrammar = SITCOM_ENABLED && Boolean(getGrammarLessonForDeck(activeDeck.id));
    if (activeDeck.deckType === 'dictation') {
      setShuffled(false);
      setDirection('vi-to-en');
      setMode((cur) =>
        cur === 'dictation' ||
        cur === 'cloze' ||
        cur === 'scramble' ||
        cur === 'video' ||
        (cur === 'lesson-video' && deckHasVideo) ||
        (cur === 'grammar' && deckHasGrammar) ||
        cur === 'wordbank' ||
        cur === 'leaderboard'
          ? cur
          : 'dictation'
      );
    } else if (activeDeck.deckType === 'readaloud') {
      setShuffled(false);
      setMode('video');
    } else {
      setMode((cur) =>
        cur === 'cloze' ||
        cur === 'scramble' ||
        (cur === 'lesson-video' && !deckHasVideo) ||
        (cur === 'grammar' && !deckHasGrammar)
          ? 'typing'
          : cur
      );
    }
  }, [activeDeck?.id, activeDeck?.deckType, activeDeck?.videoUrl]);

  const orderedItems = useMemo(() => {
    if (!activeDeck) return [];
    if (sessionItems) return sessionItems;
    if (activeDeck.deckType === 'dictation') return [...activeDeck.items];
    return shuffled ? shuffleArray(activeDeck.items) : [...activeDeck.items];
  }, [activeDeck, shuffled, shuffleSeed, sessionItems]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.customDecks, JSON.stringify(customDecks));
    } catch {
      // ignore storage quota errors
    }
  }, [customDecks]);

  // Nạp danh sách bộ từ và tiến độ học từ Firebase Firestore khi đã xác thực Google
  useEffect(() => {
    if (!authReady || !firebaseUser || !firebaseUser.emailVerified) return;
    let cancelled = false;
    const uid = firebaseUser.uid;

    void listDecksFromFirestore(firebaseUser)
      .then((remote) => {
        if (cancelled) return;
        setCustomDecks((prev) => {
          const remoteIds = new Set(remote.map((d) => d.id));
          const localOnly = prev.filter((d) => !remoteIds.has(d.id));
          return [...remote, ...localOnly];
        });
      })
      .catch(() => {
        // giữ nguyên bản localStorage khi offline
      });

    void loadUserProgressFromFirestore(uid)
      .then((remoteProgress) => {
        if (cancelled) return;
        if (remoteProgress) {
          setMasteryMap((prev) => ({ ...prev, ...remoteProgress.masteryMap }));
          setBestScores((prev) => {
            const merged = { ...prev };
            for (const [k, v] of Object.entries(remoteProgress.bestScores)) {
              merged[k] = Math.max(merged[k] || 0, v);
            }
            return merged;
          });
          setHiddenBuiltInIds((prev) => {
            const merged = Array.from(new Set([...prev, ...remoteProgress.hiddenBuiltInIds]));
            try {
              localStorage.setItem(STORAGE_KEYS.hiddenBuiltIns, JSON.stringify(merged));
            } catch {
              // ignore
            }
            return merged;
          });
          setDirection(remoteProgress.direction);
          setAutoSpeak(remoteProgress.autoSpeak);
        }
        hydratedUidRef.current = uid;
      })
      .catch(() => {
        hydratedUidRef.current = uid;
      });

    return () => {
      cancelled = true;
    };
  }, [authReady, firebaseUser]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.mastery, JSON.stringify(masteryMap));
    } catch {
      // ignore
    }
  }, [masteryMap]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.bestScores, JSON.stringify(bestScores));
    } catch {
      // ignore
    }
  }, [bestScores]);

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEYS.settings,
        JSON.stringify({ direction, autoSpeak })
      );
    } catch {
      // ignore
    }
  }, [direction, autoSpeak]);

  // Đồng bộ tiến độ học lên Firestore (debounce >= 1.5s) khi người dùng đã đăng nhập Google
  useEffect(() => {
    if (!authReady || !firebaseUser || !firebaseUser.emailVerified) return;
    if (hydratedUidRef.current !== firebaseUser.uid) return;
    const uid = firebaseUser.uid;
    const timer = window.setTimeout(() => {
      void saveUserProgressToFirestore(uid, {
        masteryMap,
        bestScores,
        hiddenBuiltInIds,
        direction,
        autoSpeak,
      }).catch(() => {
        // ignore transient offline sync error
      });
    }, 1500);
    return () => window.clearTimeout(timer);
  }, [authReady, firebaseUser, masteryMap, bestScores, hiddenBuiltInIds, direction, autoSpeak]);

  const resetAllSessions = () => {
    void flushPendingWrites();
    practicedModesRef.current = {};
    setModeSessions({});
    setVideoProgress(null);
    setGameStats(null);
    setFlashcardSeenIds([]);
    setShuffleSeed((prev) => prev + 1);
  };

  const resetSession = (customSubset: VocabItem[] | null = null) => {
    if (mode !== 'leaderboard' && mode !== 'lesson-video' && mode !== 'grammar') {
      void flushPendingWrites(mode);
    }
    practicedModesRef.current[mode] = false;
    setModeSessions((prev) => ({
      ...prev,
      [mode]: {
        sessionItems: customSubset,
        currentIndex: 0,
        score: 0,
        streak: 0,
        answeredIds: {},
      },
    }));
    if (mode === 'video') setVideoProgress(null);
    if (mode === 'game') setGameStats(null);
    if (mode === 'flashcards') setFlashcardSeenIds([]);
    setShuffleSeed((prev) => prev + 1);
  };

  const retryMissed = (missedItems: VocabItem[]) => {
    const missedSet = new Set(missedItems.map((it) => it.id));
    setModeSessions((prev) => {
      const cur = prev[mode] || EMPTY_MODE_SESSION;
      const keptAnswered: Record<string, 'correct' | 'wrong'> = {};
      for (const [id, status] of Object.entries(cur.answeredIds)) {
        if (status === 'correct' || !missedSet.has(id)) {
          keptAnswered[id] = status;
        }
      }
      return {
        ...prev,
        [mode]: {
          ...cur,
          sessionItems: missedItems,
          currentIndex: 0,
          answeredIds: keptAnswered,
        },
      };
    });
    setShuffleSeed((prev) => prev + 1);
  };

  const navigateTo = (url: string) => {
    window.history.pushState({}, '', normalizeAppUrl(url));
    setRoute(readAppRoute());
    resetAllSessions();
    const preset = parsePlayerPreset(window.location.search);
    if (preset.mode === 'grammar') {
      setMode('grammar');
    } else if (preset.mode === 'video' || hasAnyPlayerPreset(preset)) {
      setMode('video');
    } else {
      setMode('typing');
    }
  };

  const handleModeChange = (nextMode: PracticeMode) => {
    if (nextMode !== mode && mode !== 'leaderboard' && mode !== 'lesson-video' && mode !== 'grammar') {
      const flushPromise = flushPendingWrites(mode);
      if (nextMode === 'leaderboard') {
        void flushPromise.then(() => {
          setLeaderboardSyncRev((v) => v + 1);
        });
      }
    } else if (nextMode === 'leaderboard') {
      setLeaderboardSyncRev((v) => v + 1);
    }
    if (nextMode !== 'wordbank') {
      setWordbankFocusReview(false);
    }
    setMode(nextMode);
  };

  const handleResult = (itemId: string, isCorrect: boolean) => {
    if (!activeDeck) return;
    practicedModesRef.current[mode] = true;
    const bestKey = `${activeDeck.id}__${mode}`;
    let nextScoreForBest = 0;

    setModeSessions((prev) => {
      const cur = prev[mode] || EMPTY_MODE_SESSION;
      const nextScore = isCorrect ? cur.score + 1 : cur.score;
      nextScoreForBest = nextScore;
      return {
        ...prev,
        [mode]: {
          ...cur,
          answeredIds: {
            ...cur.answeredIds,
            [itemId]: isCorrect ? 'correct' : 'wrong',
          },
          score: nextScore,
          streak: isCorrect ? cur.streak + 1 : 0,
        },
      };
    });

    if (isCorrect) {
      setMasteryMap((prev) => ({ ...prev, [itemId]: true }));
      setMistakesMap((prev) => recordCorrectReviewEntry(prev, itemId));
      setBestScores((prev) => {
        const currentBest = prev[bestKey] || 0;
        if (nextScoreForBest > currentBest) {
          return { ...prev, [bestKey]: nextScoreForBest };
        }
        return prev;
      });
    }
  };

  const handleMistake = useCallback(
    (itemId: string, sourceOverride?: MistakeSource) => {
      if (!activeDeck) return;
      const item = activeDeck.items.find((it) => it.id === itemId);
      if (!item) return;
      const resolvedSource: MistakeSource =
        sourceOverride ||
        (mode === 'dictation' || mode === 'cloze' || mode === 'scramble' || mode === 'choice'
          ? mode
          : 'typing');
      setMistakesMap((prev) => {
        const { nextMap, justQualified } = recordMistakeEntry(prev, {
          itemId: item.id,
          deckId: activeDeck.id,
          deckTitle: activeDeck.title,
          en: item.en,
          vi: item.vi,
          ipa: item.ipa,
          pos: item.pos,
          speaker: item.speaker,
          source: resolvedSource,
        });
        if (justQualified) {
          const shortLabel = item.en.length > 36 ? `${item.en.slice(0, 35)}…` : item.en;
          setReviewToast(`Đã thêm "${shortLabel}" vào danh sách cần ôn lại`);
          if (reviewToastTimerRef.current !== null) {
            window.clearTimeout(reviewToastTimerRef.current);
          }
          reviewToastTimerRef.current = window.setTimeout(() => {
            setReviewToast(null);
          }, 3200);
        }
        return nextMap;
      });
    },
    [activeDeck, mode]
  );

  const deckReviewEntries = useMemo(
    () => (activeDeck ? getReviewListForDeck(mistakesMap, activeDeck.id) : []),
    [mistakesMap, activeDeck]
  );

  const handleDismissMistake = useCallback((itemId: string) => {
    setMistakesMap((prev) => dismissMistakeEntry(prev, itemId));
  }, []);

  const handleOpenReviewList = useCallback(() => {
    setWordbankFocusReview(true);
    setMode('wordbank');
  }, []);

  const handlePracticeReview = useCallback(() => {
    if (!activeDeck || deckReviewEntries.length === 0) return;
    const itemById = new Map(activeDeck.items.map((it) => [it.id, it]));
    const reviewItems = deckReviewEntries
      .map((entry) => itemById.get(entry.itemId))
      .filter((it): it is VocabItem => Boolean(it));
    if (reviewItems.length === 0) return;

    const targetMode: PracticeMode =
      activeDeck.deckType === 'dictation'
        ? mode === 'cloze' || mode === 'scramble' || mode === 'dictation'
          ? mode
          : 'dictation'
        : mode === 'dictation' || mode === 'typing'
        ? mode
        : 'typing';

    setWordbankFocusReview(false);
    setMode(targetMode);
    setModeSessions((prev) => ({
      ...prev,
      [targetMode]: {
        sessionItems: reviewItems,
        currentIndex: 0,
        score: 0,
        streak: 0,
        answeredIds: {},
      },
    }));
  }, [activeDeck, deckReviewEntries, mode]);

  const handleMarkMastery = (itemId: string, mastered: boolean) => {
    practicedModesRef.current.flashcards = true;
    setMasteryMap((prev) => ({ ...prev, [itemId]: mastered }));
    setModeSessions((prev) => {
      const cur = prev.flashcards || EMPTY_MODE_SESSION;
      const nextAnswered: Record<string, 'correct' | 'wrong'> = {
        ...cur.answeredIds,
        [itemId]: mastered ? 'correct' : 'wrong',
      };
      const correctTotal = Object.values(nextAnswered).filter((v) => v === 'correct').length;
      return {
        ...prev,
        flashcards: {
          ...cur,
          answeredIds: nextAnswered,
          score: correctTotal,
          streak: mastered ? cur.streak + 1 : 0,
        },
      };
    });
  };

  const handleFlashcardInteract = useCallback((itemId: string) => {
    practicedModesRef.current.flashcards = true;
    setFlashcardSeenIds((prev) => (prev.includes(itemId) ? prev : [...prev, itemId]));
  }, []);

  const handleFlashcardIndexChange = (nextIdx: number) => {
    const prevItem = orderedItems[currentIndex];
    const nextItem = orderedItems[nextIdx];
    setCurrentIndex(nextIdx);
    if (prevItem || nextItem) {
      practicedModesRef.current.flashcards = true;
      setFlashcardSeenIds((prev) => {
        const set = new Set(prev);
        if (prevItem) set.add(prevItem.id);
        if (nextItem) set.add(nextItem.id);
        return set.size === prev.length ? prev : Array.from(set);
      });
    }
  };

  const handleToggleMastery = (itemId: string) => {
    practicedModesRef.current[mode] = true;
    setMasteryMap((prev) => ({ ...prev, [itemId]: !prev[itemId] }));
    setWordbankTick((t) => t + 1);
  };

  const handleWordBankAction = useCallback(() => {
    practicedModesRef.current.wordbank = true;
    setWordbankTick((t) => t + 1);
  }, []);

  const handleVideoProgress = useCallback((watchedCount: number, completed: boolean) => {
    practicedModesRef.current.video = true;
    setVideoProgress({ watchedCount, completed });
  }, []);

  const handleGameProgress = useCallback((stats: GameProgressPayload) => {
    practicedModesRef.current.game = true;
    setGameStats(stats);
  }, []);

  // Tracking tiến độ làm bài theo từng chế độ & deck của học sinh lên Firestore (debounce >= 1.5s mỗi chế độ)
  useEffect(() => {
    if (!studentProfile || !activeDeck || mode === 'leaderboard' || mode === 'lesson-video' || mode === 'grammar' || !practicedModesRef.current[mode]) return;

    const totalItems = activeDeck.items.length;
    const activeItemIds = new Set(activeDeck.items.map((it) => it.id));
    let masteredCount = 0;
    for (const id of activeItemIds) {
      if (masteryMap[id]) masteredCount += 1;
    }

    let modeScore = 0;
    let correctCount = 0;
    let wrongCount = 0;
    let completed = false;

    if (
      mode === 'typing' ||
      mode === 'dictation' ||
      mode === 'cloze' ||
      mode === 'scramble' ||
      mode === 'choice'
    ) {
      const sess = modeSessions[mode] || EMPTY_MODE_SESSION;
      for (const [id, result] of Object.entries(sess.answeredIds)) {
        if (!activeItemIds.has(id)) continue;
        if (result === 'correct') correctCount += 1;
        else wrongCount += 1;
      }
      modeScore = sess.score;
      completed = totalItems > 0 && correctCount + wrongCount >= totalItems;
    } else if (mode === 'flashcards') {
      const sess = modeSessions.flashcards || EMPTY_MODE_SESSION;
      for (const [id, result] of Object.entries(sess.answeredIds)) {
        if (!activeItemIds.has(id)) continue;
        if (result === 'correct') correctCount += 1;
        else wrongCount += 1;
      }
      if (correctCount + wrongCount === 0 && flashcardSeenIds.length > 0) {
        const seenCount = flashcardSeenIds.filter((id) => activeItemIds.has(id)).length;
        correctCount = seenCount;
        modeScore = seenCount;
        completed = totalItems > 0 && seenCount >= totalItems;
      } else {
        modeScore = sess.score;
        completed = totalItems > 0 && correctCount + wrongCount >= totalItems;
      }
    } else if (mode === 'wordbank') {
      correctCount = masteredCount;
      modeScore = masteredCount;
      completed = totalItems > 0 && masteredCount >= totalItems;
    } else if (mode === 'video') {
      const watched = Math.min(totalItems, videoProgress?.watchedCount || 0);
      correctCount = watched;
      modeScore = watched;
      completed = Boolean(videoProgress?.completed) || (totalItems > 0 && watched >= totalItems);
    } else if (mode === 'game') {
      correctCount = Math.min(500, gameStats?.correctCount || 0);
      wrongCount = Math.min(500, gameStats?.wrongCount || 0);
      modeScore = gameStats?.score || 0;
      completed = Boolean(gameStats?.completed);
    }

    const targetMode = mode;
    const prevTimer = modeTimersRef.current[targetMode];
    if (typeof prevTimer === 'number') {
      window.clearTimeout(prevTimer);
    }

    const payload: Parameters<typeof recordStudentDeckProgress>[1] = {
      deckId: activeDeck.id,
      deckTitle: activeDeck.title,
      score: modeScore,
      totalItems,
      correctCount,
      wrongCount,
      masteredCount,
      completed,
      lastMode: targetMode,
    };
    pendingPayloadsRef.current[targetMode] = { student: studentProfile, payload };

    modeTimersRef.current[targetMode] = window.setTimeout(() => {
      flushPendingWrites(targetMode);
    }, 600);
  }, [
    studentProfile,
    activeDeck,
    mode,
    modeSessions,
    masteryMap,
    flashcardSeenIds,
    videoProgress,
    gameStats,
    wordbankTick,
    flushPendingWrites,
  ]);

  const handleSaveCustomDeck = (deck: VocabDeck, isEdit: boolean) => {
    setCustomDecks((prev) => {
      if (isEdit) {
        return prev.map((d) => (d.id === deck.id ? deck : d));
      }
      return [deck, ...prev];
    });
  };

  const handleDeleteCustomDeck = (deckId: string) => {
    if (!window.confirm('Xóa bộ bài này? Link của học sinh sẽ hết hiệu lực.')) return;
    setCustomDecks((prev) => prev.filter((d) => d.id !== deckId));
    if (firebaseUser) {
      void deleteDeckAudioChunks(deckId).catch(() => {});
      void deleteDeckFromFirestore(deckId).catch(() => {});
    }
  };

  const handleHideBuiltInDeck = (deckId: string) => {
    if (!window.confirm('Xóa bộ từ có sẵn này khỏi danh sách quản lý?')) return;
    setHiddenBuiltInIds((prev) => {
      const next = prev.includes(deckId) ? prev : [...prev, deckId];
      localStorage.setItem(STORAGE_KEYS.hiddenBuiltIns, JSON.stringify(next));
      return next;
    });
  };

  const handlePracticeWordFromBank = (index: number) => {
    if (studentProfile && activeDeck) {
      const totalItems = activeDeck.items.length;
      const masteredCount = activeDeck.items.filter((it) => masteryMap[it.id]).length;
      practicedModesRef.current.wordbank = true;
      pendingPayloadsRef.current.wordbank = {
        student: studentProfile,
        payload: {
          deckId: activeDeck.id,
          deckTitle: activeDeck.title,
          score: masteredCount,
          totalItems,
          correctCount: masteredCount,
          wrongCount: 0,
          masteredCount,
          completed: totalItems > 0 && masteredCount >= totalItems,
          lastMode: 'wordbank',
        },
      };
      flushPendingWrites('wordbank');
    }
    const targetPracticeMode: PracticeMode = isDictationDeck ? 'dictation' : 'typing';
    setShuffled(false);
    setModeSessions((prev) => ({
      ...prev,
      [targetPracticeMode]: {
        ...(prev[targetPracticeMode] || EMPTY_MODE_SESSION),
        sessionItems: null,
        currentIndex: index,
      },
    }));
    setMode(targetPracticeMode);
  };

  const handlePracticeLineFromVideo = (index: number) => {
    const targetPracticeMode: PracticeMode = isDictationDeck ? 'dictation' : 'typing';
    setModeSessions((prev) => ({
      ...prev,
      [targetPracticeMode]: {
        ...(prev[targetPracticeMode] || EMPTY_MODE_SESSION),
        sessionItems: null,
        currentIndex: Math.max(0, Math.min(index, (activeDeck?.items.length || 1) - 1)),
      },
    }));
    setMode(targetPracticeMode);
  };

  if (route.view === 'admin' && !authReady) {
    return <div className="min-h-screen bg-[#FFF9EC]" />;
  }

  const isAdminRoute = route.view === 'admin';
  const isHomeRoute = !isAdminRoute && !route.deckId;

  if (isHomeRoute) {
    return (
      <LinkOnlyGate
        onOpenPath={(path) => navigateTo(path)}
        onOpenAdmin={() => navigateTo(buildAdminUrl(false))}
      />
    );
  }

  const needsAdminAuth = isAdminRoute && !firebaseUser;
  const needsStudentPass = !isAdminRoute && !firebaseUser && !studentProfile;

  if (needsAdminAuth || needsStudentPass) {
    return (
      <div className="min-h-screen relative bg-[#081524] text-[#FFF9EC] overflow-hidden">
        <div aria-hidden="true" className="fixed inset-0 z-0 pointer-events-none">
          <img
            src={bgCampus}
            alt=""
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover opacity-35 blur-[6px] scale-105"
          />
          <div
            className="absolute inset-0"
            style={{
              background:
                'linear-gradient(160deg, rgba(8,21,36,0.92) 0%, rgba(10,25,44,0.88) 55%, rgba(6,15,28,0.96) 100%)',
            }}
          />
        </div>

        <div className="relative z-10 min-h-screen flex flex-col max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8">
          <header className="h-16 flex items-center justify-between gap-6">
            <span className="text-lg sm:text-xl font-extrabold tracking-tight text-[#FFF9EC] whitespace-nowrap shrink-0">
              Ms. Natalie <span className="text-[#FFC93C]">English School</span>
            </span>

            {needsAdminAuth && (
              <button
                type="button"
                onClick={() => navigateTo(getBasePath())}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-semibold text-slate-200 hover:text-[#FFF9EC] bg-white/8 hover:bg-white/14 border border-white/12 rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                Mở bằng link
              </button>
            )}
          </header>

          <main className="flex-1 flex items-center justify-center w-full max-w-[440px] mx-auto py-10">
            {needsAdminAuth ? (
              <div className="w-full bg-[#0F223A]/95 border border-white/12 rounded-2xl px-6 py-8 sm:px-9 sm:py-10 shadow-[0_24px_64px_rgba(0,0,0,0.5)]">
                <p className="text-xs font-bold text-[#2EC4B6] mb-2">
                  Khu vực giáo viên
                </p>
                <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#FFF9EC] leading-tight mb-2">
                  Đăng nhập Admin
                </h1>
                <p className="text-sm sm:text-[15px] text-slate-300 leading-relaxed mb-7">
                  Đăng nhập bằng tài khoản Google để quản lý lớp học, học sinh và các bộ bài học trên Firebase.
                </p>

                {googleError && (
                  <p role="alert" className="flex items-center gap-2 px-4 py-3 mb-5 bg-[#FB7185]/15 border border-[#FB7185]/45 rounded-xl text-[#FDA4AF] text-xs sm:text-sm font-semibold">
                    <TriangleAlert className="w-4 h-4 shrink-0" aria-hidden="true" />
                    {googleError}
                  </p>
                )}

                <button
                  type="button"
                  disabled={googleBusy}
                  onClick={() => void handleGoogleSignIn()}
                  className="w-full flex items-center justify-center gap-2.5 bg-white hover:bg-[#FFF9EC] rounded-xl py-3.5 text-[#0B1B2E] font-bold text-sm sm:text-base transition-colors disabled:opacity-60"
                >
                  <svg viewBox="0 0 24 24" className="w-5 h-5 shrink-0" aria-hidden="true">
                    <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z" />
                    <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z" />
                    <path fill="#FBBC05" d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z" />
                    <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z" />
                  </svg>
                  {googleBusy ? 'Đang kết nối Google…' : 'Đăng nhập bằng Google'}
                </button>
                {window.self !== window.top && (
                  <a
                    href={buildAdminUrl()}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-4 block text-center text-sm text-slate-300 underline underline-offset-4 hover:text-white"
                  >
                    Mở trang đăng nhập trong thẻ mới
                  </a>
                )}
              </div>
            ) : (
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  const raw = authInput.trim();
                  if (!raw) {
                    setAuthError('Vui lòng nhập username của em nhé.');
                    return;
                  }
                  setCheckingUsername(true);
                  setAuthError('');
                  try {
                    const normalized = raw.toLowerCase();
                    let found: StudentMember | null = null;
                    if (normalized === LOCAL_DEMO_STUDENT.username) {
                      try {
                        found = await verifyStudentUsername(raw);
                      } catch {
                        found = null;
                      }
                      if (!found) {
                        found = LOCAL_DEMO_STUDENT;
                      }
                    } else {
                      found = await verifyStudentUsername(raw);
                    }
                    if (found) {
                      sessionStorage.setItem('flyers_role', 'user');
                      sessionStorage.setItem('flyers_student_profile', JSON.stringify(found));
                      setStudentProfile(found);
                      setAuthRole('user');
                      setAuthInput('');
                    } else {
                      setAuthError('Username chưa đúng hoặc chưa có trong danh sách lớp.');
                    }
                  } catch {
                    setAuthError('Không kiểm tra được username lúc này — thử lại nhé.');
                  } finally {
                    setCheckingUsername(false);
                  }
                }}
                className="w-full bg-[#0F223A]/95 border border-white/12 rounded-2xl px-6 py-8 sm:px-9 sm:py-10 shadow-[0_24px_64px_rgba(0,0,0,0.5)]"
              >
                <p className="text-xs font-bold text-[#FFC93C] mb-2">
                  Thẻ vào lớp · Ms. Natalie English School
                </p>
                <h1
                  className="text-2xl sm:text-3xl font-extrabold leading-tight tracking-tight text-[#FFF9EC] mb-2"
                  style={{ textWrap: 'balance' }}
                >
                  Chào mừng em đến lớp học Ms. Natalie!
                </h1>
                <p className="text-sm sm:text-[15px] text-slate-300 leading-relaxed mb-7">
                  Nhập đúng username cô giáo đã cấp để bắt đầu bài học hôm nay nhé.
                </p>

                <div className="mb-5">
                  <label className="block text-xs sm:text-sm font-bold text-slate-200 mb-2" htmlFor="student-username">
                    Tên đăng nhập (Username)
                  </label>
                  <div className="relative">
                    <UserRound
                      className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                      aria-hidden="true"
                    />
                    <input
                      id="student-username"
                      type="text"
                      value={authInput}
                      onChange={(e) => {
                        setAuthError('');
                        setAuthInput(e.target.value);
                      }}
                      autoFocus
                      autoCapitalize="none"
                      autoCorrect="off"
                      spellCheck={false}
                      placeholder="Ví dụ: minh_anh"
                      className="w-full h-12 bg-[#081524] border border-white/15 rounded-xl pl-10 pr-4 text-sm sm:text-base font-medium text-[#FFF9EC] placeholder:text-slate-500 outline-none transition-colors focus:border-[#FFC93C] focus:ring-2 focus:ring-[#FFC93C]/25"
                    />
                  </div>
                </div>

                {authError && (
                  <p role="alert" className="flex items-center gap-2 px-4 py-3 mb-5 bg-[#FB7185]/15 border border-[#FB7185]/45 rounded-xl text-[#FDA4AF] text-xs sm:text-sm font-semibold">
                    <TriangleAlert className="w-4 h-4 shrink-0" aria-hidden="true" />
                    {authError}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={checkingUsername}
                  className="w-full h-12 flex items-center justify-center gap-2 bg-[#FFC93C] hover:bg-[#FFD76B] rounded-xl text-[#0B1B2E] font-bold text-sm sm:text-base transition-colors disabled:opacity-60"
                >
                  {checkingUsername ? 'Đang kiểm tra…' : 'Vào lớp học'}
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>

                <p className="mt-6 text-xs sm:text-[13px] text-slate-300 text-center leading-relaxed">
                  Dùng thử với username{' '}
                  <span className="font-mono font-bold text-[#2EC4B6]">demo</span>
                  <span aria-hidden="true" className="mx-2 text-white/25">·</span>
                  Chưa có tài khoản? Hỏi Ms. Natalie nhé!
                </p>
              </form>
            )}
          </main>
        </div>
      </div>
    );
  }

  if (route.view === 'admin' && firebaseUser) {
    return (
      <AdminPage
        builtInDecks={DEFAULT_DECKS.filter(
          (d) => !hiddenBuiltInIds.includes(d.id) && (SITCOM_ENABLED || !isSitcomDeckId(d.id))
        )}
        customDecks={customDecks}
        firebaseUser={firebaseUser}
        onGoogleSignOut={handleGoogleSignOut}
        onSaveCustomDeck={handleSaveCustomDeck}
        onDeleteCustomDeck={handleDeleteCustomDeck}
        onHideBuiltInDeck={handleHideBuiltInDeck}
        onOpenDeckLink={(deck, presetUrl) => {
          if (presetUrl) {
            try {
              const parsed = new URL(presetUrl, window.location.origin);
              navigateTo(`${parsed.pathname}${parsed.search}`);
              return;
            } catch {
              // fall through to standard deck url
            }
          }
          void buildDeckUrl(deck, false).then(navigateTo);
        }}
      />
    );
  }

  if (resolvedDeckResult.decoding) {
    return <div className="min-h-screen bg-[#F8FAFC]" />;
  }

  if (resolvedDeckResult.notFound || !activeDeck) {
    return (
      <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-[#1A3A5C]">
        <header className="border-b border-slate-200 bg-[#F8FAFC]">
          <div className="max-w-[1200px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
            <button
              type="button"
              onClick={() => navigateTo(getBasePath())}
              className="text-lg font-extrabold tracking-tight text-[#1A3A5C] whitespace-nowrap shrink-0"
            >
              Ms. Natalie <span className="text-[#1769AA]">English School</span>
            </button>
            <button
              type="button"
              onClick={() => navigateTo(buildAdminUrl(false))}
              className="px-4 py-2 text-xs sm:text-sm font-bold text-white bg-[#1769AA] hover:bg-[#12558B] rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              Trang giáo viên
            </button>
          </div>
        </header>
        <main className="flex-1 max-w-[1200px] w-full mx-auto px-4 sm:px-6 py-16 flex items-center justify-center">
          <div className="max-w-lg w-full bg-white border border-slate-200 rounded-2xl p-8 text-center">
            <h1 className="text-xl font-extrabold text-[#1A3A5C]">
              Không tìm thấy bài học
            </h1>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">
              Đường dẫn này không tồn tại, đã bị xóa hoặc thiếu dữ liệu bộ từ. Hãy kiểm tra lại link giáo viên gửi.
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => navigateTo(getBasePath())}
                className="px-5 py-2.5 text-sm font-bold text-white bg-[#1769AA] hover:bg-[#12558B] rounded-lg transition-colors whitespace-nowrap"
              >
                Nhập link bài học
              </button>
              <button
                type="button"
                onClick={() => navigateTo(buildAdminUrl(false))}
                className="px-5 py-2.5 text-sm font-semibold text-[#1A3A5C] bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap"
              >
                Mở trang giáo viên
              </button>
            </div>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-slate-900">
      <Header
        mode={mode}
        deckType={activeDeck.deckType}
        hasVideo={Boolean(activeDeck.videoUrl) && !isReadAloudDeck}
        hasGrammar={SITCOM_ENABLED && Boolean(activeGrammarLesson)}
        onModeChange={handleModeChange}
        onRestart={() => resetSession(null)}
        onGoHome={undefined}
        onOpenEpisodes={SITCOM_ENABLED ? () => setEpisodesModalOpen(true) : undefined}
      />

      <main className="flex-1 max-w-[1200px] w-full mx-auto px-3 sm:px-6 py-3.5 sm:py-8">
        {mode === 'leaderboard' ? (
          <ClassLeaderboard
            studentProfile={studentProfile}
            firebaseUser={firebaseUser}
            activeDeck={activeDeck}
            syncRevision={leaderboardSyncRev}
          />
        ) : mode === 'grammar' && SITCOM_ENABLED && activeGrammarLesson ? (
          <GrammarLessonView
            lesson={activeGrammarLesson}
            onWatchEpisode={(deckId) => navigateTo(buildEpisodeWatchPath(deckId))}
            onOpenVocab={(vocabId) => navigateTo(`/deck/${vocabId}`)}
          />
        ) : (
          <>
            <div className="lg:hidden mb-3 bg-white border border-slate-200 rounded-xl px-3.5 py-2.5 flex items-center justify-between gap-2.5">
              <div className="min-w-0">
                <p className="text-xs font-bold text-slate-900 truncate">{activeDeck.title}</p>
                <p className="text-[11px] text-slate-500 tabular-nums mt-0.5">
                  Điểm <span className="font-semibold text-[#1769AA]">{score}</span> · Chuỗi{' '}
                  <span className="font-semibold text-slate-800">{streak}</span>
                </p>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                {!isDictationDeck && (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        setDirection(direction === 'vi-to-en' ? 'en-to-vi' : 'vi-to-en');
                        resetSession(sessionItems);
                      }}
                      title="Đổi chiều luyện tập"
                      className="px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap"
                    >
                      {direction === 'vi-to-en' ? 'Việt → Anh' : 'Anh → Việt'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setShuffled((prev) => !prev);
                        resetSession(null);
                      }}
                      title={shuffled ? 'Đang xáo trộn từ' : 'Xáo trộn thứ tự từ'}
                      aria-label="Xáo trộn thứ tự từ"
                      aria-pressed={shuffled}
                      className={`p-1.5 rounded-lg border transition-colors ${
                        shuffled
                          ? 'bg-[#1769AA]/10 border-[#1769AA]/30 text-[#1769AA]'
                          : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      <Shuffle className="w-4 h-4" />
                    </button>
                  </>
                )}
                <button
                  type="button"
                  onClick={() => setAutoSpeak((prev) => !prev)}
                  title={autoSpeak ? 'Tự động đọc phát âm: Bật' : 'Tự động đọc phát âm: Tắt'}
                  aria-label="Tự động đọc phát âm"
                  aria-pressed={autoSpeak}
                  className={`p-1.5 rounded-lg border transition-colors ${
                    autoSpeak
                      ? 'bg-[#1769AA]/10 border-[#1769AA]/30 text-[#1769AA]'
                      : 'bg-white border-slate-200 text-slate-500 hover:bg-slate-50'
                  }`}
                >
                  {autoSpeak ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {mode === 'lesson-video' && activeDeck.videoUrl ? (
              <LessonVideoView
                deckId={activeDeck.id}
                deckTitle={activeDeck.title}
                deckSubtitle={activeDeck.subtitle}
                accent={activeDeck.accent}
                videoUrl={activeDeck.videoUrl}
                videoPoster={activeDeck.videoPoster}
                items={orderedItems}
                onProgress={handleVideoProgress}
                onPracticeLine={handlePracticeLineFromVideo}
                onStarredIdsChange={setDeckStarredIds}
                belowVideoSlot={
                  <ControlSidebar
                    activeDeck={activeDeck}
                    items={orderedItems}
                    currentIndex={currentIndex}
                    direction={direction}
                    shuffled={shuffled}
                    autoSpeak={autoSpeak}
                    score={score}
                    streak={streak}
                    bestScore={bestScores[`${activeDeck.id}__${mode}`] || 0}
                    answeredIds={answeredIds}
                    masteryMap={masteryMap}
                    starredIds={deckStarredIds}
                    reviewEntries={deckReviewEntries}
                    onPracticeReview={handlePracticeReview}
                    onOpenReviewList={handleOpenReviewList}
                    onDirectionChange={(dir) => {
                      setDirection(dir);
                      resetSession(sessionItems);
                    }}
                    onToggleShuffle={() => {
                      setShuffled((prev) => !prev);
                      resetSession(null);
                    }}
                    onToggleAutoSpeak={() => setAutoSpeak((prev) => !prev)}
                    onRestart={() => resetSession(null)}
                    onJumpToIndex={(idx) => {
                      setCurrentIndex(idx);
                    }}
                  />
                }
              />
            ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-6 items-start">
              <div className="lg:col-span-8 min-w-0">
                {isDictationDeck && (mode === 'dictation' || mode === 'cloze') && (
                  <DictationPassageQuiz
                    mode={mode}
                    items={orderedItems}
                    deckTitle={activeDeck.title}
                    accent={activeDeck.accent}
                    audioUrl={resolvedAudioUrl}
                    defaultRate={getCefrMeta(inferDeckCefrLevel(activeDeck)).recommendedRate}
                    currentIndex={currentIndex}
                    autoSpeak={autoSpeak}
                    score={score}
                    answeredIds={answeredIds}
                    onIndexChange={setCurrentIndex}
                    onResult={handleResult}
                    onMistake={(id) => handleMistake(id, mode)}
                    onRestart={() => resetSession(null)}
                    onRetryMissed={retryMissed}
                  />
                )}

                {isDictationDeck && mode === 'scramble' && (
                  <SentenceScrambleQuiz
                    items={orderedItems}
                    deckTitle={activeDeck.title}
                    accent={activeDeck.accent}
                    audioUrl={resolvedAudioUrl}
                    defaultRate={getCefrMeta(inferDeckCefrLevel(activeDeck)).recommendedRate}
                    currentIndex={currentIndex}
                    autoSpeak={autoSpeak}
                    score={score}
                    answeredIds={answeredIds}
                    onIndexChange={setCurrentIndex}
                    onResult={handleResult}
                    onMistake={(id) => handleMistake(id, 'scramble')}
                    onRestart={() => resetSession(null)}
                    onRetryMissed={retryMissed}
                  />
                )}

                {!isDictationDeck && (mode === 'typing' || mode === 'dictation') && (
                  <TypingQuiz
                    items={orderedItems}
                    deckTitle={activeDeck.title}
                    currentIndex={currentIndex}
                    direction={direction}
                    autoSpeak={autoSpeak}
                    dictationMode={mode === 'dictation'}
                    score={score}
                    answeredIds={answeredIds}
                    onIndexChange={setCurrentIndex}
                    onResult={handleResult}
                    onMistake={(id) => handleMistake(id, mode === 'dictation' ? 'dictation' : 'typing')}
                    onRestart={() => resetSession(null)}
                    onRetryMissed={retryMissed}
                  />
                )}

                {!isDictationDeck && mode === 'choice' && (
                  <MultipleChoiceQuiz
                    items={orderedItems}
                    allPoolItems={activeDeck.items}
                    deckTitle={activeDeck.title}
                    currentIndex={currentIndex}
                    direction={direction}
                    autoSpeak={autoSpeak}
                    score={score}
                    answeredIds={answeredIds}
                    onIndexChange={setCurrentIndex}
                    onResult={handleResult}
                    onRestart={() => resetSession(null)}
                    onRetryMissed={retryMissed}
                  />
                )}

                {!isDictationDeck && mode === 'flashcards' && (
                  <FlashcardDeck
                    items={orderedItems}
                    currentIndex={currentIndex}
                    direction={direction}
                    autoSpeak={autoSpeak}
                    masteryMap={masteryMap}
                    onIndexChange={handleFlashcardIndexChange}
                    onMarkMastery={handleMarkMastery}
                    onInteract={handleFlashcardInteract}
                  />
                )}

                {mode === 'wordbank' && (
                  <WordBankView
                    deckTitle={activeDeck.title}
                    deckType={activeDeck.deckType}
                    accent={activeDeck.accent}
                    audioUrl={resolvedAudioUrl}
                    items={activeDeck.items}
                    masteryMap={masteryMap}
                    reviewEntries={deckReviewEntries}
                    initialFilter={wordbankFocusReview ? 'review' : 'all'}
                    onDismissMistake={handleDismissMistake}
                    onPracticeReview={handlePracticeReview}
                    onToggleMastery={handleToggleMastery}
                    onPracticeWord={handlePracticeWordFromBank}
                    onWordAction={handleWordBankAction}
                  />
                )}

                {mode === 'video' && isReadAloudDeck && (
                  <ReadAloudVideoPlayer
                    deckId={activeDeck.id}
                    deckTitle={activeDeck.title}
                    deckGrade={activeDeck.grade}
                    deckCefrLevel={activeDeck.cefrLevel}
                    accent={activeDeck.accent}
                    items={orderedItems}
                    prebuiltVideoUrl={activeDeck.videoUrl}
                    prebuiltVideoPoster={activeDeck.videoPoster}
                    currentIndex={currentIndex}
                    onIndexChange={setCurrentIndex}
                    onProgress={handleVideoProgress}
                  />
                )}

                {mode === 'video' && !isReadAloudDeck && (
                  <VocabVideoPlayer
                    deckId={activeDeck.id}
                    items={orderedItems}
                    deckTitle={activeDeck.title}
                    deckType={activeDeck.deckType}
                    deckGrade={activeDeck.grade}
                    deckCefrLevel={activeDeck.cefrLevel}
                    accent={activeDeck.accent}
                    audioUrl={resolvedAudioUrl}
                    sceneId={activeDeck.sceneId}
                    currentIndex={currentIndex}
                    onIndexChange={setCurrentIndex}
                    onProgress={handleVideoProgress}
                    onPracticeLine={handlePracticeLineFromVideo}
                    onStarredIdsChange={setDeckStarredIds}
                    onClozeProgressChange={setDeckClozeProgress}
                  />
                )}

                {!isDictationDeck && mode === 'game' && (
                  <GameHub
                    items={activeDeck.items}
                    deckTitle={activeDeck.title}
                    onProgress={handleGameProgress}
                  />
                )}
              </div>

              <div className="lg:col-span-4">
                <ControlSidebar
                  activeDeck={activeDeck}
                  items={orderedItems}
                  currentIndex={currentIndex}
                  direction={direction}
                  shuffled={shuffled}
                  autoSpeak={autoSpeak}
                  score={score}
                  streak={streak}
                  bestScore={bestScores[`${activeDeck.id}__${mode}`] || 0}
                  answeredIds={answeredIds}
                  masteryMap={masteryMap}
                  starredIds={deckStarredIds}
                  clozeProgressMap={deckClozeProgress}
                  reviewEntries={deckReviewEntries}
                  onPracticeReview={handlePracticeReview}
                  onOpenReviewList={handleOpenReviewList}
                  onDirectionChange={(dir) => {
                    setDirection(dir);
                    resetSession(sessionItems);
                  }}
                  onToggleShuffle={() => {
                    setShuffled((prev) => !prev);
                    resetSession(null);
                  }}
                  onToggleAutoSpeak={() => setAutoSpeak((prev) => !prev)}
                  onRestart={() => resetSession(null)}
                  onJumpToIndex={(idx) => {
                    setCurrentIndex(idx);
                    if (mode === 'wordbank') {
                      handleModeChange(isDictationDeck ? 'dictation' : 'typing');
                    }
                  }}
                  onSelectDeck={(deckId) => navigateTo(`/deck/${deckId}`)}
                  onWatchEpisode={
                    SITCOM_ENABLED
                      ? (deckId) => navigateTo(buildEpisodeWatchPath(deckId))
                      : undefined
                  }
                  onOpenGrammar={
                    SITCOM_ENABLED
                      ? (deckId) => navigateTo(buildEpisodeGrammarPath(deckId))
                      : undefined
                  }
                />
              </div>
            </div>
            )}
          </>
        )}
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
          <div className="flex flex-wrap items-center gap-2">
            <span>Ms. Natalie English School</span>
            {studentProfile && (
              <>
                <span>·</span>
                <span className="text-slate-700 font-medium">
                  Học sinh: <strong>{studentProfile.displayName || studentProfile.username}</strong> ({studentProfile.className})
                </span>
                <button
                  type="button"
                  onClick={() => {
                    sessionStorage.removeItem('flyers_student_profile');
                    sessionStorage.removeItem('flyers_role');
                    setStudentProfile(null);
                    setAuthRole('');
                    resetAllSessions();
                  }}
                  className="text-[#1769AA] hover:underline font-medium"
                >
                  Đổi username
                </button>
              </>
            )}
          </div>
          <a
            href={buildAdminUrl(false)}
            onClick={(e) => {
              e.preventDefault();
              navigateTo(buildAdminUrl(false));
            }}
            className="text-slate-500 hover:text-[#1769AA] transition-colors"
          >
            Quản trị bộ từ (Admin)
          </a>
        </div>
      </footer>
      {reviewToast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-xl bg-rose-950/92 text-rose-50 border border-rose-300/40 shadow-lg text-xs sm:text-sm font-semibold backdrop-blur-xs max-w-[92vw] text-center"
        >
          {reviewToast}
        </div>
      )}
      {SITCOM_ENABLED && (
        <EpisodeListModal
          open={episodesModalOpen}
          activeDeckId={activeDeck.id}
          onClose={() => setEpisodesModalOpen(false)}
          onSelectDeck={(deckId) => navigateTo(`/deck/${deckId}`)}
          onWatchEpisode={(deckId) => navigateTo(buildEpisodeWatchPath(deckId))}
          onOpenGrammar={(deckId) => navigateTo(buildEpisodeGrammarPath(deckId))}
        />
      )}
    </div>
  );
}
