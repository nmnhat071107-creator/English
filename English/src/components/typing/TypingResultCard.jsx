import React from 'react';
import { CheckCircle2, XCircle } from 'lucide-react';
import { computeCharDiff } from '../../utils/textMatcher';
import WordDetailPanel from '../common/WordDetailPanel';

export default function TypingResultCard({
  result,
  wordItem,
  mode,
  accent,
  rate,
  onAudioError,
}) {
  if (!result || !wordItem) return null;

  const isCorrect = result.isCorrect;
  const isViToEn = mode === 'vi-to-en';
  const diff = isViToEn && !isCorrect ? computeCharDiff(wordItem.word, result.userInput) : null;

  return (
    <div className="space-y-4">
      {/* Verdict Banner */}
      <div
        className={`rounded-2xl border p-4 ${
          isCorrect
            ? 'border-emerald-200 dark:border-emerald-800/70 bg-emerald-50/80 dark:bg-emerald-950/35'
            : 'border-rose-200 dark:border-rose-800/70 bg-rose-50/80 dark:bg-rose-950/35'
        }`}
      >
        <div className="flex items-start gap-3">
          {isCorrect ? (
            <CheckCircle2 className="h-6 w-6 shrink-0 text-emerald-600 dark:text-emerald-400 mt-0.5" />
          ) : (
            <XCircle className="h-6 w-6 shrink-0 text-rose-600 dark:text-rose-400 mt-0.5" />
          )}

          <div className="min-w-0 flex-1 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h4
                className={`text-base font-extrabold ${
                  isCorrect
                    ? 'text-emerald-800 dark:text-emerald-200'
                    : 'text-rose-800 dark:text-rose-200'
                }`}
              >
                {result.skipped
                  ? 'Đã bỏ qua — Xem lại đáp án chuẩn'
                  : isCorrect
                    ? 'Chính xác!'
                    : 'Chưa chính xác'}
              </h4>
              {result.userInput && (
                <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                  Bạn đã nhập:{' '}
                  <code className="rounded bg-white/80 dark:bg-slate-900 px-1.5 py-0.5 font-mono font-semibold">
                    {result.userInput}
                  </code>
                </span>
              )}
            </div>

            {isCorrect && mode === 'en-to-vi' && result.matchedCandidate && (
              <p className="text-xs sm:text-sm text-emerald-700 dark:text-emerald-300">
                Khớp nghĩa: <strong>{result.matchedCandidate}</strong>
              </p>
            )}

            {isCorrect && isViToEn && result.exactAccent === false && (
              <p className="text-xs sm:text-sm text-emerald-700 dark:text-emerald-300">
                Chấp nhận dạng không dấu! Dạng chuẩn trong sách là:{' '}
                <strong className="font-mono">{wordItem.word}</strong>
              </p>
            )}

            {!isCorrect && mode === 'en-to-vi' && wordItem.acceptedViMeanings?.length > 0 && (
              <div className="text-xs sm:text-sm text-rose-800 dark:text-rose-200">
                <span className="font-semibold">Các nghĩa được chấp nhận: </span>
                <span>{wordItem.acceptedViMeanings.slice(0, 6).join(' · ')}</span>
              </div>
            )}

            {/* Character-by-character diff for Vi -> En */}
            {!isCorrect && isViToEn && diff && (
              <div className="rounded-xl bg-white/85 dark:bg-slate-900/80 border border-rose-200/70 dark:border-rose-900/60 p-3 space-y-1.5">
                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  So sánh từng ký tự
                </div>
                <div className="flex flex-wrap items-center gap-1 font-mono text-sm sm:text-base font-bold">
                  {diff.userTokens.map((tk, idx) => {
                    if (tk.status === 'match') {
                      return (
                        <span
                          key={idx}
                          className="rounded px-1 py-0.5 bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                        >
                          {tk.char === ' ' ? '␣' : tk.char}
                        </span>
                      );
                    }
                    if (tk.status === 'extra') {
                      return (
                        <span
                          key={idx}
                          title="Ký tự thừa hoặc gõ sai"
                          className="rounded px-1 py-0.5 bg-rose-100 text-rose-700 line-through dark:bg-rose-950 dark:text-rose-300"
                        >
                          {tk.char === ' ' ? '␣' : tk.char}
                        </span>
                      );
                    }
                    return (
                      <span
                        key={idx}
                        title="Ký tự bị thiếu"
                        className="rounded px-1 py-0.5 bg-amber-100 text-amber-800 underline decoration-2 dark:bg-amber-950 dark:text-amber-300"
                      >
                        {tk.char === ' ' ? '␣' : tk.char}
                      </span>
                    );
                  })}
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Đáp án đúng: <strong className="font-mono text-slate-900 dark:text-white">{wordItem.word}</strong>
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Auto-expanded Academic Word Details */}
      <WordDetailPanel
        wordItem={wordItem}
        accent={accent}
        rate={rate}
        showHeader={true}
        onAudioError={onAudioError}
      />
    </div>
  );
}
