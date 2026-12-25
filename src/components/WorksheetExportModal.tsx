import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Check,
  Copy,
  Eraser,
  Eye,
  FileText,
  MousePointerClick,
  Printer,
  RotateCcw,
  Star,
  X,
} from 'lucide-react';
import type { VocabItem } from '../data/flyersDecks';
import {
  type ClozeDifficulty,
  type ClozeSegment,
  buildClozeSegments,
  normalizeWordToken,
  pickClozeTargets,
} from '../utils/passageParser';

interface WorksheetExportModalProps {
  open: boolean;
  onClose: () => void;
  deckId?: string;
  deckTitle: string;
  items: VocabItem[];
  starredIds: string[];
  initialDifficulty?: ClozeDifficulty;
}

interface ParsedWordToken {
  kind: 'space' | 'punct' | 'word';
  raw: string;
  lead: string;
  core: string;
  trail: string;
  tokenIdx?: number;
}

interface SavedWorksheetConfig {
  manualBlanks: Record<string, number[]>;
  distractorsText: string;
  difficulty: ClozeDifficulty;
}

const DIFF_LABELS: Record<ClozeDifficulty, string> = {
  easy: 'Dễ',
  medium: 'Vừa',
  hard: 'Khó',
};

const STORAGE_PREFIX = 'flyers_worksheet_custom_v1:';

