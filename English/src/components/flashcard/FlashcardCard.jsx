import React from 'react';
import { RotateCw, Star } from 'lucide-react';
import AudioButton from '../common/AudioButton';
import WordDetailPanel from '../common/WordDetailPanel';

const STATUS_BADGE = {
  unlearned: {
    label: 'Chưa thuộc',
    classes: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
  },
  learning: {
    label: 'Đang nhớ',
    classes: 'bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300',
  },
  mastered: {
    label: 'Đã thuộc',
    classes: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300',
  },
};

export default function FlashcardCard({
  wordItem,
  isFlipped,
  onFlip,
  accent = 'en-US',
  rate = 1.0,
  onAudioError,
}) {
  if (!wordItem) return null;

  const badge = STATUS_BADGE[wordItem.status] || STATUS_BADGE.unlearned;
  const firstExample = wordItem.examples?.[0];

  return (
    <div className="perspective-1200 w-full">
      <div
        className={`relative w-full h-[clamp(350px,56dvh,530px)] preserve-3d flashcard-transition ${
          isFlipped ? 'rotate-y-180' : ''
        }`}
      >
        {/* FRONT FACE */}
        <div
          onClick={onFlip}
          role="button"
          tabIndex={isFlipped ? -1 : 0}
          onKeyDown={(e) => {
            if ((e.key === 'Enter' || e.key === ' ') && !isFlipped) {
              e.preventDefault();
              onFlip();
            }
          }}
          aria-hidden={isFlipped}
          className={`absolute inset-0 backface-hidden flex flex-col justify-between rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-8 shadow-card cursor-pointer select-none ${
            isFlipped ? 'pointer-events-none' : 'pointer-events-auto'
          }`}
        >
          {/* Top Row */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${badge.classes}`}>
                {badge.label}
              </span>
              {wordItem.frequency > 0 && (
                <span className="inline-flex items-center gap-0.5">
                  {Array.from({ length: Math.min(3, wordItem.frequency) }).map((_, idx) => (
                    <Star key={idx} className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                  ))}
                </span>
              )}
            </div>

            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-400 dark:text-slate-500">
              <RotateCw className="h-3.5 w-3.5" />
              Chạm thẻ hoặc Space để lật
            </span>
          </div>

          {/* Center Headword */}
          <div className="my-auto flex flex-col items-center text-center px-2">
            {wordItem.partOfSpeech && (
              <span className="mb-3 inline-flex items-center rounded-full bg-indigo-50 dark:bg-indigo-950/70 px-3 py-1 text-xs font-bold uppercase tracking-wide text-indigo-700 dark:text-indigo-300 border border-indigo-200/70 dark:border-indigo-800/60">
                {wordItem.partOfSpeech}
              </span>
            )}

            <h3 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-slate-900 dark:text-white break-words">
              {wordItem.word}
            </h3>

            {wordItem.phonetic && (
              <p className="mt-2.5 font-mono text-sm sm:text-lg text-slate-500 dark:text-slate-400">
                {wordItem.phonetic}
              </p>
            )}

            <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
              <AudioButton
                text={wordItem.word}
                accent={accent}
                rate={rate}
                label="Nghe phát âm"
                size="lg"
                variant="primary"
                onError={onAudioError}
              />
              {firstExample?.en && (
                <AudioButton
                  text={firstExample.en}
                  accent={accent}
                  rate={rate}
                  label="Nghe ví dụ"
                  size="lg"
                  variant="soft"
                  onError={onAudioError}
                />
              )}
            </div>
          </div>

          {/* Bottom Hint */}
          <div className="text-center text-xs text-slate-400 dark:text-slate-500">
            Mặt sau gồm: Nghĩa tiếng Việt · Từ phái sinh (der.) · Cụm từ · Ví dụ sách
          </div>
        </div>

        {/* BACK FACE */}
        <div
          aria-hidden={!isFlipped}
          className={`absolute inset-0 backface-hidden rotate-y-180 flex flex-col rounded-3xl border border-indigo-200 dark:border-indigo-900/70 bg-white dark:bg-slate-900 shadow-card overflow-hidden ${
            isFlipped ? 'pointer-events-auto' : 'pointer-events-none'
          }`}
        >
          {/* Back Header Strip */}
          <div className="shrink-0 flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 bg-indigo-50/50 dark:bg-indigo-950/30 px-4 py-3 sm:px-6">
            <div className="flex flex-wrap items-center gap-2 min-w-0">
              <span className="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white truncate">
                {wordItem.word}
              </span>
              {wordItem.partOfSpeech && (
                <span className="rounded-md bg-indigo-100 dark:bg-indigo-950 px-2 py-0.5 text-xs font-semibold text-indigo-700 dark:text-indigo-300">
                  {wordItem.partOfSpeech}
                </span>
              )}
              {wordItem.phonetic && (
                <span className="font-mono text-xs text-slate-500 dark:text-slate-400">
                  {wordItem.phonetic}
                </span>
              )}
            </div>

            <div className="flex items-center gap-2">
              <AudioButton
                text={wordItem.word}
                accent={accent}
                rate={rate}
                label="Nghe"
                size="sm"
                onError={onAudioError}
              />
              <button
                type="button"
                onClick={onFlip}
                className="inline-flex items-center gap-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 py-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700"
              >
                <RotateCw className="h-3.5 w-3.5" />
                Mặt trước
              </button>
            </div>
          </div>

          {/* Scrollable Academic Details */}
          <div className="flex-1 min-h-0 overflow-y-auto custom-scrollbar p-4 sm:p-6 space-y-4">
            <div className="rounded-2xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/70 dark:bg-emerald-950/30 px-4 py-3">
              <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                Nghĩa tiếng Việt
              </div>
              <p className="mt-1 text-lg sm:text-xl font-bold text-slate-900 dark:text-white leading-snug">
                {wordItem.meaning || '(Chưa có nghĩa)'}
              </p>
            </div>

            <WordDetailPanel
              wordItem={wordItem}
              accent={accent}
              rate={rate}
              showHeader={false}
              onAudioError={onAudioError}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
