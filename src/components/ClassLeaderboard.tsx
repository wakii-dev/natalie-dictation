import { useCallback, useEffect, useMemo, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  Award,
  BookOpen,
  CheckCircle2,
  Crown,
  Gamepad2,
  Medal,
  RefreshCw,
  Sparkles,
  Trophy,
  Users,
} from 'lucide-react';
import { VocabDeck } from '../data/flyersDecks';
import {
  type ClassLeaderboardEntry,
  type Classroom,
  listClassLeaderboard,
  listClassesFromFirestore,
  type StudentMember,
  type TrackedMode,
} from '../services/deckStore';

type LeaderboardScope = 'class' | 'deck';
type LeaderboardMetric = 'study' | 'game' | 'completed';

interface ClassLeaderboardProps {
  studentProfile: StudentMember | null;
  firebaseUser: User | null;
  activeDeck: VocabDeck;
  syncRevision?: number;
}

interface ComputedRow {
  entry: ClassLeaderboardEntry;
  rank: number;
  studyScore: number;
  gameScore: number;
  completedCount: number;
  masteredCount: number;
  correctCount: number;
  wrongCount: number;
  accuracy: number;
  modesCount: number;
  isCurrentStudent: boolean;
}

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

function formatNumber(n: number): string {
  return n.toLocaleString('vi-VN');
}

