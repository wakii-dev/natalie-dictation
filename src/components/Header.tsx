import { ReactNode } from 'react';
import type { DeckType } from '../data/flyersDecks';

export type PracticeMode =
  | 'typing'
  | 'dictation'
  | 'cloze'
  | 'scramble'
  | 'choice'
  | 'flashcards'
  | 'wordbank'
  | 'video'
  | 'lesson-video'
  | 'game'
  | 'grammar'
  | 'leaderboard';

interface HeaderProps {
  mode: PracticeMode;
  deckType?: DeckType;
  hasVideo?: boolean;
  hasGrammar?: boolean;
  onModeChange: (mode: PracticeMode) => void;
  onRestart: () => void;
  onGoHome?: () => void;
  onOpenEpisodes?: () => void;
}

interface NavItemConfig {
  id: PracticeMode;
  label: string;
  baseClass: string;
  hoverClass: string;
  activeClass: string;
  icon: ReactNode;
}

const HEADPHONES_ICON = (
  <svg
    viewBox="0 0 24 24"
    aria-hidden="true"
    className="w-4 h-4 shrink-0 stroke-current fill-none"
    strokeWidth={2}
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M4 13v-2a8 8 0 0 1 16 0v2" />
    <rect x="3" y="12" width="4" height="7" rx="2" />
    <rect x="17" y="12" width="4" height="7" rx="2" />
    <path d="M19 19c-.5 2-2 2.5-5 2.5" />
  </svg>
);

const WORDBANK_ICON = (
  <svg
    viewBox="0 0 24 24"
    aria-hidden="true"
    className="w-4 h-4 shrink-0 stroke-current fill-none"
    strokeWidth={2}
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M9 6h12M9 12h12M9 18h12" />
    <path d="M3 6h.01M3 12h.01M3 18h.01" strokeWidth={3} />
  </svg>
);

const VIDEO_ICON = (
  <svg
    viewBox="0 0 24 24"
    aria-hidden="true"
    className="w-4 h-4 shrink-0 stroke-current fill-none"
    strokeWidth={2}
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <rect x="2" y="4" width="20" height="16" rx="3" />
    <path d="m10 9 5 3-5 3V9Z" />
  </svg>
);

const LESSON_VIDEO_ICON = (
  <svg
    viewBox="0 0 24 24"
    aria-hidden="true"
    className="w-4 h-4 shrink-0 stroke-current fill-none"
    strokeWidth={2}
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <rect x="2" y="4" width="20" height="16" rx="2.5" />
    <path d="M7 4v16M17 4v16M2 12h20M2 8h5M2 16h5M17 8h5M17 16h5" />
  </svg>
);

const GRAMMAR_ICON = (
  <svg
    viewBox="0 0 24 24"
    aria-hidden="true"
    className="w-3.5 h-3.5 xl:w-4 xl:h-4 shrink-0 stroke-current fill-none"
    strokeWidth={2}
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20" />
    <path d="M9 8h6M9 12h4" />
  </svg>
);

const LEADERBOARD_ICON = (
  <svg
    viewBox="0 0 24 24"
    aria-hidden="true"
    className="w-3.5 h-3.5 xl:w-4 xl:h-4 shrink-0 stroke-current fill-none"
    strokeWidth={2}
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6" />
    <path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18" />
    <path d="M4 22h16" />
    <path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22" />
    <path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22" />
    <path d="M18 2H6v7a6 6 0 0 0 12 0V2Z" />
  </svg>
);

