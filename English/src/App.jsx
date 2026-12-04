import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { CheckCircle2, X } from 'lucide-react';
import Sidebar from './components/layout/Sidebar';
import Header from './components/layout/Header';
import FlashcardView from './components/flashcard/FlashcardView';
import TypingPracticeView from './components/typing/TypingPracticeView';
import ListeningView from './components/listening/ListeningView';
import PdfUploader from './components/pdf/PdfUploader';
import MixDecksModal from './components/common/MixDecksModal';
import {
  exportAllDecksToJson,
  exportSingleDeckToJson,
  loadActiveDeckId,
  loadDecks,
  loadSettings,
  normalizeDeck,
  parseImportedVocabText,
  saveActiveDeckId,
  saveDecks,
  saveSettings,
  syncReadyHackersDecks,
} from './services/storageService';

export default function App() {
  const [decks, setDecks] = useState(() => loadDecks());
  const [activeDeckId, setActiveDeckId] = useState(() => loadActiveDeckId(decks));
  const [settings, setSettings] = useState(() => loadSettings());
  const [activeView, setActiveView] = useState('flashcard'); // 'flashcard' | 'typing' | 'listening' | 'import'
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isMixModalOpen, setIsMixModalOpen] = useState(false);
  const [toast, setToast] = useState(null);

  const showToast = useCallback((message, type = 'success') => {
    setToast({ message, type });
  }, []);

  useEffect(() => {
    if (!toast) return undefined;
    const t = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(t);
  }, [toast]);

  // Apply Dark/Light theme class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (settings.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    saveSettings(settings);
  }, [settings]);

  // Persist decks
  useEffect(() => {
    const res = saveDecks(decks);
    if (!res.ok && res.error) {
      showToast(res.error, 'error');
    }
  }, [decks, showToast]);

  // Persist activeDeckId
  useEffect(() => {
    if (activeDeckId) {
      saveActiveDeckId(activeDeckId);
    }
  }, [activeDeckId]);

  // Ensure activeDeckId remains valid
  useEffect(() => {
    if (decks.length > 0 && !decks.some((d) => d.id === activeDeckId)) {
      setActiveDeckId(decks[0].id);
    }
  }, [decks, activeDeckId]);

  // Sync ready Hackers TOEIC day files from /data/manifest.json on first load
  useEffect(() => {
    let cancelled = false;
    syncReadyHackersDecks(decks).then(({ addedDecks }) => {
      if (cancelled || !addedDecks || addedDecks.length === 0) return;
      setDecks((prev) => {
        const existingIds = new Set(prev.map((d) => d.id));
        const uniqueNew = addedDecks.filter((d) => !existingIds.has(d.id));
        if (uniqueNew.length === 0) return prev;
        return [...prev, ...uniqueNew];
      });
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const activeDeck = useMemo(
    () => decks.find((d) => d.id === activeDeckId) || decks[0] || null,
    [decks, activeDeckId]
  );

  const handleUpdateWordStatus = useCallback((deckId, wordId, nextStatus) => {
    setDecks((prev) =>
      prev.map((d) => {
        if (d.id !== deckId) return d;
        return {
          ...d,
          words: d.words.map((w) => (w.id === wordId ? { ...w, status: nextStatus } : w)),
        };
      })
    );
  }, []);

  const handleSaveParsedDeck = useCallback(
    ({ mode, deckName, deckDescription, targetDeckId, words }) => {
      if (mode === 'merge' && targetDeckId) {
        setDecks((prev) =>
          prev.map((d) => {
            if (d.id !== targetDeckId) return d;
            const existingMap = new Set(d.words.map((w) => w.word.toLowerCase()));
            const toAppend = words.filter((w) => !existingMap.has(w.word.toLowerCase()));
            return {
              ...d,
              words: [...d.words, ...toAppend],
            };
          })
        );
        setActiveDeckId(targetDeckId);
        showToast(`Đã gộp thêm từ vựng vào bộ từ.`);
        return;
      }

      const newDeck = normalizeDeck({
        name: deckName,
        description: deckDescription || `${words.length} từ vựng`,
        source: 'PDF Import',
        words,
      });

      setDecks((prev) => [newDeck, ...prev]);
      setActiveDeckId(newDeck.id);
      showToast(`Đã tạo bộ từ "${newDeck.name}" (${newDeck.words.length} từ).`);
    },
    [showToast]
  );

  const handleImportHackersDeck = useCallback(
    (deck) => {
      if (!deck) return;
      setDecks((prev) => {
        const exists = prev.some((d) => d.id === deck.id);
        if (exists) {
          return prev.map((d) => (d.id === deck.id ? deck : d));
        }
        return [deck, ...prev];
      });
      setActiveDeckId(deck.id);
      showToast(`Đã nạp "${deck.name}" (${deck.words.length} từ).`);
    },
    [showToast]
  );

  const handleCreateEmptyDeck = useCallback(() => {
    const name = window.prompt('Nhập tên bộ từ mới:', 'Bộ từ vựng mới');
    if (!name || !name.trim()) return;
    const emptyDeck = normalizeDeck({
      name: name.trim(),
      source: 'Tự tạo',
      words: [],
    });
    setDecks((prev) => [emptyDeck, ...prev]);
    setActiveDeckId(emptyDeck.id);
    setActiveView('import');
    showToast(`Đã tạo bộ từ "${emptyDeck.name}".`);
  }, [showToast]);

  const handleCreateMixedDeck = useCallback(
    ({ name, description, words, targetView }) => {
      const mixedDeck = normalizeDeck({
        id: `deck-mixed-${Date.now().toString(36)}`,
        name,
        description,
        source: 'Trộn nhiều bộ từ',
        words,
      });
      setDecks((prev) => [mixedDeck, ...prev]);
      setActiveDeckId(mixedDeck.id);
      setActiveView(targetView || 'flashcard');
      showToast(`Đã trộn ${mixedDeck.words.length} từ vào "${mixedDeck.name}".`);
    },
    [showToast]
  );

  const handleDeleteDeck = useCallback(
    (deckId) => {
      if (decks.length <= 1) return;
      const target = decks.find((d) => d.id === deckId);
      if (!window.confirm(`Bạn có chắc muốn xóa bộ từ "${target?.name}"?`)) return;
      setDecks((prev) => prev.filter((d) => d.id !== deckId));
      showToast(`Đã xóa bộ từ "${target?.name}".`);
    },
    [decks, showToast]
  );

  const handleImportJsonFile = useCallback(
    async (file) => {
      try {
        const text = await file.text();
        const fallbackName = file.name.replace(/\.(json|jsonl)$/i, '');
        const importedDecks = parseImportedVocabText(text, fallbackName);
        if (importedDecks.length === 0) {
          showToast('Không tìm thấy từ vựng hợp lệ trong file JSON.', 'error');
          return;
        }

        setDecks((prev) => {
          const map = new Map(prev.map((d) => [d.id, d]));
          importedDecks.forEach((d) => {
            map.set(d.id, d);
          });
          return Array.from(map.values());
        });
        setActiveDeckId(importedDecks[0].id);
        showToast(
          `Đã nhập thành công ${importedDecks.length} bộ từ (${importedDecks.reduce(
            (sum, d) => sum + d.words.length,
            0
          )} từ).`
        );
      } catch (err) {
        showToast(err.message || 'Không thể đọc file JSON.', 'error');
      }
    },
    [showToast]
  );

  return (
    <div className="flex h-dvh w-full overflow-hidden bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      <Sidebar
        activeView={activeView}
        onSelectView={setActiveView}
        decks={decks}
        activeDeckId={activeDeck?.id}
        onSelectDeck={setActiveDeckId}
        onDeleteDeck={handleDeleteDeck}
        onExportAll={() => {
          exportAllDecksToJson(decks);
          showToast('Đã xuất file backup JSON cho toàn bộ bộ từ.');
        }}
        onExportDeck={(deck) => {
          exportSingleDeckToJson(deck);
          showToast(`Đã xuất file JSON cho "${deck.name}".`);
        }}
        onImportJsonFile={handleImportJsonFile}
        onCreateEmptyDeck={handleCreateEmptyDeck}
        onOpenMixModal={() => setIsMixModalOpen(true)}
        isOpenMobile={isMobileMenuOpen}
        onCloseMobile={() => setIsMobileMenuOpen(false)}
      />

      <div className="flex flex-1 min-w-0 flex-col overflow-hidden">
        <Header
          decks={decks}
          activeDeck={activeDeck}
          onSelectDeck={setActiveDeckId}
          theme={settings.theme}
          onToggleTheme={() =>
            setSettings((prev) => ({ ...prev, theme: prev.theme === 'dark' ? 'light' : 'dark' }))
          }
          accent={settings.accent}
          onChangeAccent={(accent) => setSettings((prev) => ({ ...prev, accent }))}
          onOpenMobileMenu={() => setIsMobileMenuOpen(true)}
        />

        <main className="flex-1 min-h-0 overflow-y-auto custom-scrollbar p-3 sm:p-5">
          {activeView === 'flashcard' && (
            <FlashcardView
              deck={activeDeck}
              accent={settings.accent}
              rate={settings.rate}
              onUpdateWordStatus={handleUpdateWordStatus}
              onGoToImport={() => setActiveView('import')}
            />
          )}

          {activeView === 'typing' && (
            <TypingPracticeView
              deck={activeDeck}
              accent={settings.accent}
              rate={settings.rate}
              onUpdateWordStatus={handleUpdateWordStatus}
              onGoToImport={() => setActiveView('import')}
            />
          )}

          {activeView === 'listening' && (
            <ListeningView
              deck={activeDeck}
              accent={settings.accent}
              onChangeAccent={(accent) => setSettings((prev) => ({ ...prev, accent }))}
              rate={settings.rate}
              onChangeRate={(rate) => setSettings((prev) => ({ ...prev, rate }))}
              onUpdateWordStatus={handleUpdateWordStatus}
              onGoToImport={() => setActiveView('import')}
            />
          )}

          {activeView === 'import' && (
            <PdfUploader
              decks={decks}
              onSaveDeck={handleSaveParsedDeck}
              onImportHackersDeck={handleImportHackersDeck}
              onSwitchToPractice={() => setActiveView('flashcard')}
            />
          )}
        </main>
      </div>

      {/* Mix Decks Modal */}
      {isMixModalOpen && (
        <MixDecksModal
          isOpen={isMixModalOpen}
          decks={decks}
          onClose={() => setIsMixModalOpen(false)}
          onCreateMixedDeck={handleCreateMixedDeck}
        />
      )}

      {/* Toast Notification */}
      {toast && (
        <div
          className={`fixed bottom-5 right-5 z-50 flex items-center gap-2.5 rounded-2xl border px-4 py-3 text-xs sm:text-sm font-semibold shadow-card ${
            toast.type === 'error'
              ? 'border-rose-300 bg-rose-600 text-white'
              : 'border-emerald-300 bg-slate-900 text-white dark:bg-emerald-600'
          }`}
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{toast.message}</span>
          <button
            type="button"
            onClick={() => setToast(null)}
            className="ml-1 opacity-75 hover:opacity-100"
            aria-label="Đóng thông báo"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}
    </div>
  );
}
