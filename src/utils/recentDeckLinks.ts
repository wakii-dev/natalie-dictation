export interface RecentDeckLink {
  id: string;
  title: string;
  deckType: 'vocab' | 'dictation' | 'readaloud';
  itemCount: number;
  url: string;
  openedAt: number;
}

const STORAGE_KEY = 'flyers_recent_deck_links_v1';
const MAX_RECENT = 8;

export function loadRecentDeckLinks(): RecentDeckLink[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (entry): entry is RecentDeckLink =>
        Boolean(entry) &&
        typeof entry.id === 'string' &&
        typeof entry.title === 'string' &&
        typeof entry.url === 'string' &&
        typeof entry.openedAt === 'number'
    );
  } catch {
    return [];
  }
}

export function saveRecentDeckLink(entry: Omit<RecentDeckLink, 'openedAt'>): RecentDeckLink[] {
  if (typeof window === 'undefined') return [];
  const current = loadRecentDeckLinks();
  const next: RecentDeckLink[] = [
    { ...entry, openedAt: Date.now() },
    ...current.filter((item) => item.id !== entry.id),
  ].slice(0, MAX_RECENT);
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore storage quota errors
  }
  return next;
}

export function removeRecentDeckLink(id: string): RecentDeckLink[] {
  if (typeof window === 'undefined') return [];
  const next = loadRecentDeckLinks().filter((item) => item.id !== id);
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore storage quota errors
  }
  return next;
}

export function clearRecentDeckLinks(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignore
  }
}

export function parseDeckLinkInput(rawInput: string): { path: string } | { error: string } {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    return { error: 'Vui lòng dán đường dẫn bài học hoặc nhập mã bộ từ.' };
  }

  // Full URL (http/https)
  if (/^https?:\/\//i.test(trimmed)) {
    try {
      const parsed = new URL(trimmed);
      const deckIndex = parsed.pathname.indexOf('/deck/');
      if (deckIndex !== -1) {
        const tail = parsed.pathname.slice(deckIndex + '/deck/'.length).replace(/\/+$/, '');
        if (!tail) {
          return { error: 'Đường dẫn này chưa có mã bộ từ sau /deck/.' };
        }
        return { path: `${parsed.pathname}${parsed.search}` };
      }
      if (parsed.searchParams.has('deck')) {
        const id = parsed.searchParams.get('deck')?.trim();
        if (!id) {
          return { error: 'Đường dẫn thiếu giá trị mã bộ từ.' };
        }
        return { path: `${parsed.pathname}${parsed.search}` };
      }
      return { error: 'Không nhận diện được bài học trong đường dẫn này (cần /deck/… hoặc ?deck=…).' };
    } catch {
      return { error: 'Đường dẫn không hợp lệ. Vui lòng kiểm tra lại.' };
    }
  }

  // Relative path starting with / or ?
  if (trimmed.startsWith('/deck/') || trimmed.startsWith('deck/')) {
    const normalized = trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
    const qIdx = normalized.indexOf('?');
    const pathPart = qIdx === -1 ? normalized : normalized.slice(0, qIdx);
    const tail = pathPart.slice('/deck/'.length).replace(/\/+$/, '');
    if (!tail) {
      return { error: 'Đường dẫn này chưa có mã bộ từ sau /deck/.' };
    }
    return { path: normalized };
  }

  if (trimmed.startsWith('?')) {
    const params = new URLSearchParams(trimmed);
    if (!params.get('deck')?.trim()) {
      return { error: 'Đường dẫn thiếu mã bộ từ (?deck=…).' };
    }
    return { path: `/${trimmed}` };
  }

  // Reject spaces or obvious broken URLs for bare deck codes
  if (/\s/.test(trimmed) || /[<>]/.test(trimmed)) {
    return { error: 'Mã bộ từ không được chứa khoảng trắng hoặc ký tự đặc biệt.' };
  }

  // Bare deck ID/slug (optional ?query preserved)
  const qIdx = trimmed.indexOf('?');
  const slug = (qIdx === -1 ? trimmed : trimmed.slice(0, qIdx)).replace(/^\/+|\/+$/g, '');
  const query = qIdx === -1 ? '' : trimmed.slice(qIdx);
  if (!slug) {
    return { error: 'Vui lòng nhập mã bộ từ hợp lệ.' };
  }
  return { path: `/deck/${encodeURIComponent(slug)}${query}` };
}
