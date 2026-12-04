import React, { useRef } from 'react';
import {
  BookMarked,
  BookOpen,
  Download,
  FileUp,
  Headphones,
  Keyboard,
  Layers,
  Plus,
  Shuffle,
  Trash2,
  Upload,
  X,
} from 'lucide-react';

const NAV_ITEMS = [
  { id: 'flashcard', label: 'Flashcard', icon: Layers, desc: 'Thẻ ghi nhớ 2 mặt' },
  { id: 'typing', label: 'Luyện gõ', icon: Keyboard, desc: 'Anh ↔ Việt thông minh' },
  { id: 'listening', label: 'Luyện nghe', icon: Headphones, desc: 'Dictation & Trắc nghiệm' },
  { id: 'import', label: 'Nhập PDF & Tạo bộ từ', icon: FileUp, desc: 'Trích xuất từ sách PDF' },
];

export default function Sidebar({
  activeView,
  onSelectView,
  decks,
  activeDeckId,
  onSelectDeck,
  onDeleteDeck,
  onExportAll,
  onExportDeck,
  onImportJsonFile,
  onCreateEmptyDeck,
  onOpenMixModal,
  isOpenMobile,
  onCloseMobile,
}) {
  const fileInputRef = useRef(null);

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      onImportJsonFile(file);
    }
    e.target.value = '';
  };

  return (
    <>
      {/* Mobile Backdrop */}
      {isOpenMobile && (
        <div
          className="fixed inset-0 z-30 bg-slate-900/50 backdrop-blur-sm lg:hidden"
          onClick={onCloseMobile}
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-72 flex-col border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 transition-transform duration-200 lg:static lg:translate-x-0 ${
          isOpenMobile ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Brand */}
        <div className="flex items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-800 px-4 py-3.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm">
              <BookOpen className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <div className="text-sm font-extrabold tracking-tight text-slate-900 dark:text-white truncate">
                LexiBook PDF
              </div>
              <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400 truncate">
                Học từ vựng từ sách PDF
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onCloseMobile}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 lg:hidden"
            aria-label="Đóng menu"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Navigation */}
        <nav className="p-3 space-y-1">
          <div className="px-2 pb-1 text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
            Chức năng luyện tập
          </div>
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onSelectView(item.id);
                  onCloseMobile();
                }}
                className={`w-full flex items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-all ${
                  active
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70'
                }`}
              >
                <Icon className="h-[18px] w-[18px] shrink-0" />
                <div className="min-w-0">
                  <div className="text-sm font-semibold leading-tight truncate">{item.label}</div>
                  <div
                    className={`text-[11px] truncate ${
                      active ? 'text-indigo-100' : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {item.desc}
                  </div>
                </div>
              </button>
            );
          })}
        </nav>

        {/* Deck List */}
        <div className="flex-1 min-h-0 flex flex-col border-t border-slate-200 dark:border-slate-800 px-3 pt-3">
          <div className="flex items-center justify-between px-2 pb-2 gap-1">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
              Bộ từ ({decks.length})
            </span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={onOpenMixModal}
                title="Trộn từ từ nhiều bộ"
                className="inline-flex items-center gap-1 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 px-2 py-1 text-xs font-semibold text-indigo-600 hover:bg-indigo-100 dark:text-indigo-400 dark:hover:bg-indigo-900/60"
              >
                <Shuffle className="h-3.5 w-3.5" />
                Trộn từ
              </button>
              <button
                type="button"
                onClick={onCreateEmptyDeck}
                title="Tạo bộ từ mới"
                className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                <Plus className="h-3.5 w-3.5" />
                Mới
              </button>
            </div>
          </div>

          <div className="flex-1 min-h-0 overflow-y-auto custom-scrollbar space-y-1.5 pb-3">
            {decks.map((deck) => {
              const isSelected = deck.id === activeDeckId;
              const total = deck.words.length;
              const mastered = deck.words.filter((w) => w.status === 'mastered').length;
              const pct = total > 0 ? Math.round((mastered / total) * 100) : 0;

              return (
                <div
                  key={deck.id}
                  onClick={() => {
                    onSelectDeck(deck.id);
                    onCloseMobile();
                  }}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onSelectDeck(deck.id);
                      onCloseMobile();
                    }
                  }}
                  className={`group rounded-xl border p-2.5 cursor-pointer transition-all ${
                    isSelected
                      ? 'border-indigo-300 bg-indigo-50/70 dark:border-indigo-700 dark:bg-indigo-950/40'
                      : 'border-slate-200/80 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800/40'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-start gap-2 min-w-0">
                      <BookMarked
                        className={`h-4 w-4 shrink-0 mt-0.5 ${
                          isSelected ? 'text-indigo-600 dark:text-indigo-400' : 'text-slate-400'
                        }`}
                      />
                      <div className="min-w-0">
                        <div className="text-xs sm:text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                          {deck.name}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">
                          {total} từ · Đã thuộc {mastered}/{total}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-0.5 opacity-80 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity shrink-0">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onExportDeck(deck);
                        }}
                        title="Xuất JSON bộ từ này"
                        className="rounded-md p-1 text-slate-400 hover:bg-white hover:text-indigo-600 dark:hover:bg-slate-800 dark:hover:text-indigo-400"
                      >
                        <Download className="h-3.5 w-3.5" />
                      </button>
                      {decks.length > 1 && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onDeleteDeck(deck.id);
                          }}
                          title="Xóa bộ từ"
                          className="rounded-md p-1 text-slate-400 hover:bg-white hover:text-rose-600 dark:hover:bg-slate-800 dark:hover:text-rose-400"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-200/70 dark:bg-slate-800">
                    <div
                      className="h-full rounded-full bg-emerald-500 transition-all duration-300"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Backup / Restore Footer */}
        <div className="border-t border-slate-200 dark:border-slate-800 p-3 space-y-2 bg-slate-50/70 dark:bg-slate-900/80">
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={onExportAll}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
            >
              <Download className="h-3.5 w-3.5" />
              Xuất JSON
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
            >
              <Upload className="h-3.5 w-3.5" />
              Nhập JSON
            </button>
          </div>
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,.jsonl,application/json"
            onChange={handleFileChange}
            className="hidden"
          />
          <p className="text-[10px] text-center text-slate-400 dark:text-slate-500">
            Hỗ trợ backup JSON & Hackers TOEIC Day JSON
          </p>
        </div>
      </aside>
    </>
  );
}