const VOCAB_NAV_ITEMS: NavItemConfig[] = [
  {
    id: 'typing',
    label: 'Gõ từ',
    baseClass: 'border-[#0878d1] bg-[#e4f5ff] text-[#07539b]',
    hoverClass:
      'hover:shadow-[0_5px_14px_rgba(8,120,209,0.24)] focus-visible:shadow-[0_5px_14px_rgba(8,120,209,0.24)]',
    activeClass:
      'shadow-[inset_0_0_0_1px_#0878d1,0_3px_10px_rgba(8,120,209,0.18)]',
    icon: (
      <svg
        viewBox="0 0 24 24"
        aria-hidden="true"
        className="w-4 h-4 shrink-0 stroke-current fill-none"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <rect x="3" y="4" width="18" height="15" rx="2" />
        <path d="M7 8h1M11 8h1M15 8h1M7 12h1M11 12h1M15 12h1M8 16h8" />
      </svg>
    ),
  },
  {
    id: 'dictation',
    label: 'Nghe chính tả',
    baseClass: 'border-[#ed2455] bg-[#fff0f4] text-[#a51439]',
    hoverClass:
      'hover:shadow-[0_3px_10px_rgba(237,36,85,0.22)] focus-visible:shadow-[0_3px_10px_rgba(237,36,85,0.22)]',
    activeClass:
      'shadow-[inset_0_0_0_1px_#ed2455,0_2px_8px_rgba(237,36,85,0.2)]',
    icon: HEADPHONES_ICON,
  },
  {
    id: 'choice',
    label: 'Trắc nghiệm',
    baseClass: 'border-[#e8a400] bg-[#fff8dc] text-[#805400]',
    hoverClass:
      'hover:shadow-[0_3px_10px_rgba(232,164,0,0.22)] focus-visible:shadow-[0_3px_10px_rgba(232,164,0,0.22)]',
    activeClass:
      'shadow-[inset_0_0_0_1px_#e8a400,0_2px_8px_rgba(232,164,0,0.2)]',
    icon: (
      <svg
        viewBox="0 0 24 24"
        aria-hidden="true"
        className="w-4 h-4 shrink-0 stroke-current fill-none"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M9 5H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V9" />
        <path d="m7 12 4 4L22 5" />
      </svg>
    ),
  },
  {
    id: 'flashcards',
    label: 'Thẻ ghi nhớ',
    baseClass: 'border-[#25bd42] bg-[#edfff0] text-[#087526]',
    hoverClass:
      'hover:shadow-[0_3px_10px_rgba(37,189,66,0.22)] focus-visible:shadow-[0_3px_10px_rgba(37,189,66,0.22)]',
    activeClass:
      'shadow-[inset_0_0_0_1px_#25bd42,0_2px_8px_rgba(37,189,66,0.2)]',
    icon: (
      <svg
        viewBox="0 0 24 24"
        aria-hidden="true"
        className="w-4 h-4 shrink-0 stroke-current fill-none"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="m12 3 9 5-9 5-9-5 9-5Z" />
        <path d="m3 12 9 5 9-5M3 16l9 5 9-5" />
      </svg>
    ),
  },
  {
    id: 'wordbank',
    label: 'Danh sách từ',
    baseClass: 'border-[#9635ed] bg-[#f6edff] text-[#53149a]',
    hoverClass:
      'hover:shadow-[0_3px_10px_rgba(150,53,237,0.22)] focus-visible:shadow-[0_3px_10px_rgba(150,53,237,0.22)]',
    activeClass:
      'shadow-[inset_0_0_0_1px_#9635ed,0_2px_8px_rgba(150,53,237,0.2)]',
    icon: WORDBANK_ICON,
  },
  {
    id: 'video',
    label: 'Video',
    baseClass: 'border-[#0891b2] bg-[#ecfeff] text-[#155e75]',
    hoverClass:
      'hover:shadow-[0_3px_10px_rgba(8,145,178,0.22)] focus-visible:shadow-[0_3px_10px_rgba(8,145,178,0.22)]',
    activeClass:
      'shadow-[inset_0_0_0_1px_#0891b2,0_2px_8px_rgba(8,145,178,0.2)]',
    icon: VIDEO_ICON,
  },
  {
    id: 'game',
    label: 'Game',
    baseClass: 'border-[#ea580c] bg-[#fff7ed] text-[#9a3412]',
    hoverClass:
      'hover:shadow-[0_3px_10px_rgba(234,88,12,0.22)] focus-visible:shadow-[0_3px_10px_rgba(234,88,12,0.22)]',
    activeClass:
      'shadow-[inset_0_0_0_1px_#ea580c,0_2px_8px_rgba(234,88,12,0.2)]',
    icon: (
      <svg
        viewBox="0 0 24 24"
        aria-hidden="true"
        className="w-3.5 h-3.5 xl:w-4 xl:h-4 shrink-0 stroke-current fill-none"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <line x1="6" y1="11" x2="10" y2="11" />
        <line x1="8" y1="9" x2="8" y2="13" />
        <line x1="15" y1="12" x2="15.01" y2="12" />
        <line x1="18" y1="10" x2="18.01" y2="10" />
        <path d="M17.32 5H6.68a4 4 0 0 0-3.978 3.59c-.006.052-.01.101-.017.152C2.604 9.416 2 14.456 2 16a3 3 0 0 0 3 3c1 0 1.5-.5 2-1l1.414-1.414A2 2 0 0 1 9.828 16h4.344a2 2 0 0 1 1.414.586L17 18c.5.5 1 1 2 1a3 3 0 0 0 3-3c0-1.545-.604-6.584-.685-7.258-.007-.05-.011-.1-.017-.151A4 4 0 0 0 17.32 5z" />
      </svg>
    ),
  },
  {
    id: 'leaderboard',
    label: 'Xếp hạng',
    baseClass: 'border-[#d97706] bg-[#fffbeb] text-[#92400e]',
    hoverClass:
      'hover:shadow-[0_3px_10px_rgba(217,119,6,0.22)] focus-visible:shadow-[0_3px_10px_rgba(217,119,6,0.22)]',
    activeClass:
      'shadow-[inset_0_0_0_1px_#d97706,0_2px_8px_rgba(217,119,6,0.2)]',
    icon: LEADERBOARD_ICON,
  },
];

