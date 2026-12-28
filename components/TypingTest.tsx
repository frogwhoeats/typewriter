"use client"

import { RefObject } from "react"
import { Quote, TestMode, TimeLimit } from "@/types/typing"

interface TypingTestProps {
    mode: TestMode
    timeLimit: TimeLimit
    currentQuote: Quote | null
    words: string[]
    wordIndex: number
    typedHistory: string[]
    started: boolean
    elapsedSeconds: number
    liveWpm: number
    isFocused: boolean
    scrollOffset: number
    inputRef: RefObject<HTMLInputElement | null>
    viewportRef: RefObject<HTMLDivElement | null>
    wordsWrapperRef: RefObject<HTMLDivElement | null>
    caretRef: RefObject<HTMLDivElement | null>
    onKeyDown: (e: React.KeyboardEvent<HTMLInputElement>) => void
    onFocus: () => void
    onBlur: () => void
    onClickFocus: () => void
    onRestart: () => void
    showRestartButton?: boolean
}

export function TypingTest({
    mode,
    timeLimit,
    currentQuote,
    words,
    wordIndex,
    typedHistory,
    started,
    elapsedSeconds,
    liveWpm,
    isFocused,
    scrollOffset,
    inputRef,
    viewportRef,
    wordsWrapperRef,
    caretRef,
    onKeyDown,
    onFocus,
    onBlur,
    onClickFocus,
    onRestart,
    showRestartButton = true,
}: TypingTestProps) {
    const primaryStat =
        mode === "time"
            ? Math.max(0, timeLimit - elapsedSeconds)
            : `${Math.min(wordIndex, words.length)}/${words.length}`

    return (
        <section className="w-full">
            {/* Live Stats Bar */}
            <div className="flex items-end justify-between mb-4 px-1 h-9">
                <div className="flex items-baseline gap-5">
                    <div className="font-mono text-2xl sm:text-3xl font-semibold text-accent tabular-nums">
                        {primaryStat}
                    </div>
                    <div className="flex items-baseline gap-1.5 opacity-80">
                        <span className="font-mono text-lg sm:text-xl font-medium text-textSub tabular-nums">
                            {liveWpm}
                        </span>
                        <span className="text-xs font-mono text-textMuted uppercase">
                            wpm
                        </span>
                    </div>
                </div>
                {mode === "quote" && currentQuote && (
                    <div className="text-xs font-mono text-textMuted truncate max-w-[50%]">
                        — {currentQuote.author}
                    </div>
                )}
            </div>

            {/* Viewport Wrapper */}
            <div
                onClick={onClickFocus}
                className="relative rounded-2xl p-5 sm:p-7 bg-surface border border-borderSoft shadow-[0_4px_24px_rgba(15,23,42,0.04)] focus-within:border-accent/40 focus-within:shadow-[0_6px_30px_rgba(79,70,229,0.08)] transition-all"
            >
                <input
                    ref={inputRef}
                    className="hidden-input"
                    type="text"
                    autoComplete="off"
                    autoCorrect="off"
                    autoCapitalize="off"
                    spellCheck={false}
                    onKeyDown={onKeyDown}
                    onFocus={onFocus}
                    onBlur={onBlur}
                />

                {/* 3-Line Typing Viewport */}
                <div
                    ref={viewportRef}
                    className="typing-viewport font-mono text-xl md:text-2xl tracking-wide"
                >
                    <div
                        ref={wordsWrapperRef}
                        className="words-wrapper"
                        style={{ transform: `translateY(-${scrollOffset}px)` }}
                    >
                        <div
                            ref={caretRef}
                            className={`caret ${!started || !isFocused ? "blink" : ""}`}
                        />
                        {words.map((word, wIdx) => {
                            const typed = typedHistory[wIdx] || ""
                            const isPast = wIdx < wordIndex
                            const hasError = isPast && typed !== word
                            const extraChars =
                                typed.length > word.length
                                    ? typed.slice(word.length).split("")
                                    : []

                            return (
                                <div
                                    key={`${wIdx}-${word}`}
                                    data-index={wIdx}
                                    className={`word ${hasError ? "error-word" : ""}`}
                                >
                                    {word.split("").map((char, cIdx) => {
                                        let letterClass = "letter"
                                        if (cIdx < typed.length) {
                                            letterClass +=
                                                typed[cIdx] === char
                                                    ? " correct"
                                                    : " incorrect"
                                        }
                                        return (
                                            <span
                                                key={cIdx}
                                                className={letterClass}
                                            >
                                                {char}
                                            </span>
                                        )
                                    })}
                                    {extraChars.map((char, eIdx) => (
                                        <span
                                            key={`extra-${eIdx}`}
                                            className="letter extra"
                                        >
                                            {char}
                                        </span>
                                    ))}
                                </div>
                            )
                        })}
                    </div>
                </div>

                {/* Blur Overlay when unfocused */}
                <div
                    onClick={onClickFocus}
                    className={`blur-overlay absolute inset-0 rounded-2xl bg-surface/65 flex items-center justify-center cursor-pointer z-20 ${
                        isFocused
                            ? "opacity-0 pointer-events-none"
                            : "opacity-100"
                    }`}
                >
                    <div className="flex items-center gap-2.5 px-4 py-2.5 rounded-xl bg-surface border border-borderSoft text-textMain text-sm font-medium shadow-[0_8px_24px_rgba(15,23,42,0.08)]">
                        <svg
                            className="w-4 h-4 text-accent"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                        >
                            <path d="M12 20h9" />
                            <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />
                        </svg>
                        <span>Click here or press any key to focus</span>
                    </div>
                </div>
            </div>

            {/* Quick Restart Control */}
            {showRestartButton && (
                <div className="mt-8 flex flex-col items-center gap-3">
                    <button
                        onClick={onRestart}
                        title="Restart test (Esc or Tab+Enter)"
                        className="p-3 rounded-xl text-textSub hover:text-accent hover:bg-surface border border-transparent hover:border-borderSoft hover:shadow-sm transition-all focus:outline-none focus:ring-2 focus:ring-accent/30 group"
                    >
                        <svg
                            className="w-5 h-5 group-hover:-rotate-90 transition-transform duration-300"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                        >
                            <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
                            <path d="M3 3v5h5" />
                        </svg>
                    </button>
                </div>
            )}
        </section>
    )
}