function tokenizeSentenceWords(text: string): ParsedWordToken[] {
  const parts = text.split(/(\s+)/);
  const out: ParsedWordToken[] = [];
  let wordCounter = 0;

  for (const tok of parts) {
    if (!tok) continue;
    if (/^\s+$/.test(tok)) {
      out.push({ kind: 'space', raw: tok, lead: '', core: '', trail: '' });
      continue;
    }
    const match = tok.match(
      /^([^A-Za-z0-9']*)([A-Za-z0-9']+(?:[-'][A-Za-z0-9']+)*)([^A-Za-z0-9']*)$/
    );
    if (!match) {
      out.push({ kind: 'punct', raw: tok, lead: '', core: '', trail: '' });
      continue;
    }
    const [, lead, core, trail] = match;
    out.push({
      kind: 'word',
      raw: tok,
      lead,
      core,
      trail,
      tokenIdx: wordCounter,
    });
    wordCounter += 1;
  }

  return out;
}

function getAutoBlankIndicesForItem(
  item: VocabItem,
  difficulty: ClozeDifficulty
): number[] {
  const targets = pickClozeTargets(item, difficulty).map((t) => normalizeWordToken(t));
  const usedTargets = new Set<number>();
  const tokens = tokenizeSentenceWords(item.en);
  const picked: number[] = [];

  for (const tok of tokens) {
    if (tok.kind !== 'word' || tok.tokenIdx === undefined) continue;
    const normCore = normalizeWordToken(tok.core);
    const tIdx = targets.findIndex((t, i) => !usedTargets.has(i) && t === normCore);
    if (tIdx !== -1) {
      usedTargets.add(tIdx);
      picked.push(tok.tokenIdx);
    }
  }

  // Match buildClozeSegments fallback when sentence is very short
  if (picked.length === 0) {
    const wordTokens = tokens.filter((t) => t.kind === 'word' && t.tokenIdx !== undefined);
    const last = wordTokens[wordTokens.length - 1];
    if (last?.tokenIdx !== undefined) {
      picked.push(last.tokenIdx);
    }
  }

  return picked;
}

function buildSegmentsFromIndices(
  item: VocabItem,
  selectedIndices: number[]
): { segments: ClozeSegment[]; answers: string[] } {
  const selectedSet = new Set(selectedIndices);
  const tokens = tokenizeSentenceWords(item.en);
  const segments: ClozeSegment[] = [];
  const answers: string[] = [];

  for (const tok of tokens) {
    if (tok.kind !== 'word' || tok.tokenIdx === undefined) {
      segments.push({ type: 'text', content: tok.raw });
      continue;
    }
    if (selectedSet.has(tok.tokenIdx)) {
      if (tok.lead) segments.push({ type: 'text', content: tok.lead });
      const blankIndex = answers.length;
      answers.push(tok.core);
      segments.push({
        type: 'blank',
        content: tok.core,
        blankIndex,
        expected: tok.core,
      });
      if (tok.trail) segments.push({ type: 'text', content: tok.trail });
    } else {
      segments.push({ type: 'text', content: tok.raw });
    }
  }

  return { segments, answers };
}

function seededSortWords(words: string[], seedText: string): string[] {
  const hash = (s: string) => {
    let h = 2166136261;
    for (let i = 0; i < s.length; i += 1) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  };
  return [...words].sort((a, b) => hash(`${seedText}:${a}`) - hash(`${seedText}:${b}`));
}

function loadSavedConfig(storageKey: string): SavedWorksheetConfig | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(storageKey);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SavedWorksheetConfig;
    if (!parsed || typeof parsed !== 'object' || !parsed.manualBlanks) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function WorksheetExportModal({
  open,
  onClose,
  deckId,
  deckTitle,
  items,
  starredIds,
  initialDifficulty = 'medium',
}: WorksheetExportModalProps) {
  const storageKey = `${STORAGE_PREFIX}${deckId || deckTitle}`;
  const [difficulty, setDifficulty] = useState<ClozeDifficulty>(initialDifficulty);
  const [viewMode, setViewMode] = useState<'preview' | 'pick'>('preview');
  const [onlyStarred, setOnlyStarred] = useState(false);
  const [includeVi, setIncludeVi] = useState(true);
  const [includeWordBank, setIncludeWordBank] = useState(true);
  const [includeAnswerKey, setIncludeAnswerKey] = useState(true);
  const [manualBlanks, setManualBlanks] = useState<Record<string, number[]> | null>(null);
  const [distractorsText, setDistractorsText] = useState('');
  const [copiedMode, setCopiedMode] = useState<'quiz' | 'key' | null>(null);

  useEffect(() => {
    if (!open) return;
    const saved = loadSavedConfig(storageKey);
    if (saved) {
      setManualBlanks(saved.manualBlanks);
      setDistractorsText(saved.distractorsText || '');
      setDifficulty(saved.difficulty || initialDifficulty);
    } else {
      setManualBlanks(null);
      setDistractorsText('');
      setDifficulty(initialDifficulty);
    }
    setViewMode('preview');
    setCopiedMode(null);
  }, [initialDifficulty, open, storageKey]);

  // Persist custom blanks and distractors per deck automatically
  useEffect(() => {
    if (!open || typeof window === 'undefined') return;
    if (manualBlanks === null && !distractorsText.trim()) {
      try {
        window.localStorage.removeItem(storageKey);
      } catch {
        // ignore storage errors
      }
      return;
    }
    try {
      const payload: SavedWorksheetConfig = {
        manualBlanks: manualBlanks ?? {},
        distractorsText,
        difficulty,
      };
      window.localStorage.setItem(storageKey, JSON.stringify(payload));
    } catch {
      // ignore quota errors
    }
  }, [difficulty, distractorsText, manualBlanks, open, storageKey]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose, open]);

  useEffect(() => {
    if (!open || typeof document === 'undefined') return;
    document.body.classList.add('printing-worksheet');
    return () => {
      document.body.classList.remove('printing-worksheet');
    };
  }, [open]);

  const starredSet = useMemo(() => new Set(starredIds), [starredIds]);

  const sourceItems = useMemo(() => {
    if (onlyStarred && starredSet.size > 0) {
      return items.filter((it) => starredSet.has(it.id));
    }
    return items;
  }, [items, onlyStarred, starredSet]);

  const isCustomMode = manualBlanks !== null;

  const ensureManualBase = (): Record<string, number[]> => {
    if (manualBlanks !== null) return manualBlanks;
    const seeded: Record<string, number[]> = {};
    for (const item of items) {
      seeded[item.id] = getAutoBlankIndicesForItem(item, difficulty);
    }
    return seeded;
  };

  const handleToggleWordBlank = (itemId: string, tokenIdx: number) => {
    const base = ensureManualBase();
    const cur = new Set(base[itemId] ?? []);
    if (cur.has(tokenIdx)) {
      cur.delete(tokenIdx);
    } else {
      cur.add(tokenIdx);
    }
    setManualBlanks({
      ...base,
      [itemId]: Array.from(cur).sort((a, b) => a - b),
    });
  };

  const handleClearItemBlanks = (itemId: string) => {
    const base = ensureManualBase();
    setManualBlanks({
      ...base,
      [itemId]: [],
    });
  };

  const handleResetItemAuto = (item: VocabItem) => {
    const base = ensureManualBase();
    setManualBlanks({
      ...base,
      [item.id]: getAutoBlankIndicesForItem(item, difficulty),
    });
  };

  const handleApplyDifficultyPreset = (nextDiff: ClozeDifficulty) => {
    setDifficulty(nextDiff);
    // Reset to automatic picks for that difficulty so the preset takes visible effect
    setManualBlanks(null);
  };

  const handleResetAllAuto = () => {
    setManualBlanks(null);
  };

  const handleClearAllBlanks = () => {
    const empty: Record<string, number[]> = {};
    for (const item of items) {
      empty[item.id] = [];
    }
    setManualBlanks(empty);
  };

  const worksheetRows = useMemo(() => {
    return sourceItems.map((item, idx) => {
      const tokens = tokenizeSentenceWords(item.en);
      if (manualBlanks !== null) {
        const picked = manualBlanks[item.id] ?? getAutoBlankIndicesForItem(item, difficulty);
        const cloze = buildSegmentsFromIndices(item, picked);
        return {
          num: idx + 1,
          item,
          tokens,
          selectedIndices: picked,
          segments: cloze.segments,
          answers: cloze.answers,
        };
      }
      const autoPicked = getAutoBlankIndicesForItem(item, difficulty);
      const cloze = buildClozeSegments(item, difficulty);
      return {
        num: idx + 1,
        item,
        tokens,
        selectedIndices: autoPicked,
        segments: cloze.segments,
        answers: cloze.answers,
      };
    });
  }, [difficulty, manualBlanks, sourceItems]);

  const totalBlanksCount = useMemo(
    () => worksheetRows.reduce((sum, row) => sum + row.answers.length, 0),
    [worksheetRows]
  );

  const extraDistractors = useMemo(() => {
    return distractorsText
      .split(/[,\n;]+/)
      .map((w) => w.trim())
      .filter(Boolean);
  }, [distractorsText]);

  const wordBank = useMemo(() => {
    const map = new Map<string, string>();
    for (const row of worksheetRows) {
      for (const ans of row.answers) {
        const norm = normalizeWordToken(ans);
        if (norm && !map.has(norm)) {
          map.set(norm, ans.toLowerCase());
        }
      }
    }
    for (const extra of extraDistractors) {
      const norm = normalizeWordToken(extra) || extra.toLowerCase();
      if (norm && !map.has(norm)) {
        map.set(norm, extra.toLowerCase());
      }
    }
    return seededSortWords(Array.from(map.values()), `${deckTitle}:${difficulty}`);
  }, [deckTitle, difficulty, extraDistractors, worksheetRows]);

  if (!open) return null;

  const buildPlainQuizText = () => {
    const lines: string[] = [
      `PHIẾU BÀI TẬP ĐIỀN TỪ — ${deckTitle.toUpperCase()}`,
      `Số câu: ${worksheetRows.length} | Tổng ô trống: ${totalBlanksCount}${isCustomMode ? ' (Tự chọn)' : ` | Mức độ: ${DIFF_LABELS[difficulty]}`}`,
      `Họ tên: ________________________   Lớp: __________   Ngày: ____/____/______`,
      '',
    ];
    if (includeWordBank && wordBank.length > 0) {
      lines.push(`Word Bank: ${wordBank.join('  •  ')}`);
      lines.push('');
    }
    for (const row of worksheetRows) {
      const sentence = row.segments
        .map((seg) =>
          seg.type === 'blank' && seg.expected
            ? `(${seg.blankIndex !== undefined ? seg.blankIndex + 1 : ''}) ${'_'.repeat(
                Math.max(5, Math.min(14, seg.expected.length + 2))
              )}`
            : seg.content
        )
        .join('');
      const speakerPrefix = row.item.speaker ? `${row.item.speaker}: ` : '';
      lines.push(`${row.num}. ${speakerPrefix}${sentence}`);
      if (includeVi && row.item.vi) {
        lines.push(`   (${row.item.vi})`);
      }
    }
    return lines.join('\n');
  };

  const buildPlainAnswerKeyText = () => {
    const lines: string[] = [
      `ĐÁP ÁN — ${deckTitle.toUpperCase()} (${isCustomMode ? 'Tự chọn' : DIFF_LABELS[difficulty]})`,
      '',
    ];
    for (const row of worksheetRows) {
      const ansText =
        row.answers.length > 0
          ? row.answers.map((a, i) => `(${i + 1}) ${a}`).join(', ')
          : '(chưa đục lỗ)';
      lines.push(`${row.num}. ${ansText} — ${row.item.en}`);
    }
    return lines.join('\n');
  };

  const handleCopy = async (kind: 'quiz' | 'key') => {
    const payload = kind === 'quiz' ? buildPlainQuizText() : buildPlainAnswerKeyText();
    try {
      await navigator.clipboard.writeText(payload);
      setCopiedMode(kind);
      window.setTimeout(() => setCopiedMode((prev) => (prev === kind ? null : prev)), 2000);
    } catch {
      // Clipboard fallback ignored if blocked by browser
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const worksheetSheetContent = (
    <div className="mx-auto max-w-3xl bg-white border border-slate-200 rounded-xl shadow-xs p-6 sm:p-8 text-slate-900 space-y-5 print:max-w-none print:border-none print:rounded-none print:shadow-none print:p-0 print:space-y-0">
      <div className="worksheet-print-frame">
        <div className="worksheet-print-spacer-head" aria-hidden="true">
          <div className="worksheet-print-spacer-row">
            <div className="worksheet-print-spacer-cell" />
          </div>
        </div>
        <div className="worksheet-print-body-group">
          <div className="worksheet-print-body-row">
            <div className="worksheet-print-body-cell">
              <div className="space-y-5">
      <div className="border-b-2 border-slate-800 pb-3 space-y-2">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Phiếu bài tập nghe điền từ ·{' '}
              {isCustomMode ? 'Giáo viên tự chọn từ' : `Mức độ: ${DIFF_LABELS[difficulty]}`}
            </p>
            <h3 className="text-lg sm:text-xl font-bold text-slate-900 mt-0.5">
              {deckTitle}
            </h3>
          </div>
          <span className="px-2.5 py-1 rounded-md border border-slate-300 text-xs font-mono font-bold text-slate-700 shrink-0">
            {worksheetRows.length} câu · {totalBlanksCount} ô
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-1 text-xs text-slate-700 pt-1">
          <span>Họ tên: ___________________________________</span>
          <span>Lớp: _____________</span>
          <span>Ngày: ____/____/______</span>
        </div>
      </div>

      {includeWordBank && wordBank.length > 0 && (
        <div className="worksheet-print-item rounded-lg border border-dashed border-slate-400 bg-slate-50 p-3 print:bg-white">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-1.5">
            Word Bank (Ngân hàng từ)
          </p>
          <div className="flex flex-wrap gap-1.5">
            {wordBank.map((w) => (
              <span
                key={w}
                className="px-2 py-0.5 rounded bg-white border border-slate-300 text-xs font-semibold text-slate-800"
              >
                {w}
              </span>
            ))}
          </div>
        </div>
      )}

      <ol className="space-y-3 text-sm leading-relaxed">
        {worksheetRows.map((row) => (
          <li key={row.item.id} className="worksheet-print-item space-y-0.5">
            <div className="flex items-baseline gap-2">
              <span className="font-mono font-bold text-slate-700 text-xs w-6 shrink-0">
                {row.num}.
              </span>
              <div className="flex-1">
                {row.item.speaker && (
                  <span className="font-bold text-slate-800 mr-1">
                    {row.item.speaker}:
                  </span>
                )}
                {row.segments.map((seg, i) =>
                  seg.type === 'blank' && seg.expected ? (
                    <span
                      key={`bl-${i}`}
                      className="inline-block mx-1 border-b border-slate-800 text-center font-mono text-[11px] text-slate-500 align-baseline px-1"
                    >
                      ({(seg.blankIndex ?? 0) + 1}){' '}
                      {'\u00A0'.repeat(Math.max(6, Math.min(16, seg.expected.length + 2)))}
                    </span>
                  ) : (
                    <span key={`tx-${i}`}>{seg.content}</span>
                  )
                )}
              </div>
            </div>
            {includeVi && row.item.vi && (
              <p className="pl-8 text-xs italic text-slate-500">{row.item.vi}</p>
            )}
          </li>
        ))}
      </ol>
              </div>
            </div>
          </div>
        </div>
        <div className="worksheet-print-spacer-foot" aria-hidden="true">
          <div className="worksheet-print-spacer-row">
            <div className="worksheet-print-spacer-cell" />
          </div>
        </div>
      </div>

      {includeAnswerKey && (
        <div className="worksheet-page-break worksheet-print-frame border-t-2 border-dashed border-slate-300 pt-5 print:border-t-0 print:pt-0">
          <div className="worksheet-print-spacer-head" aria-hidden="true">
            <div className="worksheet-print-spacer-row">
              <div className="worksheet-print-spacer-cell" />
            </div>
          </div>
          <div className="worksheet-print-body-group">
            <div className="worksheet-print-body-row">
              <div className="worksheet-print-body-cell">
                <div className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h4 className="text-sm font-bold uppercase tracking-wider text-slate-800">
              Đáp án (Answer Key) — {deckTitle}
            </h4>
            <span className="text-xs font-semibold text-slate-500">
              {isCustomMode ? 'Tự chọn' : `Mức độ: ${DIFF_LABELS[difficulty]}`}
            </span>
          </div>
          <ol className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1.5 text-xs text-slate-700">
            {worksheetRows.map((row) => (
              <li key={`key-${row.item.id}`} className="worksheet-print-item flex items-baseline gap-1.5">
                <span className="font-mono font-bold text-slate-900 shrink-0">
                  {row.num}.
                </span>
                <span className="font-bold text-emerald-800">
                  {row.answers.length > 0 ? row.answers.join(', ') : '—'}
                </span>
              </li>
            ))}
          </ol>
                </div>
              </div>
            </div>
          </div>
          <div className="worksheet-print-spacer-foot" aria-hidden="true">
            <div className="worksheet-print-spacer-row">
              <div className="worksheet-print-spacer-cell" />
            </div>
          </div>
        </div>
      )}
    </div>
  );

  return (
    <>
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Xuất phiếu bài tập điền từ"
        className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-3 sm:p-5 print:hidden"
        onClick={onClose}
      >
        <div
          className="w-full max-w-4xl max-h-[92vh] flex flex-col rounded-2xl bg-white border border-slate-200 shadow-2xl overflow-hidden"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="flex items-center justify-between gap-3 px-4 sm:px-6 py-3.5 border-b border-slate-200 bg-slate-50">
            <div className="flex items-center gap-2 min-w-0">
              <FileText className="w-5 h-5 text-[#1769AA] shrink-0" />
              <div className="min-w-0">
                <h2 className="text-sm sm:text-base font-bold text-slate-900 truncate">
                  Xuất phiếu bài tập điền từ
                </h2>
                <p className="text-xs text-slate-500 truncate">
                  {deckTitle} · {worksheetRows.length} câu · {totalBlanksCount} ô trống
                  {isCustomMode ? ' · Tự chọn (đã lưu)' : ''}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Đóng"
              className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-200/70 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Options bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 px-4 sm:px-6 py-3 border-b border-slate-100 bg-white">
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex items-center p-0.5 rounded-lg bg-slate-100 border border-slate-200">
                <button
                  type="button"
                  onClick={() => setViewMode('preview')}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-bold transition-colors whitespace-nowrap ${
                    viewMode === 'preview'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Eye className="w-3.5 h-3.5" />
                  Xem trước
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('pick')}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-bold transition-colors whitespace-nowrap ${
                    viewMode === 'pick'
                      ? 'bg-amber-400 text-slate-950 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <MousePointerClick className="w-3.5 h-3.5" />
                  Chọn từ đục lỗ
                </button>
              </div>

              <div className="inline-flex items-center p-0.5 rounded-lg bg-slate-100 border border-slate-200">
                {(['easy', 'medium', 'hard'] as const).map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => handleApplyDifficultyPreset(d)}
                    title={`Tự động chọn từ mức ${DIFF_LABELS[d]}`}
                    className={`px-2.5 py-1 rounded-md text-xs font-bold transition-colors ${
                      !isCustomMode && difficulty === d
                        ? 'bg-[#1769AA] text-white'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {DIFF_LABELS[d]}
                  </button>
                ))}
              </div>

              <label className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-700 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={includeVi}
                  onChange={(e) => setIncludeVi(e.target.checked)}
                  className="accent-[#1769AA]"
                />
                Nghĩa Việt
              </label>

              <label className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-700 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={includeWordBank}
                  onChange={(e) => setIncludeWordBank(e.target.checked)}
                  className="accent-[#1769AA]"
                />
                Word Bank
              </label>

              <label className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-700 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={includeAnswerKey}
                  onChange={(e) => setIncludeAnswerKey(e.target.checked)}
                  className="accent-[#1769AA]"
                />
                Trang đáp án
              </label>

              {starredSet.size > 0 && (
                <label className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-50 border border-amber-300 text-xs font-bold text-amber-900 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={onlyStarred}
                    onChange={(e) => setOnlyStarred(e.target.checked)}
                    className="accent-amber-600"
                  />
                  <Star className="w-3 h-3 fill-amber-400 text-amber-500" />
                  Chỉ câu đã lưu ({starredSet.size})
                </label>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => void handleCopy('quiz')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-bold text-slate-800 transition-colors"
              >
                {copiedMode === 'quiz' ? (
                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
                <span>{copiedMode === 'quiz' ? 'Đã copy đề' : 'Copy đề'}</span>
              </button>

              <button
                type="button"
                onClick={() => void handleCopy('key')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-bold text-slate-800 transition-colors"
              >
                {copiedMode === 'key' ? (
                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
                <span>{copiedMode === 'key' ? 'Đã copy đáp án' : 'Copy đáp án'}</span>
              </button>

              <button
                type="button"
                onClick={handlePrint}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#1769AA] hover:bg-[#12558a] text-white text-xs font-bold transition-colors"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>In / Lưu PDF</span>
              </button>
            </div>
          </div>

          {/* Picker helper bar */}
          {viewMode === 'pick' && (
            <div className="px-4 sm:px-6 py-2.5 bg-amber-50/90 border-b border-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-bold text-amber-950">
                  Bấm trực tiếp vào từ để đục lỗ hoặc bỏ đục lỗ.
                </span>
                <button
                  type="button"
                  onClick={handleResetAllAuto}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-white border border-amber-300 text-amber-900 font-bold hover:bg-amber-100 transition-colors"
                >
                  <RotateCcw className="w-3 h-3" />
                  Tự động ({DIFF_LABELS[difficulty]})
                </button>
                <button
                  type="button"
                  onClick={handleClearAllBlanks}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-white border border-rose-200 text-rose-700 font-bold hover:bg-rose-50 transition-colors"
                >
                  <Eraser className="w-3 h-3" />
                  Xoá hết ô trống
                </button>
              </div>

              {includeWordBank && (
                <div className="flex items-center gap-1.5 min-w-0 sm:w-72">
                  <label
                    htmlFor="worksheet-distractors"
                    className="font-bold text-amber-950 whitespace-nowrap shrink-0"
                  >
                    Từ nhiễu:
                  </label>
                  <input
                    id="worksheet-distractors"
                    type="text"
                    value={distractorsText}
                    onChange={(e) => setDistractorsText(e.target.value)}
                    placeholder="vd: quickly, forest, went"
                    className="flex-1 min-w-0 h-7 px-2 rounded-md bg-white border border-amber-300 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-[#1769AA]"
                  />
                </div>
              )}
            </div>
          )}

          {/* Interactive Word Picker view */}
          {viewMode === 'pick' && (
            <div className="flex-1 overflow-y-auto bg-slate-50 p-4 sm:p-6 space-y-2.5">
              {worksheetRows.map((row) => {
                const selectedSet = new Set(row.selectedIndices);
                let blankNum = 0;
                return (
                  <div
                    key={`pick-${row.item.id}`}
                    className="bg-white border border-slate-200 rounded-xl px-3.5 py-3 space-y-1.5 shadow-xs"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-baseline gap-2 flex-1 min-w-0">
                        <span className="font-mono font-bold text-slate-500 text-xs w-6 shrink-0">
                          {row.num}.
                        </span>
                        <div className="flex flex-wrap items-center gap-y-1.5 leading-snug text-sm">
                          {row.item.speaker && (
                            <span className="font-bold text-slate-800 mr-1.5">
                              {row.item.speaker}:
                            </span>
                          )}
                          {row.tokens.map((tok, i) => {
                            if (tok.kind === 'space') {
                              return <span key={`sp-${i}`} className="w-1" />;
                            }
                            if (tok.kind === 'punct' || tok.tokenIdx === undefined) {
                              return (
                                <span key={`pt-${i}`} className="text-slate-600">
                                  {tok.raw}
                                </span>
                              );
                            }
                            const isSelected = selectedSet.has(tok.tokenIdx);
                            const currentBlankNo = isSelected ? ++blankNum : 0;
                            return (
                              <span key={`wd-${i}`} className="inline-flex items-baseline">
                                {tok.lead && <span className="text-slate-600">{tok.lead}</span>}
                                <button
                                  type="button"
                                  onClick={() => handleToggleWordBlank(row.item.id, tok.tokenIdx!)}
                                  aria-pressed={isSelected}
                                  className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md border text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
                                    isSelected
                                      ? 'bg-amber-300 border-amber-600 text-slate-950 shadow-xs'
                                      : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-sky-50 hover:border-[#1769AA] hover:text-[#1769AA]'
                                  }`}
                                >
                                  {isSelected && (
                                    <span className="text-[10px] font-mono font-bold text-amber-950 bg-white/80 rounded px-1">
                                      {currentBlankNo}
                                    </span>
                                  )}
                                  <span>{tok.core}</span>
                                </button>
                                {tok.trail && <span className="text-slate-600">{tok.trail}</span>}
                              </span>
                            );
                          })}
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full tabular-nums ${
                            row.selectedIndices.length > 0
                              ? 'bg-amber-100 text-amber-900'
                              : 'bg-slate-100 text-slate-500'
                          }`}
                        >
                          {row.selectedIndices.length} ô
                        </span>
                        <button
                          type="button"
                          onClick={() => handleResetItemAuto(row.item)}
                          title="Chọn lại tự động cho câu này"
                          className="p-1 rounded-md text-slate-400 hover:text-[#1769AA] hover:bg-sky-50 transition-colors"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleClearItemBlanks(row.item.id)}
                          title="Bỏ chọn hết ô trống câu này"
                          className="p-1 rounded-md text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                        >
                          <Eraser className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                    {includeVi && row.item.vi && (
                      <p className="pl-8 text-xs italic text-slate-500">{row.item.vi}</p>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {/* On-screen printable paper preview */}
          {viewMode === 'preview' && (
            <div className="flex-1 overflow-y-auto bg-slate-100 p-4 sm:p-6">
              {worksheetSheetContent}
            </div>
          )}
        </div>
      </div>

      {/* Direct child of <body> used exclusively when printing — prevents blank page 1 */}
      {typeof document !== 'undefined' &&
        createPortal(
          <div id="printable-worksheet-portal" className="hidden print:block">
            {worksheetSheetContent}
          </div>,
          document.body
        )}
    </>
  );
}