const DICTATION_NAV_ITEMS: NavItemConfig[] = [
  {
    id: 'dictation',
    label: 'Nghe chính tả',
    baseClass: 'border-[#ed2455] bg-[#fff0f4] text-[#a51439]',
    hoverClass:
      'hover:shadow-[0_5px_14px_rgba(237,36,85,0.24)] focus-visible:shadow-[0_5px_14px_rgba(237,36,85,0.24)]',
    activeClass:
      'shadow-[inset_0_0_0_1px_#ed2455,0_3px_10px_rgba(237,36,85,0.2)]',
    icon: HEADPHONES_ICON,
  },
  {
    id: 'cloze',
    label: 'Nghe điền từ',
    baseClass: 'border-[#0878d1] bg-[#e4f5ff] text-[#07539b]',
    hoverClass:
      'hover:shadow-[0_3px_10px_rgba(8,120,209,0.22)] focus-visible:shadow-[0_3px_10px_rgba(8,120,209,0.22)]',
    activeClass:
      'shadow-[inset_0_0_0_1px_#0878d1,0_2px_8px_rgba(8,120,209,0.2)]',
    icon: (
      <svg
        viewBox="0 0 24 24"
        aria-hidden="true"
        className="w-4 h-4 shrink-0 stroke-current fill-none"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M4 7h16M4 12h6m4 0h6M4 17h12" />
        <rect x="10" y="10" width="4" height="4" rx="0.8" />
      </svg>
    ),
  },
  {
    id: 'scramble',
    label: 'Nghe ghép câu',
    baseClass: 'border-[#25bd42] bg-[#edfff0] text-[#087526]',
    hoverClass:
      'hover:shadow-[0_3px_10px_rgba(37,189,66,0.22)] focus-visible:shadow-[0_3px_10px_rgba(37,189,66,0.22)]',
    activeClass:
      'shadow-[inset_0_0_0_1px_#25bd42,0_2px_8px_rgba(37,189,66,0.2)]',
    icon: (
      <svg
        viewBox="0 0 24 24"
        aria-hidden="true"
        className="w-4 h-4 shrink-0 stroke-current fill-none"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <rect x="3" y="4" width="7" height="6" rx="1.5" />
        <rect x="14" y="4" width="7" height="6" rx="1.5" />
        <rect x="6" y="14" width="12" height="6" rx="1.5" />
      </svg>
    ),
  },
  {
    id: 'video',
    label: 'Nghe cả bài',
    baseClass: 'border-[#0891b2] bg-[#ecfeff] text-[#155e75]',
    hoverClass:
      'hover:shadow-[0_3px_10px_rgba(8,145,178,0.22)] focus-visible:shadow-[0_3px_10px_rgba(8,145,178,0.22)]',
    activeClass:
      'shadow-[inset_0_0_0_1px_#0891b2,0_2px_8px_rgba(8,145,178,0.2)]',
    icon: VIDEO_ICON,
  },
  {
    id: 'wordbank',
    label: 'Transcript',
    baseClass: 'border-[#9635ed] bg-[#f6edff] text-[#53149a]',
    hoverClass:
      'hover:shadow-[0_3px_10px_rgba(150,53,237,0.22)] focus-visible:shadow-[0_3px_10px_rgba(150,53,237,0.22)]',
    activeClass:
      'shadow-[inset_0_0_0_1px_#9635ed,0_2px_8px_rgba(150,53,237,0.2)]',
    icon: WORDBANK_ICON,
  },
  {
    id: 'leaderboard',
    label: 'Xếp hạng',
    baseClass: 'border-[#d97706] bg-[#fffbeb] text-[#92400e]',
    hoverClass:
      'hover:shadow-[0_3px_10px_rgba(217,119,6,0.22)] focus-visible:shadow-[0_3px_10px_rgba(217,119,6,0.22)]',
    activeClass:
      'shadow-[inset_0_0_0_1px_#d97706,0_2px_8px_rgba(217,119,6,0.2)]',
    icon: LEADERBOARD_ICON,
  },
];

