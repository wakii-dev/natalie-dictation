import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  Lightbulb,
  ListChecks,
  MessageSquareQuote,
  PlayCircle,
  RotateCcw,
  Sparkles,
  Table2,
  Volume2,
  XCircle,
} from 'lucide-react';
import { type EpisodeGrammarLesson } from '../data/grammarLessons';
import { SCENE_CATALOG } from '../data/sceneDirector';
import { speakEnglish } from '../utils/speech';

interface GrammarLessonViewProps {
  lesson: EpisodeGrammarLesson;
  onWatchEpisode?: (episodeDeckId: string) => void;
  onOpenVocab?: (vocabDeckId: string) => void;
}

function renderHighlightedSentence(sentence: string, highlight: string) {
  if (!highlight) return sentence;
  const idx = sentence.toLowerCase().indexOf(highlight.toLowerCase());
  if (idx === -1) return sentence;
  const before = sentence.slice(0, idx);
  const match = sentence.slice(idx, idx + highlight.length);
  const after = sentence.slice(idx + highlight.length);
  return (
    <>
      {before}
      <mark className="bg-[#FFF3CC] text-[#1A3A5C] px-1 rounded border border-[#FFC93C] font-extrabold">
        {match}
      </mark>
      {after}
    </>
  );
}

export function GrammarLessonView({
  lesson,
  onWatchEpisode,
  onOpenVocab,
}: GrammarLessonViewProps) {
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, number>>({});
  const backdrop = SCENE_CATALOG[lesson.sceneId].backdropSrc;

  useEffect(() => {
    setSelectedAnswers({});
  }, [lesson.episodeDeckId]);

  const answeredCount = Object.keys(selectedAnswers).length;
  const correctCount = lesson.quiz.reduce(
    (sum, q) => (selectedAnswers[q.id] === q.correctIndex ? sum + 1 : sum),
    0
  );
  const allAnswered = answeredCount === lesson.quiz.length;

  return (
    <div className="max-w-[920px] mx-auto space-y-6">
      {/* Focused Single-Topic Hero Banner */}
      <section className="relative overflow-hidden rounded-3xl border-[3px] border-[#1A3A5C] shadow-[6px_6px_0_#1A3A5C] bg-[#1A3A5C]">
        <img
          src={backdrop}
          alt=""
          aria-hidden="true"
          className="absolute inset-0 w-full h-full object-cover opacity-45"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#0F223A]/92 via-[#0F223A]/82 to-[#0F223A]/62"
        />

        <div className="relative z-10 p-5 sm:p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="max-w-xl">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full border-2 border-[#1A3A5C] text-[11px] font-extrabold -rotate-[1.5deg] shadow-[2px_2px_0_#1A3A5C] ${lesson.stickerClass}`}
              >
                <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                Ngữ pháp Tập {lesson.ep}
              </span>
              <span className="inline-flex items-center px-3 py-1 rounded-full bg-white text-[#1A3A5C] border-2 border-[#1A3A5C] text-[11px] font-extrabold shadow-[2px_2px_0_#1A3A5C]">
                {lesson.cambridgeStage}
              </span>
            </div>
            <h1 className="mt-3 text-xl sm:text-3xl font-extrabold text-[#FFF9EC] tracking-tight leading-snug">
              {lesson.topicName}
            </h1>
            <p className="mt-1.5 text-xs sm:text-sm text-sky-100/90 leading-relaxed">
              {lesson.summary}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {onWatchEpisode && (
              <button
                type="button"
                onClick={() => onWatchEpisode(lesson.episodeDeckId)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#2EC4B6] hover:bg-[#3ad3c5] text-[#081524] border-2 border-[#1A3A5C] shadow-[2px_2px_0_#1A3A5C] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none text-xs font-extrabold transition-all whitespace-nowrap"
              >
                <PlayCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                Xem phim
              </button>
            )}
            {onOpenVocab && (
              <button
                type="button"
                onClick={() => onOpenVocab(lesson.vocabDeckId)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#FFF3CC] hover:bg-[#ffe89f] text-[#1A3A5C] border-2 border-[#1A3A5C] shadow-[2px_2px_0_#1A3A5C] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none text-xs font-extrabold transition-all whitespace-nowrap"
              >
                <BookOpen className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                Từ vựng
              </button>
            )}
          </div>
        </div>
      </section>

      {/* 1. Khi nào dùng + Quy tắc vàng */}
      <section className="bg-[#FFF9EC] border-[2.5px] border-[#1A3A5C] rounded-3xl shadow-[5px_5px_0_#1A3A5C] p-5 sm:p-6 space-y-4">
        <div className="flex items-center gap-2.5">
          <span className="w-8 h-8 rounded-lg bg-[#FFC93C] text-[#1A3A5C] border-2 border-[#1A3A5C] shadow-[2px_2px_0_#1A3A5C] inline-flex items-center justify-center shrink-0">
            <BookOpen className="w-4 h-4" aria-hidden="true" />
          </span>
          <h2 className="text-lg font-extrabold text-[#1A3A5C]">1. Khi nào sử dụng?</h2>
        </div>

        <p className="text-sm text-[#1A3A5C]/90 leading-relaxed font-medium">
          {lesson.whenToUseVi}
        </p>

        <div className="flex items-start gap-2.5 rounded-2xl bg-[#FFF3CC] border-2 border-[#1A3A5C]/25 px-4 py-3 text-xs sm:text-sm font-bold text-[#6E4D00]">
          <Lightbulb className="w-4 h-4 text-[#B45309] shrink-0 mt-0.5" aria-hidden="true" />
          <span>{lesson.goldenTipVi}</span>
        </div>
      </section>

      {/* 2. Cấu trúc 3 thể */}
      <section className="space-y-3.5">
        <div className="flex items-center gap-2.5">
          <span className="w-8 h-8 rounded-lg bg-[#1769AA] text-white border-2 border-[#1A3A5C] shadow-[2px_2px_0_#1A3A5C] inline-flex items-center justify-center shrink-0">
            <ListChecks className="w-4 h-4" aria-hidden="true" />
          </span>
          <h2 className="text-lg font-extrabold text-[#1A3A5C]">2. Công thức chi tiết</h2>
        </div>

        <div className="grid grid-cols-1 gap-3.5">
          {lesson.structures.map((row) => (
            <div
              key={row.label}
              className="bg-white border-[2.5px] border-[#1A3A5C] rounded-2xl shadow-[4px_4px_0_#1A3A5C] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="min-w-0 space-y-2 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`px-2.5 py-0.5 rounded-full border-2 border-[#1A3A5C] text-[11px] font-extrabold shadow-[1.5px_1.5px_0_#1A3A5C] ${row.badgeClass}`}
                  >
                    {row.label}
                  </span>
                  <code className="px-3 py-1 rounded-xl bg-[#E4F5FF] border-2 border-[#1A3A5C]/20 text-xs sm:text-sm font-mono font-bold text-[#07539B]">
                    {row.formula}
                  </code>
                </div>
                <p className="text-sm font-bold text-[#1A3A5C]">“{row.exampleEn}”</p>
                <p className="text-xs font-medium text-[#5C7A99]">{row.exampleVi}</p>
              </div>

              <button
                type="button"
                onClick={() => speakEnglish(row.exampleEn, 0.92)}
                aria-label={`Nghe ví dụ thể ${row.label}`}
                className="w-9 h-9 rounded-full bg-[#DFF6F3] hover:bg-[#c5efe9] text-[#0B7A6F] border-2 border-[#1A3A5C] shadow-[2px_2px_0_#1A3A5C] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none inline-flex items-center justify-center shrink-0 transition-all"
              >
                <Volume2 className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* 3. Quy tắc chi tiết */}
      <section className="space-y-3.5">
        <div className="flex items-center gap-2.5">
          <span className="w-8 h-8 rounded-lg bg-[#2EC4B6] text-[#081524] border-2 border-[#1A3A5C] shadow-[2px_2px_0_#1A3A5C] inline-flex items-center justify-center shrink-0">
            <Sparkles className="w-4 h-4" aria-hidden="true" />
          </span>
          <h2 className="text-lg font-extrabold text-[#1A3A5C]">3. {lesson.rulesTitle}</h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {lesson.rules.map((rule) => (
            <div
              key={rule.heading}
              className="bg-[#FFF9EC] border-[2.5px] border-[#1A3A5C] rounded-2xl shadow-[4px_4px_0_#1A3A5C] p-4 flex flex-col justify-between gap-2.5"
            >
              <div className="space-y-1.5">
                <h3 className="text-sm font-extrabold text-[#1A3A5C]">{rule.heading}</h3>
                <p className="text-xs sm:text-[13px] text-[#1A3A5C]/85 leading-relaxed font-medium">
                  {rule.detailVi}
                </p>
              </div>
              <p className="px-3 py-1.5 rounded-xl bg-white border border-[#1A3A5C]/20 font-mono text-[11px] sm:text-xs font-bold text-[#1769AA]">
                {rule.sample}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* 4. Bảng tra nhanh */}
      <section className="space-y-3.5">
        <div className="flex items-center gap-2.5">
          <span className="w-8 h-8 rounded-lg bg-[#F6EDFF] text-[#53149A] border-2 border-[#1A3A5C] shadow-[2px_2px_0_#1A3A5C] inline-flex items-center justify-center shrink-0">
            <Table2 className="w-4 h-4" aria-hidden="true" />
          </span>
          <h2 className="text-lg font-extrabold text-[#1A3A5C]">4. {lesson.table.title}</h2>
        </div>

        <div className="bg-white border-[2.5px] border-[#1A3A5C] rounded-3xl shadow-[5px_5px_0_#1A3A5C] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#E4F5FF] border-b-[2.5px] border-[#1A3A5C]">
                  {lesson.table.columns.map((col) => (
                    <th
                      key={col}
                      className="px-4 py-3 text-xs font-extrabold text-[#07539B] whitespace-nowrap"
                    >
                      {col}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-dashed divide-[#1A3A5C]/20">
                {lesson.table.rows.map((row, idx) => (
                  <tr key={idx} className={idx % 2 === 1 ? 'bg-[#FFF9EC]/60' : 'bg-white'}>
                    <td className="px-4 py-2.5 text-xs sm:text-sm font-extrabold text-[#1A3A5C]">
                      {row[0]}
                    </td>
                    <td className="px-4 py-2.5 text-xs sm:text-sm font-mono font-bold text-[#1769AA]">
                      {row[1]}
                    </td>
                    <td className="px-4 py-2.5 text-xs text-[#5C7A99] font-medium">
                      {row[2]}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* 5. Lỗi thường gặp */}
      <section className="space-y-3.5">
        <div className="flex items-center gap-2.5">
          <span className="w-8 h-8 rounded-lg bg-[#FFE3EE] text-[#C22568] border-2 border-[#1A3A5C] shadow-[2px_2px_0_#1A3A5C] inline-flex items-center justify-center shrink-0">
            <AlertTriangle className="w-4 h-4" aria-hidden="true" />
          </span>
          <h2 className="text-lg font-extrabold text-[#1A3A5C]">5. Lỗi dễ sai cần tránh</h2>
        </div>

        <div className="space-y-3">
          {lesson.commonMistakes.map((m, idx) => (
            <div
              key={idx}
              className="bg-white border-[2.5px] border-[#1A3A5C] rounded-2xl shadow-[4px_4px_0_#1A3A5C] p-4 space-y-2"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <p className="flex items-start gap-2 rounded-xl bg-[#FFE3EE] border border-[#C22568]/30 px-3 py-2 text-xs sm:text-sm font-bold text-[#C22568]">
                  <XCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                  <span className="line-through">{m.wrong}</span>
                </p>
                <p className="flex items-start gap-2 rounded-xl bg-[#DFF6F3] border border-[#0B7A6F]/30 px-3 py-2 text-xs sm:text-sm font-bold text-[#0B7A6F]">
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{m.right}</span>
                </p>
              </div>
              <p className="text-xs font-medium text-[#5C7A99] pl-1">{m.whyVi}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 6. Trích đoạn thật trong Tập phim */}
      <section className="space-y-3.5">
        <div className="flex items-center gap-2.5">
          <span className="w-8 h-8 rounded-lg bg-[#E4F5FF] text-[#07539B] border-2 border-[#1A3A5C] shadow-[2px_2px_0_#1A3A5C] inline-flex items-center justify-center shrink-0">
            <MessageSquareQuote className="w-4 h-4" aria-hidden="true" />
          </span>
          <h2 className="text-lg font-extrabold text-[#1A3A5C]">
            6. Áp dụng thực tế trong Tập {lesson.ep}
          </h2>
        </div>

        <div className="space-y-2.5">
          {lesson.dialogueExamples.map((ex, idx) => (
            <div
              key={idx}
              className="bg-white border-[2.5px] border-[#1A3A5C] rounded-2xl shadow-[3px_3px_0_#1A3A5C] px-4 py-3 flex items-start justify-between gap-3"
            >
              <div className="min-w-0 space-y-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="inline-block px-2 py-0.5 rounded-full bg-[#1A3A5C] text-[#FFF9EC] text-[10px] font-extrabold">
                    {ex.speaker}
                  </span>
                  <p className="text-sm font-bold text-[#1A3A5C] leading-snug">
                    “{renderHighlightedSentence(ex.en, ex.highlight)}”
                  </p>
                </div>
                <p className="text-xs font-medium text-[#5C7A99]">{ex.vi}</p>
              </div>

              <button
                type="button"
                onClick={() => speakEnglish(ex.en, 0.92)}
                aria-label={`Nghe câu của ${ex.speaker}`}
                className="w-9 h-9 rounded-full bg-[#E4F5FF] hover:bg-[#cdeaff] text-[#07539B] border-2 border-[#1A3A5C] shadow-[2px_2px_0_#1A3A5C] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none inline-flex items-center justify-center shrink-0 transition-all"
              >
                <Volume2 className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* 7. Bài tập kiểm tra sâu */}
      <section
        aria-labelledby="grammar-quiz-heading"
        className="bg-white border-[3px] border-[#1A3A5C] rounded-3xl shadow-[6px_6px_0_#1A3A5C] p-5 sm:p-6 space-y-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-dashed border-[#1A3A5C]/15 pb-3.5">
          <div className="flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-lg bg-[#2EC4B6] text-[#081524] border-2 border-[#1A3A5C] shadow-[2px_2px_0_#1A3A5C] inline-flex items-center justify-center shrink-0">
              <Sparkles className="w-4 h-4" aria-hidden="true" />
            </span>
            <div>
              <h2 id="grammar-quiz-heading" className="text-lg font-extrabold text-[#1A3A5C]">
                7. Luyện tập {lesson.topicName}
              </h2>
              <p className="text-xs font-semibold text-[#5C7A99]">
                5 câu thực hành kiểm tra chắc từng chi tiết vừa học
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="px-3 py-1 rounded-full bg-[#FFF3CC] border-2 border-[#1A3A5C] text-xs font-extrabold text-[#1A3A5C] tabular-nums">
              Đúng {correctCount}/{lesson.quiz.length}
            </span>
            {answeredCount > 0 && (
              <button
                type="button"
                onClick={() => setSelectedAnswers({})}
                className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-white hover:bg-[#FFE3EE] text-[#1A3A5C] hover:text-[#C22568] border-2 border-[#1A3A5C] text-xs font-extrabold transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                Làm lại
              </button>
            )}
          </div>
        </div>

        <div className="space-y-4">
          {lesson.quiz.map((q, qIdx) => {
            const chosen = selectedAnswers[q.id];
            const isAnswered = chosen !== undefined;
            const isCorrect = chosen === q.correctIndex;

            return (
              <div
                key={q.id}
                className="bg-[#FFF9EC] border-2 border-[#1A3A5C]/25 rounded-2xl p-4 space-y-3"
              >
                <div className="space-y-1">
                  <p className="text-xs font-extrabold text-[#1769AA]">
                    Câu {qIdx + 1} · {q.questionVi}
                  </p>
                  <p className="text-sm sm:text-base font-extrabold text-[#1A3A5C]">
                    {q.sentence}
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {q.options.map((opt, optIdx) => {
                    const isPicked = chosen === optIdx;
                    const isRightOpt = optIdx === q.correctIndex;

                    let btnClass =
                      'bg-white hover:bg-[#E4F5FF] text-[#1A3A5C] border-[#1A3A5C] shadow-[2px_2px_0_#1A3A5C]';
                    if (isAnswered) {
                      if (isRightOpt) {
                        btnClass =
                          'bg-[#DFF6F3] text-[#0B7A6F] border-[#0B7A6F] shadow-[2px_2px_0_#0B7A6F]';
                      } else if (isPicked && !isRightOpt) {
                        btnClass =
                          'bg-[#FFE3EE] text-[#C22568] border-[#C22568] shadow-[2px_2px_0_#C22568]';
                      } else {
                        btnClass = 'bg-white/60 text-[#5C7A99] border-[#1A3A5C]/20';
                      }
                    }

                    return (
                      <button
                        key={opt}
                        type="button"
                        disabled={isAnswered}
                        onClick={() =>
                          setSelectedAnswers((prev) => ({
                            ...prev,
                            [q.id]: optIdx,
                          }))
                        }
                        className={`px-3.5 py-2.5 rounded-xl border-2 text-left text-xs sm:text-sm font-extrabold transition-all flex items-center justify-between gap-2 disabled:cursor-default ${btnClass}`}
                      >
                        <span>{opt}</span>
                        {isAnswered && isRightOpt && (
                          <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                        )}
                        {isAnswered && isPicked && !isRightOpt && (
                          <XCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                        )}
                      </button>
                    );
                  })}
                </div>

                {isAnswered && (
                  <p
                    className={`text-xs font-bold rounded-xl px-3 py-2 border ${
                      isCorrect
                        ? 'bg-[#DFF6F3] border-[#0B7A6F]/30 text-[#0B7A6F]'
                        : 'bg-[#FFE3EE] border-[#C22568]/30 text-[#C22568]'
                    }`}
                  >
                    {isCorrect ? 'Chính xác! ' : 'Chưa đúng rồi! '}
                    {q.explanationVi}
                  </p>
                )}
              </div>
            );
          })}
        </div>

        {allAnswered && (
          <div className="rounded-2xl bg-[#FFF3CC] border-2 border-[#1A3A5C] shadow-[3px_3px_0_#1A3A5C] px-4 py-3 flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm font-extrabold text-[#1A3A5C]">
              {correctCount === lesson.quiz.length
                ? `Xuất sắc! Em đã nắm vững toàn bộ ${lesson.topicName}!`
                : `Đúng ${correctCount}/${lesson.quiz.length} câu — xem lại phần lỗi sai để đạt điểm tuyệt đối nhé!`}
            </p>
            <button
              type="button"
              onClick={() => setSelectedAnswers({})}
              className="px-3.5 py-1.5 rounded-full bg-[#1769AA] hover:bg-[#12558B] text-white border-2 border-[#1A3A5C] shadow-[2px_2px_0_#1A3A5C] text-xs font-extrabold transition-colors"
            >
              Thử lại
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
