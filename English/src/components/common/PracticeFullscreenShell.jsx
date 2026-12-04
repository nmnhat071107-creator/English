import React, { useRef } from 'react';
import { Maximize2, Minimize2 } from 'lucide-react';
import { useFullscreen } from '../../hooks/useFullscreen';

/**
 * Anti-Clipping Practice Shell used across Flashcard, Typing, and Listening views.
 * Guarantees fixed top bar, independently scrollable centered main area (`min-h-0 flex-1 overflow-y-auto`),
 * and pinned bottom action bar (`shrink-0`) so buttons or content never clip on any screen size.
 */
export default function PracticeFullscreenShell({
  title,
  modeBadge,
  currentIndex = 0,
  totalCount = 0,
  headerControls,
  bottomBar,
  children,
}) {
  const shellRef = useRef(null);
  const { isFullscreen, toggleFullscreen } = useFullscreen(shellRef);

  const displayCurrent = totalCount > 0 ? Math.min(currentIndex + 1, totalCount) : 0;
  const progressPct = totalCount > 0 ? Math.round((displayCurrent / totalCount) * 100) : 0;

  return (
    <div
      ref={shellRef}
      className={
        isFullscreen
          ? 'practice-fullscreen-root fixed inset-0 z-50 w-screen h-dvh flex flex-col overflow-hidden bg-slate-50 dark:bg-slate-950'
          : 'practice-fullscreen-root flex flex-col h-[calc(100dvh-6rem)] min-h-[500px] rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-soft overflow-hidden'
      }
    >
      {/* Top Bar (shrink-0) */}
      <div className="shrink-0 border-b border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 backdrop-blur">
        <div className="flex flex-wrap items-center justify-between gap-2.5 px-3.5 py-2.5 sm:px-5 sm:py-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white truncate">
              {title}
            </h2>
            {modeBadge && (
              <span className="hidden sm:inline-flex items-center rounded-full bg-indigo-50 dark:bg-indigo-950/70 px-2.5 py-0.5 text-xs font-semibold text-indigo-700 dark:text-indigo-300 border border-indigo-200/70 dark:border-indigo-800/60">
                {modeBadge}
              </span>
            )}
            <span className="inline-flex items-center rounded-full bg-slate-100 dark:bg-slate-800 px-2.5 py-0.5 text-xs font-mono font-semibold text-slate-700 dark:text-slate-200">
              {displayCurrent} / {totalCount}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2 ml-auto">
            {headerControls}

            <button
              type="button"
              onClick={toggleFullscreen}
              title={isFullscreen ? 'Thu nhỏ (Esc / F)' : 'Phóng to toàn màn hình (F)'}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs sm:text-sm font-semibold transition-all focus:outline-none focus:ring-2 focus:ring-indigo-500/40 ${
                isFullscreen
                  ? 'bg-slate-900 text-white hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-white shadow-sm'
                  : 'bg-indigo-600 text-white hover:bg-indigo-700 shadow-sm'
              }`}
            >
              {isFullscreen ? (
                <>
                  <Minimize2 className="h-4 w-4 shrink-0" />
                  <span>Thu nhỏ</span>
                  <kbd className="hidden md:inline-block rounded bg-white/20 dark:bg-slate-900/20 px-1.5 py-0.5 text-[10px] font-mono">
                    Esc
                  </kbd>
                </>
              ) : (
                <>
                  <Maximize2 className="h-4 w-4 shrink-0" />
                  <span className="hidden sm:inline">Phóng to toàn màn hình</span>
                  <span className="sm:hidden">Phóng to</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Slim Progress Bar */}
        <div className="h-1 w-full bg-slate-100 dark:bg-slate-800">
          <div
            className="h-full bg-indigo-600 dark:bg-indigo-500 transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>

      {/* Main Content (flex-1 min-h-0 overflow-y-auto, my-auto centers short cards and prevents top clipping on tall cards) */}
      <div className="flex-1 min-h-0 overflow-y-auto custom-scrollbar">
        <div className="min-h-full w-full max-w-4xl mx-auto px-3.5 py-4 sm:px-6 md:p-8 flex flex-col">
          <div className="my-auto w-full">{children}</div>
        </div>
      </div>

      {/* Bottom Action Bar (shrink-0) */}
      {bottomBar && (
        <div className="shrink-0 border-t border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 backdrop-blur px-3.5 py-3 sm:px-6">
          <div className="max-w-4xl mx-auto">{bottomBar}</div>
        </div>
      )}
    </div>
  );
}
