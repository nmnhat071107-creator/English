import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Check,
  CheckCircle2,
  Filter,
  Headphones,
  RotateCw,
  Shuffle,
  SkipForward,
  XCircle,
} from 'lucide-react';
import PracticeFullscreenShell from '../common/PracticeFullscreenShell';
import WordDetailPanel from '../common/WordDetailPanel';
import AudioControls from './AudioControls';
import { sampleVocab } from '../../data/sampleVocab';
import {
  computeCharDiff,
  maskWordInSentence,
  matchEnglishWord,
} from '../../utils/textMatcher';
import { ttsService } from '../../services/ttsService';
import { useKeyboardShortcuts } from '../../hooks/useKeyboardShortcuts';

function shuffleArray(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export default function ListeningView({
  deck,
  accent,
  onChangeAccent,
  rate,
  onChangeRate,
  onUpdateWordStatus,
  onGoToImport,
}) {
  const [exerciseMode, setExerciseMode] = useState('dictation'); // 'dictation' | 'mcq'
  const [mcqOptionType, setMcqOptionType] = useState('vi'); // 'vi' | 'en'
  const [listenTarget, setListenTarget] = useState('word'); // 'word' | 'example'
  const [onlyUnlearned, setOnlyUnlearned] = useState(false);
  const [isShuffled, setIsShuffled] = useState(false);
  const [shuffledOrder, setShuffledOrder] = useState([]);

  const [currentIndex, setCurrentIndex] = useState(0);
  const [questionSeed, setQuestionSeed] = useState(0);
  const [userInput, setUserInput] = useState('');
  const [selectedChoiceId, setSelectedChoiceId] = useState(null);
  const [result, setResult] = useState(null);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [audioWarning, setAudioWarning] = useState('');
  const [stats, setStats] = useState({ correct: 0, total: 0 });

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
    setSelectedChoiceId(null);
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
  const firstExample = currentWord?.examples?.[0] || null;

  const playCurrentAudio = useCallback(
    (targetOverride = null) => {
      if (!currentWord) return;
      const effectiveTarget = targetOverride || listenTarget;
      const textToSpeak =
        effectiveTarget === 'example' && firstExample?.en ? firstExample.en : currentWord.word;
      if (!textToSpeak) return;
      setAudioWarning('');
      ttsService
        .speak(textToSpeak, {
          accent,
          rate,
          onStart: () => setIsSpeaking(true),
          onEnd: () => setIsSpeaking(false),
          onError: (msg) => {
            setIsSpeaking(false);
            setAudioWarning(msg);
          },
        })
        .catch(() => setIsSpeaking(false));
    },
    [currentWord, firstExample?.en, listenTarget, accent, rate]
  );

  useEffect(() => () => ttsService.stop(), []);

  // Auto-play audio when moving to a new item
  useEffect(() => {
    if (!currentWord || result) return;
    playCurrentAudio();
    if (exerciseMode === 'dictation') {
      setTimeout(() => inputRef.current?.focus(), 60);
    }
  }, [deck?.id, currentIndex, currentWord?.id, questionSeed, exerciseMode]);

  // Build deterministic 4 MCQ choices for the current question
  const mcqChoices = useMemo(() => {
    if (!currentWord) return [];
    const currentKey = String(currentWord.word || '').toLowerCase().trim();
    const poolMap = new Map();
    [...words, ...sampleVocab].forEach((w) => {
      const key = String(w.word || '').toLowerCase().trim();
      if (w.id !== currentWord.id && key && key !== currentKey && w.meaning) {
        poolMap.set(key, w);
      }
    });
    const distractors = shuffleArray(Array.from(poolMap.values())).slice(0, 3);
    return shuffleArray([currentWord, ...distractors]);
  }, [currentWord?.id, currentWord?.word, questionSeed, words.length]);

  const resetQuestionState = useCallback(() => {
    setUserInput('');
    setSelectedChoiceId(null);
    setResult(null);
    readyForNextRef.current = false;
    setAudioWarning('');
  }, []);

  const handleShuffleNow = () => {
    const ids = shuffleArray(
      (onlyUnlearned ? words.filter((w) => w.status !== 'mastered') : words).map((w) => w.id)
    );
    if (ids.length > 1 && currentWord?.id && ids[0] === currentWord.id) {
      [ids[0], ids[1]] = [ids[1], ids[0]];
    }
    setShuffledOrder(ids);
    setIsShuffled(true);
    setCurrentIndex(0);
    setQuestionSeed((s) => s + 1);
    resetQuestionState();
  };

  const handleToggleShuffle = () => {
    if (!isShuffled) {
      handleShuffleNow();
    } else {
      setIsShuffled(false);
      setCurrentIndex(0);
      setQuestionSeed((s) => s + 1);
      resetQuestionState();
    }
  };

  const handleDictationSubmit = (e) => {
    e?.preventDefault();
    if (!currentWord || result) return;
    const trimmed = userInput.trim();
    if (!trimmed) return;

    const match = matchEnglishWord(trimmed, currentWord.word);
    setResult({
      isCorrect: match.isCorrect,
      exactAccent: match.exactAccent,
      userInput: trimmed,
      skipped: false,
    });
    setStats((prev) => ({
      correct: prev.correct + (match.isCorrect ? 1 : 0),
      total: prev.total + 1,
    }));
    if (match.isCorrect && currentWord.status === 'unlearned') {
      onUpdateWordStatus(deck.id, currentWord.id, 'learning');
    }
    requestAnimationFrame(() => {
      readyForNextRef.current = true;
    });
  };

  const handleSelectChoice = useCallback(
    (choice) => {
      if (!currentWord || result || !choice) return;
      const isCorrect = choice.id === currentWord.id || choice.word === currentWord.word;
      setSelectedChoiceId(choice.id);
      setResult({
        isCorrect,
        chosenWord: choice.word,
        skipped: false,
      });
      setStats((prev) => ({
        correct: prev.correct + (isCorrect ? 1 : 0),
        total: prev.total + 1,
      }));
      if (isCorrect && currentWord.status === 'unlearned') {
        onUpdateWordStatus(deck.id, currentWord.id, 'learning');
      }
      requestAnimationFrame(() => {
        readyForNextRef.current = true;
      });
    },
    [currentWord, result, deck?.id, onUpdateWordStatus]
  );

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
    resetQuestionState();
    setQuestionSeed((s) => s + 1);
    setCurrentIndex((prev) => (prev < filteredWords.length - 1 ? prev + 1 : 0));
  }, [filteredWords.length, resetQuestionState]);

  useKeyboardShortcuts(
    {
      r: () => playCurrentAudio(),
      Enter: (e) => {
        if (result && readyForNextRef.current) {
          e.preventDefault();
          handleNext();
        }
      },
      1: () => {
        if (exerciseMode === 'mcq' && !result && mcqChoices[0]) {
          handleSelectChoice(mcqChoices[0]);
        }
      },
      2: () => {
        if (exerciseMode === 'mcq' && !result && mcqChoices[1]) {
          handleSelectChoice(mcqChoices[1]);
        }
      },
      3: () => {
        if (exerciseMode === 'mcq' && !result && mcqChoices[2]) {
          handleSelectChoice(mcqChoices[2]);
        }
      },
      4: () => {
        if (exerciseMode === 'mcq' && !result && mcqChoices[3]) {
          handleSelectChoice(mcqChoices[3]);
        }
      },
    },
    { allowInInputKeys: ['Enter'] }
  );

  const dictationDiff =
    exerciseMode === 'dictation' && result && !result.isCorrect && currentWord
      ? computeCharDiff(currentWord.word, result.userInput || '')
      : null;

  const headerControls = (
    <div className="flex flex-wrap items-center gap-1.5">
      {/* Mode Switcher */}
      <div className="inline-flex rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 p-0.5">
        <button
          type="button"
          onClick={() => {
            setExerciseMode('dictation');
            resetQuestionState();
          }}
          className={`rounded-lg px-2.5 py-1 text-xs font-bold transition-all ${
            exerciseMode === 'dictation'
              ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-sm'
              : 'text-slate-600 dark:text-slate-400'
          }`}
        >
          Nghe & Gõ
        </button>
        <button
          type="button"
          onClick={() => {
            setExerciseMode('mcq');
            resetQuestionState();
          }}
          className={`rounded-lg px-2.5 py-1 text-xs font-bold transition-all ${
            exerciseMode === 'mcq'
              ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-sm'
              : 'text-slate-600 dark:text-slate-400'
          }`}
        >
          Trắc nghiệm
        </button>
      </div>

      {exerciseMode === 'mcq' && (
        <button
          type="button"
          onClick={() => setMcqOptionType((t) => (t === 'vi' ? 'en' : 'vi'))}
          className="rounded-xl border border-slate-200 dark:border-slate-700 px-2.5 py-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
          title="Đổi ngôn ngữ đáp án trắc nghiệm"
        >
          Đáp án: {mcqOptionType === 'vi' ? 'Nghĩa Việt' : 'Từ Anh'}
        </button>
      )}

      <button
        type="button"
        onClick={() => {
          setOnlyUnlearned((v) => !v);
          setCurrentIndex(0);
          resetQuestionState();
        }}
        className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-1.5 text-xs font-semibold ${
          onlyUnlearned
            ? 'border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-700 dark:bg-amber-950/60 dark:text-amber-300'
            : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
        }`}
      >
        <Filter className="h-3.5 w-3.5" />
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
          <button
            type="button"
            onClick={handleSkip}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2 text-xs sm:text-sm font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700"
          >
            <SkipForward className="h-4 w-4" />
            Bỏ qua & Xem đáp án
          </button>

          {exerciseMode === 'dictation' && (
            <button
              type="button"
              onClick={handleDictationSubmit}
              disabled={!userInput.trim()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-5 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-45 shadow-sm"
            >
              <Check className="h-4 w-4" />
              Kiểm tra
              <kbd className="hidden md:inline rounded bg-indigo-500/70 px-1.5 py-0.5 text-[10px] font-mono">
                Enter
              </kbd>
            </button>
          )}
        </>
      ) : (
        <>
          <button
            type="button"
            onClick={() => {
              onUpdateWordStatus(deck.id, currentWord.id, 'mastered');
              if (onlyUnlearned) {
                resetQuestionState();
                setQuestionSeed((s) => s + 1);
                setCurrentIndex((prev) => (prev >= filteredWords.length - 1 ? 0 : prev));
              }
            }}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs sm:text-sm font-semibold transition-all ${
              currentWord.status === 'mastered'
                ? 'border-emerald-600 bg-emerald-600 text-white'
                : 'border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100'
            }`}
          >
            <CheckCircle2 className="h-4 w-4" />
            {currentWord.status === 'mastered' ? 'Đã thuộc' : 'Đánh dấu Đã thuộc'}
          </button>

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
      title="Luyện nghe"
      modeBadge={exerciseMode === 'dictation' ? 'Dictation (Nghe & Gõ)' : 'Trắc nghiệm'}
      currentIndex={currentIndex}
      totalCount={filteredWords.length}
      headerControls={headerControls}
      bottomBar={bottomBar}
    >
      {audioWarning && (
        <div className="mb-3 rounded-xl border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 px-3.5 py-2.5 text-xs sm:text-sm text-amber-800 dark:text-amber-200">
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
            Luyện nghe lại tất cả {words.length} từ
          </button>
        </div>
      ) : (
        <div className="space-y-5">
          {/* Audio Controls Bar */}
          <AudioControls
            accent={accent}
            onChangeAccent={onChangeAccent}
            rate={rate}
            onChangeRate={onChangeRate}
            listenTarget={listenTarget}
            onChangeListenTarget={(val) => {
              setListenTarget(val);
              playCurrentAudio(val);
            }}
            hasExample={Boolean(firstExample?.en)}
            onReplay={() => playCurrentAudio()}
            isSpeaking={isSpeaking}
          />

          {/* Exercise Stage */}
          <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-7 shadow-soft space-y-5">
            <div className="flex flex-col items-center text-center gap-2">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 dark:bg-indigo-950/70 text-indigo-600 dark:text-indigo-400">
                <Headphones className="h-6 w-6" />
              </div>
              <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                {exerciseMode === 'dictation'
                  ? listenTarget === 'example' && firstExample?.en
                    ? 'Nghe câu ví dụ và điền từ vựng tiếng Anh bị ẩn'
                    : 'Nghe phát âm và gõ lại chính xác từ tiếng Anh'
                  : 'Nghe phát âm và chọn đáp án đúng (phím 1–4)'}
              </p>

              {exerciseMode === 'dictation' && listenTarget === 'example' && firstExample?.en && (
                <p className="max-w-2xl rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 px-4 py-2.5 text-sm italic text-slate-700 dark:text-slate-200">
                  {result
                    ? firstExample.en
                    : maskWordInSentence(firstExample.en, currentWord.word)}
                </p>
              )}
            </div>

            {/* Mode 1: Dictation Input */}
            {exerciseMode === 'dictation' && (
              <form onSubmit={handleDictationSubmit} className="max-w-xl mx-auto">
                <input
                  ref={inputRef}
                  type="text"
                  disabled={Boolean(result)}
                  value={userInput}
                  onChange={(e) => setUserInput(e.target.value)}
                  autoComplete="off"
                  autoCapitalize="off"
                  spellCheck={false}
                  placeholder="Gõ từ tiếng Anh bạn nghe được..."
                  className="w-full rounded-2xl border-2 border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-4 py-3.5 text-center text-lg font-bold tracking-wide text-slate-900 dark:text-white focus:border-indigo-500 focus:bg-white dark:focus:bg-slate-900 focus:outline-none focus:ring-4 focus:ring-indigo-500/15 disabled:opacity-65"
                />
              </form>
            )}

            {/* Mode 2: Multiple Choice Options */}
            {exerciseMode === 'mcq' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {mcqChoices.map((choice, idx) => {
                  const isCorrectChoice =
                    choice.id === currentWord.id || choice.word === currentWord.word;
                  const isSelected = selectedChoiceId === choice.id;

                  let cardClasses =
                    'border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/40 hover:border-indigo-400 hover:bg-indigo-50/50 dark:hover:bg-indigo-950/30 text-slate-800 dark:text-slate-100';

                  if (result) {
                    if (isCorrectChoice) {
                      cardClasses =
                        'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-900 dark:text-emerald-100 ring-2 ring-emerald-500/20';
                    } else if (isSelected) {
                      cardClasses =
                        'border-rose-500 bg-rose-50 dark:bg-rose-950/50 text-rose-900 dark:text-rose-100';
                    } else {
                      cardClasses =
                        'border-slate-200/70 dark:border-slate-800 bg-slate-50/40 dark:bg-slate-900/40 opacity-55';
                    }
                  }

                  return (
                    <button
                      key={`${choice.id}-${idx}`}
                      type="button"
                      disabled={Boolean(result)}
                      onClick={() => handleSelectChoice(choice)}
                      className={`flex items-start gap-3 rounded-2xl border-2 p-4 text-left transition-all ${cardClasses}`}
                    >
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-mono font-bold">
                        {idx + 1}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="text-sm sm:text-base font-bold leading-snug">
                          {mcqOptionType === 'vi'
                            ? choice.meaning || '(Chưa có nghĩa)'
                            : choice.word}
                        </div>
                        {mcqOptionType === 'vi' && choice.partOfSpeech && (
                          <span className="mt-1 inline-block text-xs font-medium text-slate-500 dark:text-slate-400">
                            ({choice.partOfSpeech})
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Result Transcript + Academic Details */}
          {result && (
            <div className="space-y-4">
              <div
                className={`rounded-2xl border p-4 ${
                  result.isCorrect
                    ? 'border-emerald-200 dark:border-emerald-800/70 bg-emerald-50/80 dark:bg-emerald-950/35'
                    : 'border-rose-200 dark:border-rose-800/70 bg-rose-50/80 dark:bg-rose-950/35'
                }`}
              >
                <div className="flex items-start gap-3">
                  {result.isCorrect ? (
                    <CheckCircle2 className="h-6 w-6 shrink-0 text-emerald-600 dark:text-emerald-400 mt-0.5" />
                  ) : (
                    <XCircle className="h-6 w-6 shrink-0 text-rose-600 dark:text-rose-400 mt-0.5" />
                  )}

                  <div className="min-w-0 flex-1 space-y-2">
                    <h4
                      className={`text-base font-extrabold ${
                        result.isCorrect
                          ? 'text-emerald-800 dark:text-emerald-200'
                          : 'text-rose-800 dark:text-rose-200'
                      }`}
                    >
                      {result.skipped
                        ? 'Đã bỏ qua — Transcript & Chi tiết từ vựng'
                        : result.isCorrect
                          ? 'Nghe chính xác!'
                          : 'Chưa đúng — Xem lại transcript bên dưới'}
                    </h4>

                    {dictationDiff && (
                      <div className="rounded-xl bg-white/85 dark:bg-slate-900/80 border border-rose-200/70 dark:border-rose-900/60 p-3 space-y-1.5">
                        <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                          So sánh chính tả từng ký tự
                        </div>
                        <div className="flex flex-wrap items-center gap-1 font-mono text-sm sm:text-base font-bold">
                          {dictationDiff.userTokens.map((tk, i) => {
                            if (tk.status === 'match') {
                              return (
                                <span
                                  key={i}
                                  className="rounded px-1 py-0.5 bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                                >
                                  {tk.char === ' ' ? '␣' : tk.char}
                                </span>
                              );
                            }
                            if (tk.status === 'extra') {
                              return (
                                <span
                                  key={i}
                                  className="rounded px-1 py-0.5 bg-rose-100 text-rose-700 line-through dark:bg-rose-950 dark:text-rose-300"
                                >
                                  {tk.char === ' ' ? '␣' : tk.char}
                                </span>
                              );
                            }
                            return (
                              <span
                                key={i}
                                className="rounded px-1 py-0.5 bg-amber-100 text-amber-800 underline decoration-2 dark:bg-amber-950 dark:text-amber-300"
                              >
                                {tk.char === ' ' ? '␣' : tk.char}
                              </span>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              <WordDetailPanel
                wordItem={currentWord}
                accent={accent}
                rate={rate}
                showHeader={true}
                onAudioError={(msg) => setAudioWarning(msg)}
              />
            </div>
          )}
        </div>
      )}
    </PracticeFullscreenShell>
  );
}
