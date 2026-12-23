import { useEffect, useState } from 'react';
import { AlertCircle, BookOpen, Check, Film, GraduationCap, RotateCcw, Shuffle, Star, Volume2 } from 'lucide-react';
import {
  SEASON_1_EPISODES,
  SEASON_2_EPISODES,
  SITCOM_ENABLED,
  getSeasonForDeckId,
} from '../data/sitcomEpisodes';
import { VocabDeck, VocabItem } from '../data/flyersDecks';
import type { MistakeEntry } from '../utils/reviewMistakesStorage';
import { Direction } from './TypingQuiz';

interface ControlSidebarProps {
  activeDeck: VocabDeck;
  items: VocabItem[];
  currentIndex: number;
  direction: Direction;
  shuffled: boolean;
  autoSpeak: boolean;
  score: number;
  streak: number;
  bestScore: number;
  answeredIds: Record<string, 'correct' | 'wrong'>;
  masteryMap: Record<string, boolean>;
  starredIds?: string[];
  clozeProgressMap?: Record<string, { solved: number; total: number }>;
  reviewEntries?: MistakeEntry[];
  onPracticeReview?: () => void;
  onOpenReviewList?: () => void;
  onDirectionChange: (dir: Direction) => void;
  onToggleShuffle: () => void;
  onToggleAutoSpeak: () => void;
  onRestart: () => void;
  onJumpToIndex: (idx: number) => void;
  onSelectDeck?: (deckId: string) => void;
  onWatchEpisode?: (deckId: string) => void;
  onOpenGrammar?: (deckId: string) => void;
}

