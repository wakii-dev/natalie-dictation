import { useEffect, useMemo, useState } from 'react';
import { Check, Copy, FileText, Printer, Star, X } from 'lucide-react';
import type { VocabItem } from '../data/flyersDecks';
import {
  type ClozeDifficulty,
  buildClozeSegments,
  normalizeWordToken,
} from '../utils/passageParser';

interface WorksheetExportModalProps {
  open: boolean;
  onClose: () => void;
  deckTitle: string;
  items: VocabItem[];
  starredIds: string[];
  initialDifficulty?: ClozeDifficulty;
}

const DIFF_LABELS: Record<ClozeDifficulty, string> = {
  easy: 'Dễ',
  medium: 'Vừa',
  hard: 'Khó',
};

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

export function WorksheetExportModal({
  open,
  onClose,
  deckTitle,
  items,
  starredIds,
  initialDifficulty = 'medium',
}: WorksheetExportModalProps) {
  const [difficulty, setDifficulty] = useState<ClozeDifficulty>(initialDifficulty);
  const [onlyStarred, setOnlyStarred] = useState(false);
  const [includeVi, setIncludeVi] = useState(true);
  const [includeWordBank, setIncludeWordBank] = useState(true);
  const [includeAnswerKey, setIncludeAnswerKey] = useState(true);
  const [copiedMode, setCopiedMode] = useState<'quiz' | 'key' | null>(null);

  useEffect(() => {
    if (open) {
      setDifficulty(initialDifficulty);
      setCopiedMode(null);
    }
  }, [initialDifficulty, open]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose, open]);

  const starredSet = useMemo(() => new Set(starredIds), [starredIds]);

  const sourceItems = useMemo(() => {
    if (onlyStarred && starredSet.size > 0) {
      return items.filter((it) => starredSet.has(it.id));
    }
    return items;
  }, [items, onlyStarred, starredSet]);

  const worksheetRows = useMemo(() => {
    return sourceItems.map((item, idx) => {
      const cloze = buildClozeSegments(item, difficulty);
      return {
        num: idx + 1,
        item,
        segments: cloze.segments,
        answers: cloze.answers,
      };
    });
  }, [difficulty, sourceItems]);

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
    return seededSortWords(Array.from(map.values()), `${deckTitle}:${difficulty}`);
  }, [deckTitle, difficulty, worksheetRows]);

  if (!open) return null;

  const buildPlainQuizText = () => {
    const lines: string[] = [
      `PHIẾU BÀI TẬP ĐIỀN TỪ — ${deckTitle.toUpperCase()}`,
      `Độ khó: ${DIFF_LABELS[difficulty]} | Số câu: ${worksheetRows.length}`,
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
      `ĐÁP ÁN — ${deckTitle.toUpperCase()} (${DIFF_LABELS[difficulty]})`,
      '',
    ];
    for (const row of worksheetRows) {
      const ansText = row.answers.map((a, i) => `(${i + 1}) ${a}`).join(', ');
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

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Xuất phiếu bài tập điền từ"
      className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-3 sm:p-5 print:static print:bg-white print:p-0"
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl max-h-[92vh] flex flex-col rounded-2xl bg-white border border-slate-200 shadow-2xl overflow-hidden print:max-h-none print:border-none print:shadow-none print:overflow-visible"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-4 sm:px-6 py-3.5 border-b border-slate-200 bg-slate-50 print:hidden">
          <div className="flex items-center gap-2 min-w-0">
            <FileText className="w-5 h-5 text-[#1769AA] shrink-0" />
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-bold text-slate-900 truncate">
                Xuất phiếu bài tập điền từ
              </h2>
              <p className="text-xs text-slate-500 truncate">
                {deckTitle} · {worksheetRows.length} câu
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
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 sm:px-6 py-3 border-b border-slate-100 bg-white print:hidden">
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center p-0.5 rounded-lg bg-slate-100 border border-slate-200">
              {(['easy', 'medium', 'hard'] as const).map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setDifficulty(d)}
                  className={`px-2.5 py-1 rounded-md text-xs font-bold transition-colors ${
                    difficulty === d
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

        {/* Printable paper preview */}
        <div className="flex-1 overflow-y-auto bg-slate-100 p-4 sm:p-6 print:overflow-visible print:bg-white print:p-0">
          <div
            id="printable-worksheet-sheet"
            className="mx-auto max-w-3xl bg-white border border-slate-200 rounded-xl shadow-xs p-6 sm:p-8 text-slate-900 space-y-5 print:max-w-none print:border-none print:rounded-none print:shadow-none print:p-0"
          >
            <div className="border-b-2 border-slate-800 pb-3 space-y-2">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    Phiếu bài tập nghe điền từ · Mức độ: {DIFF_LABELS[difficulty]}
                  </p>
                  <h3 className="text-lg sm:text-xl font-bold text-slate-900 mt-0.5">
                    {deckTitle}
                  </h3>
                </div>
                <span className="px-2.5 py-1 rounded-md border border-slate-300 text-xs font-mono font-bold text-slate-700 shrink-0">
                  {worksheetRows.length} câu
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-x-6 gap-y-1 text-xs text-slate-700 pt-1">
                <span>Họ tên: ___________________________________</span>
                <span>Lớp: _____________</span>
                <span>Ngày: ____/____/______</span>
              </div>
            </div>

            {includeWordBank && wordBank.length > 0 && (
              <div className="rounded-lg border border-dashed border-slate-400 bg-slate-50 p-3 print:bg-white">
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
                <li key={row.item.id} className="space-y-0.5">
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

            {includeAnswerKey && (
              <div className="worksheet-page-break border-t-2 border-dashed border-slate-300 pt-5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="text-sm font-bold uppercase tracking-wider text-slate-800">
                    Đáp án (Answer Key) — {deckTitle}
                  </h4>
                  <span className="text-xs font-semibold text-slate-500">
                    Mức độ: {DIFF_LABELS[difficulty]}
                  </span>
                </div>
                <ol className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1.5 text-xs text-slate-700">
                  {worksheetRows.map((row) => (
                    <li key={`key-${row.item.id}`} className="flex items-baseline gap-1.5">
                      <span className="font-mono font-bold text-slate-900 shrink-0">
                        {row.num}.
                      </span>
                      <span className="font-bold text-emerald-800">
                        {row.answers.join(', ')}
                      </span>
                    </li>
                  ))}
                </ol>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