export function Header({
  mode,
  deckType = 'vocab',
  hasVideo = false,
  hasGrammar = false,
  onModeChange,
  onRestart,
  onGoHome,
  onOpenEpisodes,
}: HeaderProps) {
  const baseNavItems: NavItemConfig[] =
    deckType === 'dictation'
      ? DICTATION_NAV_ITEMS
      : deckType === 'readaloud'
      ? (() => {
          const videoTab = VOCAB_NAV_ITEMS.find((it) => it.id === 'video');
          if (!videoTab) return VOCAB_NAV_ITEMS;
          return [
            { ...videoTab, label: 'Video tập đọc' },
            ...VOCAB_NAV_ITEMS.filter((it) => it.id !== 'video'),
          ];
        })()
      : VOCAB_NAV_ITEMS;
  const withVideoItems = hasVideo
    ? (() => {
        const videoItem: NavItemConfig = {
          id: 'lesson-video',
          label: deckType === 'dictation' ? 'Video' : 'Video bài học',
          baseClass: 'border-[#7c3aed] bg-[#f5f3ff] text-[#5b21b6]',
          hoverClass:
            'hover:shadow-[0_3px_10px_rgba(124,58,237,0.22)] focus-visible:shadow-[0_3px_10px_rgba(124,58,237,0.22)]',
          activeClass:
            'shadow-[inset_0_0_0_1px_#7c3aed,0_2px_8px_rgba(124,58,237,0.2)]',
          icon: LESSON_VIDEO_ICON,
        };
        const insertAfterIdx = baseNavItems.findIndex((it) => it.id === 'video');
        if (insertAfterIdx < 0) return [...baseNavItems, videoItem];
        return [
          ...baseNavItems.slice(0, insertAfterIdx + 1),
          videoItem,
          ...baseNavItems.slice(insertAfterIdx + 1),
        ];
      })()
    : baseNavItems;
  const navItems = hasGrammar
    ? (() => {
        const grammarItem: NavItemConfig = {
          id: 'grammar',
          label: 'Ngữ pháp',
          baseClass: 'border-[#0f9d8a] bg-[#dff6f3] text-[#0b7a6f]',
          hoverClass:
            'hover:shadow-[0_3px_10px_rgba(15,157,138,0.24)] focus-visible:shadow-[0_3px_10px_rgba(15,157,138,0.24)]',
          activeClass:
            'shadow-[inset_0_0_0_1px_#0f9d8a,0_2px_8px_rgba(15,157,138,0.22)]',
          icon: GRAMMAR_ICON,
        };
        const lbIdx = withVideoItems.findIndex((it) => it.id === 'leaderboard');
        if (lbIdx < 0) return [...withVideoItems, grammarItem];
        return [
          ...withVideoItems.slice(0, lbIdx),
          grammarItem,
          ...withVideoItems.slice(lbIdx),
        ];
      })()
    : withVideoItems;
  const homeMode: PracticeMode =
    deckType === 'dictation' ? 'dictation' : deckType === 'readaloud' ? 'video' : 'typing';

  return (
    <header className="bg-white border-b border-slate-200">
      <div className="max-w-[1200px] mx-auto px-3 sm:px-6 py-2.5 sm:py-3 flex items-center justify-between gap-2 xl:gap-4">
        <button
          type="button"
          onClick={() => (onGoHome ? onGoHome() : onModeChange(homeMode))}
          title={onGoHome ? 'Quay về trang chủ Ms. Natalie English School' : 'Ms. Natalie English School'}
          aria-label={onGoHome ? 'Quay về trang chủ Ms. Natalie English School' : 'Ms. Natalie English School'}
          className="inline-flex items-center gap-1.5 text-[14px] lg:text-[13px] xl:text-[17px] font-bold tracking-tight text-[#1769AA] hover:text-[#12558B] whitespace-nowrap shrink-0 text-left transition-colors"
        >
          {onGoHome && (
            <svg
              viewBox="0 0 24 24"
              aria-hidden="true"
              className="w-4 h-4 shrink-0 stroke-current fill-none"
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M3 10.5 12 3l9 7.5" />
              <path d="M5 9.5V20a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9.5" />
            </svg>
          )}
          <span>Ms. Natalie English School</span>
        </button>

        <nav
          aria-label="Điều hướng chế độ luyện tập"
          className="hidden lg:flex items-center justify-center gap-1 xl:gap-1.5"
        >
          {navItems.map((item) => {
            const active = mode === item.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-current={active ? 'page' : undefined}
                onClick={(e) => {
                  if (e.detail > 0) e.currentTarget.blur();
                  onModeChange(item.id);
                }}
                className={`inline-flex items-center justify-center gap-1 xl:gap-1.5 px-2.5 xl:px-3 py-1.5 border-[1.5px] rounded-xl text-[11px] xl:text-[13px] font-bold whitespace-nowrap shrink-0 transition-[transform,box-shadow,background-color] duration-150 ease-out hover:-translate-y-0.5 focus-visible:-translate-y-0.5 focus-visible:outline-none ${item.baseClass} ${item.hoverClass} ${active ? item.activeClass : ''}`}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="flex items-center gap-1.5 xl:gap-2 shrink-0">
          {onOpenEpisodes && (
            <button
              type="button"
              onClick={onOpenEpisodes}
              className="inline-flex items-center gap-1 px-2.5 xl:px-3 py-1.5 text-xs xl:text-sm font-bold text-[#1769AA] bg-sky-50 border border-sky-200 rounded-lg hover:bg-sky-100 transition-colors whitespace-nowrap shrink-0"
            >
              <svg
                viewBox="0 0 24 24"
                aria-hidden="true"
                className="w-3.5 h-3.5 xl:w-4 xl:h-4 shrink-0 stroke-current fill-none"
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <rect x="2" y="4" width="20" height="16" rx="2.5" />
                <path d="M7 4v16M17 4v16M2 12h20" />
              </svg>
              <span>Tập phim</span>
            </button>
          )}
          <button
            type="button"
            onClick={onRestart}
            className="px-2.5 xl:px-3.5 py-1.5 text-xs xl:text-sm font-semibold text-slate-700 bg-slate-100 border border-slate-200 rounded-lg hover:bg-slate-200 hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
          >
            Làm lại từ đầu
          </button>
        </div>
      </div>

      <nav
        aria-label="Điều hướng chế độ luyện tập trên di động"
        className="lg:hidden border-t border-slate-200 bg-slate-50/80 px-3 sm:px-6 py-2 flex flex-wrap items-center justify-center gap-1.5 sm:gap-2"
      >
        {navItems.map((item) => {
          const active = mode === item.id;
          return (
            <button
              key={item.id}
              type="button"
              aria-current={active ? 'page' : undefined}
              onClick={(e) => {
                if (e.detail > 0) e.currentTarget.blur();
                onModeChange(item.id);
              }}
              className={`inline-flex items-center justify-center gap-1.5 px-2.5 sm:px-3 py-1.5 border-[1.5px] rounded-xl text-xs sm:text-sm font-bold whitespace-nowrap shrink-0 transition-[transform,box-shadow,background-color] duration-150 ease-out hover:-translate-y-0.5 focus-visible:-translate-y-0.5 focus-visible:outline-none ${item.baseClass} ${item.hoverClass} ${active ? item.activeClass : ''}`}
            >
              {item.icon}
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>
    </header>
  );
}


