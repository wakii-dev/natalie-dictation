import { FormEvent, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  BookOpen,
  Clock,
  Film,
  GraduationCap,
  Headphones,
  Link2,
  LogOut,
  Play,
  PlayCircle,
  Shield,
  Sparkles,
  Trash2,
} from 'lucide-react';
import bgCampus from '../assets/images/cartoon_bg_school_gate_1797770598150.jpg';
import { FIXED_CAST_ACTORS } from '../data/castActors';
import { DEFAULT_DECKS } from '../data/flyersDecks';
import { SCENE_CATALOG } from '../data/sceneDirector';
import {
  SEASON_1_EPISODES,
  SEASON_2_EPISODES,
  SITCOM_ENABLED,
  buildEpisodeGrammarPath,
  buildEpisodeWatchPath,
  isSitcomDeckId,
} from '../data/sitcomEpisodes';
import { type RecentDeckLink, parseDeckLinkInput } from '../utils/recentDeckLinks';

interface LoggedInDashboardProps {
  displayName: string;
  classLabel?: string;
  isAdmin?: boolean;
  recentLinks: RecentDeckLink[];
  onOpenPath: (path: string) => void;
  onOpenAdmin?: () => void;
  onLogout: () => void;
  onRemoveRecent: (id: string) => void;
  onClearRecent: () => void;
}

