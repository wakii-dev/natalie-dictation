import { useEffect, useMemo, useRef, useState } from 'react';
import { AlertCircle, Check, Eye, EyeOff, Pause, Play, Search, Sparkles, Trophy, Volume2, X } from 'lucide-react';
import type { AccentCode, DeckType, VocabItem } from '../data/flyersDecks';
import { playItemSegment, playItemSegmentPromise, stopDictationAudio } from '../utils/audioPlayer';
import { formatSecLabel } from '../utils/passageParser';
import {
  MISTAKE_SOURCE_LABELS,
  type MistakeEntry,
} from '../utils/reviewMistakesStorage';
import { speakEnglish, formatPos } from '../utils/speech';
import { playCelebrationFanfareFx } from '../utils/soundFx';
import { ExampleSentence } from './ExampleSentence';
import { FireworksOverlay } from './FireworksOverlay';

interface WordBankViewProps {
  deckTitle: string;
  deckType?: DeckType;
  accent?: AccentCode;
  audioUrl?: string | null;
  items: VocabItem[];
  masteryMap: Record<string, boolean>;
  reviewEntries?: MistakeEntry[];
  initialFilter?: FilterState;
  onDismissMistake?: (itemId: string) => void;
  onPracticeReview?: () => void;
  onToggleMastery: (itemId: string) => void;
  onPracticeWord: (index: number) => void;
  onWordAction?: () => void;
}

type FilterState = 'all' | 'mastered' | 'learning' | 'review';

