'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import { Quote, TestMode, TimeLimit, TypingStats, WpmSample } from '@/types/typing';
import { QUOTES, generateRandomWords } from '@/data/words';
import { soundEngine } from '@/utils/sound';

export function useTypingEngine() {
  const [mode, setMode] = useState<TestMode>('time');
  const [timeLimit, setTimeLimit] = useState<TimeLimit>(30);
  const [currentQuote, setCurrentQuote] = useState<Quote | null>(null);
  const [words, setWords] = useState<string[]>([]);
  const [wordIndex, setWordIndex] = useState(0);
  const [typedHistory, setTypedHistory] = useState<string[]>([]);
  const [started, setStarted] = useState(false);
  const [finished, setFinished] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [liveWpm, setLiveWpm] = useState(0);
  const [isFocused, setIsFocused] = useState(true);
  const [wpmSamples, setWpmSamples] = useState<WpmSample[]>([]);
  const [finalStats, setFinalStats] = useState<TypingStats | null>(null);
  const [scrollOffset, setScrollOffset] = useState(0);

  // Refs for accurate timer / keystroke tracking without stale closures
  const startTimeRef = useRef<number | null>(null);
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const tabPressedRef = useRef(false);
  const totalKeystrokesRef = useRef(0);
  const correctKeystrokesRef = useRef(0);
  const wordsRef = useRef<string[]>([]);
  const wordIndexRef = useRef(0);
  const typedHistoryRef = useRef<string[]>([]);
  const finishedRef = useRef(false);
  const startedRef = useRef(false);

  const inputRef = useRef<HTMLInputElement | null>(null);
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const wordsWrapperRef = useRef<HTMLDivElement | null>(null);
  const caretRef = useRef<HTMLDivElement | null>(null);

  // Keep mutable refs in sync with React state
  wordsRef.current = words;
  wordIndexRef.current = wordIndex;
  typedHistoryRef.current = typedHistory;
  finishedRef.current = finished;
  startedRef.current = started;

  const calculateStats = useCallback(
    (elapsedSecOverride?: number, isFinishedOverride = false): TypingStats => {
      const elapsedSec =
        elapsedSecOverride ??
        Math.max(((performance.now() - (startTimeRef.current ?? performance.now())) / 1000), 0.25);
      const minutes = elapsedSec / 60;

      let correctChars = 0;
      let incorrectChars = 0;
      let extraChars = 0;
      let missedChars = 0;

      const currentWords = wordsRef.current;
      const currentIdx = wordIndexRef.current;
      const history = typedHistoryRef.current;
      const done = isFinishedOverride || finishedRef.current;

      for (let i = 0; i <= currentIdx && i < currentWords.length; i++) {
        const target = currentWords[i];
        const typed = history[i] || '';
        const isPastWord = i < currentIdx || done;

        if (!typed && !isPastWord) continue;

        let wordAllCorrect = true;
        for (let c = 0; c < target.length; c++) {
          if (c < typed.length) {
            if (typed[c] === target[c]) {
              correctChars++;
            } else {
              incorrectChars++;
              wordAllCorrect = false;
            }
          } else if (isPastWord) {
            missedChars++;
            wordAllCorrect = false;
          }
        }

        if (typed.length > target.length) {
          extraChars += typed.length - target.length;
          wordAllCorrect = false;
        }

        if (i < currentIdx && wordAllCorrect) {
          correctChars++;
        }
      }

      const totalTypedChars = correctChars + incorrectChars + extraChars;
      const wpm = Math.max(0, Math.round(correctChars / 5 / minutes));
      const rawWpm = Math.max(0, Math.round(totalTypedChars / 5 / minutes));

      const totalAttempts = totalKeystrokesRef.current || totalTypedChars;
      const acc =
        totalAttempts > 0
          ? Math.min(100, Math.max(0, Math.round((correctKeystrokesRef.current / totalAttempts) * 100)))
          : 100;

      return { wpm, rawWpm, acc, correctChars, incorrectChars, extraChars, missedChars, elapsedSec };
    },
    []
  );

  const focusInput = useCallback(() => {
    if (finishedRef.current) return;
    inputRef.current?.focus({ preventScroll: true });
    setIsFocused(true);
  }, []);

  const updateCaretPosition = useCallback(() => {
    const wrapper = wordsWrapperRef.current;
    const viewport = viewportRef.current;
    const caret = caretRef.current;
    if (!wrapper || !viewport || !caret) return;

    const wordEl = wrapper.querySelector(`.word[data-index="${wordIndexRef.current}"]`) as HTMLElement | null;
    if (!wordEl) return;

    const currentTyped = typedHistoryRef.current[wordIndexRef.current] || '';
    const letters = wordEl.querySelectorAll('.letter');
    if (letters.length === 0) return;

    const wrapperRect = wrapper.getBoundingClientRect();
    let targetX = 0;
    let targetY = 0;
    let caretHeight = 28;

    if (currentTyped.length === 0) {
      const rect = letters[0].getBoundingClientRect();
      targetX = rect.left - wrapperRect.left;
      targetY = rect.top - wrapperRect.top;
      caretHeight = rect.height * 0.78;
      targetY += (rect.height - caretHeight) / 2;
    } else {
      const lastIdx = Math.min(currentTyped.length - 1, letters.length - 1);
      const rect = letters[lastIdx].getBoundingClientRect();
      targetX = rect.right - wrapperRect.left;
      targetY = rect.top - wrapperRect.top;
      caretHeight = rect.height * 0.78;
      targetY += (rect.height - caretHeight) / 2;
    }

    caret.style.height = `${caretHeight}px`;
    caret.style.transform = `translate3d(${targetX}px, ${targetY}px, 0)`;

    const lineHeight = parseFloat(getComputedStyle(viewport).lineHeight);
    const desiredRow = Math.floor(wordEl.offsetTop / lineHeight);
    if (desiredRow >= 1) {
      const offset = (desiredRow - 1) * lineHeight;
      setScrollOffset(offset);
    } else {
      setScrollOffset(0);
    }
  }, []);

  const finishTest = useCallback(() => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    setFinished(true);
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }

    const finalElapsed =
      mode === 'time'
        ? timeLimit
        : Math.max((performance.now() - (startTimeRef.current ?? performance.now())) / 1000, 1);

    const stats = calculateStats(finalElapsed, true);
    setFinalStats(stats);

    setWpmSamples((prev) => {
      if (prev.length === 0) {
        return [{ sec: 1, wpm: stats.wpm, raw: stats.rawWpm }];
      }
      if (mode === 'quote') {
        return [...prev, { sec: Number(finalElapsed.toFixed(1)), wpm: stats.wpm, raw: stats.rawWpm }];
      }
      return prev;
    });
  }, [calculateStats, mode, timeLimit]);

  const startTimer = useCallback(() => {
    if (startedRef.current) return;
    startedRef.current = true;
    setStarted(true);
    startTimeRef.current = performance.now();

    let sec = 0;
    timerRef.current = setInterval(() => {
      sec += 1;
      setElapsedSeconds(sec);
      const metrics = calculateStats(sec);
      setLiveWpm(metrics.wpm);
      setWpmSamples((prev) => [...prev, { sec, wpm: metrics.wpm, raw: metrics.rawWpm }]);

      if (mode === 'time' && timeLimit - sec <= 0) {
        finishTest();
      }
    }, 1000);
  }, [calculateStats, finishTest, mode, timeLimit]);

  const resetTest = useCallback(
    (nextMode?: TestMode, nextTimeLimit?: TimeLimit) => {
      const targetMode = nextMode ?? mode;
      const targetTime = nextTimeLimit ?? timeLimit;

      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }

      if (nextMode) setMode(nextMode);
      if (nextTimeLimit) setTimeLimit(nextTimeLimit);

      setStarted(false);
      setFinished(false);
      startedRef.current = false;
      finishedRef.current = false;
      startTimeRef.current = null;
      setElapsedSeconds(0);
      setWordIndex(0);
      wordIndexRef.current = 0;
      setTypedHistory([]);
      typedHistoryRef.current = [];
      setWpmSamples([]);
      setFinalStats(null);
      setLiveWpm(0);
      setScrollOffset(0);
      totalKeystrokesRef.current = 0;
      correctKeystrokesRef.current = 0;

      if (targetMode === 'time') {
        const initialWords = generateRandomWords(Math.max(120, targetTime * 3));
        setWords(initialWords);
        wordsRef.current = initialWords;
        setCurrentQuote(null);
      } else {
        const randomQuote = QUOTES[Math.floor(Math.random() * QUOTES.length)];
        const quoteWords = randomQuote.text.split(' ');
        setCurrentQuote(randomQuote);
        setWords(quoteWords);
        wordsRef.current = quoteWords;
      }

      if (inputRef.current) {
        inputRef.current.value = '';
      }

      requestAnimationFrame(() => {
        updateCaretPosition();
        focusInput();
      });
    },
    [focusInput, mode, timeLimit, updateCaretPosition]
  );

  // Initialize on mount
  useEffect(() => {
    resetTest('time', 30);
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Re-position caret when typed history, wordIndex, or words change
  useEffect(() => {
    if (!finished) {
      updateCaretPosition();
    }
  }, [typedHistory, wordIndex, words, finished, updateCaretPosition]);

  // Global keyboard shortcuts & resize listener
  useEffect(() => {
    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'Tab') tabPressedRef.current = false;
    };

    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      if (finishedRef.current && (e.key === 'Escape' || (e.key === 'Enter' && tabPressedRef.current))) {
        e.preventDefault();
        resetTest();
      } else if (
        !finishedRef.current &&
        document.activeElement !== inputRef.current &&
        e.key.length === 1 &&
        !e.ctrlKey &&
        !e.metaKey
      ) {
        focusInput();
      }
    };

    const handleResize = () => {
      if (!finishedRef.current) updateCaretPosition();
    };

    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('keydown', handleGlobalKeyDown);
    window.addEventListener('resize', handleResize);
    return () => {
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('keydown', handleGlobalKeyDown);
      window.removeEventListener('resize', handleResize);
    };
  }, [focusInput, resetTest, updateCaretPosition]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (finished) return;

    if (e.key === 'Tab') {
      e.preventDefault();
      tabPressedRef.current = true;
      return;
    }
    if (e.key === 'Enter' && tabPressedRef.current) {
      e.preventDefault();
      tabPressedRef.current = false;
      resetTest();
      return;
    }
    if (e.key === 'Escape') {
      e.preventDefault();
      resetTest();
      return;
    }
    tabPressedRef.current = false;

    const currentTyped = typedHistory[wordIndex] || '';
    const currentTarget = words[wordIndex] || '';

    // Backspace
    if (e.key === 'Backspace') {
      e.preventDefault();
      if (currentTyped.length > 0) {
        setTypedHistory((prev) => {
          const next = [...prev];
          next[wordIndex] = currentTyped.slice(0, -1);
          return next;
        });
        soundEngine.playClick(false, false);
      } else if (wordIndex > 0) {
        const prevIdx = wordIndex - 1;
        const prevTarget = words[prevIdx];
        const prevTyped = typedHistory[prevIdx] || '';
        if (prevTyped !== prevTarget) {
          setWordIndex(prevIdx);
          soundEngine.playClick(false, false);
        }
      }
      return;
    }

    // Space (advance word)
    if (e.key === ' ') {
      e.preventDefault();
      if (currentTyped.length === 0) return;

      if (!started) startTimer();

      const isExactMatch = currentTyped === currentTarget;
      totalKeystrokesRef.current += 1;
      if (isExactMatch) correctKeystrokesRef.current += 1;

      soundEngine.playClick(!isExactMatch, true);

      const nextIdx = wordIndex + 1;
      setWordIndex(nextIdx);

      if (mode === 'time' && words.length - nextIdx < 35) {
        setWords((prev) => [...prev, ...generateRandomWords(60)]);
      } else if (mode === 'quote' && nextIdx >= words.length) {
        finishTest();
      }
      return;
    }

    // Ignore modifier / non-printable keys
    if (e.ctrlKey || e.metaKey || e.altKey || e.key.length !== 1) return;

    e.preventDefault();
    if (!started) startTimer();
    if (currentTyped.length >= currentTarget.length + 10) return;

    const char = e.key;
    const nextPos = currentTyped.length;
    const isCorrect = nextPos < currentTarget.length && char === currentTarget[nextPos];

    const updatedWord = currentTyped + char;
    totalKeystrokesRef.current += 1;
    if (isCorrect) correctKeystrokesRef.current += 1;

    soundEngine.playClick(!isCorrect, false);

    setTypedHistory((prev) => {
      const next = [...prev];
      next[wordIndex] = updatedWord;
      return next;
    });

    // Auto-finish quote mode on exact final character
    if (mode === 'quote' && wordIndex === words.length - 1 && updatedWord === currentTarget) {
      finishTest();
    }
  };

  return {
    mode,
    timeLimit,
    currentQuote,
    words,
    wordIndex,
    typedHistory,
    started,
    finished,
    elapsedSeconds,
    liveWpm,
    isFocused,
    setIsFocused,
    wpmSamples,
    finalStats,
    scrollOffset,
    inputRef,
    viewportRef,
    wordsWrapperRef,
    caretRef,
    handleKeyDown,
    focusInput,
    resetTest,
  };
}
