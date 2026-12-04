import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeftRight,
  ArrowRight,
  Check,
  CheckCircle2,
  Eye,
  EyeOff,
  Filter,
  Lightbulb,
  RotateCw,
  Shuffle,
  SkipForward,
  Volume2,
} from 'lucide-react';
import PracticeFullscreenShell from '../common/PracticeFullscreenShell';
import AudioButton from '../common/AudioButton';
import TypingResultCard from './TypingResultCard';
import {
  generateWordHint,
  maskWordInSentence,
  matchEnglishWord,
  matchVietnameseMeaning,
} from '../../utils/textMatcher';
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

export default function TypingPracticeView({
  deck,
  accent = 'en-US',
  rate = 1.0,
  onUpdateWordStatus,
  onGoToImport,
}) {
  const [direction, setDirection] = useState('en-to-vi'); // 'en-to-vi' | 'vi-to-en'
  const [onlyUnlearned, setOnlyUnlearned] = useState(false);
  const [isShuffled, setIsShuffled] = useState(false);
  const [shuffledOrder, setShuffledOrder] = useState([]);
  const [autoPlayAudio, setAutoPlayAudio] = useState(false);
  const [showContextExample, setShowContextExample] = useState(true);

  const [currentIndex, setCurrentIndex] = useState(0);
  const [userInput, setUserInput] = useState('');
  const [hintStep, setHintStep] = useState(0);
  const [result, setResult] = useState(null);
  const [stats, setStats] = useState({ correct: 0, total: 0 });
  const [audioWarning, setAudioWarning] = useState('');

  const inputRef = useRef(null);
  const readyForNextRef = useRef(false);

  const words = deck?.words || [];

  const filteredWords = useMemo(() => {
    const base = onlyUnlearned ? words.filter((w) => w.status !== 'mastered') : words;
    if (!isShuffled) return base;
    const map = new Map(base.map((w) => [w.id, w]));
    const ordered = shuffledOrder.map((id) => map.get(id)).filter(Boolean);
    const seen = new Set(ordered.map((w) => w.id));
    base.forEach((w) => {
      if (!seen.has(w.id)) ordered.push(w);
    });
    return ordered;
  }, [words, onlyUnlearned, isShuffled, shuffledOrder]);

  useEffect(() => {
    setCurrentIndex(0);
    setUserInput('');
    setHintStep(0);
    setResult(null);
    readyForNextRef.current = false;
    setStats({ correct: 0, total: 0 });
    setAudioWarning('');
  }, [deck?.id]);

  useEffect(() => {
    if (currentIndex >= filteredWords.length && filteredWords.length > 0) {
      setCurrentIndex(filteredWords.length - 1);
    }
  }, [filteredWords.length, currentIndex]);

  const currentWord = filteredWords[currentIndex] || null;

  useEffect(() => () => ttsService.stop(), []);

  // Focus input on new card
  useEffect(() => {
    if (!result && currentWord) {
      setTimeout(() => inputRef.current?.focus(), 40);
    }
  }, [deck?.id, currentWord?.id, result, direction]);

  // Optional auto-play in En -> Vi mode
  useEffect(() => {
    if (autoPlayAudio && direction === 'en-to-vi' && currentWord && !result) {
      ttsService
        .speak(currentWord.word, {
          accent,
          rate,
          onError: (msg) => setAudioWarning(msg),
        })
        .catch(() => {});
    }
  }, [autoPlayAudio, direction, deck?.id, currentWord?.id, accent, rate, result]);

  const resetCardState = useCallback(() => {
    setUserInput('');
    setHintStep(0);
    setResult(null);
    readyForNextRef.current = false;
    setAudioWarning('');
  }, []);

  const handleDirectionChange = (nextDir) => {
    setDirection(nextDir);
    resetCardState();
  };

  const handleShuffleNow = () => {
    const ids = shuffleIds(
      (onlyUnlearned ? words.filter((w) => w.status !== 'mastered') : words).map((w) => w.id),
      currentWord?.id
    );
    setShuffledOrder(ids);
    setIsShuffled(true);
    setCurrentIndex(0);
    resetCardState();
  };

  const handleToggleShuffle = () => {
    if (!isShuffled) {
      handleShuffleNow();
    } else {
      setIsShuffled(false);
      setCurrentIndex(0);
      resetCardState();
    }
  };

  const handleSubmit = (e) => {
    e?.preventDefault();
    if (!currentWord || result) return;

    const trimmed = userInput.trim();
    if (!trimmed) return;

    let evaluation;
    if (direction === 'en-to-vi') {
      const m = matchVietnameseMeaning(trimmed, currentWord);
      evaluation = {
        isCorrect: m.isCorrect,
        matchedCandidate: m.matchedCandidate,
        userInput: trimmed,
        skipped: false,
      };
    } else {
      const m = matchEnglishWord(trimmed, currentWord.word);
      evaluation = {
        isCorrect: m.isCorrect,
        exactAccent: m.exactAccent,
        userInput: trimmed,
        skipped: false,
      };
    }

    setResult(evaluation);
    setStats((prev) => ({
      correct: prev.correct + (evaluation.isCorrect ? 1 : 0),
      total: prev.total + 1,
    }));

    // Auto-mark learning if unlearned and answered right
    if (evaluation.isCorrect && currentWord.status === 'unlearned') {
      onUpdateWordStatus(deck.id, currentWord.id, 'learning');
    }

    requestAnimationFrame(() => {
      readyForNextRef.current = true;
    });
  };

  const handleSkip = () => {
    if (!currentWord || result) return;
    setResult({
      isCorrect: false,
      userInput: userInput.trim(),
      skipped: true,
    });
    setStats((prev) => ({ ...prev, total: prev.total + 1 }));
    requestAnimationFrame(() => {
      readyForNextRef.current = true;
    });
  };

  const handleNext = useCallback(() => {
    if (filteredWords.length === 0) return;
    resetCardState();
    setCurrentIndex((prev) => (prev < filteredWords.length - 1 ? prev + 1 : 0));
  }, [filteredWords.length, resetCardState]);

  const handleRevealHint = () => {
    if (!currentWord || direction !== 'vi-to-en' || result) return;
    setHintStep((prev) => prev + 1);
    inputRef.current?.focus();
  };

  useKeyboardShortcuts(
    {
      Enter: (e) => {
        if (result && readyForNextRef.current) {
          e.preventDefault();
          handleNext();
        }
      },
      r: () => {
        if (result && currentWord) {
          ttsService
            .speak(currentWord.word, { accent, rate, onError: (msg) => setAudioWarning(msg) })
            .catch(() => {});
        }
      },
    },
    { allowInInputKeys: ['Enter'] }
  );

  const hintString = useMemo(() => {
    if (!currentWord || hintStep <= 0) return '';
    return generateWordHint(currentWord.word, hintStep);
  }, [currentWord, hintStep]);

  const maskedExample = useMemo(() => {
    if (!currentWord?.examples?.[0]?.en) return '';
    return maskWordInSentence(currentWord.examples[0].en, currentWord.word);
  }, [currentWord]);

  const headerControls = (
    <div className="flex flex-wrap items-center gap-1.5">
      {/* Direction Switcher */}
      <div className="inline-flex rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 p-0.5">
        <button
          type="button"
          onClick={() => handleDirectionChange('en-to-vi')}
          className={`rounded-lg px-2.5 py-1 text-xs font-bold transition-all ${
            direction === 'en-to-vi'
              ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-sm'
              : 'text-slate-600 dark:text-slate-400'
          }`}
        >
          Anh → Việt
        </button>
        <button
          type="button"
          onClick={() => handleDirectionChange('vi-to-en')}
          className={`rounded-lg px-2.5 py-1 text-xs font-bold transition-all ${
            direction === 'vi-to-en'
              ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-sm'
              : 'text-slate-600 dark:text-slate-400'
          }`}
        >
          Việt → Anh
        </button>
      </div>

      {direction === 'en-to-vi' && (
        <button
          type="button"
          onClick={() => setAutoPlayAudio((v) => !v)}
          className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-1.5 text-xs font-semibold ${
            autoPlayAudio
              ? 'border-emerald-300 bg-emerald-50 text-emerald-700 dark:border-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
              : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
          }`}
          title="Tự động phát âm từ"
        >
          <Volume2 className="h-3.5 w-3.5" />
          <span className="hidden md:inline">Tự đọc</span>
        </button>
      )}

      <button
        type="button"
        onClick={() => {
          setOnlyUnlearned((v) => !v);
          setCurrentIndex(0);
          resetCardState();
        }}
        className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-1.5 text-xs font-semibold ${
          onlyUnlearned
            ? 'border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-700 dark:bg-amber-950/60 dark:text-amber-300'
            : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
        }`}
      >
        <Filter className="h-3.5 w-3.5" />
        <span className="hidden md:inline">Chưa thuộc</span>
      </button>

      <button
        type="button"
        onClick={handleToggleShuffle}
        className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-1.5 text-xs font-semibold ${
          isShuffled
            ? 'border-indigo-300 bg-indigo-50 text-indigo-700 dark:border-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300'
            : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
        }`}
        title={isShuffled ? 'Tắt trộn từ' : 'Trộn ngẫu nhiên thứ tự từ'}
      >
        <Shuffle className="h-3.5 w-3.5" />
        <span>{isShuffled ? 'Đang trộn' : 'Trộn từ'}</span>
      </button>

      {isShuffled && (
        <button
          type="button"
          onClick={handleShuffleNow}
          className="inline-flex items-center gap-1 rounded-xl border border-indigo-200 dark:border-indigo-800 px-2 py-1.5 text-xs font-semibold text-indigo-600 dark:text-indigo-300"
          title="Trộn lại thứ tự mới"
        >
          <RotateCw className="h-3.5 w-3.5" />
          <span>Trộn lại</span>
        </button>
      )}

      {stats.total > 0 && (
        <span className="hidden lg:inline-flex items-center rounded-xl bg-emerald-50 dark:bg-emerald-950/50 px-2.5 py-1 text-xs font-bold text-emerald-700 dark:text-emerald-300">
          Đúng {stats.correct}/{stats.total}
        </span>
      )}
    </div>
  );

  const bottomBar = currentWord ? (
    <div className="flex flex-wrap items-center justify-between gap-2.5">
      {!result ? (
        <>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleSkip}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2 text-xs sm:text-sm font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700"
            >
              <SkipForward className="h-4 w-4" />
              Bỏ qua
            </button>

            {direction === 'vi-to-en' && (
              <button
                type="button"
                onClick={handleRevealHint}
                className="inline-flex items-center gap-1.5 rounded-xl border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/50 px-3.5 py-2 text-xs sm:text-sm font-semibold text-amber-800 dark:text-amber-300 hover:bg-amber-100 dark:hover:bg-amber-900/60"
              >
                <Lightbulb className="h-4 w-4" />
                Gợi ý chữ cái
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={handleSubmit}
            disabled={!userInput.trim()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-5 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-45 shadow-sm"
          >
            <Check className="h-4 w-4" />
            Kiểm tra
            <kbd className="hidden md:inline rounded bg-indigo-500/70 px-1.5 py-0.5 text-[10px] font-mono">
              Enter
            </kbd>
          </button>
        </>
      ) : (
        <>
          <div className="flex items-center gap-2">
            <AudioButton
              text={currentWord.word}
              accent={accent}
              rate={rate}
              label="Nghe lại (R)"
              size="md"
              onError={(msg) => setAudioWarning(msg)}
            />
            <button
              type="button"
              onClick={() => {
                onUpdateWordStatus(deck.id, currentWord.id, 'mastered');
                if (onlyUnlearned) {
                  resetCardState();
                  setCurrentIndex((prev) => (prev >= filteredWords.length - 1 ? 0 : prev));
                }
              }}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs sm:text-sm font-semibold transition-all ${
                currentWord.status === 'mastered'
                  ? 'border-emerald-600 bg-emerald-600 text-white'
                  : 'border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100'
              }`}
            >
              <CheckCircle2 className="h-4 w-4" />
              {currentWord.status === 'mastered' ? 'Đã thuộc' : 'Đánh dấu Đã thuộc'}
            </button>
          </div>

          <button
            type="button"
            onClick={handleNext}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-5 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-indigo-700 shadow-sm"
          >
            Từ tiếp theo
            <ArrowRight className="h-4 w-4" />
            <kbd className="hidden md:inline rounded bg-indigo-500/70 px-1.5 py-0.5 text-[10px] font-mono">
              Enter
            </kbd>
          </button>
        </>
      )}
    </div>
  ) : null;

  return (
    <PracticeFullscreenShell
      title="Luyện gõ"
      modeBadge={direction === 'en-to-vi' ? 'Anh → Việt' : 'Việt → Anh'}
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
          <p className="text-base font-bold">Bộ từ này chưa có từ vựng nào.</p>
          <button
            type="button"
            onClick={onGoToImport}
            className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white"
          >
            Nhập từ vựng từ PDF ngay
          </button>
        </div>
      ) : filteredWords.length === 0 ? (
        <div className="rounded-3xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/30 p-8 text-center space-y-3">
          <CheckCircle2 className="h-10 w-10 text-emerald-600 mx-auto" />
          <p className="text-lg font-bold">Bạn đã thuộc tất cả từ trong bộ này!</p>
          <button
            type="button"
            onClick={() => setOnlyUnlearned(false)}
            className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white"
          >
            Ôn tập lại toàn bộ {words.length} từ
          </button>
        </div>
      ) : (
        <div className="space-y-5">
          {/* Question Card */}
          <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-7 shadow-soft space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 dark:bg-slate-800 px-3 py-1 text-xs font-semibold text-slate-600 dark:text-slate-300">
                <ArrowLeftRight className="h-3.5 w-3.5" />
                {direction === 'en-to-vi'
                  ? 'Nhìn từ tiếng Anh → Gõ nghĩa tiếng Việt'
                  : 'Nhìn nghĩa tiếng Việt → Gõ từ tiếng Anh'}
              </span>

              {direction === 'vi-to-en' && currentWord.examples?.[0]?.en && (
                <button
                  type="button"
                  onClick={() => setShowContextExample((v) => !v)}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
                >
                  {showContextExample ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                  {showContextExample ? 'Ẩn câu ví dụ' : 'Hiện câu ví dụ ẩn từ'}
                </button>
              )}
            </div>

            {direction === 'en-to-vi' ? (
              <div className="space-y-2 text-center py-2">
                <div className="flex flex-wrap items-center justify-center gap-2">
                  <h3 className="text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white">
                    {currentWord.word}
                  </h3>
                  {currentWord.partOfSpeech && (
                    <span className="rounded-md bg-indigo-100 dark:bg-indigo-950 px-2 py-0.5 text-xs font-bold text-indigo-700 dark:text-indigo-300">
                      {currentWord.partOfSpeech}
                    </span>
                  )}
                </div>
                {currentWord.phonetic && (
                  <p className="font-mono text-sm text-slate-500 dark:text-slate-400">
                    {currentWord.phonetic}
                  </p>
                )}
                <div className="pt-1 flex justify-center">
                  <AudioButton
                    text={currentWord.word}
                    accent={accent}
                    rate={rate}
                    label="Phát âm"
                    size="sm"
                    onError={(msg) => setAudioWarning(msg)}
                  />
                </div>
              </div>
            ) : (
              <div className="space-y-3 text-center py-2">
                {currentWord.partOfSpeech && (
                  <span className="inline-flex rounded-full bg-indigo-100 dark:bg-indigo-950 px-3 py-0.5 text-xs font-bold text-indigo-700 dark:text-indigo-300">
                    {currentWord.partOfSpeech}
                  </span>
                )}
                <h3 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white leading-snug">
                  {currentWord.meaning || '(Chưa có nghĩa tiếng Việt)'}
                </h3>

                {showContextExample && maskedExample && (
                  <div className="mx-auto max-w-2xl rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 px-4 py-2.5 text-xs sm:text-sm text-slate-700 dark:text-slate-300">
                    <span className="font-semibold text-indigo-600 dark:text-indigo-400 mr-1.5">
                      Ngữ cảnh sách:
                    </span>
                    <span className="italic">{maskedExample}</span>
                  </div>
                )}

                {hintString && !result && (
                  <div className="inline-block rounded-xl border border-amber-200 dark:border-amber-800/70 bg-amber-50 dark:bg-amber-950/40 px-4 py-2 font-mono text-base sm:text-lg font-bold tracking-widest text-amber-800 dark:text-amber-300">
                    {hintString}
                  </div>
                )}
              </div>
            )}

            {/* Answer Form */}
            <form onSubmit={handleSubmit} className="max-w-xl mx-auto">
              <input
                ref={inputRef}
                type="text"
                disabled={Boolean(result)}
                value={userInput}
                onChange={(e) => setUserInput(e.target.value)}
                autoComplete="off"
                autoCapitalize="off"
                spellCheck={false}
                placeholder={
                  direction === 'en-to-vi'
                    ? 'Nhập nghĩa tiếng Việt (VD: cấm, ngăn cấm)...'
                    : 'Nhập từ tiếng Anh chính xác...'
                }
                className="w-full rounded-2xl border-2 border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-4 py-3.5 text-center text-base sm:text-lg font-semibold text-slate-900 dark:text-white placeholder:font-normal placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white dark:focus:bg-slate-900 focus:outline-none focus:ring-4 focus:ring-indigo-500/15 disabled:opacity-65"
              />
            </form>
          </div>

          {/* Instant Result + WordDetailPanel */}
          {result && (
            <TypingResultCard
              result={result}
              wordItem={currentWord}
              mode={direction}
              accent={accent}
              rate={rate}
              onAudioError={(msg) => setAudioWarning(msg)}
            />
          )}
        </div>
      )}
    </PracticeFullscreenShell>
  );
}
