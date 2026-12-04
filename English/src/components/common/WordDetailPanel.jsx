import React from 'react';
import { BookOpen, GitBranch, Lightbulb, Link2, Star } from 'lucide-react';
import AudioButton from './AudioButton';

export default function WordDetailPanel({
  wordItem,
  accent = 'en-US',
  rate = 1.0,
  showHeader = true,
  onAudioError,
  className = '',
}) {
  if (!wordItem) return null;

  const {
    word,
    phonetic,
    partOfSpeech,
    meaning,
    derivatives = [],
    collocations = [],
    examples = [],
    synonyms = [],
    antonyms = [],
    note = '',
    frequency = 0,
  } = wordItem;

  return (
    <div className={`space-y-4 text-left ${className}`}>
      {showHeader && (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-800/40 p-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                  {word}
                </h3>
                {partOfSpeech && (
                  <span className="inline-flex items-center rounded-md bg-indigo-100 dark:bg-indigo-950 px-2 py-0.5 text-xs font-semibold text-indigo-700 dark:text-indigo-300 border border-indigo-200/70 dark:border-indigo-800/70">
                    {partOfSpeech}
                  </span>
                )}
                {frequency > 0 && (
                  <span
                    className="inline-flex items-center gap-0.5 text-amber-500"
                    title={`Độ phổ biến: ${frequency}/3 sao`}
                  >
                    {Array.from({ length: Math.min(3, frequency) }).map((_, idx) => (
                      <Star key={idx} className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                    ))}
                  </span>
                )}
              </div>

              {phonetic && (
                <p className="font-mono text-xs sm:text-sm text-slate-500 dark:text-slate-400">
                  {phonetic}
                </p>
              )}
            </div>

            <AudioButton
              text={word}
              accent={accent}
              rate={rate}
              label="Nghe từ"
              size="sm"
              onError={onAudioError}
            />
          </div>

          {meaning && (
            <p className="mt-3 text-base sm:text-lg font-semibold text-emerald-700 dark:text-emerald-300 leading-snug">
              {meaning}
            </p>
          )}
        </div>
      )}

      {/* Derivatives (der.) */}
      {derivatives.length > 0 && (
        <section className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900/70 p-3.5">
          <div className="mb-2.5 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-violet-600 dark:text-violet-400">
            <GitBranch className="h-3.5 w-3.5" />
            <span>Từ phái sinh (Derivatives / der.)</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {derivatives.map((der, idx) => (
              <div
                key={`${der.word}-${idx}`}
                className="flex items-start justify-between gap-2 rounded-lg border border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 px-3 py-2"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="font-semibold text-sm text-slate-900 dark:text-slate-100">
                      {der.word}
                    </span>
                    {der.partOfSpeech && (
                      <span className="rounded bg-violet-100 dark:bg-violet-950/70 px-1.5 py-0.5 text-[11px] font-medium text-violet-700 dark:text-violet-300">
                        {der.partOfSpeech}
                      </span>
                    )}
                  </div>
                  {der.meaning && (
                    <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                      {der.meaning}
                    </p>
                  )}
                </div>
                <AudioButton
                  text={der.word}
                  accent={accent}
                  rate={rate}
                  size="xs"
                  variant="ghost"
                  className="shrink-0"
                  onError={onAudioError}
                />
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Collocations / Phrases */}
      {collocations.length > 0 && (
        <section className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900/70 p-3.5">
          <div className="mb-2.5 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-sky-600 dark:text-sky-400">
            <Link2 className="h-3.5 w-3.5" />
            <span>Cụm từ đi kèm (Collocations / Phrases)</span>
          </div>
          <ul className="space-y-2">
            {collocations.map((col, idx) => (
              <li
                key={`${col.phrase}-${idx}`}
                className="flex items-start justify-between gap-2 rounded-lg bg-sky-50/60 dark:bg-sky-950/25 border border-sky-100 dark:border-sky-900/40 px-3 py-2"
              >
                <div className="min-w-0 text-sm">
                  <span className="font-semibold text-slate-900 dark:text-slate-100">
                    {col.phrase}
                  </span>
                  {col.meaning && (
                    <span className="text-slate-600 dark:text-slate-300"> — {col.meaning}</span>
                  )}
                </div>
                <AudioButton
                  text={col.phrase.replace(/\bsb\b/gi, 'somebody').replace(/\bsth\b/gi, 'something')}
                  accent={accent}
                  rate={rate}
                  size="xs"
                  variant="ghost"
                  className="shrink-0"
                  onError={onAudioError}
                />
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Synonyms & Antonyms */}
      {(synonyms.length > 0 || antonyms.length > 0) && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {synonyms.length > 0 && (
            <div className="rounded-xl border border-emerald-200/70 dark:border-emerald-900/50 bg-emerald-50/50 dark:bg-emerald-950/20 px-3.5 py-2.5">
              <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400 mb-1.5">
                Đồng nghĩa (Syn.)
              </div>
              <div className="flex flex-wrap gap-1.5">
                {synonyms.map((syn, idx) => (
                  <span
                    key={`${syn}-${idx}`}
                    className="rounded-md bg-white dark:bg-slate-900 px-2 py-0.5 text-xs font-medium text-slate-700 dark:text-slate-200 border border-emerald-200/80 dark:border-emerald-800/60"
                  >
                    {syn}
                  </span>
                ))}
              </div>
            </div>
          )}

          {antonyms.length > 0 && (
            <div className="rounded-xl border border-rose-200/70 dark:border-rose-900/50 bg-rose-50/50 dark:bg-rose-950/20 px-3.5 py-2.5">
              <div className="text-[11px] font-bold uppercase tracking-wider text-rose-700 dark:text-rose-400 mb-1.5">
                Trái nghĩa (Ant.)
              </div>
              <div className="flex flex-wrap gap-1.5">
                {antonyms.map((ant, idx) => (
                  <span
                    key={`${ant}-${idx}`}
                    className="rounded-md bg-white dark:bg-slate-900 px-2 py-0.5 text-xs font-medium text-slate-700 dark:text-slate-200 border border-rose-200/80 dark:border-rose-800/60"
                  >
                    {ant}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Examples from Book */}
      {examples.length > 0 && (
        <section className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900/70 p-3.5">
          <div className="mb-2.5 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
            <BookOpen className="h-3.5 w-3.5" />
            <span>Ví dụ trong sách</span>
          </div>
          <div className="space-y-2.5">
            {examples.map((ex, idx) => (
              <div
                key={idx}
                className="rounded-lg border border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-3"
              >
                <div className="flex items-start justify-between gap-2.5">
                  <p className="text-sm font-medium text-slate-900 dark:text-slate-100 leading-relaxed">
                    {ex.en}
                  </p>
                  <AudioButton
                    text={ex.en}
                    accent={accent}
                    rate={rate}
                    size="xs"
                    variant="ghost"
                    className="shrink-0 mt-0.5"
                    title="Nghe câu ví dụ"
                    onError={onAudioError}
                  />
                </div>
                {ex.vi && (
                  <p className="mt-1 text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                    {ex.vi}
                  </p>
                )}
                {ex.source && (
                  <span className="mt-1.5 inline-block rounded bg-slate-200/70 dark:bg-slate-700/70 px-1.5 py-0.5 text-[11px] font-medium text-slate-600 dark:text-slate-300">
                    {ex.source}
                  </span>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Study / Grammar Note */}
      {note && (
        <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 dark:border-amber-900/60 bg-amber-50/70 dark:bg-amber-950/30 px-3.5 py-2.5 text-xs sm:text-sm text-amber-900 dark:text-amber-200">
          <Lightbulb className="h-4 w-4 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
          <p className="leading-relaxed">
            <span className="font-semibold">Lưu ý: </span>
            {note}
          </p>
        </div>
      )}
    </div>
  );
}
