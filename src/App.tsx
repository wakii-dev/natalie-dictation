import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { Shuffle, Star, TriangleAlert, UserRound, Volume2, VolumeX } from 'lucide-react';
import { DEFAULT_DECKS, VocabDeck, VocabItem } from './data/flyersDecks';
import { Header, PracticeMode } from './components/Header';
import { Direction, TypingQuiz } from './components/TypingQuiz';
import { MultipleChoiceQuiz } from './components/MultipleChoiceQuiz';
import { FlashcardDeck } from './components/FlashcardDeck';
import { WordBankView } from './components/WordBankView';
import { type ClozeItemProgress, VocabVideoPlayer } from './components/VocabVideoPlayer';
import { LessonVideoView } from './components/LessonVideoView';
import { DictationPassageQuiz } from './components/DictationPassageQuiz';
import { SentenceScrambleQuiz } from './components/SentenceScrambleQuiz';
import { GameHub, type GameProgressPayload } from './components/GameHub';
import { ClassLeaderboard } from './components/ClassLeaderboard';
import { ControlSidebar } from './components/ControlSidebar';
import { AdminPage } from './components/AdminPage';
import { HomeLandingPage } from './components/HomeLandingPage';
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
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (!msg.includes('popup-closed-by-user')) {
        setGoogleError('Không thể đăng nhập Google lúc này. Vui lòng thử lại.');
      }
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
      if (preset.mode === 'video' || hasAnyPlayerPreset(preset)) {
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

    const builtInMatch = DEFAULT_DECKS.find((d) => d.id === route.deckId);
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

    const builtInMatch = DEFAULT_DECKS.find((d) => d.id === deckId);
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
  const isDictationDeck = activeDeck?.deckType === 'dictation';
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
        deckType: activeDeck.deckType === 'dictation' ? 'dictation' : 'vocab',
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
    if (activeDeck.deckType === 'dictation') {
      setShuffled(false);
      setDirection('vi-to-en');
      setMode((cur) =>
        cur === 'dictation' ||
        cur === 'cloze' ||
        cur === 'scramble' ||
        cur === 'video' ||
        (cur === 'lesson-video' && deckHasVideo) ||
        cur === 'wordbank' ||
        cur === 'leaderboard'
          ? cur
          : 'dictation'
      );
    } else {
      setMode((cur) =>
        cur === 'cloze' || cur === 'scramble' || (cur === 'lesson-video' && !deckHasVideo)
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
    if (mode !== 'leaderboard' && mode !== 'lesson-video') {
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
    window.history.pushState({}, '', url);
    setRoute(readAppRoute());
    resetAllSessions();
    const preset = parsePlayerPreset(window.location.search);
    if (preset.mode === 'video' || hasAnyPlayerPreset(preset)) {
      setMode('video');
    } else {
      setMode('typing');
    }
  };

  const handleModeChange = (nextMode: PracticeMode) => {
    if (nextMode !== mode && mode !== 'leaderboard' && mode !== 'lesson-video') {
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
    if (!studentProfile || !activeDeck || mode === 'leaderboard' || mode === 'lesson-video' || !practicedModesRef.current[mode]) return;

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
      <HomeLandingPage
        recentLinks={recentLinks}
        onOpenPath={(path) => navigateTo(path)}
        onRemoveRecent={(id) => setRecentLinks(removeRecentDeckLink(id))}
        onClearRecent={() => {
          clearRecentDeckLinks();
          setRecentLinks([]);
        }}
      />
    );
  }

  const needsAdminAuth = isAdminRoute && !firebaseUser;
  const needsStudentPass = !isAdminRoute && !firebaseUser && !studentProfile;

  if (needsAdminAuth || needsStudentPass) {
    return (
      <div className="min-h-screen relative bg-[#FFF9EC] text-[#1A3A5C] overflow-hidden">
        <div aria-hidden="true" className="fixed inset-0 z-0 pointer-events-none">
          <div
            className="absolute inset-0 opacity-50"
            style={{
              backgroundImage: 'radial-gradient(#D9CBA8 1px, transparent 1px)',
              backgroundSize: '26px 26px',
            }}
          />
          <div className="anim-blob absolute -top-20 -right-20 w-[300px] h-[300px] rounded-full bg-[#FFC93C] blur-[30px] opacity-55" />
          <div className="anim-blob-rev absolute -bottom-16 -left-16 w-[240px] h-[240px] rounded-full bg-[#FF6B9D] blur-[30px] opacity-55" />
          <div className="anim-blob-mid absolute top-[40%] right-[15%] w-[180px] h-[180px] rounded-full bg-[#2EC4B6] blur-[30px] opacity-35" />
          <span className="anim-bob hidden min-[480px]:inline-block absolute top-[14%] left-[3%] -rotate-6 px-3.5 py-1.5 rounded-full bg-white border-[2.5px] border-[#1A3A5C] shadow-[3px_3px_0_#1A3A5C] text-[13px] font-extrabold text-[#1769AA]">
            apple · <span className="font-semibold text-[#5C7A99]">danh từ (noun)</span>
          </span>
          <span className="anim-bob hidden min-[480px]:inline-block absolute top-[30%] left-[2%] rotate-4 px-3.5 py-1.5 rounded-full bg-white border-[2.5px] border-[#1A3A5C] shadow-[3px_3px_0_#1A3A5C] text-[13px] font-extrabold text-[#FF6B9D]" style={{ animationDelay: '-3s' }}>
            run · <span className="font-semibold text-[#5C7A99]">động từ (verb)</span>
          </span>
          <span className="anim-bob hidden min-[480px]:inline-block absolute top-[47%] left-[4%] -rotate-7 px-3.5 py-1.5 rounded-full bg-white border-[2.5px] border-[#1A3A5C] shadow-[3px_3px_0_#1A3A5C] text-[13px] font-extrabold text-[#2EC4B6]" style={{ animationDelay: '-1.5s' }}>
            quickly · <span className="font-semibold text-[#5C7A99]">trạng từ (adverb)</span>
          </span>
          <span className="anim-bob hidden min-[480px]:inline-block absolute top-[64%] left-[2%] rotate-5 px-3.5 py-1.5 rounded-full bg-white border-[2.5px] border-[#1A3A5C] shadow-[3px_3px_0_#1A3A5C] text-[13px] font-extrabold text-[#FF6B6B]" style={{ animationDelay: '-2.2s' }}>
            we · <span className="font-semibold text-[#5C7A99]">đại từ (pronoun)</span>
          </span>
          <span className="anim-bob hidden min-[480px]:inline-block absolute top-[81%] left-[6%] -rotate-3 px-3.5 py-1.5 rounded-full bg-white border-[2.5px] border-[#1A3A5C] shadow-[3px_3px_0_#1A3A5C] text-[13px] font-extrabold text-[#1769AA]" style={{ animationDelay: '-0.8s' }}>
            because · <span className="font-semibold text-[#5C7A99]">liên từ (conjunction)</span>
          </span>

          <span className="anim-bob hidden min-[480px]:inline-block absolute top-[10%] right-[5%] rotate-5 px-3.5 py-1.5 rounded-full bg-white border-[2.5px] border-[#1A3A5C] shadow-[3px_3px_0_#1A3A5C] text-[13px] font-extrabold text-[#FF6B9D]" style={{ animationDelay: '-1s' }}>
            happy · <span className="font-semibold text-[#5C7A99]">tính từ (adjective)</span>
          </span>
          <span className="anim-bob hidden min-[480px]:inline-block absolute top-[42%] right-[3%] -rotate-5 px-3.5 py-1.5 rounded-full bg-white border-[2.5px] border-[#1A3A5C] shadow-[3px_3px_0_#1A3A5C] text-[13px] font-extrabold text-[#2EC4B6]" style={{ animationDelay: '-2.5s' }}>
            under · <span className="font-semibold text-[#5C7A99]">giới từ (preposition)</span>
          </span>
          <span className="anim-bob hidden min-[480px]:inline-block absolute top-[57%] right-[5%] rotate-3 px-3.5 py-1.5 rounded-full bg-white border-[2.5px] border-[#1A3A5C] shadow-[3px_3px_0_#1A3A5C] text-[13px] font-extrabold text-[#1769AA]" style={{ animationDelay: '-1.8s' }}>
            the · <span className="font-semibold text-[#5C7A99]">mạo từ (determiner)</span>
          </span>
          <span className="anim-bob hidden min-[480px]:inline-block absolute top-[72%] right-[3%] -rotate-6 px-3.5 py-1.5 rounded-full bg-white border-[2.5px] border-[#1A3A5C] shadow-[3px_3px_0_#1A3A5C] text-[13px] font-extrabold text-[#FF6B6B]" style={{ animationDelay: '-0.5s' }}>
            seven · <span className="font-semibold text-[#5C7A99]">số từ (numeral)</span>
          </span>
          <span className="anim-bob hidden min-[480px]:inline-block absolute top-[86%] right-[7%] rotate-4 px-3.5 py-1.5 rounded-full bg-white border-[2.5px] border-[#1A3A5C] shadow-[3px_3px_0_#1A3A5C] text-[13px] font-extrabold text-[#2EC4B6]" style={{ animationDelay: '-3.4s' }}>
            wow · <span className="font-semibold text-[#5C7A99]">thán từ (interjection)</span>
          </span>
          <div className="anim-plane absolute top-[34%] right-[8%] md:top-[22%] md:right-[12%] opacity-50 md:opacity-100">
            <svg viewBox="0 0 120 80" fill="none" className="w-[100px] md:w-[130px] h-auto">
              <path d="M4 60 C 30 55, 50 65, 75 48 S 100 22, 112 12" stroke="#1A3A5C" strokeWidth="2.5" strokeDasharray="4 8" strokeLinecap="round" opacity="0.5" fill="none" />
              <g transform="translate(88,4)">
                <path d="M0 24 L36 4 L26 22 Z" fill="#FFC93C" stroke="#1A3A5C" strokeWidth="2.5" strokeLinejoin="round" />
                <path d="M0 24 L26 22 L30 34 L18 28 Z" fill="#1769AA" stroke="#1A3A5C" strokeWidth="2.5" strokeLinejoin="round" />
                <path d="M0 24 L36 4 L18 28 Z" fill="#fff" opacity="0.65" />
              </g>
            </svg>
          </div>
        </div>

        <div className="relative z-10 min-h-screen flex flex-col px-5 pt-7 pb-15 md:px-6 md:pt-11 md:pb-20">
          <header className="flex items-center gap-2.5">
            <span className="w-[42px] h-[42px] shrink-0 grid place-items-center bg-[#FFC93C] border-[3px] border-[#1A3A5C] rounded-[14px] shadow-[3px_3px_0_#1A3A5C] -rotate-6">
              <svg viewBox="0 0 24 24" className="w-[22px] h-[22px] fill-[#1A3A5C]">
                <path d="M4 12 L20 4 L14 20 L10 14 Z" />
                <path d="M4 12 L20 4 L14 14 Z" opacity="0.55" />
              </svg>
            </span>
            <p className="text-[19px] font-extrabold tracking-tight leading-[1.15]">
              Cambridge <span className="text-[#1769AA]">Vocabulary</span>
            </p>
          </header>

          <main className="flex-1 flex items-center justify-center w-full max-w-[440px] mx-auto py-8">
            {needsAdminAuth ? (
              <div className="w-full bg-white border-[3.5px] border-[#1A3A5C] rounded-[22px] md:rounded-[26px] px-[26px] pt-9 pb-8 md:px-10 md:pt-12 md:pb-10 shadow-[8px_8px_0_#FFC93C]">
                <h1 className="text-[28px] md:text-[34px] font-extrabold leading-[1.2] tracking-[-0.5px] mb-2">
                  Đăng nhập Admin
                </h1>
                <p className="text-[15px] md:text-base text-[#5C7A99] leading-[1.55] font-medium mb-7">
                  Đăng nhập bằng tài khoản Google để quản lý lớp học, học sinh và bộ từ vựng trên Firebase.
                </p>

                {googleError && (
                  <p role="alert" className="flex items-center gap-2 px-4 py-[11px] mb-[22px] bg-[#FFF0EB] border-[2.5px] border-[#E4572E] rounded-xl text-[#C4451F] text-[13.5px] leading-snug font-bold">
                    <TriangleAlert className="w-[17px] h-[17px] shrink-0" strokeWidth={2.5} />
                    {googleError}
                  </p>
                )}

                <button
                  type="button"
                  disabled={googleBusy}
                  onClick={() => void handleGoogleSignIn()}
                  className="w-full flex items-center justify-center gap-2.5 bg-white hover:bg-[#FFF9EC] border-[3px] border-[#1A3A5C] rounded-2xl py-3.5 text-[#1A3A5C] font-extrabold text-[16px] shadow-[5px_5px_0_#1A3A5C] transition-[box-shadow,transform,background-color] duration-100 active:translate-x-[3px] active:translate-y-[3px] active:shadow-[2px_2px_0_#1A3A5C] disabled:opacity-60"
                >
                  <svg viewBox="0 0 24 24" className="w-5 h-5 shrink-0" aria-hidden="true">
                    <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z" />
                    <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z" />
                    <path fill="#FBBC05" d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z" />
                    <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z" />
                  </svg>
                  {googleBusy ? 'Đang kết nối Google…' : 'Đăng nhập bằng Google'}
                </button>

                <p className="mt-6 text-[13px] text-[#5C7A99] text-center font-semibold">
                  <button
                    type="button"
                    onClick={() => navigateTo(getBasePath())}
                    className="font-extrabold text-[#1769AA] underline"
                  >
                    Về trang chủ
                  </button>
                </p>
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
                className="w-full bg-white border-[3.5px] border-[#1A3A5C] rounded-[22px] md:rounded-[26px] px-[26px] pt-9 pb-8 md:px-10 md:pt-12 md:pb-10 shadow-[8px_8px_0_#FFC93C]"
              >
                <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-white bg-[#FF6B9D] border-[2.5px] border-[#1A3A5C] rounded-full px-3.5 py-[5px] shadow-[2.5px_2.5px_0_#1A3A5C] -rotate-2 mb-[18px]">
                  <Star className="w-[13px] h-[13px]" fill="currentColor" strokeWidth={0} />
                  Cambridge Vocabulary
                </span>
                <h1 className="text-[28px] md:text-[34px] font-extrabold leading-[1.2] tracking-[-0.5px] mb-2">
                  Chào mừng trở lại
                  <br />
                  <span className="relative inline-block isolate text-[#1769AA]">
                    phi hành gia
                    <span aria-hidden="true" className="absolute left-0 right-0 bottom-[2px] h-[7px] bg-[#FFC93C] rounded -z-10" />
                  </span>
                  !
                </h1>
                <p className="text-[15px] md:text-base text-[#5C7A99] leading-[1.55] font-medium mb-7">
                  Nhập đúng username cô giáo đã cấp để vào lớp luyện từ hôm nay nhé.
                </p>

                <div className="mb-[22px]">
                  <label className="block text-[13px] font-extrabold mb-2" htmlFor="student-username">
                    Tên đăng nhập (Username)
                  </label>
                  <div className="relative">
                    <UserRound
                      className="w-[19px] h-[19px] text-[#5C7A99] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                      strokeWidth={2.25}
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
                      className="w-full bg-[#FFF9EC] border-[3px] border-[#1A3A5C] rounded-[14px] pl-11 pr-4 py-3.5 text-base font-semibold text-[#1A3A5C] placeholder:text-[#A9BBCC] placeholder:font-normal outline-none transition-[box-shadow,transform] duration-150 focus:shadow-[4px_4px_0_#2EC4B6] focus:-translate-x-0.5 focus:-translate-y-0.5"
                    />
                  </div>
                </div>

                {authError && (
                  <p role="alert" className="flex items-center gap-2 px-4 py-[11px] mb-[22px] bg-[#FFF0EB] border-[2.5px] border-[#E4572E] rounded-xl text-[#C4451F] text-[13.5px] leading-snug font-bold">
                    <TriangleAlert className="w-[17px] h-[17px] shrink-0" strokeWidth={2.5} />
                    {authError}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={checkingUsername}
                  className="group w-full flex items-center justify-center gap-2 bg-[#1769AA] hover:bg-[#1B7BC5] border-[3px] border-[#1A3A5C] rounded-2xl py-3.5 text-white font-extrabold text-[16.5px] shadow-[5px_5px_0_#1A3A5C] transition-[box-shadow,transform,background-color] duration-100 active:translate-x-[3px] active:translate-y-[3px] active:shadow-[2px_2px_0_#1A3A5C] disabled:opacity-60"
                >
                  {checkingUsername ? 'Đang kiểm tra…' : 'Cất cánh nào'}
                  <svg viewBox="0 0 24 24" className="w-[18px] h-[18px] fill-current transition-transform duration-200 group-hover:translate-x-1">
                    <path d="M4 12 L20 4 L14 20 L10 14 Z" />
                  </svg>
                </button>

                <p className="mt-6 text-[13px] text-[#5C7A99] text-center font-semibold">
                  Dùng thử ngay với username{' '}
                  <span className="font-mono font-bold text-[#1769AA] bg-[#EEF6FC] px-1.5 py-0.5 rounded">
                    demo
                  </span>{' '}
                  · Chưa có tài khoản lớp?{' '}
                  <span className="inline-flex items-center gap-1 font-extrabold text-[#1769AA] align-middle">
                    Hỏi cô Như nhé!
                    <svg viewBox="0 0 24 24" className="w-[17px] h-[17px] shrink-0" aria-hidden="true">
                      <circle cx="12" cy="12" r="10" fill="#FFC93C" stroke="#1A3A5C" strokeWidth="2.2" />
                      <circle cx="9" cy="10" r="1.4" fill="#1A3A5C" />
                      <path d="M13.5 10.2 C14.3 9.2, 15.7 9.2, 16.5 10.2" stroke="#1A3A5C" strokeWidth="2.1" strokeLinecap="round" fill="none" />
                      <path d="M8.5 14.2 C9.8 16.4, 14.2 16.4, 15.5 14.2" stroke="#1A3A5C" strokeWidth="2.1" strokeLinecap="round" fill="none" />
                    </svg>
                  </span>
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
        builtInDecks={DEFAULT_DECKS.filter((d) => !hiddenBuiltInIds.includes(d.id))}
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
              Cambridge <span className="text-[#1769AA]">Vocabulary</span>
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
                Về trang chủ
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
        hasVideo={Boolean(activeDeck.videoUrl)}
        onModeChange={handleModeChange}
        onRestart={() => resetSession(null)}
      />

      <main className="flex-1 max-w-[1200px] w-full mx-auto px-3 sm:px-6 py-3.5 sm:py-8">
        {mode === 'leaderboard' ? (
          <ClassLeaderboard
            studentProfile={studentProfile}
            firebaseUser={firebaseUser}
            activeDeck={activeDeck}
            syncRevision={leaderboardSyncRev}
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

                {mode === 'video' && (
                  <VocabVideoPlayer
                    deckId={activeDeck.id}
                    items={orderedItems}
                    deckTitle={activeDeck.title}
                    deckType={activeDeck.deckType}
                    accent={activeDeck.accent}
                    audioUrl={resolvedAudioUrl}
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
            <span>Luyện từ vựng Cambridge A2 Flyers</span>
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
    </div>
  );
}