export function ControlSidebar({
  activeDeck,
  items,
  currentIndex,
  direction,
  shuffled,
  autoSpeak,
  score,
  streak,
  bestScore,
  answeredIds,
  masteryMap,
  starredIds = [],
  clozeProgressMap = {},
  reviewEntries = [],
  onPracticeReview,
  onOpenReviewList,
  onDirectionChange,
  onToggleShuffle,
  onToggleAutoSpeak,
  onRestart,
  onJumpToIndex,
  onSelectDeck,
  onWatchEpisode,
  onOpenGrammar,
}: ControlSidebarProps) {
  const isDictation = activeDeck.deckType === 'dictation';
  const [sidebarSeason, setSidebarSeason] = useState<1 | 2>(() =>
    getSeasonForDeckId(activeDeck.id)
  );
  useEffect(() => {
    setSidebarSeason(getSeasonForDeckId(activeDeck.id));
  }, [activeDeck.id]);
  const sidebarEpisodes = sidebarSeason === 1 ? SEASON_1_EPISODES : SEASON_2_EPISODES;
  const masteredInDeck = items.filter((item) => masteryMap[item.id]).length;
  const answeredInSession = items.filter((item) => answeredIds[item.id] !== undefined).length;
  const starredSet = new Set(starredIds);
  const starredInDeck = items.filter((item) => starredSet.has(item.id)).length;
  const clozeDoneInDeck = items.filter((item) => {
    const info = clozeProgressMap[item.id];
    return info && info.total > 0 && info.solved >= info.total;
  }).length;

  return (
    <aside className="space-y-4 sm:space-y-5">
      <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-bold text-slate-900">Thành tích lượt này</h2>
          <span className="text-xs text-slate-500 tabular-nums">
            Kỷ lục: {bestScore}/{items.length}
          </span>
        </div>

        <div className="mt-4 grid grid-cols-3 gap-3 border-t border-slate-100 pt-4">
          <div>
            <p className="text-xs text-slate-500">Điểm số</p>
            <p className="mt-0.5 text-xl font-bold text-[#1769AA] tabular-nums">{score}</p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Chuỗi đúng</p>
            <p className="mt-0.5 text-xl font-bold text-slate-900 tabular-nums">{streak}</p>
          </div>
          <div>
            <p className="text-xs text-slate-500">{isDictation ? 'Đã qua' : 'Đã thuộc'}</p>
            <p className="mt-0.5 text-xl font-bold text-emerald-700 tabular-nums">
              {isDictation ? answeredInSession : masteredInDeck}/{items.length}
            </p>
          </div>
        </div>
      </div>

      {reviewEntries.length > 0 && (
        <div className="bg-rose-50/75 border border-rose-200 rounded-xl p-4 sm:p-5 space-y-3">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
              <h2 className="text-sm font-bold text-rose-950 truncate">
                {isDictation ? 'Câu cần ôn lại' : 'Từ vựng cần ôn lại'}
              </h2>
            </div>
            <span className="px-2 py-0.5 rounded-md bg-rose-100 text-rose-800 text-[11px] font-bold tabular-nums shrink-0">
              {reviewEntries.length}
            </span>
          </div>

          <ul className="space-y-1.5">
            {reviewEntries.slice(0, 3).map((entry) => (
              <li
                key={entry.itemId}
                className="flex items-center justify-between gap-2 text-xs text-rose-950/90"
              >
                <span className="truncate font-medium">{entry.en}</span>
                <span className="px-1.5 py-0.5 rounded bg-white/85 border border-rose-200/80 text-[10px] font-mono font-bold text-rose-700 tabular-nums shrink-0">
                  ×{entry.wrongCount}
                </span>
              </li>
            ))}
          </ul>

          <div className="flex items-center gap-2 pt-0.5">
            {onPracticeReview && (
              <button
                type="button"
                onClick={onPracticeReview}
                className="flex-1 px-3 py-2 text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 rounded-lg transition-colors whitespace-nowrap"
              >
                Luyện ngay ({reviewEntries.length})
              </button>
            )}
            {onOpenReviewList && (
              <button
                type="button"
                onClick={onOpenReviewList}
                className="px-3 py-2 text-xs font-semibold text-rose-800 bg-white hover:bg-rose-100/70 border border-rose-200 rounded-lg transition-colors whitespace-nowrap"
              >
                Xem hết
              </button>
            )}
          </div>
        </div>
      )}

      <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 space-y-4 sm:space-y-5">
        <div>
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-medium text-slate-500">
              {isDictation ? 'Bài nghe Dictation' : 'Bộ từ vựng đang học'}
            </p>
            {isDictation && (
              <span className="px-2 py-0.5 rounded-md bg-rose-50 text-rose-700 text-[11px] font-semibold">
                {activeDeck.audioDurationSec ? 'Audio thật' : activeDeck.accent === 'en-US' ? 'Giọng Mỹ' : 'Giọng Anh'}
              </span>
            )}
          </div>
          <h2 className="mt-1 text-sm font-bold text-slate-900">{activeDeck.title}</h2>
          {activeDeck.subtitle && (
            <p className="mt-1.5 text-xs text-slate-500 leading-relaxed">
              {activeDeck.subtitle}
            </p>
          )}
        </div>

        {!isDictation && (
          <div className="border-t border-slate-100 pt-4">
            <p className="text-sm font-bold text-slate-900">Chiều luyện tập</p>
            <div className="mt-2 grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-lg">
              <button
                type="button"
                onClick={() => onDirectionChange('vi-to-en')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  direction === 'vi-to-en'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Việt → Anh
              </button>
              <button
                type="button"
                onClick={() => onDirectionChange('en-to-vi')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  direction === 'en-to-vi'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Anh → Việt
              </button>
            </div>
          </div>
        )}

        <div className="border-t border-slate-100 pt-4 space-y-2.5">
          {!isDictation && (
            <button
              type="button"
              onClick={onToggleShuffle}
              className={`w-full flex items-center justify-between px-3.5 py-2.5 text-xs font-medium rounded-lg border transition-colors ${
                shuffled
                  ? 'bg-[#1769AA]/10 border-[#1769AA]/30 text-[#1769AA]'
                  : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              <span className="inline-flex items-center gap-2">
                <Shuffle className="w-4 h-4" />
                Xáo trộn thứ tự từ
              </span>
              <span>{shuffled ? 'Đang bật' : 'Đang tắt'}</span>
            </button>
          )}

          <button
            type="button"
            onClick={onToggleAutoSpeak}
            className={`w-full flex items-center justify-between px-3.5 py-2.5 text-xs font-medium rounded-lg border transition-colors ${
              autoSpeak
                ? 'bg-[#1769AA]/10 border-[#1769AA]/30 text-[#1769AA]'
                : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
          >
            <span className="inline-flex items-center gap-2">
              <Volume2 className="w-4 h-4" />
              {isDictation ? 'Tự động phát khi sang câu' : 'Tự động đọc phát âm'}
            </span>
            <span>{autoSpeak ? 'Đang bật' : 'Đang tắt'}</span>
          </button>

          <button
            type="button"
            onClick={onRestart}
            className="w-full flex items-center justify-center gap-2 px-3.5 py-2.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
          >
            <RotateCcw className="w-4 h-4" />
            Làm lại lượt này
          </button>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-bold text-slate-900">
            {isDictation ? 'Thứ tự câu trong bài' : 'Danh sách câu'}
          </h2>
          <div className="flex items-center gap-1.5 shrink-0">
            {clozeDoneInDeck > 0 && (
              <span
                title={`${clozeDoneInDeck}/${items.length} câu đã điền hết đục lỗ`}
                className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md bg-emerald-50 border border-emerald-300 text-emerald-800 text-[11px] font-bold tabular-nums"
              >
                <Check className="w-3 h-3 text-emerald-600 shrink-0" />
                {clozeDoneInDeck}
              </span>
            )}
            {starredInDeck > 0 && (
              <span
                title={`${starredInDeck} câu đã lưu`}
                className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-amber-50 border border-amber-300 text-amber-800 text-[11px] font-bold tabular-nums"
              >
                <Star className="w-3 h-3 fill-amber-400 text-amber-500 shrink-0" />
                {starredInDeck}
              </span>
            )}
            <span className="text-xs text-slate-500 tabular-nums">
              {Math.min(currentIndex + 1, items.length)}/{items.length}
            </span>
          </div>
        </div>

        <div className="mt-3 grid grid-cols-6 sm:grid-cols-8 lg:grid-cols-6 gap-1.5">
          {items.map((item, idx) => {
            const isCurrent = idx === currentIndex;
            const status = answeredIds[item.id];
            const isStarred = starredSet.has(item.id);
            const clozeInfo = clozeProgressMap[item.id];
            const isClozeDone = Boolean(
              clozeInfo && clozeInfo.total > 0 && clozeInfo.solved >= clozeInfo.total
            );
            const isClozePartial = Boolean(
              clozeInfo && clozeInfo.solved > 0 && clozeInfo.solved < clozeInfo.total
            );
            const partialPct =
              isClozePartial && clozeInfo
                ? Math.round((clozeInfo.solved / clozeInfo.total) * 100)
                : 0;

            let btnClass =
              'bg-slate-50 text-slate-600 border-slate-200 hover:border-slate-300';

            if (status === 'correct') {
              btnClass = 'bg-emerald-50 text-emerald-800 border-emerald-200';
            } else if (status === 'wrong') {
              btnClass = 'bg-rose-50 text-rose-800 border-rose-200';
            } else if (isClozeDone) {
              btnClass = 'bg-emerald-50 text-emerald-800 border-emerald-300 hover:bg-emerald-100';
            } else if (isClozePartial) {
              btnClass = 'bg-sky-50 text-sky-900 border-sky-300 hover:bg-sky-100';
            } else if (isStarred) {
              btnClass =
                'bg-amber-50 text-amber-900 border-amber-400 hover:bg-amber-100';
            }

            if (isCurrent) {
              btnClass = isStarred
                ? 'bg-[#1769AA] text-white border-[#1769AA] ring-2 ring-amber-400/90'
                : isClozeDone
                ? 'bg-[#1769AA] text-white border-[#1769AA] ring-2 ring-emerald-400/80'
                : 'bg-[#1769AA] text-white border-[#1769AA]';
            }

            const baseTitle = isDictation
              ? `Câu ${idx + 1}${item.speaker ? ` (${item.speaker})` : ''}`
              : `${idx + 1}. ${item.vi} — ${item.en}`;
            const titleParts = [baseTitle];
            if (clozeInfo) {
              titleParts.push(`Đục lỗ ${clozeInfo.solved}/${clozeInfo.total}`);
            }
            if (isStarred) {
              titleParts.push('Đã lưu');
            }

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onJumpToIndex(idx)}
                title={titleParts.join(' · ')}
                aria-label={titleParts.join(', ')}
                className={`relative h-9 sm:h-8 text-xs font-mono font-medium border rounded-md transition-colors tabular-nums overflow-visible ${btnClass}`}
              >
                {idx + 1}
                {isStarred && (
                  <Star
                    aria-hidden="true"
                    className="pointer-events-none absolute -top-1 -right-1 w-3 h-3 fill-amber-400 text-amber-600 drop-shadow-[0_1px_0_rgba(255,255,255,0.9)]"
                  />
                )}
                {isClozeDone && !isCurrent && (
                  <Check
                    aria-hidden="true"
                    className="pointer-events-none absolute bottom-0.5 right-0.5 w-2.5 h-2.5 text-emerald-600 stroke-[3]"
                  />
                )}
                {isClozePartial && (
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute bottom-0.5 left-1 right-1 h-0.5 rounded-full bg-sky-200/80 overflow-hidden"
                  >
                    <span
                      style={{ width: `${partialPct}%` }}
                      className={`block h-full rounded-full ${isCurrent ? 'bg-sky-200' : 'bg-[#1769AA]'}`}
                    />
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {SITCOM_ENABLED && onSelectDeck && (
        <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <Film className="w-4 h-4 text-[#1769AA] shrink-0" aria-hidden="true" />
              <h2 className="text-sm font-bold text-slate-900 truncate">
                {sidebarSeason === 1 ? 'Mùa 1 · Starters–Movers' : 'Mùa 2 · Flyers–Key'}
              </h2>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-lg">
            <button
              type="button"
              onClick={() => setSidebarSeason(1)}
              className={`px-2 py-1 text-[11px] font-bold rounded-md transition-colors whitespace-nowrap ${
                sidebarSeason === 1
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              Mùa 1 (1–6)
            </button>
            <button
              type="button"
              onClick={() => setSidebarSeason(2)}
              className={`px-2 py-1 text-[11px] font-bold rounded-md transition-colors whitespace-nowrap ${
                sidebarSeason === 2
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              Mùa 2 (7–12)
            </button>
          </div>

          <ul className="space-y-1.5">
            {sidebarEpisodes.map((ep) => {
              const isEpActive = activeDeck.id === ep.episodeDeckId;
              const isVocabActive = activeDeck.id === ep.vocabDeckId;
              return (
                <li
                  key={ep.ep}
                  className={`flex items-center gap-1.5 rounded-lg border px-2 py-1.5 transition-colors ${
                    isEpActive || isVocabActive
                      ? 'bg-sky-50/80 border-[#1769AA]/40'
                      : 'bg-slate-50/60 border-slate-200/80 hover:border-slate-300'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      if (onWatchEpisode) onWatchEpisode(ep.episodeDeckId);
                      else onSelectDeck(ep.episodeDeckId);
                    }}
                    title={`Xem ngay Tập ${ep.ep}: ${ep.title}`}
                    className={`flex-1 min-w-0 text-left text-xs font-bold truncate transition-colors ${
                      isEpActive ? 'text-[#1769AA]' : 'text-slate-800 hover:text-[#1769AA]'
                    }`}
                  >
                    Tập {ep.ep}: {ep.title}
                  </button>
                  {onOpenGrammar && (
                    <button
                      type="button"
                      onClick={() => onOpenGrammar(ep.episodeDeckId)}
                      title={`Ngữ pháp Tập ${ep.ep}`}
                      aria-label={`Ngữ pháp Tập ${ep.ep}`}
                      className="inline-flex items-center justify-center p-1 rounded-md border border-teal-200 bg-teal-50 text-teal-700 hover:bg-teal-100 shrink-0 transition-colors"
                    >
                      <GraduationCap className="w-3 h-3" aria-hidden="true" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onSelectDeck(ep.vocabDeckId)}
                    title={`Từ vựng Tập ${ep.ep} (${ep.vocabCount} mục)`}
                    className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md border text-[10px] font-bold shrink-0 whitespace-nowrap transition-colors ${
                      isVocabActive
                        ? 'bg-amber-500 text-white border-amber-500'
                        : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100 hover:text-slate-900'
                    }`}
                  >
                    <BookOpen className="w-3 h-3" aria-hidden="true" />
                    Từ vựng
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </aside>
  );
}

