import { useEffect, useMemo, useState } from 'react';
import { BookOpen, Check, ChevronLeft, ChevronRight, CloudUpload, Copy, ExternalLink, Pencil, Plus, Trash2 } from 'lucide-react';
import { VocabDeck, VocabItem } from '../data/flyersDecks';
import { buildDeckUrl } from '../utils/deckCodec';
import { formatPos } from '../utils/speech';

interface AdminPageProps {
  builtInDecks: VocabDeck[];
  customDecks: VocabDeck[];
  onSaveCustomDeck: (deck: VocabDeck, isEdit: boolean) => void;
  onDeleteCustomDeck: (deckId: string) => void;
  onHideBuiltInDeck: (deckId: string) => void;
  onOpenDeckLink: (deck: VocabDeck) => void;
}

const SAMPLE_PAIRS = `Phòng khách | living room | n | /ˈlɪvɪŋ ruːm/ | My family watches TV in the living room. | Gia đình tôi xem TV trong phòng khách.
Ban công | balcony
Tủ lạnh | fridge`;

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

function formatDate(iso: string): string {
  return new Date(iso).toLocaleString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function AdminPage({
  builtInDecks,
  customDecks,
  onSaveCustomDeck,
  onDeleteCustomDeck,
  onHideBuiltInDeck,
  onOpenDeckLink,
}: AdminPageProps) {
  const [activeTab, setActiveTab] = useState<'list' | 'editor'>('list');
  const [editingDeckId, setEditingDeckId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [rawLines, setRawLines] = useState(SAMPLE_PAIRS);
  const [formError, setFormError] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [lastSavedDeck, setLastSavedDeck] = useState<VocabDeck | null>(null);
  const [savedDeckUrl, setSavedDeckUrl] = useState('');
  const [deckUrls, setDeckUrls] = useState<Record<string, string>>({});
  const [deckPublishStates, setDeckPublishStates] = useState<Record<string, 'publishing' | 'published' | 'error'>>({});
  const [grade, setGrade] = useState('');
  const [gradeFilter, setGradeFilter] = useState('');
  const [page, setPage] = useState(1);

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
  const filteredDecks = useMemo(
    () => (gradeFilter ? allDecks.filter((d) => d.grade === gradeFilter) : allDecks),
    [allDecks, gradeFilter]
  );

  const totalWords = useMemo(() => allDecks.reduce((n, d) => n + d.items.length, 0), [allDecks]);
  const publishedCount = useMemo(() => allDecks.filter((d) => d.createdAt).length, [allDecks]);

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
      allDecks.map(async (deck) => [deck.id, await buildDeckUrl(deck, false)] as const)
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

  const handleCopyLink = async (deck: VocabDeck) => {
    const url = await buildDeckUrl(deck, true);
    try {
      await navigator.clipboard.writeText(url);
      setCopiedId(deck.id);
      window.setTimeout(() => {
        setCopiedId((prev) => (prev === deck.id ? null : prev));
      }, 1800);
    } catch {
      // Fallback copy via temporary textarea if clipboard API is restricted
      const textarea = document.createElement('textarea');
      textarea.value = url;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      setCopiedId(deck.id);
      window.setTimeout(() => {
        setCopiedId((prev) => (prev === deck.id ? null : prev));
      }, 1800);
    }
  };

  const startNewDeck = () => {
    setEditingDeckId(null);
    setTitle('');
    setSubtitle('');
    setRawLines(SAMPLE_PAIRS);
    setFormError('');
    setLastSavedDeck(null);
    setGrade('');
    setActiveTab('editor');
  };

  const startEditDeck = (deck: VocabDeck) => {
    setEditingDeckId(deck.isCustom ? deck.id : null);
    setTitle(deck.isCustom ? deck.title : `${deck.title} (Bản sao)`);
    setSubtitle(deck.subtitle);
    setRawLines(serializeDeckLines(deck.items));
    setFormError('');
    setLastSavedDeck(null);
    setGrade(deck.grade || '');
    setActiveTab('editor');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = title.trim();
    if (!cleanTitle) {
      setFormError('Vui lòng nhập tên bộ từ vựng.');
      return;
    }

    const deckId = editingDeckId || crypto.randomUUID?.() || `d-${Date.now().toString(36)}`;
    const items = parseDeckLines(rawLines, deckId);

    if (items.length === 0) {
      setFormError('Cần ít nhất 1 cặp từ đúng định dạng: Nghĩa tiếng Việt | English');
      return;
    }

    const deck: VocabDeck = {
      id: deckId,
      title: cleanTitle,
      subtitle: subtitle.trim() || `Bộ từ vựng · ${items.length} từ`,
      grade: grade.trim() || undefined,
      isCustom: true,
      items,
      // Stamp ngay để sort "mới nhất lên đầu" chạy cả khi server chưa trả về
      createdAt: new Date().toISOString(),
    };

    onSaveCustomDeck(deck, Boolean(editingDeckId));
    setLastSavedDeck(deck);
    setActiveTab('list');
    publishDeck(deck, Boolean(editingDeckId));
  };

  // Publish lên server; merge phản hồi (createdAt/updatedAt) về localStorage
  const publishDeck = (deck: VocabDeck, isEdit: boolean) => {
    setDeckPublishStates((prev) => ({ ...prev, [deck.id]: 'publishing' }));
    fetch(`/api/decks/${deck.id}`, {
      method: 'PUT',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(deck),
    })
      .then(async (res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const saved = (await res.json()) as VocabDeck;
        onSaveCustomDeck(saved, isEdit);
        setDeckPublishStates((prev) => ({ ...prev, [deck.id]: 'published' }));
      })
      .catch(() => {
        setDeckPublishStates((prev) => ({ ...prev, [deck.id]: 'error' }));
      });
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
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-3.5 flex items-center justify-between gap-8">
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
            className="hidden md:flex items-center gap-2 text-sm font-medium"
          >
            <button type="button" onClick={() => setActiveTab('list')} className={navPill(activeTab === 'list')}>
              Danh sách bộ từ
            </button>
            <button type="button" onClick={startNewDeck} className={navPill(activeTab === 'editor')}>
              Tạo bộ từ mới
            </button>
            <button
              type="button"
              disabled={!builtInDecks[0]}
              onClick={() => onOpenDeckLink(builtInDecks[0])}
              className={navPill(false) + ' disabled:opacity-40'}
            >
              Trang học mặc định
            </button>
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
          className="md:hidden border-t-[2px] border-[#1A3A5C]/15 px-4 py-2 flex items-center gap-2 overflow-x-auto"
        >
          <button type="button" onClick={() => setActiveTab('list')} className={navPill(activeTab === 'list')}>
            Danh sách bộ từ
          </button>
          <button type="button" onClick={startNewDeck} className={navPill(activeTab === 'editor')}>
            Tạo bộ từ mới
          </button>
          <button
            type="button"
            disabled={!builtInDecks[0]}
            onClick={() => onOpenDeckLink(builtInDecks[0])}
            className={navPill(false) + ' disabled:opacity-40'}
          >
            Trang học mặc định
          </button>
        </nav>
      </header>

      <main className="flex-1 max-w-[1200px] w-full mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
        {lastSavedDeck && (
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
            <div className="flex items-center gap-2 shrink-0">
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
                onClick={() => onOpenDeckLink(lastSavedDeck)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-extrabold text-white bg-[#1769AA] border-[2.5px] border-[#1A3A5C] rounded-full shadow-[2.5px_2.5px_0_#1A3A5C] hover:bg-[#12558B] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none transition-all whitespace-nowrap"
              >
                <ExternalLink className="w-4 h-4" />
                Mở link
              </button>
            </div>
          </div>
        )}

        {activeTab === 'list' ? (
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
                  return (
                    <article
                      key={deck.id}
                      className="bg-white border-[2.5px] border-[#1A3A5C] rounded-2xl shadow-[4px_4px_0_#1A3A5C] p-5 flex flex-col"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span
                          className={`inline-block px-2.5 py-0.5 rounded-full border-2 border-[#1A3A5C] text-[10px] font-extrabold ${
                            deck.isCustom ? 'bg-[#FFE3EE] text-[#C22568] -rotate-[3deg]' : 'bg-[#DFF6F3] text-[#0B7A6F] rotate-[2deg]'
                          }`}
                        >
                          {deck.isCustom ? 'Tự tạo' : 'Có sẵn'}
                        </span>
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
                        <p className="text-xs text-[#5C7A99]">
                          Số từ: <span className="font-extrabold text-[#1A3A5C] tabular-nums">{deck.items.length}</span>
                        </p>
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

                      <div className="mt-4 flex items-center gap-2">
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
                          onClick={() => onOpenDeckLink(deck)}
                          className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-extrabold text-white bg-[#1769AA] border-[2px] border-[#1A3A5C] rounded-full hover:bg-[#12558B] transition-colors whitespace-nowrap"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                          Mở bài học
                        </button>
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
        ) : (
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <form
              onSubmit={handleSubmit}
              className="lg:col-span-7 bg-white border-[2.5px] border-[#1A3A5C] rounded-2xl shadow-[4px_4px_0_#1A3A5C] p-6 sm:p-8 space-y-5"
            >
              <div className="flex items-center justify-between gap-4">
                <h1 className="text-2xl font-extrabold tracking-tight">
                  {editingDeckId ? 'Chỉnh sửa bộ từ vựng' : 'Tạo bộ từ vựng mới'}
                </h1>
                <button
                  type="button"
                  onClick={() => setActiveTab('list')}
                  className="text-xs font-bold text-[#5C7A99] hover:text-[#1A3A5C] underline decoration-[#FFC93C] decoration-[3px] underline-offset-4"
                >
                  Quay lại danh sách
                </button>
              </div>

              <div>
                <label
                  htmlFor="admin-deck-title"
                  className="block text-sm font-bold text-[#1A3A5C]"
                >
                  Tên bộ từ
                </label>
                <input
                  id="admin-deck-title"
                  type="text"
                  value={title}
                  onChange={(e) => {
                    setTitle(e.target.value);
                    setFormError('');
                  }}
                  placeholder="Ví dụ: Unit 5: Weather & Seasons"
                  className="mt-1.5 w-full px-3.5 py-2.5 text-sm bg-white border-2 border-[#1A3A5C]/25 rounded-xl focus:border-[#1769AA] outline-none placeholder:text-[#5C7A99]/60"
                />
              </div>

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
                  placeholder="Ví dụ: Bài ôn tập thứ Ba ngày 15/12"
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
                  value={grade}
                  onChange={(e) => setGrade(e.target.value)}
                  placeholder="Ví dụ: Lớp 4A"
                  className="mt-1.5 w-full px-3.5 py-2.5 text-sm bg-white border-2 border-[#1A3A5C]/25 rounded-xl focus:border-[#1769AA] outline-none placeholder:text-[#5C7A99]/60"
                />
              </div>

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
                  {editingDeckId ? 'Cập nhật & Tạo link' : 'Lưu bộ từ & Lấy link'}
                </button>
              </div>
            </form>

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
          </section>
        )}
      </main>
    </div>
  );
}
