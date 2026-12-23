import { FormEvent, useState } from 'react';
import { AlertCircle, ArrowRight, ClipboardPaste, Link2 } from 'lucide-react';
import { isAiStudioDevHost, toShareUrl } from '../utils/deckCodec';
import { parseDeckLinkInput } from '../utils/recentDeckLinks';

interface LinkOnlyGateProps {
  onOpenPath: (path: string) => void;
  onOpenAdmin: () => void;
}

export function LinkOnlyGate({ onOpenPath, onOpenAdmin }: LinkOnlyGateProps) {
  const [linkInput, setLinkInput] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const handleOpenLink = (e: FormEvent) => {
    e.preventDefault();
    const parsed = parseDeckLinkInput(linkInput);
    if ('error' in parsed) {
      setErrorMsg(parsed.error);
      return;
    }
    setErrorMsg('');
    setLinkInput('');
    if (isAiStudioDevHost()) {
      window.location.assign(toShareUrl(parsed.path));
      return;
    }
    onOpenPath(parsed.path);
  };

  const handlePaste = async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (text) {
        setLinkInput(text.trim());
        setErrorMsg('');
      }
    } catch {
      setErrorMsg('Không đọc được clipboard — hãy dán trực tiếp vào ô bên trái.');
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-[#1A3A5C]">
      <main className="flex-1 flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-[440px] bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-sm space-y-5">
          <div className="space-y-1.5">
            <p className="text-xs font-bold tracking-wide text-[#1769AA]">
              Ms. Natalie English School
            </p>
            <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-[#1A3A5C]">
              Mở bài học bằng link giáo viên gửi
            </h1>
            <p className="text-sm text-slate-600 leading-relaxed">
              Hãy bấm trực tiếp vào đường link bài học cô giáo gửi, hoặc dán link vào ô bên dưới.
            </p>
          </div>

          <form onSubmit={handleOpenLink} noValidate className="space-y-3">
            <div className="flex items-center gap-2 bg-slate-50 border border-slate-300 rounded-xl px-3 h-11 focus-within:border-[#1769AA] focus-within:ring-2 focus-within:ring-[#1769AA]/15 transition-all">
              <Link2 className="w-4 h-4 text-slate-400 shrink-0" aria-hidden="true" />
              <input
                id="teacher-deck-link"
                type="text"
                value={linkInput}
                onChange={(e) => {
                  setLinkInput(e.target.value);
                  if (errorMsg) setErrorMsg('');
                }}
                placeholder="Dán link hoặc mã bài học..."
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                className="flex-1 min-w-0 bg-transparent text-sm text-[#1A3A5C] placeholder:text-slate-400 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => void handlePaste()}
                title="Dán từ clipboard"
                aria-label="Dán từ clipboard"
                className="p-1.5 rounded-lg text-slate-400 hover:text-[#1769AA] hover:bg-sky-50 transition-colors shrink-0"
              >
                <ClipboardPaste className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            {errorMsg && (
              <p role="alert" className="flex items-center gap-1.5 text-xs font-medium text-rose-600">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{errorMsg}</span>
              </p>
            )}

            <button
              type="submit"
              className="w-full h-11 rounded-xl bg-[#1769AA] hover:bg-[#12558B] text-white text-sm font-bold inline-flex items-center justify-center gap-1.5 transition-colors"
            >
              Mở bài
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </form>

          <div className="pt-3 border-t border-slate-100 text-center">
            <button
              type="button"
              onClick={onOpenAdmin}
              className="text-xs font-semibold text-slate-500 hover:text-[#1769AA] transition-colors"
            >
              Trang giáo viên (Admin)
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}
