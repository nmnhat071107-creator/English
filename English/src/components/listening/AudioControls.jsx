import React from 'react';
import { Volume2 } from 'lucide-react';

const SPEED_OPTIONS = [0.7, 0.85, 1.0, 1.2];

export default function AudioControls({
  accent,
  onChangeAccent,
  rate,
  onChangeRate,
  listenTarget,
  onChangeListenTarget,
  hasExample,
  onReplay,
  isSpeaking,
}) {
  return (
    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-800/40 p-3.5 sm:p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        {/* Accent US / UK */}
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Giọng:</span>
          <div className="inline-flex rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-0.5">
            {[
              { code: 'en-US', label: 'US (Anh-Mỹ)' },
              { code: 'en-GB', label: 'UK (Anh-Anh)' },
            ].map((item) => (
              <button
                key={item.code}
                type="button"
                onClick={() => onChangeAccent(item.code)}
                className={`rounded-lg px-2.5 py-1 text-xs font-bold transition-all ${
                  accent === item.code
                    ? 'bg-indigo-600 text-white'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        {/* Playback Rate */}
        <div className="flex items-center gap-1.5">
          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Tốc độ:</span>
          <div className="inline-flex rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-0.5">
            {SPEED_OPTIONS.map((spd) => (
              <button
                key={spd}
                type="button"
                onClick={() => onChangeRate(spd)}
                className={`rounded-lg px-2 py-1 text-xs font-mono font-bold transition-all ${
                  Math.abs(rate - spd) < 0.01
                    ? 'bg-indigo-600 text-white'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
                }`}
              >
                {spd}x
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Content Mode + Replay Button */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 pt-2 border-t border-slate-200/80 dark:border-slate-700/70">
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Nguồn nghe:</span>
          <div className="inline-flex rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-0.5">
            <button
              type="button"
              onClick={() => onChangeListenTarget('word')}
              className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition-all ${
                listenTarget === 'word'
                  ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              Từ đơn
            </button>
            <button
              type="button"
              onClick={() => onChangeListenTarget('example')}
              className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition-all ${
                listenTarget === 'example'
                  ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              Câu ví dụ sách
            </button>
          </div>
          {listenTarget === 'example' && !hasExample && (
            <span className="text-[11px] text-amber-600 dark:text-amber-400">
              (Từ này chưa có ví dụ, tự đọc từ đơn)
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={onReplay}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs sm:text-sm font-bold text-white shadow-sm transition-all ${
            isSpeaking
              ? 'bg-indigo-700 ring-4 ring-indigo-500/25'
              : 'bg-indigo-600 hover:bg-indigo-700'
          }`}
        >
          {isSpeaking ? (
            <span className="inline-flex h-3.5 items-end gap-0.5" aria-hidden="true">
              <span className="w-0.5 h-3.5 rounded-full bg-white origin-bottom animate-wave-1" />
              <span className="w-0.5 h-3.5 rounded-full bg-white origin-bottom animate-wave-2" />
              <span className="w-0.5 h-3.5 rounded-full bg-white origin-bottom animate-wave-3" />
            </span>
          ) : (
            <Volume2 className="h-4 w-4" />
          )}
          <span>Nghe lại</span>
          <kbd className="hidden sm:inline rounded bg-indigo-500/80 px-1.5 py-0.5 text-[10px] font-mono">
            R
          </kbd>
        </button>
      </div>
    </div>
  );
}