export function ClassLeaderboard({
  studentProfile,
  firebaseUser,
  activeDeck,
  syncRevision = 0,
}: ClassLeaderboardProps) {
  const [teacherClasses, setTeacherClasses] = useState<Classroom[]>([]);
  const [selectedClassId, setSelectedClassId] = useState<string>(
    () => studentProfile?.classId || ''
  );
  const [entries, setEntries] = useState<ClassLeaderboardEntry[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [scope, setScope] = useState<LeaderboardScope>('class');
  const [metric, setMetric] = useState<LeaderboardMetric>('study');
  const [expandedUsername, setExpandedUsername] = useState<string | null>(null);

  useEffect(() => {
    if (studentProfile?.classId) {
      setSelectedClassId(studentProfile.classId);
    }
  }, [studentProfile?.classId]);

  useEffect(() => {
    if (studentProfile || !firebaseUser || !firebaseUser.emailVerified) {
      setTeacherClasses([]);
      return;
    }
    let cancelled = false;
    void listClassesFromFirestore(firebaseUser)
      .then((list) => {
        if (cancelled) return;
        const sorted = [...list].sort((a, b) => a.name.localeCompare(b.name, 'vi'));
        setTeacherClasses(sorted);
        setSelectedClassId((prev) => {
          if (prev && sorted.some((c) => c.id === prev)) return prev;
          return sorted[0]?.id || '';
        });
      })
      .catch(() => {
        // ignore if teacher classes cannot be loaded
      });
    return () => {
      cancelled = true;
    };
  }, [studentProfile, firebaseUser]);

  const loadLeaderboard = useCallback(async () => {
    if (studentProfile?.ownerId === 'local') {
      setEntries([]);
      setErrorMsg('');
      return;
    }
    const classId = studentProfile?.classId || selectedClassId;
    if (!classId) {
      setEntries([]);
      return;
    }
    setLoading(true);
    setErrorMsg('');
    try {
      const list = await listClassLeaderboard(classId);
      setEntries(list);
    } catch {
      setErrorMsg('Không thể tải bảng xếp hạng của lớp lúc này. Vui lòng thử lại.');
    } finally {
      setLoading(false);
    }
  }, [studentProfile?.classId, studentProfile?.ownerId, selectedClassId]);

  useEffect(() => {
    void loadLeaderboard();
  }, [loadLeaderboard, syncRevision]);

  const activeClassName = useMemo(() => {
    if (studentProfile?.className) return studentProfile.className;
    const found = teacherClasses.find((c) => c.id === selectedClassId);
    if (found) return found.name;
    return entries[0]?.className || '';
  }, [studentProfile?.className, teacherClasses, selectedClassId, entries]);

  const rankedRows = useMemo<ComputedRow[]>(() => {
    const visibleEntries = studentProfile
      ? entries.filter((e) => e.active !== false || e.username === studentProfile.username)
      : entries;

    const rows = visibleEntries.map((entry) => {
      if (scope === 'deck') {
        const deckRecs = Object.values(entry.records).filter((r) => r.deckId === activeDeck.id);
        let studyScore = 0;
        let gameScore = 0;
        let completedCount = 0;
        let masteredCount = 0;
        let correctCount = 0;
        let wrongCount = 0;
        const modesSet = new Set<TrackedMode>();

        for (const r of deckRecs) {
          modesSet.add(r.mode);
          if (r.mode === 'game') {
            gameScore += r.bestScore;
          } else {
            studyScore += r.bestScore;
          }
          if (r.completed) completedCount += 1;
          if (r.masteredCount > masteredCount) masteredCount = r.masteredCount;
          correctCount += r.correctCount;
          wrongCount += r.wrongCount;
        }
        const answered = correctCount + wrongCount;
        const accuracy = answered > 0 ? Math.round((correctCount / answered) * 100) : 0;

        return {
          entry,
          rank: 0,
          studyScore,
          gameScore,
          completedCount,
          masteredCount,
          correctCount,
          wrongCount,
          accuracy,
          modesCount: modesSet.size,
          isCurrentStudent: studentProfile?.username === entry.username,
        };
      }

      const answered = entry.correctTotal + entry.wrongTotal;
      const accuracy = answered > 0 ? Math.round((entry.correctTotal / answered) * 100) : 0;
      const modesCount = Object.keys(entry.records).length;

      return {
        entry,
        rank: 0,
        studyScore: entry.studyScore,
        gameScore: entry.gameScore,
        completedCount: entry.completedCount,
        masteredCount: entry.masteredTotal,
        correctCount: entry.correctTotal,
        wrongCount: entry.wrongTotal,
        accuracy,
        modesCount,
        isCurrentStudent: studentProfile?.username === entry.username,
      };
    });

    rows.sort((a, b) => {
      if (metric === 'study') {
        if (b.studyScore !== a.studyScore) return b.studyScore - a.studyScore;
        if (b.masteredCount !== a.masteredCount) return b.masteredCount - a.masteredCount;
        if (b.completedCount !== a.completedCount) return b.completedCount - a.completedCount;
        if (b.accuracy !== a.accuracy) return b.accuracy - a.accuracy;
      } else if (metric === 'game') {
        if (b.gameScore !== a.gameScore) return b.gameScore - a.gameScore;
        if (b.completedCount !== a.completedCount) return b.completedCount - a.completedCount;
        if (b.studyScore !== a.studyScore) return b.studyScore - a.studyScore;
      } else {
        if (b.completedCount !== a.completedCount) return b.completedCount - a.completedCount;
        if (b.masteredCount !== a.masteredCount) return b.masteredCount - a.masteredCount;
        if (b.studyScore !== a.studyScore) return b.studyScore - a.studyScore;
      }
      const nameA = a.entry.displayName || a.entry.username;
      const nameB = b.entry.displayName || b.entry.username;
      return nameA.localeCompare(nameB, 'vi');
    });

    const primaryValue = (r: ComputedRow) =>
      metric === 'study'
        ? r.studyScore
        : metric === 'game'
          ? r.gameScore
          : r.completedCount;

    for (let i = 0; i < rows.length; i += 1) {
      if (i === 0) {
        rows[i].rank = 1;
      } else if (primaryValue(rows[i]) === primaryValue(rows[i - 1])) {
        rows[i].rank = rows[i - 1].rank;
      } else {
        rows[i].rank = i + 1;
      }
    }

    return rows;
  }, [entries, studentProfile, scope, activeDeck.id, metric]);

  const myRow = useMemo(
    () => rankedRows.find((r) => r.isCurrentStudent) || null,
    [rankedRows]
  );

  const topThree = useMemo(() => rankedRows.slice(0, 3), [rankedRows]);

  const metricLabel =
    metric === 'study'
      ? 'Điểm học tập'
      : metric === 'game'
        ? 'Điểm Mini-game'
        : 'Bài hoàn thành';

  const getPrimaryScoreText = (row: ComputedRow) => {
    if (metric === 'study') return `${formatNumber(row.studyScore)} đ`;
    if (metric === 'game') return `${formatNumber(row.gameScore)} đ`;
    return `${formatNumber(row.completedCount)} bài`;
  };

  const renderRankBadge = (rank: number) => {
    if (rank === 1) {
      return (
        <span className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-amber-100 border border-amber-300 text-amber-700 shrink-0">
          <Crown className="w-4 h-4" />
        </span>
      );
    }
    if (rank === 2) {
      return (
        <span className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-slate-100 border border-slate-300 text-slate-600 shrink-0">
          <Medal className="w-4 h-4" />
        </span>
      );
    }
    if (rank === 3) {
      return (
        <span className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-orange-100 border border-orange-300 text-orange-700 shrink-0">
          <Award className="w-4 h-4" />
        </span>
      );
    }
    return (
      <span className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-slate-50 border border-slate-200 text-slate-600 text-xs font-bold tabular-nums shrink-0">
        {rank}
      </span>
    );
  };

  if (!studentProfile && !selectedClassId && teacherClasses.length === 0) {
    return (
      <section className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 text-center">
        <div className="w-12 h-12 mx-auto rounded-xl bg-amber-50 border border-amber-200 text-amber-600 grid place-items-center mb-3">
          <Trophy className="w-6 h-6" />
        </div>
        <h2 className="text-lg font-bold text-slate-900">Bảng xếp hạng lớp học</h2>
        <p className="mt-1.5 text-sm text-slate-600 max-w-md mx-auto">
          Bạn chưa chọn lớp học hoặc chưa tạo lớp trong trang Quản trị. Hãy tạo lớp và thêm học sinh để xem bảng xếp hạng.
        </p>
      </section>
    );
  }

  return (
    <section className="space-y-4 sm:space-y-5">
      {/* Header & Controls Card */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-50 border border-amber-200 text-amber-600 grid place-items-center shrink-0">
              <Trophy className="w-5 h-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-lg sm:text-xl font-bold text-slate-900">
                  Bảng xếp hạng lớp học
                </h1>
                {activeClassName && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-blue-50 border border-blue-200 text-xs font-semibold text-[#1769AA]">
                    <Users className="w-3.5 h-3.5" />
                    {activeClassName}
                  </span>
                )}
              </div>
              <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                So sánh điểm số, số bài hoàn thành và từ vựng đã thuộc cùng các bạn trong lớp.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {!studentProfile && teacherClasses.length > 0 && (
              <select
                aria-label="Chọn lớp để xem bảng xếp hạng"
                value={selectedClassId}
                onChange={(e) => setSelectedClassId(e.target.value)}
                className="px-3 py-1.5 text-xs sm:text-sm font-semibold text-slate-700 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-[#1769AA]"
              >
                {teacherClasses.map((cls) => (
                  <option key={cls.id} value={cls.id}>
                    Lớp: {cls.name}
                  </option>
                ))}
              </select>
            )}
            <button
              type="button"
              disabled={loading}
              onClick={() => void loadLeaderboard()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs sm:text-sm font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>Làm mới</span>
            </button>
          </div>
        </div>

        {/* Scope & Metric Filters */}
        <div className="pt-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="inline-flex rounded-xl bg-slate-100 p-1 self-start">
            <button
              type="button"
              onClick={() => setScope('class')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 ${
                scope === 'class'
                  ? 'bg-white text-[#1769AA] shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              <span>Toàn lớp</span>
            </button>
            <button
              type="button"
              onClick={() => setScope('deck')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 max-w-[230px] ${
                scope === 'deck'
                  ? 'bg-white text-[#1769AA] shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
              title={activeDeck.title}
            >
              <BookOpen className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">Bộ: {activeDeck.title}</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setMetric('study')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 ${
                metric === 'study'
                  ? 'bg-[#1769AA] border-[#1769AA] text-white'
                  : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Điểm học tập</span>
            </button>
            <button
              type="button"
              onClick={() => setMetric('game')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 ${
                metric === 'game'
                  ? 'bg-[#1769AA] border-[#1769AA] text-white'
                  : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              <Gamepad2 className="w-3.5 h-3.5" />
              <span>Mini-game</span>
            </button>
            <button
              type="button"
              onClick={() => setMetric('completed')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 ${
                metric === 'completed'
                  ? 'bg-[#1769AA] border-[#1769AA] text-white'
                  : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Bài hoàn thành</span>
            </button>
          </div>
        </div>
      </div>

      {/* Personal Student Summary Banner */}
      {myRow && (
        <div className="bg-gradient-to-r from-[#EFF6FF] via-white to-[#FFFBEB] border border-[#1769AA]/25 rounded-2xl p-4 sm:p-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-xl bg-[#1769AA] text-white font-bold text-base grid place-items-center tabular-nums shrink-0">
                #{myRow.rank}
              </div>
              <div>
                <p className="text-sm font-bold text-slate-900">
                  Thành tích của em: {myRow.entry.displayName || myRow.entry.username}
                </p>
                <p className="text-xs text-slate-600 mt-0.5">
                  {myRow.rank === 1 && myRow.studyScore + myRow.gameScore > 0
                    ? 'Xuất sắc! Em đang giữ vị trí dẫn đầu của lớp.'
                    : myRow.rank <= 3 && myRow.studyScore + myRow.gameScore > 0
                      ? 'Tuyệt vời! Em đang nằm trong Top 3 của lớp.'
                      : 'Tiếp tục luyện từ vựng và chơi mini-game để tăng hạng nhé!'}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-4 gap-2 sm:gap-3 text-center">
              <div className="bg-white/90 border border-slate-200 rounded-xl px-2.5 py-2">
                <p className="text-[11px] text-slate-500 font-medium">Học tập</p>
                <p className="text-sm sm:text-base font-bold text-[#1769AA] tabular-nums">
                  {formatNumber(myRow.studyScore)}
                </p>
              </div>
              <div className="bg-white/90 border border-slate-200 rounded-xl px-2.5 py-2">
                <p className="text-[11px] text-slate-500 font-medium">Game</p>
                <p className="text-sm sm:text-base font-bold text-orange-600 tabular-nums">
                  {formatNumber(myRow.gameScore)}
                </p>
              </div>
              <div className="bg-white/90 border border-slate-200 rounded-xl px-2.5 py-2">
                <p className="text-[11px] text-slate-500 font-medium">Bài xong</p>
                <p className="text-sm sm:text-base font-bold text-emerald-600 tabular-nums">
                  {formatNumber(myRow.completedCount)}
                </p>
              </div>
              <div className="bg-white/90 border border-slate-200 rounded-xl px-2.5 py-2">
                <p className="text-[11px] text-slate-500 font-medium">Đã thuộc</p>
                <p className="text-sm sm:text-base font-bold text-slate-800 tabular-nums">
                  {formatNumber(myRow.masteredCount)}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {errorMsg && (
        <div role="alert" className="bg-rose-50 border border-rose-200 text-rose-700 rounded-xl px-4 py-3 text-sm font-medium">
          {errorMsg}
        </div>
      )}

      {loading && entries.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center text-sm text-slate-500">
          Đang tải bảng xếp hạng lớp học…
        </div>
      ) : rankedRows.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-8 sm:p-10 text-center">
          <div className="w-12 h-12 mx-auto rounded-xl bg-slate-100 text-slate-400 grid place-items-center mb-3">
            <Trophy className="w-6 h-6" />
          </div>
          <h2 className="text-base font-bold text-slate-900">
            Chưa có thành viên nào trên bảng xếp hạng
          </h2>
          <p className="mt-1 text-sm text-slate-500 max-w-md mx-auto">
            Khi các bạn trong lớp hoàn thành bài gõ từ, trắc nghiệm, nghe chính tả hoặc chơi mini-game, điểm số sẽ tự động cập nhật tại đây.
          </p>
        </div>
      ) : (
        <>
          {/* Top 3 Podium */}
          {topThree.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {topThree.map((row, idx) => {
                const podiumStyles =
                  idx === 0
                    ? 'border-amber-300 bg-gradient-to-b from-amber-50/80 to-white sm:order-2'
                    : idx === 1
                      ? 'border-slate-300 bg-gradient-to-b from-slate-50 to-white sm:order-1'
                      : 'border-orange-200 bg-gradient-to-b from-orange-50/70 to-white sm:order-3';

                return (
                  <div
                    key={row.entry.username}
                    className={`border rounded-2xl p-4 flex flex-col justify-between gap-3 ${podiumStyles} ${
                      row.isCurrentStudent ? 'ring-2 ring-[#1769AA]/40' : ''
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        {renderRankBadge(row.rank)}
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <p className="text-sm font-bold text-slate-900 truncate">
                              {row.entry.displayName || row.entry.username}
                            </p>
                            {row.isCurrentStudent && (
                              <span className="px-1.5 py-0.5 rounded bg-[#1769AA] text-white text-[10px] font-bold shrink-0">
                                Bạn
                              </span>
                            )}
                          </div>
                          <p className="text-xs font-mono text-slate-500 truncate">
                            @{row.entry.username}
                          </p>
                        </div>
                      </div>
                      <span className="text-[11px] font-semibold text-slate-500 shrink-0">
                        Hạng {row.rank}
                      </span>
                    </div>

                    <div className="flex items-end justify-between gap-2 pt-2 border-t border-slate-200/70">
                      <div>
                        <p className="text-[11px] font-medium text-slate-500">{metricLabel}</p>
                        <p className="text-xl font-bold text-slate-900 tabular-nums">
                          {getPrimaryScoreText(row)}
                        </p>
                      </div>
                      <div className="text-right text-[11px] text-slate-500 tabular-nums">
                        <p>{formatNumber(row.completedCount)} bài xong</p>
                        <p>{formatNumber(row.masteredCount)} từ thuộc</p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Full Ranking List */}
          <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
            <div className="px-4 sm:px-5 py-3 border-b border-slate-100 flex items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-slate-800">
                Danh sách xếp hạng ({rankedRows.length} học sinh)
              </h2>
              <span className="text-xs text-slate-500">
                Nhấn vào tên học sinh để xem chi tiết chế độ
              </span>
            </div>

            <div className="divide-y divide-slate-100">
              {rankedRows.map((row) => {
                const isExpanded = expandedUsername === row.entry.username;
                const detailRecords = Object.values(row.entry.records)
                  .filter((r) => (scope === 'deck' ? r.deckId === activeDeck.id : true))
                  .sort((a, b) => (b.updatedAtIso || '').localeCompare(a.updatedAtIso || ''))
                  .slice(0, 7);

                return (
                  <div
                    key={row.entry.username}
                    className={`transition-colors ${
                      row.isCurrentStudent
                        ? 'bg-[#EFF6FF]/75'
                        : 'hover:bg-slate-50/80'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedUsername((prev) =>
                          prev === row.entry.username ? null : row.entry.username
                        )
                      }
                      className="w-full px-4 sm:px-5 py-3 text-left flex flex-wrap sm:flex-nowrap items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3 min-w-0 flex-1">
                        {renderRankBadge(row.rank)}
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="text-sm font-bold text-slate-900 truncate">
                              {row.entry.displayName || row.entry.username}
                            </span>
                            {row.isCurrentStudent && (
                              <span className="px-1.5 py-0.5 rounded bg-[#1769AA] text-white text-[10px] font-bold">
                                Bạn
                              </span>
                            )}
                            {!row.entry.active && (
                              <span className="px-1.5 py-0.5 rounded bg-slate-200 text-slate-600 text-[10px] font-semibold">
                                Tạm khóa
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-slate-500 truncate mt-0.5">
                            <span className="font-mono">@{row.entry.username}</span>
                            {scope === 'class' && row.entry.lastDeckTitle && (
                              <span>
                                {' '}
                                · Gần nhất: {row.entry.lastDeckTitle}
                                {row.entry.lastMode ? ` (${MODE_LABELS[row.entry.lastMode]})` : ''}
                              </span>
                            )}
                            {scope === 'deck' && (
                              <span>
                                {' '}
                                · {row.modesCount}/
                                {activeDeck.deckType === 'dictation' ? 5 : 7} chế độ đã thử
                              </span>
                            )}
                          </p>
                        </div>
                      </div>

                      <div className="grid grid-cols-4 gap-3 sm:gap-5 text-right shrink-0 w-full sm:w-auto pt-1 sm:pt-0 border-t sm:border-t-0 border-slate-100 tabular-nums">
                        <div>
                          <p className="text-[10px] uppercase tracking-wide text-slate-400 font-semibold">
                            Học tập
                          </p>
                          <p
                            className={`text-sm font-bold ${
                              metric === 'study' ? 'text-[#1769AA]' : 'text-slate-700'
                            }`}
                          >
                            {formatNumber(row.studyScore)}
                          </p>
                        </div>
                        <div>
                          <p className="text-[10px] uppercase tracking-wide text-slate-400 font-semibold">
                            Game
                          </p>
                          <p
                            className={`text-sm font-bold ${
                              metric === 'game' ? 'text-[#1769AA]' : 'text-orange-600'
                            }`}
                          >
                            {formatNumber(row.gameScore)}
                          </p>
                        </div>
                        <div>
                          <p className="text-[10px] uppercase tracking-wide text-slate-400 font-semibold">
                            Xong
                          </p>
                          <p
                            className={`text-sm font-bold ${
                              metric === 'completed' ? 'text-[#1769AA]' : 'text-emerald-600'
                            }`}
                          >
                            {formatNumber(row.completedCount)}
                          </p>
                        </div>
                        <div>
                          <p className="text-[10px] uppercase tracking-wide text-slate-400 font-semibold">
                            Chính xác
                          </p>
                          <p className="text-sm font-bold text-slate-700">
                            {row.correctCount + row.wrongCount > 0 ? `${row.accuracy}%` : '—'}
                          </p>
                        </div>
                      </div>
                    </button>

                    {isExpanded && (
                      <div className="px-4 sm:px-5 pb-3.5 pt-1 pl-14 sm:pl-16">
                        {detailRecords.length === 0 ? (
                          <p className="text-xs text-slate-500">
                            Chưa có lượt luyện tập nào {scope === 'deck' ? 'ở bộ từ này' : ''}.
                          </p>
                        ) : (
                          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                            {detailRecords.map((rec) => (
                              <div
                                key={`${rec.deckId}__${rec.mode}`}
                                className="rounded-xl border border-slate-200 bg-white px-3 py-2 flex items-center justify-between gap-2 text-xs"
                              >
                                <div className="min-w-0">
                                  <p className="font-semibold text-slate-800 truncate">
                                    {MODE_LABELS[rec.mode]}
                                  </p>
                                  <p className="text-[11px] text-slate-500 truncate">
                                    {rec.deckTitle}
                                  </p>
                                </div>
                                <div className="text-right shrink-0 tabular-nums">
                                  <p className="font-bold text-[#1769AA]">
                                    {formatNumber(rec.bestScore)} đ
                                  </p>
                                  <p className="text-[10px] text-slate-500">
                                    {rec.completed ? 'Đã xong' : `${rec.correctCount}/${rec.totalItems}`}
                                  </p>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </>
      )}
    </section>
  );
}