export function LoggedInDashboard({
  displayName,
  classLabel,
  isAdmin = false,
  recentLinks,
  onOpenPath,
  onOpenAdmin,
  onLogout,
  onRemoveRecent,
  onClearRecent,
}: LoggedInDashboardProps) {
  const [linkInput, setLinkInput] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [activeSeason, setActiveSeason] = useState<1 | 2>(1);
  const [deckFilter, setDeckFilter] = useState<'all' | 'dictation' | 'vocab'>('all');

  const visibleEpisodes = activeSeason === 1 ? SEASON_1_EPISODES : SEASON_2_EPISODES;
  const coreDecks = DEFAULT_DECKS.filter((d) => !isSitcomDeckId(d.id));
  const visibleCoreDecks =
    deckFilter === 'all'
      ? coreDecks
      : coreDecks.filter((d) =>
          deckFilter === 'dictation' ? d.deckType === 'dictation' : d.deckType !== 'dictation'
        );
  const visibleRecentLinks = SITCOM_ENABLED
    ? recentLinks
    : recentLinks.filter((item) => !isSitcomDeckId(item.id));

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

  return (
    <div className="min-h-screen flex flex-col bg-[#FFF9EC] text-[#1A3A5C]">
      {/* Comic Studio Header */}
      <header className="bg-white border-b-[3px] border-[#1A3A5C] sticky top-0 z-20">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-9 h-9 rounded-xl bg-[#FFC93C] text-[#1A3A5C] border-[2.5px] border-[#1A3A5C] shadow-[2px_2px_0_#1A3A5C] inline-flex items-center justify-center shrink-0 -rotate-[3deg]">
              {SITCOM_ENABLED ? (
                <Film className="w-4.5 h-4.5" aria-hidden="true" />
              ) : (
                <BookOpen className="w-4.5 h-4.5" aria-hidden="true" />
              )}
            </span>
            <div className="min-w-0 leading-tight">
              <p className="text-sm sm:text-base font-extrabold text-[#1A3A5C] truncate">
                Ms. Natalie English School
              </p>
              <p className="text-[11px] font-bold text-[#5C7A99] truncate">
                {SITCOM_ENABLED
                  ? 'Lộ trình Cambridge · Mùa 1 & Mùa 2'
                  : 'Luyện nghe chép & từ vựng tiếng Anh'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#E4F5FF] border-2 border-[#1A3A5C] text-xs font-extrabold text-[#07539B]">
              <span className="truncate max-w-[150px]">{displayName}</span>
              {classLabel && (
                <span className="px-1.5 py-0.2 rounded-full bg-white border border-[#1A3A5C]/30 text-[10px] text-[#1A3A5C]">
                  {classLabel}
                </span>
              )}
            </div>

            {isAdmin && onOpenAdmin && (
              <button
                type="button"
                onClick={onOpenAdmin}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-extrabold text-[#0B7A6F] bg-[#DFF6F3] hover:bg-[#c8efe9] border-2 border-[#1A3A5C] shadow-[2px_2px_0_#1A3A5C] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none transition-all whitespace-nowrap"
              >
                <Shield className="w-3.5 h-3.5" aria-hidden="true" />
                Quản trị
              </button>
            )}

            <button
              type="button"
              onClick={onLogout}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-extrabold text-[#1A3A5C] bg-white hover:bg-[#FFE3EE] hover:text-[#C22568] border-2 border-[#1A3A5C] shadow-[2px_2px_0_#1A3A5C] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none transition-all whitespace-nowrap"
            >
              <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden xs:inline">{classLabel ? 'Đổi tài khoản' : 'Đăng xuất'}</span>
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-[1200px] w-full mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-7">
        {/* Welcome Hero Banner with Watercolor Campus Backdrop */}
        <section className="relative overflow-hidden rounded-3xl border-[3px] border-[#1A3A5C] shadow-[6px_6px_0_#1A3A5C] bg-[#1A3A5C]">
          <img
            src={bgCampus}
            alt=""
            aria-hidden="true"
            className="absolute inset-0 w-full h-full object-cover opacity-55"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-r from-[#0F223A]/92 via-[#0F223A]/78 to-[#0F223A]/55"
          />

          <div className="relative z-10 p-5 sm:p-7 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
            <div className="max-w-xl">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FFC93C] text-[#1A3A5C] border-2 border-[#1A3A5C] text-[11px] font-extrabold -rotate-[1deg] shadow-[2px_2px_0_#1A3A5C]">
                <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                {SITCOM_ENABLED ? 'Lộ trình chuẩn Cambridge' : 'Luyện nghe & từ vựng'}
              </span>
              <h1 className="mt-3 text-2xl sm:text-3xl font-extrabold text-[#FFF9EC] tracking-tight leading-tight">
                Xin chào, {displayName}!
              </h1>
              <p className="mt-1.5 text-sm text-sky-100/90 leading-relaxed">
                {SITCOM_ENABLED
                  ? '12 tập phim theo từng bậc Starters → Movers → Flyers → Key. Nhấn vào tập bất kỳ để xem phim ngay, học đúng 1 chủ điểm ngữ pháp hoặc ôn từ vựng.'
                  : 'Chọn một bộ bài bên dưới để bắt đầu luyện nghe chính tả, đục lỗ, ghép câu, gõ từ, trắc nghiệm, thẻ ghi nhớ và trò chơi.'}
              </p>
            </div>

            <form
              onSubmit={handleOpenLink}
              noValidate
              className="w-full lg:w-[390px] bg-white border-[2.5px] border-[#1A3A5C] rounded-2xl p-3 shadow-[4px_4px_0_#0B1B2E]"
            >
              <label
                htmlFor="dashboard-deck-link"
                className="block text-[11px] font-extrabold text-[#1A3A5C] mb-1.5"
              >
                Mở bài học khác bằng link hoặc mã bài
              </label>
              <div className="flex items-center gap-1.5">
                <div className="flex-1 flex items-center bg-[#FFF9EC] border-2 border-[#1A3A5C]/35 rounded-xl px-2.5 h-10 focus-within:border-[#1769AA] transition-colors">
                  <Link2 className="w-4 h-4 text-[#5C7A99] shrink-0 mr-1.5" aria-hidden="true" />
                  <input
                    id="dashboard-deck-link"
                    type="text"
                    value={linkInput}
                    onChange={(e) => {
                      setLinkInput(e.target.value);
                      if (errorMsg) setErrorMsg('');
                    }}
                    placeholder="/deck/ma-bai-hoc"
                    autoCapitalize="none"
                    autoCorrect="off"
                    spellCheck={false}
                    className="flex-1 min-w-0 bg-transparent text-xs sm:text-sm font-semibold text-[#1A3A5C] placeholder:text-[#5C7A99]/75 focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  className="px-4 h-10 rounded-xl bg-[#2EC4B6] hover:bg-[#3ad3c5] text-[#081524] border-2 border-[#1A3A5C] shadow-[2px_2px_0_#1A3A5C] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none text-xs font-extrabold transition-all whitespace-nowrap shrink-0"
                >
                  Mở bài
                </button>
              </div>
              {errorMsg && (
                <p
                  role="alert"
                  className="mt-2 flex items-center gap-1 text-[11px] font-bold text-[#C22568]"
                >
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>{errorMsg}</span>
                </p>
              )}
            </form>
          </div>
        </section>

        {SITCOM_ENABLED ? (
        /* Seasons Grid */
        <section aria-labelledby="seasons-heading" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="w-8 h-8 rounded-lg bg-[#1769AA] text-white border-2 border-[#1A3A5C] shadow-[2px_2px_0_#1A3A5C] inline-flex items-center justify-center shrink-0">
                <Film className="w-4 h-4" aria-hidden="true" />
              </span>
              <h2 id="seasons-heading" className="text-lg sm:text-xl font-extrabold text-[#1A3A5C]">
                {activeSeason === 1
                  ? 'Mùa 1 · Starters → Movers'
                  : 'Mùa 2 · Flyers → Key'}
              </h2>
            </div>

            <div className="inline-flex items-center gap-1.5 bg-white border-2 border-[#1A3A5C] rounded-full p-1 shadow-[3px_3px_0_#1A3A5C]">
              <button
                type="button"
                onClick={() => setActiveSeason(1)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-extrabold transition-all whitespace-nowrap ${
                  activeSeason === 1
                    ? 'bg-[#FFC93C] text-[#1A3A5C] border-2 border-[#1A3A5C]'
                    : 'text-[#5C7A99] hover:text-[#1A3A5C] border-2 border-transparent'
                }`}
              >
                Mùa 1 · Tập 1–6
              </button>
              <button
                type="button"
                onClick={() => setActiveSeason(2)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-extrabold transition-all whitespace-nowrap ${
                  activeSeason === 2
                    ? 'bg-[#2EC4B6] text-[#081524] border-2 border-[#1A3A5C]'
                    : 'text-[#5C7A99] hover:text-[#1A3A5C] border-2 border-transparent'
                }`}
              >
                Mùa 2 · Tập 7–12
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {visibleEpisodes.map((ep) => {
              const backdrop = SCENE_CATALOG[ep.sceneId].backdropSrc;
              const watchPath = buildEpisodeWatchPath(ep.episodeDeckId);
              const grammarPath = buildEpisodeGrammarPath(ep.episodeDeckId);
              return (
                <article
                  key={ep.ep}
                  className="group bg-white border-[2.5px] border-[#1A3A5C] rounded-2xl shadow-[5px_5px_0_#1A3A5C] hover:-translate-y-0.5 hover:shadow-[6px_7px_0_#1A3A5C] transition-all overflow-hidden flex flex-col"
                >
                  {/* Watercolor Episode Thumbnail — Click to watch immediately */}
                  <button
                    type="button"
                    onClick={() => onOpenPath(watchPath)}
                    aria-label={`Xem ngay Tập ${ep.ep}: ${ep.title}`}
                    className="relative h-32 w-full overflow-hidden border-b-[2.5px] border-[#1A3A5C] bg-[#1A3A5C] text-left cursor-pointer"
                  >
                    <img
                      src={backdrop}
                      alt={ep.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    <div
                      aria-hidden="true"
                      className="absolute inset-0 bg-gradient-to-t from-[#0F223A]/72 via-[#0F223A]/18 to-transparent"
                    />

                    {/* Center Comic Play Button */}
                    <span
                      aria-hidden="true"
                      className="absolute inset-0 flex items-center justify-center"
                    >
                      <span className="w-11 h-11 rounded-full bg-[#FFC93C] text-[#1A3A5C] border-[2.5px] border-[#1A3A5C] shadow-[3px_3px_0_#1A3A5C] inline-flex items-center justify-center group-hover:scale-110 group-hover:bg-[#FFD76B] transition-all">
                        <Play className="w-5 h-5 fill-[#1A3A5C] translate-x-[1px]" />
                      </span>
                    </span>

                    {/* Tilted Episode Sticker */}
                    <span
                      className={`absolute top-2.5 left-2.5 inline-block px-2.5 py-0.5 rounded-full border-2 border-[#1A3A5C] text-[11px] font-extrabold shadow-[2px_2px_0_#1A3A5C] ${ep.stickerClass} ${ep.tiltClass}`}
                    >
                      Tập {ep.ep} · {ep.cambridgeStage}
                    </span>

                    {/* Compact Count Badge */}
                    <span className="absolute top-2.5 right-2.5 px-2 py-0.5 rounded-full bg-[#FFF9EC]/95 border-2 border-[#1A3A5C] text-[10px] font-extrabold text-[#1A3A5C]">
                      16 câu · {ep.vocabCount} từ
                    </span>

                    {/* Mini Cast Portrait Stack */}
                    <div className="absolute bottom-2.5 left-2.5 flex -space-x-2">
                      {ep.featuredActors.map((actorId) => {
                        const actor = FIXED_CAST_ACTORS[actorId];
                        if (!actor?.sprites.portraitUrl) return null;
                        return (
                          <img
                            key={actorId}
                            src={actor.sprites.portraitUrl}
                            alt={actor.name}
                            title={actor.name}
                            className="w-8 h-8 rounded-full object-cover object-top border-2 border-white bg-[#FFF9EC] shadow-xs"
                          />
                        );
                      })}
                    </div>
                  </button>

                  {/* Card Body */}
                  <div className="p-4 flex-1 flex flex-col justify-between gap-4">
                    <div>
                      <button
                        type="button"
                        onClick={() => onOpenPath(watchPath)}
                        className="text-left text-base font-extrabold text-[#1A3A5C] hover:text-[#1769AA] leading-snug transition-colors"
                      >
                        {ep.title}
                      </button>
                      <p className="mt-1 inline-flex items-center gap-1 text-[11px] font-extrabold text-[#0B7A6F]">
                        <GraduationCap className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        <span>{ep.grammarTopic}</span>
                      </p>
                      <p className="mt-1 text-xs font-medium text-[#5C7A99] leading-relaxed">
                        {ep.summary}
                      </p>
                    </div>

                    <div className="pt-3 border-t-2 border-dashed border-[#1A3A5C]/15 flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => onOpenPath(watchPath)}
                        className="flex-1 min-w-[96px] inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-full bg-[#1769AA] hover:bg-[#12558B] text-white border-2 border-[#1A3A5C] shadow-[2px_2px_0_#1A3A5C] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none text-xs font-extrabold transition-all whitespace-nowrap"
                      >
                        <PlayCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                        Xem phim
                      </button>
                      <button
                        type="button"
                        onClick={() => onOpenPath(grammarPath)}
                        className="inline-flex items-center justify-center gap-1 px-2.5 py-2 rounded-full bg-[#DFF6F3] hover:bg-[#c5efe9] text-[#0B7A6F] border-2 border-[#1A3A5C] shadow-[2px_2px_0_#1A3A5C] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none text-xs font-extrabold transition-all whitespace-nowrap"
                      >
                        <GraduationCap className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        Ngữ pháp
                      </button>
                      <button
                        type="button"
                        onClick={() => onOpenPath(`/deck/${ep.vocabDeckId}`)}
                        className="inline-flex items-center justify-center gap-1 px-2.5 py-2 rounded-full bg-[#FFF3CC] hover:bg-[#ffe89f] text-[#1A3A5C] border-2 border-[#1A3A5C] shadow-[2px_2px_0_#1A3A5C] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none text-xs font-extrabold transition-all whitespace-nowrap"
                      >
                        <BookOpen className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        Từ vựng
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
        ) : (
        /* Core Decks Grid */
        <section aria-labelledby="core-decks-heading" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="w-8 h-8 rounded-lg bg-[#1769AA] text-white border-2 border-[#1A3A5C] shadow-[2px_2px_0_#1A3A5C] inline-flex items-center justify-center shrink-0">
                <BookOpen className="w-4 h-4" aria-hidden="true" />
              </span>
              <h2 id="core-decks-heading" className="text-lg sm:text-xl font-extrabold text-[#1A3A5C]">
                Bộ bài học ({visibleCoreDecks.length})
              </h2>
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
                  className={`px-3 py-1 rounded-full text-xs font-extrabold transition-all whitespace-nowrap ${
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
            {visibleCoreDecks.map((deck) => {
              const isDict = deck.deckType === 'dictation';
              return (
                <article
                  key={deck.id}
                  className="bg-white border-[2.5px] border-[#1A3A5C] rounded-2xl shadow-[4px_4px_0_#1A3A5C] hover:-translate-y-0.5 hover:shadow-[5px_6px_0_#1A3A5C] transition-all p-4 flex flex-col justify-between gap-4"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-2.5">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full border-2 border-[#1A3A5C] text-[11px] font-extrabold ${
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
                      <p className="mt-1 text-xs font-medium text-[#5C7A99] leading-relaxed line-clamp-2">
                        {deck.subtitle}
                      </p>
                    )}
                  </div>

                  <div className="pt-3 border-t-2 border-dashed border-[#1A3A5C]/15 flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold text-[#5C7A99] truncate">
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
        )}

        {/* Recent Lessons */}
        {visibleRecentLinks.length > 0 && (
          <section aria-labelledby="recent-heading" className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 id="recent-heading" className="text-sm sm:text-base font-extrabold text-[#1A3A5C] flex items-center gap-1.5">
                <Clock className="w-4 h-4 text-[#1769AA]" aria-hidden="true" />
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
                  className="bg-white border-2 border-[#1A3A5C] rounded-2xl shadow-[3px_3px_0_#1A3A5C] px-3.5 py-2.5 flex items-center justify-between gap-2 hover:-translate-y-0.5 transition-transform"
                >
                  <button
                    type="button"
                    onClick={() => onOpenPath(item.url)}
                    className="flex-1 min-w-0 text-left flex items-center justify-between gap-2 group"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-extrabold text-[#1A3A5C] group-hover:text-[#1769AA] truncate">
                        {item.title}
                      </p>
                      <p className="text-[11px] font-semibold text-[#5C7A99] mt-0.5">
                        {item.deckType === 'dictation' ? 'Nghe chép' : 'Từ vựng'} · {item.itemCount} mục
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
    </div>
  );
}
