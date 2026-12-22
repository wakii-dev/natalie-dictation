import { useEffect, useState } from 'react';
import { BookOpen, Film, GraduationCap, Play, PlayCircle, X } from 'lucide-react';
import { SCENE_CATALOG } from '../data/sceneDirector';
import {
  SEASON_1_EPISODES,
  SEASON_2_EPISODES,
  getSeasonForDeckId,
} from '../data/sitcomEpisodes';

interface EpisodeListModalProps {
  open: boolean;
  activeDeckId: string;
  onClose: () => void;
  onSelectDeck: (deckId: string) => void;
  onWatchEpisode?: (deckId: string) => void;
  onOpenGrammar?: (deckId: string) => void;
}

export function EpisodeListModal({
  open,
  activeDeckId,
  onClose,
  onSelectDeck,
  onWatchEpisode,
  onOpenGrammar,
}: EpisodeListModalProps) {
  const [activeSeason, setActiveSeason] = useState<1 | 2>(() =>
    getSeasonForDeckId(activeDeckId)
  );

  useEffect(() => {
    if (open) {
      setActiveSeason(getSeasonForDeckId(activeDeckId));
    }
  }, [open, activeDeckId]);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [open]);

  if (!open) return null;

  const episodes = activeSeason === 1 ? SEASON_1_EPISODES : SEASON_2_EPISODES;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Danh sách các tập phim Cambridge"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#081524]/70 backdrop-blur-xs p-3 sm:p-5 overflow-y-auto"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl max-h-[88vh] bg-[#FFF9EC] border-[3px] border-[#1A3A5C] rounded-3xl shadow-[8px_8px_0_#1A3A5C] overflow-hidden flex flex-col"
      >
        <div className="px-4 sm:px-5 py-3.5 border-b-[2.5px] border-[#1A3A5C] bg-white flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-9 h-9 rounded-xl bg-[#FFC93C] text-[#1A3A5C] border-2 border-[#1A3A5C] shadow-[2px_2px_0_#1A3A5C] inline-flex items-center justify-center shrink-0 -rotate-[2deg]">
              <Film className="w-4.5 h-4.5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h2 className="text-base font-extrabold text-[#1A3A5C] truncate">
                {activeSeason === 1
                  ? 'Mùa 1 · Starters → Movers'
                  : 'Mùa 2 · Flyers → Key'}
              </h2>
              <p className="text-xs font-semibold text-[#5C7A99] truncate">
                Nhấn vào tập để xem phim ngay, học 1 chủ điểm ngữ pháp hoặc ôn từ vựng
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-extrabold text-[#1A3A5C] bg-white hover:bg-[#FFE3EE] hover:text-[#C22568] border-2 border-[#1A3A5C] shadow-[2px_2px_0_#1A3A5C] transition-colors shrink-0"
          >
            <X className="w-4 h-4" />
            Đóng
          </button>
        </div>

        <div className="px-4 sm:px-5 pt-3 flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setActiveSeason(1)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-extrabold border-2 border-[#1A3A5C] transition-all whitespace-nowrap ${
              activeSeason === 1
                ? 'bg-[#FFC93C] text-[#1A3A5C] shadow-[2px_2px_0_#1A3A5C]'
                : 'bg-white text-[#5C7A99] hover:text-[#1A3A5C]'
            }`}
          >
            Mùa 1 · Tập 1–6
          </button>
          <button
            type="button"
            onClick={() => setActiveSeason(2)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-extrabold border-2 border-[#1A3A5C] transition-all whitespace-nowrap ${
              activeSeason === 2
                ? 'bg-[#2EC4B6] text-[#081524] shadow-[2px_2px_0_#1A3A5C]'
                : 'bg-white text-[#5C7A99] hover:text-[#1A3A5C]'
            }`}
          >
            Mùa 2 · Tập 7–12
          </button>
        </div>

        <div className="overflow-y-auto p-3.5 sm:p-5 space-y-3">
          {episodes.map((item) => {
            const isEpisodeActive = activeDeckId === item.episodeDeckId;
            const isVocabActive = activeDeckId === item.vocabDeckId;
            const isAnyActive = isEpisodeActive || isVocabActive;
            const backdrop = SCENE_CATALOG[item.sceneId].backdropSrc;

            return (
              <div
                key={item.ep}
                className={`rounded-2xl border-[2.5px] border-[#1A3A5C] p-3 flex flex-col sm:flex-row sm:items-center gap-3 transition-all ${
                  isAnyActive
                    ? 'bg-[#E4F5FF] shadow-[4px_4px_0_#1769AA]'
                    : 'bg-white shadow-[3px_3px_0_#1A3A5C] hover:-translate-y-0.5'
                }`}
              >
                <div className="flex items-center gap-3 flex-1 min-w-0">
                  <button
                    type="button"
                    onClick={() => {
                      if (onWatchEpisode) onWatchEpisode(item.episodeDeckId);
                      else onSelectDeck(item.episodeDeckId);
                      onClose();
                    }}
                    aria-label={`Xem ngay Tập ${item.ep}: ${item.title}`}
                    className="group relative w-20 h-14 rounded-xl overflow-hidden border-2 border-[#1A3A5C] shrink-0 bg-[#1A3A5C] cursor-pointer"
                  >
                    <img
                      src={backdrop}
                      alt={item.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                    />
                    <span
                      aria-hidden="true"
                      className="absolute inset-0 flex items-center justify-center bg-[#0F223A]/20 group-hover:bg-[#0F223A]/35 transition-colors"
                    >
                      <span className="w-7 h-7 rounded-full bg-[#FFC93C] text-[#1A3A5C] border-2 border-[#1A3A5C] inline-flex items-center justify-center">
                        <Play className="w-3.5 h-3.5 fill-[#1A3A5C] translate-x-[0.5px]" />
                      </span>
                    </span>
                    <span
                      className={`absolute bottom-0.5 left-0.5 px-1.5 py-0 rounded-full border border-[#1A3A5C] text-[8px] font-extrabold ${item.stickerClass}`}
                    >
                      Tập {item.ep}
                    </span>
                  </button>

                  <div className="min-w-0">
                    <button
                      type="button"
                      onClick={() => {
                        if (onWatchEpisode) onWatchEpisode(item.episodeDeckId);
                        else onSelectDeck(item.episodeDeckId);
                        onClose();
                      }}
                      className="text-left text-sm font-extrabold text-[#1A3A5C] hover:text-[#1769AA] truncate block max-w-full transition-colors"
                    >
                      {item.title}
                    </button>
                    <p className="mt-0.5 text-[11px] font-bold text-[#0B7A6F] truncate">
                      {item.cambridgeStage} · {item.grammarTopic}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      if (onWatchEpisode) onWatchEpisode(item.episodeDeckId);
                      else onSelectDeck(item.episodeDeckId);
                      onClose();
                    }}
                    className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full border-2 border-[#1A3A5C] text-xs font-extrabold shadow-[2px_2px_0_#1A3A5C] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none transition-all whitespace-nowrap ${
                      isEpisodeActive
                        ? 'bg-[#2EC4B6] text-[#081524]'
                        : 'bg-[#1769AA] hover:bg-[#12558B] text-white'
                    }`}
                  >
                    <PlayCircle className="w-3.5 h-3.5" aria-hidden="true" />
                    {isEpisodeActive ? 'Đang mở' : 'Xem phim'}
                  </button>
                  {onOpenGrammar && (
                    <button
                      type="button"
                      onClick={() => {
                        onOpenGrammar(item.episodeDeckId);
                        onClose();
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full border-2 border-[#1A3A5C] bg-[#DFF6F3] hover:bg-[#c5efe9] text-[#0B7A6F] text-xs font-extrabold shadow-[2px_2px_0_#1A3A5C] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none transition-all whitespace-nowrap"
                    >
                      <GraduationCap className="w-3.5 h-3.5" aria-hidden="true" />
                      Ngữ pháp
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      onSelectDeck(item.vocabDeckId);
                      onClose();
                    }}
                    className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full border-2 border-[#1A3A5C] text-xs font-extrabold shadow-[2px_2px_0_#1A3A5C] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none transition-all whitespace-nowrap ${
                      isVocabActive
                        ? 'bg-[#FFC93C] text-[#1A3A5C]'
                        : 'bg-[#FFF3CC] hover:bg-[#ffe89f] text-[#1A3A5C]'
                    }`}
                  >
                    <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
                    Từ vựng ({item.vocabCount})
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
