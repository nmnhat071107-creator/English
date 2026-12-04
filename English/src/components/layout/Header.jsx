import React from 'react';
import { Menu, Moon, Sun } from 'lucide-react';

export default function Header({
  decks,
  activeDeck,
  onSelectDeck,
  theme,
  onToggleTheme,
  accent,
  onChangeAccent,
  onOpenMobileMenu,
}) {
  const words = activeDeck?.words || [];
  const masteredCount = words.filter((w) => w.status === 'mastered').length;
  const learningCount = words.filter((w) => w.status === 'learning').length;
  const unlearnedCount = words.filter((w) => w.status === 'unlearned').length;

  return (
    <header className="shrink-0 border-b border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-slate-900/90 backdrop-blur px-3.5 py-2.5 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0 flex-1">
          <button
            type="button"
            onClick={onOpenMobileMenu}
            className="rounded-xl border border-slate-200 dark:border-slate-700 p-2 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 lg:hidden"
            aria-label="Mở danh mục"
          >
            <Menu className="h-5 w-5" />
          </button>

          <div className="min-w-0 flex-1 max-w-md">
            <label htmlFor="header-deck-select" className="sr-only">
              Chọn bộ từ đang học
            </label>
            <select
              id="header-deck-select"
              value={activeDeck?.id || ''}
              onChange={(e) => onSelectDeck(e.target.value)}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-1.5 text-sm font-semibold text-slate-900 dark:text-slate-100 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            >
              {decks.map((deck) => (
                <option key={deck.id} value={deck.id}>
                  {deck.name} ({deck.words.length} từ)
                </option>
              ))}
            </select>
          </div>

          {/* Quick Status Pills */}
          <div className="hidden xl:flex items-center gap-1.5 text-xs font-medium">
            <span className="rounded-full bg-slate-100 dark:bg-slate-800 px-2.5 py-1 text-slate-600 dark:text-slate-300">
              Chưa thuộc: <strong>{unlearnedCount}</strong>
            </span>
            <span className="rounded-full bg-amber-50 dark:bg-amber-950/50 px-2.5 py-1 text-amber-700 dark:text-amber-300">
              Đang nhớ: <strong>{learningCount}</strong>
            </span>
            <span className="rounded-full bg-emerald-50 dark:bg-emerald-950/50 px-2.5 py-1 text-emerald-700 dark:text-emerald-300">
              Đã thuộc: <strong>{masteredCount}</strong>
            </span>
          </div>
        </div>

        {/* Accent & Dark/Light Mode */}
        <div className="flex items-center gap-2">
          <div
            className="inline-flex rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 p-0.5"
            role="group"
            aria-label="Chọn giọng đọc mặc định"
          >
            {[
              { code: 'en-US', label: 'US' },
              { code: 'en-GB', label: 'UK' },
            ].map((item) => (
              <button
                key={item.code}
                type="button"
                onClick={() => onChangeAccent(item.code)}
                className={`rounded-lg px-2.5 py-1 text-xs font-bold transition-all ${
                  accent === item.code
                    ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={onToggleTheme}
            title={theme === 'dark' ? 'Chuyển sang giao diện Sáng' : 'Chuyển sang giao diện Tối'}
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
            aria-label="Đổi giao diện Sáng / Tối"
          >
            {theme === 'dark' ? (
              <Sun className="h-[18px] w-[18px] text-amber-400" />
            ) : (
              <Moon className="h-[18px] w-[18px]" />
            )}
          </button>
        </div>
      </div>
    </header>
  );
}
