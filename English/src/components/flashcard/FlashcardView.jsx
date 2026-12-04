import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Filter,
  RotateCw,
  Shuffle,
  Volume2,
} from 'lucide-react';
import PracticeFullscreenShell from '../common/PracticeFullscreenShell';
import FlashcardCard from './FlashcardCard';
import { useKeyboardShortcuts } from '../../hooks/useKeyboardShortcuts';
import { ttsService } from '../../services/ttsService';

function shuffleIds(list, avoidFirstId = null) {
  const arr = [...list];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  if (arr.length > 1 && avoidFirstId && arr[0] === avoidFirstId) {
    [arr[0], arr[1]] = [arr[1], arr[0]];
  }
  return arr;
}

export default function FlashcardView({
  deck,
  accent = 'en-US',
  rate = 1.0,
  onUpdateWordStatus,
  onGoToImport,
}) {
  const [onlyUnlearned, setOnlyUnlearned] = useState(false);
  const [isShuffled, setIsShuffled] = useState(false);
  const [autoPlay, setAutoPlay] = useState(false);
  const [shuffledOrder, setShuffledOrder] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [audioWarning, setAudioWarning] = useState('');

  const words = deck?.words || [];

  const filteredWords = useMemo(() => {
    const base = onlyUnlearned ? words.filter((w) => w.status !== 'mastered') : words;
    if (!isShuffled) return base;
    const map = new Map(base.map((w) => [w.id, w]));
    const ordered = shuffledOrder.map((id) => map.get(id)).filter(Boolean);
    // Append any newly added words missing from shuffledOrder
    const seen = new Set(ordered.map((w) => w.id));
    base.forEach((w) => {
      if (!seen.has(w.id)) ordered.push(w);
    });
    return ordered;
  }, [words, onlyUnlearned, isShuffled, shuffledOrder]);

  // Reset cursor when changing deck
  useEffect(() => {
    setCurrentIndex(0);
    setIsFlipped(false);
    setIsShuffled(false);
    setShuffledOrder([]);
    setAudioWarning('');
  }, [deck?.id]);

  // Clamp index if filtering reduces length
  useEffect(() => {
    if (currentIndex >= filteredWords.length && filteredWords.length > 0) {
      setCurrentIndex(filteredWords.length - 1);
    }
  }, [filteredWords.length, currentIndex]);

  const currentWord = filteredWords[currentIndex] || null;

  // Stop speech when unmounting view
  useEffect(() => () => ttsService.stop(), []);

  // Optional auto-play on card change
  useEffect(() => {
    if (!autoPlay || !currentWord) return;
    ttsService
      .speak(currentWord.word, {
        accent,
        rate,
        onError: (msg) => setAudioWarning(msg),
      })
      .catch(() => {});
  }, [autoPlay, deck?.id, currentWord?.id, accent, rate]);

  const handleShuffleNow = () => {
    const poolIds = (onlyUnlearned ? words.filter((w) => w.status !== 'mastered') : words).map(
      (w) => w.id
    );
    const ids = shuffleIds(poolIds, currentWord?.id);
    setShuffledOrder(ids);
    setIsShuffled(true);
    setCurrentIndex(0);
    setIsFlipped(false);
  };

  const handleToggleShuffle = () => {
    if (!isShuffled) {
      handleShuffleNow();
    } else {
      setIsShuffled(false);
      setCurrentIndex(0);
      setIsFlipped(false);
    }
  };

  const goPrev = useCallback(() => {
    if (filteredWords.length === 0) return;
    setIsFlipped(false);
    setCurrentIndex((prev) => (prev > 0 ? prev - 1 : filteredWords.length - 1));
  }, [filteredWords.length]);

  const goNext = useCallback(() => {
    if (filteredWords.length === 0) return;
    setIsFlipped(false);
    setCurrentIndex((prev) => (prev < filteredWords.length - 1 ? prev + 1 : 0));
  }, [filteredWords.length]);

  const handleSetStatus = useCallback(
    (status, advance = false) => {
      if (!currentWord) return;
      onUpdateWordStatus(deck.id, currentWord.id, status);
      if (advance && filteredWords.length > 1) {
        setTimeout(() => {
          setIsFlipped(false);
          // When filtering unlearned-only and marking mastered, the item leaves filteredWords
          // so the next item naturally shifts into currentIndex (unless it was the last item).
          if (onlyUnlearned && status === 'mastered') {
            setCurrentIndex((prev) => (prev >= filteredWords.length - 1 ? 0 : prev));
          } else {
            setCurrentIndex((prev) => (prev < filteredWords.length - 1 ? prev + 1 : 0));
          }
        }, 120);
      }
    },
    [currentWord, deck?.id, onUpdateWordStatus, filteredWords.length, onlyUnlearned]
  );

  const replayAudio = useCallback(() => {
    if (!currentWord) return;
    setAudioWarning('');
    ttsService
      .speak(currentWord.word, {
        accent,
        rate,
        onError: (msg) => setAudioWarning(msg),
      })
      .catch(() => {});
  }, [currentWord, accent, rate]);

  useKeyboardShortcuts({
    ' ': (e) => {
      if (!currentWord) return;
      e.preventDefault();
      setIsFlipped((v) => !v);
    },
    ArrowLeft: (e) => {
      e.preventDefault();
      goPrev();
    },
    ArrowRight: (e) => {
      e.preventDefault();
      goNext();
    },
    r: () => replayAudio(),
    1: () => handleSetStatus('unlearned'),
    2: () => handleSetStatus('learning'),
    3: () => handleSetStatus('mastered'),
  });

  const headerControls = (
    <div className="flex flex-wrap items-center gap-1.5">
      <button
        type="button"
        onClick={() => {
          setOnlyUnlearned((v) => !v);
          setCurrentIndex(0);
          setIsFlipped(false);
        }}
        className={`inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-xs font-semibold transition-all ${
          onlyUnlearned
            ? 'border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-700 dark:bg-amber-950/60 dark:text-amber-300'
            : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
        }`}
        title="Chỉ học các từ chưa thuộc hết"
      >
        <Filter className="h-3.5 w-3.5" />
        <span className="hidden sm:inline">Chưa thuộc</span>
      </button>

      <button
        type="button"
        onClick={handleToggleShuffle}
        className={`inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-xs font-semibold transition-all ${
          isShuffled
            ? 'border-indigo-300 bg-indigo-50 text-indigo-700 dark:border-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300'
            : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
        }`}
        title={isShuffled ? 'Bấm để tắt trộn (trở lại thứ tự gốc)' : 'Trộn ngẫu nhiên thứ tự từ'}
      >
        <Shuffle className="h-3.5 w-3.5" />
        <span>{isShuffled ? 'Đang trộn' : 'Trộn từ'}</span>
      </button>

      {isShuffled && (
        <button
          type="button"
          onClick={handleShuffleNow}
          className="inline-flex items-center gap-1 rounded-xl border border-indigo-200 dark:border-indigo-800 bg-white dark:bg-slate-800 px-2 py-1.5 text-xs font-semibold text-indigo-600 dark:text-indigo-300 hover:bg-indigo-50"
          title="Xáo trộn lại thứ tự mới"
        >
          <RotateCw className="h-3.5 w-3.5" />
          <span>Trộn lại</span>
        </button>
      )}

      <button
        type="button"
        onClick={() => setAutoPlay((v) => !v)}
        className={`inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-xs font-semibold transition-all ${
          autoPlay
            ? 'border-emerald-300 bg-emerald-50 text-emerald-700 dark:border-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
            : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
        }`}
        title="Tự động phát âm khi sang thẻ mới"
      >
        <Volume2 className="h-3.5 w-3.5" />
        <span className="hidden md:inline">Tự đọc</span>
      </button>
    </div>
  );

  const bottomBar = currentWord ? (
    <div className="flex flex-wrap items-center justify-between gap-2.5">
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={goPrev}
          className="inline-flex items-center gap-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700"
        >
          <ChevronLeft className="h-4 w-4" />
          <span className="hidden sm:inline">Trước</span>
        </button>

        <button
          type="button"
          onClick={() => setIsFlipped((v) => !v)}
          className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-indigo-700 shadow-sm"
        >
          <RotateCw className="h-4 w-4" />
          <span>Lật thẻ</span>
          <kbd className="hidden md:inline rounded bg-indigo-500/70 px-1.5 py-0.5 text-[10px] font-mono">
            Space
          </kbd>
        </button>
      </div>

      {/* Learning Status Buttons */}
      <div className="flex items-center gap-1.5">
        {[
          {
            key: 'unlearned',
            shortcut: '1',
            label: 'Chưa thuộc',
            activeCls: 'bg-slate-800 text-white border-slate-800 dark:bg-slate-200 dark:text-slate-900',
          },
          {
            key: 'learning',
            shortcut: '2',
            label: 'Đang nhớ',
            activeCls: 'bg-amber-500 text-white border-amber-500',
          },
          {
            key: 'mastered',
            shortcut: '3',
            label: 'Đã thuộc',
            activeCls: 'bg-emerald-600 text-white border-emerald-600',
          },
        ].map((btn) => {
          const isCurrent = currentWord.status === btn.key;
          return (
            <button
              key={btn.key}
              type="button"
              onClick={() => handleSetStatus(btn.key, true)}
              className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-2 text-xs font-semibold transition-all ${
                isCurrent
                  ? btn.activeCls
                  : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700'
              }`}
            >
              <span className="hidden md:inline font-mono text-[10px] opacity-70">{btn.shortcut}.</span>
              <span>{btn.label}</span>
            </button>
          );
        })}
      </div>

      <button
        type="button"
        onClick={goNext}
        className="inline-flex items-center gap-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700"
      >
        <span className="hidden sm:inline">Tiếp</span>
        <ChevronRight className="h-4 w-4" />
      </button>
    </div>
  ) : null;

  return (
    <PracticeFullscreenShell
      title="Flashcard"
      modeBadge={deck?.name}
      currentIndex={currentIndex}
      totalCount={filteredWords.length}
      headerControls={headerControls}
      bottomBar={bottomBar}
    >
      {audioWarning && (
        <div className="mb-3 rounded-xl border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 px-3.5 py-2 text-xs text-amber-800 dark:text-amber-200">
          {audioWarning}
        </div>
      )}

      {words.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-slate-300 dark:border-slate-700 p-8 text-center space-y-3">
          <p className="text-base font-bold text-slate-800 dark:text-slate-100">
            Bộ từ này chưa có từ vựng nào.
          </p>
          <button
            type="button"
            onClick={onGoToImport}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            Nhập từ vựng từ PDF ngay
          </button>
        </div>
      ) : filteredWords.length === 0 ? (
        <div className="rounded-3xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/30 p-8 text-center space-y-3">
          <CheckCircle2 className="h-10 w-10 text-emerald-600 dark:text-emerald-400 mx-auto" />
          <p className="text-lg font-bold text-slate-900 dark:text-white">
            Tuyệt vời! Bạn đã đánh dấu Đã thuộc toàn bộ từ trong bộ này.
          </p>
          <button
            type="button"
            onClick={() => setOnlyUnlearned(false)}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
          >
            Hiển thị lại tất cả {words.length} từ
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          <FlashcardCard
            wordItem={currentWord}
            isFlipped={isFlipped}
            onFlip={() => setIsFlipped((v) => !v)}
            accent={accent}
            rate={rate}
            onAudioError={(msg) => setAudioWarning(msg)}
          />
          <p className="hidden sm:block text-center text-[11px] text-slate-400 dark:text-slate-500">
            Phím tắt: <kbd className="font-mono">Space</kbd> lật thẻ · <kbd className="font-mono">←/→</kbd> chuyển thẻ · <kbd className="font-mono">R</kbd> nghe lại · <kbd className="font-mono">1/2/3</kbd> đánh dấu · <kbd className="font-mono">F</kbd> toàn màn hình
          </p>
        </div>
      )}
    </PracticeFullscreenShell>
  );
}
