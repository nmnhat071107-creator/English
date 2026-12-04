import React, { useEffect, useMemo, useState } from 'react';
import { Check, Shuffle, X } from 'lucide-react';

function fisherYatesShuffle(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export default function MixDecksModal({ isOpen, decks = [], onClose, onCreateMixedDeck }) {
  const [selectedIds, setSelectedIds] = useState(() => decks.slice(0, 3).map((d) => d.id));
  const [statusFilter, setStatusFilter] = useState('all'); // 'all' | 'not-mastered' | 'unlearned'
  const [limitMode, setLimitMode] = useState('all'); // 'all' | '20' | '30' | '50' | 'custom'
  const [customLimit, setCustomLimit] = useState(25);
  const [deduplicate, setDeduplicate] = useState(true);
  const [deckName, setDeckName] = useState('Bộ từ trộn ngẫu nhiên');
  const [targetView, setTargetView] = useState('flashcard');

  useEffect(() => {
    if (isOpen) {
      setSelectedIds((prev) => {
        const validPrev = prev.filter((id) => decks.some((d) => d.id === id));
        return validPrev.length > 0 ? validPrev : decks.slice(0, 3).map((d) => d.id);
      });
    }
  }, [isOpen, decks]);

  const candidateWords = useMemo(() => {
    const chosenDecks = decks.filter((d) => selectedIds.includes(d.id));
    let pool = [];
    for (const dk of chosenDecks) {
      for (const w of dk.words || []) {
        if (statusFilter === 'not-mastered' && w.status === 'mastered') continue;
        if (statusFilter === 'unlearned' && w.status !== 'unlearned') continue;
        pool.push({
          ...w,
          id: `${dk.id}-${w.id}-${Math.random().toString(36).slice(2, 6)}`,
        });
      }
    }

    if (deduplicate) {
      const seen = new Set();
      pool = pool.filter((w) => {
        const key = String(w.word || '').toLowerCase().trim();
        if (!key || seen.has(key)) return false;
        seen.add(key);
        return true;
      });
    }
    return pool;
  }, [decks, selectedIds, statusFilter, deduplicate]);

  if (!isOpen) return null;

  const toggleDeck = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const resolvedLimit =
    limitMode === 'all'
      ? candidateWords.length
      : limitMode === 'custom'
        ? Math.max(1, Number(customLimit) || 1)
        : Number(limitMode);

  const finalCount = Math.min(candidateWords.length, resolvedLimit);

  const handleMixAndStart = () => {
    if (finalCount === 0) return;
    const shuffled = fisherYatesShuffle(candidateWords).slice(0, finalCount);
    const chosenNames = decks
      .filter((d) => selectedIds.includes(d.id))
      .map((d) => d.name)
      .slice(0, 3)
      .join(' + ');

    onCreateMixedDeck({
      name: deckName.trim() || `Trộn từ (${finalCount} từ)`,
      description: `Trộn ngẫu nhiên ${finalCount} từ từ: ${chosenNames}`,
      words: shuffled,
      targetView,
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4">
      <div className="w-full max-w-2xl rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-card overflow-hidden flex flex-col max-h-[90dvh]">
        {/* Header */}
        <div className="shrink-0 flex items-center justify-between border-b border-slate-200 dark:border-slate-800 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white">
              <Shuffle className="h-[18px] w-[18px]" />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white">
                Trộn từ từ nhiều bộ (Mix Decks)
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Chọn nhiều bộ từ để xáo trộn ngẫu nhiên thành một phiên ôn tập tổng hợp
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 min-h-0 overflow-y-auto custom-scrollbar p-5 space-y-5">
          {/* Select Decks */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                1. Chọn bộ từ muốn trộn ({selectedIds.length}/{decks.length})
              </span>
              <div className="flex items-center gap-2 text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => setSelectedIds(decks.map((d) => d.id))}
                  className="text-indigo-600 dark:text-indigo-400 hover:underline"
                >
                  Chọn tất cả
                </button>
                <span className="text-slate-300">|</span>
                <button
                  type="button"
                  onClick={() => setSelectedIds([])}
                  className="text-slate-500 hover:underline"
                >
                  Bỏ chọn
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-48 overflow-y-auto custom-scrollbar pr-1">
              {decks.map((deck) => {
                const checked = selectedIds.includes(deck.id);
                return (
                  <button
                    key={deck.id}
                    type="button"
                    onClick={() => toggleDeck(deck.id)}
                    className={`flex items-center gap-2.5 rounded-xl border p-2.5 text-left transition-all ${
                      checked
                        ? 'border-indigo-500 bg-indigo-50/80 dark:border-indigo-600 dark:bg-indigo-950/50'
                        : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50'
                    }`}
                  >
                    <span
                      className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border ${
                        checked
                          ? 'border-indigo-600 bg-indigo-600 text-white'
                          : 'border-slate-300 dark:border-slate-600'
                      }`}
                    >
                      {checked && <Check className="h-3.5 w-3.5" />}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="text-xs sm:text-sm font-semibold truncate">{deck.name}</div>
                      <div className="text-[11px] text-slate-500">{deck.words.length} từ</div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Filter & Quantity */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">
                2. Lọc trạng thái từ
              </label>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs sm:text-sm font-medium"
              >
                <option value="all">Tất cả từ trong các bộ đã chọn</option>
                <option value="not-mastered">Chỉ từ Chưa thuộc & Đang nhớ</option>
                <option value="unlearned">Chỉ từ Chưa thuộc</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">
                3. Số lượng từ sau khi trộn
              </label>
              <div className="flex flex-wrap gap-1.5">
                {[
                  { id: 'all', label: `Tất cả (${candidateWords.length})` },
                  { id: '20', label: '20' },
                  { id: '30', label: '30' },
                  { id: '50', label: '50' },
                  { id: 'custom', label: 'Tùy chỉnh' },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setLimitMode(opt.id)}
                    className={`rounded-xl border px-2.5 py-1.5 text-xs font-semibold ${
                      limitMode === opt.id
                        ? 'border-indigo-600 bg-indigo-600 text-white'
                        : 'border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
              {limitMode === 'custom' && (
                <input
                  type="number"
                  min={1}
                  max={Math.max(1, candidateWords.length)}
                  value={customLimit}
                  onChange={(e) => setCustomLimit(Number(e.target.value))}
                  className="mt-1.5 w-32 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-1.5 text-sm font-mono"
                />
              )}
            </div>
          </div>

          {/* Deck Name & Destination View */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">
                4. Tên bộ từ trộn
              </label>
              <input
                type="text"
                value={deckName}
                onChange={(e) => setDeckName(e.target.value)}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs sm:text-sm font-semibold"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">
                5. Chế độ luyện sau khi trộn
              </label>
              <select
                value={targetView}
                onChange={(e) => setTargetView(e.target.value)}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs sm:text-sm font-medium"
              >
                <option value="flashcard">Flashcard (Thẻ 2 mặt)</option>
                <option value="typing">Luyện gõ (Anh ↔ Việt)</option>
                <option value="listening">Luyện nghe (Dictation & Trắc nghiệm)</option>
              </select>
            </div>
          </div>

          <label className="flex items-center gap-2 text-xs sm:text-sm text-slate-600 dark:text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={deduplicate}
              onChange={(e) => setDeduplicate(e.target.checked)}
              className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
            />
            <span>Loại bỏ từ trùng lặp giữa các bộ từ</span>
          </label>
        </div>

        {/* Footer */}
        <div className="shrink-0 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900 px-5 py-3.5">
          <div className="text-xs sm:text-sm text-slate-600 dark:text-slate-300">
            Sẽ trộn ngẫu nhiên <strong className="text-indigo-600 dark:text-indigo-400">{finalCount}</strong> từ
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-2 text-xs sm:text-sm font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              Hủy
            </button>
            <button
              type="button"
              disabled={finalCount === 0}
              onClick={handleMixAndStart}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-45 shadow-sm"
            >
              <Shuffle className="h-4 w-4" />
              Trộn từ & Học ngay
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