export function WordBankView({
  deckTitle,
  deckType = 'vocab',
  accent = 'en-GB',
  audioUrl,
  items,
  masteryMap,
  reviewEntries = [],
  initialFilter = 'all',
  onDismissMistake,
  onPracticeReview,
  onToggleMastery,
  onPracticeWord,
  onWordAction,
}: WordBankViewProps) {
  const isDictation = deckType === 'dictation';
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<FilterState>(initialFilter);
  const [showViTranscript, setShowViTranscript] = useState(true);
  const [playingAll, setPlayingAll] = useState(false);
  const [activeReadingIdx, setActiveReadingIdx] = useState<number | null>(null);
  const playAllAbortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    setFilter(initialFilter);
  }, [initialFilter]);

  const reviewById = useMemo(() => {
    const map: Record<string, MistakeEntry> = {};
    for (const e of reviewEntries) {
      map[e.itemId] = e;
    }
    return map;
  }, [reviewEntries]);

  useEffect(() => {
    return () => {
      playAllAbortRef.current?.abort();
      stopDictationAudio();
    };
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items
      .map((item, originalIndex) => ({ item, originalIndex }))
      .filter(({ item }) => {
        if (filter === 'review') {
          if (!reviewById[item.id]) return false;
        } else if (!isDictation) {
          const isMastered = Boolean(masteryMap[item.id]);
          if (filter === 'mastered' && !isMastered) return false;
          if (filter === 'learning' && isMastered) return false;
        }
        if (!q) return true;
        return (
          item.vi.toLowerCase().includes(q) ||
          item.en.toLowerCase().includes(q) ||
          (item.speaker ?? '').toLowerCase().includes(q) ||
          (item.pos ?? '').toLowerCase().includes(q)
        );
      });
  }, [items, masteryMap, query, filter, isDictation, reviewById]);

  const masteredCount = items.filter((item) => masteryMap[item.id]).length;
  const [showCelebration, setShowCelebration] = useState(false);
  const [celebrationKey, setCelebrationKey] = useState(0);
  const prevDeckRef = useRef<VocabItem[]>(items);
  const prevMasteredRef = useRef<number>(masteredCount);

  useEffect(() => {
    if (isDictation) return;
    if (prevDeckRef.current !== items) {
      prevDeckRef.current = items;
      prevMasteredRef.current = masteredCount;
      setShowCelebration(false);
      return;
    }
    if (items.length > 0 && prevMasteredRef.current < items.length && masteredCount === items.length) {
      setShowCelebration(true);
      setCelebrationKey((k) => k + 1);
      playCelebrationFanfareFx();
    } else if (masteredCount < items.length) {
      setShowCelebration(false);
    }
    prevMasteredRef.current = masteredCount;
  }, [items, masteredCount, isDictation]);

  const handleTogglePlayAllTranscript = async () => {
    if (playingAll) {
      playAllAbortRef.current?.abort();
      stopDictationAudio();
      setPlayingAll(false);
      setActiveReadingIdx(null);
      return;
    }
    if (items.length === 0) return;

    onWordAction?.();
    const controller = new AbortController();
    playAllAbortRef.current = controller;
    setPlayingAll(true);

    for (let i = 0; i < items.length; i += 1) {
      if (controller.signal.aborted) break;
      setActiveReadingIdx(i);
      await playItemSegmentPromise({
        item: items[i],
        audioUrl,
        accent,
        rate: 0.94,
        signal: controller.signal,
      });
      if (controller.signal.aborted) break;
      await new Promise((r) => window.setTimeout(r, 300));
    }

    if (!controller.signal.aborted) {
      setPlayingAll(false);
      setActiveReadingIdx(null);
    }
  };

  if (isDictation) {
    return (
      <section className="bg-white border border-slate-200 rounded-xl p-4 sm:p-8 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="text-lg sm:text-xl font-bold text-slate-900">
              Transcript: {deckTitle}
            </h1>
            <p className="mt-1 text-xs sm:text-sm text-slate-500 tabular-nums">
              {items.length} câu · Đọc đuổi (Shadowing) &amp; tra nghĩa từng câu
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => void handleTogglePlayAllTranscript()}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                playingAll
                  ? 'bg-rose-600 text-white hover:bg-rose-700'
                  : 'bg-[#1769AA] text-white hover:bg-[#12558B]'
              }`}
            >
              {playingAll ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              {playingAll ? 'Dừng đọc cả bài' : 'Nghe cả bài'}
            </button>

            <button
              type="button"
              onClick={() => setShowViTranscript((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              {showViTranscript ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              {showViTranscript ? 'Ẩn nghĩa Việt' : 'Hiện nghĩa Việt'}
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
            <button
              type="button"
              onClick={() => setFilter('all')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                filter !== 'review' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Tất cả ({items.length})
            </button>
            <button
              type="button"
              onClick={() => setFilter('review')}
              className={`inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                filter === 'review'
                  ? 'bg-rose-600 text-white shadow-xs'
                  : reviewEntries.length > 0
                  ? 'text-rose-700 hover:bg-rose-50'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <AlertCircle className="w-3.5 h-3.5" />
              Cần ôn lại ({reviewEntries.length})
            </button>
          </div>
          {filter === 'review' && reviewEntries.length > 0 && onPracticeReview && (
            <button
              type="button"
              onClick={onPracticeReview}
              className="px-3.5 py-1.5 text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 rounded-lg transition-colors whitespace-nowrap"
            >
              Luyện tất cả câu sai ({reviewEntries.length})
            </button>
          )}
        </div>

        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Tìm câu trong transcript..."
            className="w-full pl-10 pr-4 py-2.5 text-sm text-slate-900 bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:border-[#1769AA] outline-none transition-colors"
          />
        </div>

        {filtered.length === 0 ? (
          <p className="py-10 text-center text-sm text-slate-500">
            {filter === 'review'
              ? 'Chưa có câu nào bị sai nhiều lần. Khi bạn trả lời sai từ 2 lần trở lên ở bài nghe, hệ thống sẽ tự động lưu vào đây để ôn lại.'
              : 'Không tìm thấy câu nào phù hợp.'}
          </p>
        ) : (
          <div className="space-y-2.5">
            {filtered.map(({ item, originalIndex }) => {
              const isReading = activeReadingIdx === originalIndex;
              const mistake = reviewById[item.id];
              const hasTime =
                typeof item.startSec === 'number' &&
                typeof item.endSec === 'number' &&
                item.endSec > item.startSec;

              return (
                <article
                  key={item.id}
                  className={`rounded-xl border p-3.5 sm:p-4 transition-colors ${
                    isReading
                      ? 'bg-sky-50/70 border-[#1769AA]/40'
                      : 'bg-white border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2 mb-1">
                        <span className="font-mono text-xs font-semibold text-slate-400 tabular-nums">
                          #{originalIndex + 1}
                        </span>
                        {item.speaker && (
                          <span className="px-2 py-0.5 rounded-md bg-sky-50 border border-sky-200 text-[11px] font-bold text-[#1769AA]">
                            {item.speaker}
                          </span>
                        )}
                        {hasTime && (
                          <span className="font-mono text-[11px] text-slate-400 tabular-nums">
                            {formatSecLabel(item.startSec)} – {formatSecLabel(item.endSec)}
                          </span>
                        )}
                        {mistake && (
                          <span className="px-2 py-0.5 rounded-md bg-rose-50 border border-rose-200 text-[11px] font-bold text-rose-700">
                            Sai {mistake.wrongCount} lần
                            {mistake.sources.length > 0
                              ? ` · ${mistake.sources.map((s) => MISTAKE_SOURCE_LABELS[s]).join(', ')}`
                              : ''}
                          </span>
                        )}
                      </div>
                      <p className="text-sm sm:text-base font-semibold text-slate-900 leading-relaxed">
                        {item.en}
                      </p>
                      {showViTranscript && item.vi && (
                        <p className="mt-1 text-xs sm:text-sm text-slate-600 leading-relaxed">
                          {item.vi}
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          playAllAbortRef.current?.abort();
                          setPlayingAll(false);
                          setActiveReadingIdx(originalIndex);
                          onWordAction?.();
                          playItemSegment({
                            item,
                            audioUrl,
                            accent,
                            rate: 0.94,
                            onEnd: () => setActiveReadingIdx((cur) => (cur === originalIndex ? null : cur)),
                          });
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap"
                      >
                        <Volume2 className="w-3.5 h-3.5 text-[#1769AA]" />
                        Nghe
                      </button>
                      {mistake && onDismissMistake && (
                        <button
                          type="button"
                          onClick={() => onDismissMistake(item.id)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded-lg transition-colors whitespace-nowrap"
                        >
                          <Check className="w-3.5 h-3.5" />
                          Đã nhớ
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onPracticeWord(originalIndex)}
                        className="px-3 py-1.5 text-xs font-semibold text-[#1769AA] bg-[#1769AA]/10 hover:bg-[#1769AA]/15 rounded-lg transition-colors whitespace-nowrap"
                      >
                        Chép câu này
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    );
  }

  return (
    <>
      <FireworksOverlay active={showCelebration} triggerKey={celebrationKey} />
      <section className="bg-white border border-slate-200 rounded-xl p-4 sm:p-8">
        {showCelebration && (
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-amber-900">
            <div className="flex items-center gap-2 text-xs sm:text-sm font-bold">
              <Trophy className="w-4 h-4 text-amber-500 shrink-0" />
              <span>Tuyệt vời! Bạn đã thuộc toàn bộ {items.length} từ trong bộ {deckTitle}!</span>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setCelebrationKey((k) => k + 1);
                  playCelebrationFanfareFx();
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-200/80 hover:bg-amber-200 text-xs font-semibold text-amber-950 transition-colors"
              >
                <Sparkles className="w-3.5 h-3.5" />
                Pháo hoa
              </button>
              <button
                type="button"
                onClick={() => setShowCelebration(false)}
                aria-label="Đóng thông báo chúc mừng"
                className="p-1 rounded-md text-amber-700 hover:bg-amber-200/60 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 sm:gap-4">
        <div>
          <h1 className="text-lg sm:text-xl font-bold text-slate-900">{deckTitle}</h1>
          <p className="mt-1 text-xs sm:text-sm text-slate-500 tabular-nums">
            Tổng {items.length} từ · Đã thuộc {masteredCount}/{items.length}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg w-full sm:w-auto self-start">
          <button
            type="button"
            onClick={() => {
              onWordAction?.();
              setFilter('all');
            }}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              filter === 'all'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Tất cả
          </button>
          <button
            type="button"
            onClick={() => {
              onWordAction?.();
              setFilter('review');
            }}
            className={`inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
              filter === 'review'
                ? 'bg-rose-600 text-white shadow-xs'
                : reviewEntries.length > 0
                ? 'text-rose-700 hover:bg-rose-50'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <AlertCircle className="w-3.5 h-3.5" />
            Cần ôn lại ({reviewEntries.length})
          </button>
          <button
            type="button"
            onClick={() => {
              onWordAction?.();
              setFilter('learning');
            }}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              filter === 'learning'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Chưa thuộc
          </button>
          <button
            type="button"
            onClick={() => {
              onWordAction?.();
              setFilter('mastered');
            }}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              filter === 'mastered'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Đã thuộc
          </button>
        </div>
      </div>

      {filter === 'review' && reviewEntries.length > 0 && onPracticeReview && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-rose-200 bg-rose-50/75 px-3.5 py-2.5">
          <p className="text-xs sm:text-sm font-medium text-rose-900">
            Có <strong>{reviewEntries.length}</strong> từ bạn trả lời sai nhiều lần trong bài nghe hoặc gõ chữ.
          </p>
          <button
            type="button"
            onClick={onPracticeReview}
            className="px-3.5 py-1.5 text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 rounded-lg transition-colors whitespace-nowrap"
          >
            Luyện tất cả ({reviewEntries.length})
          </button>
        </div>
      )}

      <div className="mt-5 relative">
        <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Tìm theo từ tiếng Anh hoặc nghĩa tiếng Việt..."
          className="w-full pl-10 pr-4 py-2.5 text-sm text-slate-900 bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:border-[#1769AA] outline-none transition-colors"
        />
      </div>

      {filtered.length === 0 ? (
        <div className="py-12 text-center text-sm text-slate-500">
          {filter === 'review'
            ? 'Chưa có từ nào bị sai nhiều lần. Khi bạn trả lời sai từ 2 lần trở lên ở bài nghe hoặc gõ chữ, ứng dụng sẽ tự động lưu vào đây để ôn lại.'
            : 'Không tìm thấy từ vựng nào phù hợp.'}
        </div>
      ) : (
        <>
          <div className="md:hidden mt-4 divide-y divide-slate-200 border border-slate-200 rounded-xl overflow-hidden">
            {filtered.map(({ item, originalIndex }) => {
              const isMastered = Boolean(masteryMap[item.id]);
              return (
                <div key={item.id} className="p-3.5 bg-white">
                  <div className="flex items-start justify-between gap-2.5">
                    <div className="flex items-start gap-3 min-w-0">
                      {item.image && (
                        <img
                          src={item.image}
                          alt={item.en}
                          className="w-14 h-14 object-contain rounded-lg border border-slate-200 bg-white p-1 shrink-0"
                        />
                      )}
                      <div className="min-w-0">
                        <div className="flex items-baseline gap-2 flex-wrap">
                          <span className="font-mono text-xs text-slate-400 tabular-nums">
                            #{originalIndex + 1}
                          </span>
                          <span className="font-bold text-base text-slate-900">{item.en}</span>
                        </div>
                        {(item.ipa || item.pos) && (
                          <div className="mt-0.5 text-xs text-slate-500 flex items-center gap-1.5 flex-wrap">
                            {item.ipa && <span className="font-mono">{item.ipa}</span>}
                            {item.ipa && item.pos && <span aria-hidden="true">·</span>}
                            {item.pos && <span>{formatPos(item.pos)}</span>}
                          </div>
                        )}
                      </div>
                    </div>

                    <span
                      className={`text-[11px] font-semibold px-2 py-0.5 rounded-md whitespace-nowrap shrink-0 ${
                        reviewById[item.id]
                          ? 'bg-rose-100 text-rose-800'
                          : isMastered
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {reviewById[item.id]
                        ? `Sai ${reviewById[item.id].wrongCount} lần`
                        : isMastered
                        ? 'Đã thuộc'
                        : 'Cần ôn'}
                    </span>
                  </div>

                  <p className="mt-1.5 text-sm font-medium text-slate-700">{item.vi}</p>
                  <ExampleSentence item={item} className="text-slate-600" />

                  <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          onWordAction?.();
                          speakEnglish(item.en);
                        }}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
                      >
                        <Volume2 className="w-3.5 h-3.5 text-[#1769AA]" />
                        Nghe
                      </button>
                      <button
                        type="button"
                        onClick={() => onToggleMastery(item.id)}
                        className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-lg transition-colors ${
                          isMastered
                            ? 'text-emerald-700 bg-emerald-50 hover:bg-emerald-100'
                            : 'text-slate-600 bg-slate-100 hover:bg-slate-200'
                        }`}
                      >
                        <Check className="w-3.5 h-3.5" />
                        {isMastered ? 'Đã thuộc' : 'Đánh dấu'}
                      </button>
                      {reviewById[item.id] && onDismissMistake && (
                        <button
                          type="button"
                          onClick={() => onDismissMistake(item.id)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-rose-700 bg-rose-50 hover:bg-rose-100 rounded-lg transition-colors"
                        >
                          Đã nhớ
                        </button>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => onPracticeWord(originalIndex)}
                      className="px-3 py-1.5 text-xs font-semibold text-[#1769AA] bg-[#1769AA]/10 hover:bg-[#1769AA]/15 rounded-lg transition-colors whitespace-nowrap shrink-0"
                    >
                      Luyện từ này
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="hidden md:block mt-5 overflow-x-auto border border-slate-200 rounded-lg">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-500">
                  <th className="py-3 px-4 w-12">#</th>
                  <th className="py-3 px-4">Tiếng Anh</th>
                  <th className="py-3 px-4">Nghĩa tiếng Việt</th>
                  <th className="py-3 px-4">Trạng thái</th>
                  <th className="py-3 px-4 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filtered.map(({ item, originalIndex }) => {
                  const isMastered = Boolean(masteryMap[item.id]);
                  return (
                    <tr key={item.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3.5 px-4 font-mono text-xs text-slate-400 tabular-nums">
                        {originalIndex + 1}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex items-start gap-3">
                          {item.image && (
                            <img
                              src={item.image}
                              alt={item.en}
                              className="w-14 h-14 object-contain rounded-lg border border-slate-200 bg-white p-1 shrink-0"
                            />
                          )}
                          <div className="min-w-0">
                            <div className="font-semibold text-slate-900">{item.en}</div>
                            {(item.ipa || item.pos) && (
                              <div className="mt-0.5 text-xs text-slate-500 flex items-center gap-1.5">
                                {item.ipa && <span className="font-mono">{item.ipa}</span>}
                                {item.ipa && item.pos && <span aria-hidden="true">·</span>}
                                {item.pos && <span>{formatPos(item.pos)}</span>}
                              </div>
                            )}
                            <ExampleSentence item={item} className="text-slate-600" />
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-slate-700 font-medium">{item.vi}</td>
                      <td className="py-3.5 px-4">
                        {reviewById[item.id] ? (
                          <div className="space-y-0.5">
                            <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700 whitespace-nowrap">
                              Sai {reviewById[item.id].wrongCount} lần
                            </span>
                            {reviewById[item.id].sources.length > 0 && (
                              <p className="text-[11px] text-rose-600/90 whitespace-nowrap">
                                {reviewById[item.id].sources
                                  .map((s) => MISTAKE_SOURCE_LABELS[s])
                                  .join(', ')}
                              </p>
                            )}
                          </div>
                        ) : (
                          <span
                            className={`text-xs font-medium whitespace-nowrap ${
                              isMastered ? 'text-emerald-700' : 'text-slate-500'
                            }`}
                          >
                            {isMastered ? 'Đã thuộc' : 'Cần ôn'}
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              onWordAction?.();
                              speakEnglish(item.en);
                            }}
                            title="Nghe phát âm"
                            aria-label={`Nghe phát âm ${item.en}`}
                            className="p-2 text-slate-600 hover:text-[#1769AA] hover:bg-slate-100 rounded-md transition-colors"
                          >
                            <Volume2 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onToggleMastery(item.id)}
                            title={isMastered ? 'Đánh dấu cần ôn' : 'Đánh dấu đã thuộc'}
                            aria-label={isMastered ? 'Đánh dấu cần ôn' : 'Đánh dấu đã thuộc'}
                            className={`p-2 rounded-md transition-colors ${
                              isMastered
                                ? 'text-emerald-700 bg-emerald-50 hover:bg-emerald-100'
                                : 'text-slate-400 hover:text-emerald-700 hover:bg-slate-100'
                            }`}
                          >
                            <Check className="w-4 h-4" />
                          </button>
                          {reviewById[item.id] && onDismissMistake && (
                            <button
                              type="button"
                              onClick={() => onDismissMistake(item.id)}
                              className="px-2 py-1.5 text-xs font-medium text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded-md transition-colors whitespace-nowrap shrink-0"
                            >
                              Đã nhớ
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => onPracticeWord(originalIndex)}
                            className="px-2.5 py-1.5 text-xs font-medium text-[#1769AA] hover:bg-[#1769AA]/10 rounded-md transition-colors whitespace-nowrap shrink-0"
                          >
                            Luyện từ này
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}
    </section>
    </>
  );
}
