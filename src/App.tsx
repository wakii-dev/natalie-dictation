import { useEffect, useMemo, useState } from 'react';
import { Eye, EyeOff, Shuffle, Star, TriangleAlert, Volume2, VolumeX } from 'lucide-react';
import { DEFAULT_DECKS, VocabDeck, VocabItem } from './data/flyersDecks';
import { Header, PracticeMode } from './components/Header';
import { Direction, TypingQuiz } from './components/TypingQuiz';
import { MultipleChoiceQuiz } from './components/MultipleChoiceQuiz';
import { FlashcardDeck } from './components/FlashcardDeck';
import { WordBankView } from './components/WordBankView';
import { VocabVideoPlayer } from './components/VocabVideoPlayer';
import { GameHub } from './components/GameHub';
import { ControlSidebar } from './components/ControlSidebar';
import { AdminPage } from './components/AdminPage';
import {
  AppRoute,
  buildAdminUrl,
  buildDeckUrl,
  decodeDeckPayload,
  getBasePath,
  readAppRoute,
} from './utils/deckCodec';

const STORAGE_KEYS = {
  customDecks: 'flyers_custom_decks_v1',
  hiddenBuiltIns: 'flyers_hidden_decks_v1',
  mastery: 'flyers_mastery_v1',
  bestScores: 'flyers_best_scores_v1',
  settings: 'flyers_settings_v3',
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

  const [mode, setMode] = useState<PracticeMode>('typing');
  const [direction, setDirection] = useState<Direction>(savedSettings.direction);
  const [autoSpeak, setAutoSpeak] = useState<boolean>(savedSettings.autoSpeak);
  const [shuffled, setShuffled] = useState<boolean>(false);
  const [shuffleSeed, setShuffleSeed] = useState<number>(0);

  const [sessionItems, setSessionItems] = useState<VocabItem[] | null>(null);
  const [currentIndex, setCurrentIndex] = useState<number>(0);
  const [score, setScore] = useState<number>(0);
  const [streak, setStreak] = useState<number>(0);
  const [answeredIds, setAnsweredIds] = useState<Record<string, 'correct' | 'wrong'>>({});
  const [authRole, setAuthRole] = useState(
    () => sessionStorage.getItem('flyers_role') || ''
  );
  const [authInput, setAuthInput] = useState('');
  const [authError, setAuthError] = useState(false);
  const [showPass, setShowPass] = useState(false);

  useEffect(() => {
    const onPopState = () => {
      setRoute(readAppRoute());
      setSessionItems(null);
      setCurrentIndex(0);
      setScore(0);
      setStreak(0);
      setAnsweredIds({});
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const [resolvedDeckResult, setResolvedDeckResult] = useState<{
    deck: VocabDeck | null;
    notFound: boolean;
    decoding: boolean;
  }>(() => {
    if (!route.deckId) {
      return { deck: DEFAULT_DECKS[0], notFound: false, decoding: false };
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
      setResolvedDeckResult({ deck: DEFAULT_DECKS[0], notFound: false, decoding: false });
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
          const res = await fetch(`/api/decks/${encodeURIComponent(deckId)}`);
          if (res.ok) {
            const data = (await res.json()) as VocabDeck;
            if (data && typeof data.title === 'string' && Array.isArray(data.items) && data.items.length > 0) {
              result = { deck: { ...data, id: deckId, isCustom: true }, notFound: false, decoding: false };
            }
          }
        } catch {
          // offline or API unavailable — stays notFound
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

  const orderedItems = useMemo(() => {
    if (!activeDeck) return [];
    if (sessionItems) return sessionItems;
    return shuffled ? shuffleArray(activeDeck.items) : [...activeDeck.items];
  }, [activeDeck, shuffled, shuffleSeed, sessionItems]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.customDecks, JSON.stringify(customDecks));
    } catch {
      // ignore storage quota errors
    }
  }, [customDecks]);

  // Nạp danh sách bộ từ từ server — admin thấy đủ bộ trên bất kỳ thiết bị nào
  useEffect(() => {
    let cancelled = false;
    fetch('/api/decks')
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error('list failed'))))
      .then((remote: VocabDeck[]) => {
        if (cancelled || !Array.isArray(remote)) return;
        setCustomDecks((prev) => {
          const remoteIds = new Set(remote.map((d) => d.id));
          const localOnly = prev.filter((d) => !remoteIds.has(d.id));
          return [...remote, ...localOnly];
        });
      })
      .catch(() => {
        // offline / server lỗi → giữ nguyên bản localStorage
      });
    return () => {
      cancelled = true;
    };
  }, []);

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

  const resetSession = (customSubset: VocabItem[] | null = null) => {
    setSessionItems(customSubset);
    setShuffleSeed((prev) => prev + 1);
    setCurrentIndex(0);
    setScore(0);
    setStreak(0);
    setAnsweredIds({});
  };

  const navigateTo = (url: string) => {
    window.history.pushState({}, '', url);
    setRoute(readAppRoute());
    resetSession(null);
    setMode('typing');
  };

  const handleResult = (itemId: string, isCorrect: boolean) => {
    if (!activeDeck) return;
    setAnsweredIds((prev) => ({
      ...prev,
      [itemId]: isCorrect ? 'correct' : 'wrong',
    }));

    if (isCorrect) {
      const nextScore = score + 1;
      setScore(nextScore);
      setStreak((prev) => prev + 1);
      setMasteryMap((prev) => ({ ...prev, [itemId]: true }));
      setBestScores((prev) => {
        const currentBest = prev[activeDeck.id] || 0;
        if (nextScore > currentBest) {
          return { ...prev, [activeDeck.id]: nextScore };
        }
        return prev;
      });
    } else {
      setStreak(0);
    }
  };

  const handleMarkMastery = (itemId: string, mastered: boolean) => {
    setMasteryMap((prev) => ({ ...prev, [itemId]: mastered }));
  };

  const handleToggleMastery = (itemId: string) => {
    setMasteryMap((prev) => ({ ...prev, [itemId]: !prev[itemId] }));
  };

  const handleSaveCustomDeck = (deck: VocabDeck, isEdit: boolean) => {
    setCustomDecks((prev) => {
      if (isEdit) {
        return prev.map((d) => (d.id === deck.id ? deck : d));
      }
      return [deck, ...prev];
    });
  };

  const handleDeleteCustomDeck = (deckId: string) => {
    if (!window.confirm('Xóa bộ từ này? Link của học sinh sẽ hết hiệu lực.')) return;
    setCustomDecks((prev) => prev.filter((d) => d.id !== deckId));
    fetch(`/api/decks/${deckId}`, { method: 'DELETE' }).catch(() => {});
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
    setSessionItems(null);
    setShuffled(false);
    setCurrentIndex(index);
    setMode('typing');
  };

  const needsAdminPass = route.view === 'admin' && authRole !== 'admin';
  if (!authRole || needsAdminPass) {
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
          <span className="anim-bob hidden min-[480px]:inline-block absolute top-[20%] left-[5%] -rotate-6 px-3.5 py-1.5 rounded-full bg-white border-[2.5px] border-[#1A3A5C] shadow-[3px_3px_0_#1A3A5C] text-[13px] font-extrabold text-[#1769AA]">
            apple · <span className="font-semibold text-[#5C7A99]">danh từ (noun)</span>
          </span>
          <span className="anim-bob hidden min-[480px]:inline-block absolute top-[65%] left-[8%] rotate-5 px-3.5 py-1.5 rounded-full bg-white border-[2.5px] border-[#1A3A5C] shadow-[3px_3px_0_#1A3A5C] text-[13px] font-extrabold text-[#FF6B9D]" style={{ animationDelay: '-1.5s' }}>
            balloon · <span className="font-semibold text-[#5C7A99]">danh từ (noun)</span>
          </span>
          <span className="anim-bob hidden min-[480px]:inline-block absolute top-[25%] right-[6%] rotate-7 px-3.5 py-1.5 rounded-full bg-white border-[2.5px] border-[#1A3A5C] shadow-[3px_3px_0_#1A3A5C] text-[13px] font-extrabold text-[#2EC4B6]" style={{ animationDelay: '-2.5s' }}>
            kite · <span className="font-semibold text-[#5C7A99]">danh từ (noun)</span>
          </span>
          <span className="anim-bob hidden min-[480px]:inline-block absolute top-[78%] right-[10%] -rotate-4 px-3.5 py-1.5 rounded-full bg-white border-[2.5px] border-[#1A3A5C] shadow-[3px_3px_0_#1A3A5C] text-[13px] font-extrabold text-[#FF6B6B]" style={{ animationDelay: '-0.5s' }}>
            pencil · <span className="font-semibold text-[#5C7A99]">danh từ (noun)</span>
          </span>
          <span className="anim-bob hidden min-[480px]:inline-block absolute top-[42%] left-[4%] -rotate-8 px-3.5 py-1.5 rounded-full bg-white border-[2.5px] border-[#1A3A5C] shadow-[3px_3px_0_#1A3A5C] text-[13px] font-extrabold text-[#1769AA]" style={{ animationDelay: '-3s' }}>
            run · <span className="font-semibold text-[#5C7A99]">động từ (verb)</span>
          </span>
          <span className="anim-bob hidden min-[480px]:inline-block absolute top-[55%] right-[5%] rotate-3 px-3.5 py-1.5 rounded-full bg-white border-[2.5px] border-[#1A3A5C] shadow-[3px_3px_0_#1A3A5C] text-[13px] font-extrabold text-[#FF6B9D]" style={{ animationDelay: '-1s' }}>
            happy · <span className="font-semibold text-[#5C7A99]">tính từ (adjective)</span>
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
              Flyers <span className="text-[#1769AA]">Vocab Master</span>
            </p>
          </header>

          <main className="flex-1 flex items-center justify-center w-full max-w-[440px] mx-auto py-8">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (authInput === 'minhnhu2610') {
                  sessionStorage.setItem('flyers_role', 'admin');
                  setAuthRole('admin');
                } else if (authInput === 'minhnhu@123' && !needsAdminPass) {
                  sessionStorage.setItem('flyers_role', 'user');
                  setAuthRole('user');
                } else {
                  setAuthError(true);
                }
              }}
              className="w-full bg-white border-[3.5px] border-[#1A3A5C] rounded-[22px] md:rounded-[26px] px-[26px] pt-9 pb-8 md:px-10 md:pt-12 md:pb-10 shadow-[8px_8px_0_#FFC93C]"
            >
              {!needsAdminPass && (
                <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-white bg-[#FF6B9D] border-[2.5px] border-[#1A3A5C] rounded-full px-3.5 py-[5px] shadow-[2.5px_2.5px_0_#1A3A5C] -rotate-2 mb-[18px]">
                  <Star className="w-[13px] h-[13px]" fill="currentColor" strokeWidth={0} />
                  Cambridge A2 Flyers
                </span>
              )}
              <h1 className="text-[28px] md:text-[34px] font-extrabold leading-[1.2] tracking-[-0.5px] mb-2">
                {needsAdminPass ? (
                  'Đăng nhập Admin'
                ) : (
                  <>
                    Chào mừng trở lại
                    <br />
                    <span className="relative inline-block isolate text-[#1769AA]">
                      phi hành gia
                      <span aria-hidden="true" className="absolute left-0 right-0 bottom-[2px] h-[7px] bg-[#FFC93C] rounded -z-10" />
                    </span>
                    !
                  </>
                )}
              </h1>
              <p className="text-[15px] md:text-base text-[#5C7A99] leading-[1.55] font-medium mb-7">
                {needsAdminPass
                  ? 'Nhập mật khẩu quản trị để tiếp tục.'
                  : 'Nhập mật khẩu cô giáo gửi để mở khoá buổi luyện từ hôm nay nhé.'}
              </p>

              <div className="mb-[22px]">
                <label className="block text-[13px] font-extrabold mb-2" htmlFor="site-password">
                  {needsAdminPass ? 'Mật khẩu' : '🔑 Mật khẩu của lớp'}
                </label>
                <div className="relative">
                  <input
                    id="site-password"
                    type={showPass ? 'text' : 'password'}
                    value={authInput}
                    onChange={(e) => {
                      setAuthError(false);
                      setAuthInput(e.target.value);
                    }}
                    autoFocus
                    placeholder="Gõ mật khẩu vào đây..."
                    className="w-full bg-[#FFF9EC] border-[3px] border-[#1A3A5C] rounded-[14px] px-4 py-3.5 pr-12 text-base font-semibold text-[#1A3A5C] placeholder:text-[#A9BBCC] placeholder:font-normal outline-none transition-[box-shadow,transform] duration-150 focus:shadow-[4px_4px_0_#2EC4B6] focus:-translate-x-0.5 focus:-translate-y-0.5"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPass((prev) => !prev)}
                    title={showPass ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                    aria-label={showPass ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                    aria-pressed={showPass}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 p-1.5 text-[#5C7A99] hover:text-[#1769AA] transition-colors rounded-lg"
                  >
                    {showPass ? <EyeOff className="w-[19px] h-[19px]" /> : <Eye className="w-[19px] h-[19px]" />}
                  </button>
                </div>
              </div>

              {authError && (
                <p role="alert" className="flex items-center gap-2 px-4 py-[11px] mb-[22px] bg-[#FFF0EB] border-[2.5px] border-[#E4572E] rounded-xl text-[#C4451F] text-[13.5px] leading-snug font-bold">
                  <TriangleAlert className="w-[17px] h-[17px] shrink-0" strokeWidth={2.5} />
                  Mật khẩu chưa đúng — thử lại nhé.
                </p>
              )}

              <button
                type="submit"
                className="group w-full flex items-center justify-center gap-2 bg-[#1769AA] hover:bg-[#1B7BC5] border-[3px] border-[#1A3A5C] rounded-2xl py-3.5 text-white font-extrabold text-[16.5px] shadow-[5px_5px_0_#1A3A5C] transition-[box-shadow,transform,background-color] duration-100 active:translate-x-[3px] active:translate-y-[3px] active:shadow-[2px_2px_0_#1A3A5C]"
              >
                {needsAdminPass ? 'Đăng nhập' : 'Cất cánh nào'}
                <svg viewBox="0 0 24 24" className="w-[18px] h-[18px] fill-current transition-transform duration-200 group-hover:translate-x-1">
                  <path d="M4 12 L20 4 L14 20 L10 14 Z" />
                </svg>
              </button>

              <p className="mt-6 text-[13px] text-[#5C7A99] text-center font-semibold">
                Chưa có mật khẩu?{' '}
                <span className="font-extrabold text-[#1769AA] underline">Hỏi cô Nhu nhé</span>
              </p>
            </form>
          </main>
        </div>
      </div>
    );
  }

  if (route.view === 'admin') {
    return (
      <AdminPage
        builtInDecks={DEFAULT_DECKS.filter((d) => !hiddenBuiltInIds.includes(d.id))}
        customDecks={customDecks}
        onSaveCustomDeck={handleSaveCustomDeck}
        onDeleteCustomDeck={handleDeleteCustomDeck}
        onHideBuiltInDeck={handleHideBuiltInDeck}
        onOpenDeckLink={(deck) => {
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
      <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-slate-900">
        <Header
          mode={mode}
          onModeChange={setMode}
          onRestart={() => navigateTo(getBasePath())}
        />
        <main className="flex-1 max-w-[1200px] w-full mx-auto px-4 sm:px-6 py-12">
          <div className="max-w-lg mx-auto bg-white border border-slate-200 rounded-xl p-8 text-center">
            <h1 className="text-xl font-bold text-slate-900">
              Không tìm thấy bộ từ vựng
            </h1>
            <p className="mt-2 text-sm text-slate-600">
              Đường dẫn bài học này không tồn tại hoặc thiếu dữ liệu bộ từ.
            </p>
            <div className="mt-6 flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => navigateTo(getBasePath())}
                className="px-4 py-2 text-sm font-semibold text-white bg-[#1769AA] hover:bg-[#12558B] rounded-lg transition-colors"
              >
                Về bộ từ mặc định
              </button>
              <button
                type="button"
                onClick={() => navigateTo(buildAdminUrl(false))}
                className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
              >
                Mở trang Admin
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
        onModeChange={(nextMode) => setMode(nextMode)}
        onRestart={() => resetSession(null)}
      />

      <main className="flex-1 max-w-[1200px] w-full mx-auto px-3 sm:px-6 py-3.5 sm:py-8">
        <div className="lg:hidden mb-3 bg-white border border-slate-200 rounded-xl px-3.5 py-2.5 flex items-center justify-between gap-2.5">
          <div className="min-w-0">
            <p className="text-xs font-bold text-slate-900 truncate">{activeDeck.title}</p>
            <p className="text-[11px] text-slate-500 tabular-nums mt-0.5">
              Điểm <span className="font-semibold text-[#1769AA]">{score}</span> · Chuỗi{' '}
              <span className="font-semibold text-slate-800">{streak}</span>
            </p>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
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

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-6 items-start">
          <div className="lg:col-span-8 min-w-0">
            {(mode === 'typing' || mode === 'dictation') && (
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
                onRestart={() => resetSession(null)}
                onRetryMissed={(missed) => resetSession(missed)}
              />
            )}

            {mode === 'choice' && (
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
                onRetryMissed={(missed) => resetSession(missed)}
              />
            )}

            {mode === 'flashcards' && (
              <FlashcardDeck
                items={orderedItems}
                currentIndex={currentIndex}
                direction={direction}
                autoSpeak={autoSpeak}
                masteryMap={masteryMap}
                onIndexChange={setCurrentIndex}
                onMarkMastery={handleMarkMastery}
              />
            )}

            {mode === 'wordbank' && (
              <WordBankView
                deckTitle={activeDeck.title}
                items={activeDeck.items}
                masteryMap={masteryMap}
                onToggleMastery={handleToggleMastery}
                onPracticeWord={handlePracticeWordFromBank}
              />
            )}

            {mode === 'video' && (
              <VocabVideoPlayer
                items={orderedItems}
                deckTitle={activeDeck.title}
                currentIndex={currentIndex}
                onIndexChange={setCurrentIndex}
              />
            )}

            {mode === 'game' && (
              <GameHub
                items={activeDeck.items}
                deckTitle={activeDeck.title}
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
              bestScore={bestScores[activeDeck.id] || 0}
              answeredIds={answeredIds}
              masteryMap={masteryMap}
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
                if (mode === 'wordbank') setMode('typing');
              }}
            />
          </div>
        </div>
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
          <span>Luyện từ vựng Cambridge A2 Flyers</span>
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
    </div>
  );
}
