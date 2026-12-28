"use client"

import {
    Quote,
    TestMode,
    TimeLimit,
    TypingStats,
    WpmSample,
} from "@/types/typing"
import { WpmChart } from "./WpmChart"

interface ResultsScreenProps {
    stats: TypingStats
    samples: WpmSample[]
    mode: TestMode
    timeLimit: TimeLimit
    currentQuote: Quote | null
    onRestart: () => void
}

export function ResultsScreen({
    stats,
    samples,
    mode,
    timeLimit,
    currentQuote,
    onRestart,
}: ResultsScreenProps) {
    return (
        <section className="w-full animate-fade-up">
            <div className="rounded-2xl bg-surface border border-borderSoft p-6 sm:p-8 shadow-[0_8px_32px_rgba(15,23,42,0.06)]">
                {/* Top Summary & Chart Grid */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-center">
                    <div className="lg:col-span-3 flex flex-row lg:flex-col justify-around lg:justify-center gap-4 lg:gap-6">
                        <div>
                            <div className="text-xs font-mono uppercase tracking-wider text-textMuted mb-1">
                                wpm
                            </div>
                            <div className="font-mono text-5xl sm:text-6xl font-bold text-accent leading-none tabular-nums">
                                {stats.wpm}
                            </div>
                        </div>
                        <div>
                            <div className="text-xs font-mono uppercase tracking-wider text-textMuted mb-1">
                                acc
                            </div>
                            <div className="font-mono text-4xl sm:text-5xl font-bold text-textMain leading-none tabular-nums">
                                {stats.acc}%
                            </div>
                        </div>
                    </div>

                    <WpmChart samples={samples} />
                </div>

                {/* Secondary Stats Row */}
                <div className="mt-8 pt-6 border-t border-borderSoft grid grid-cols-2 sm:grid-cols-4 gap-4 sm:gap-6">
                    <div>
                        <div className="text-xs font-mono text-textMuted mb-1">
                            test type
                        </div>
                        <div className="font-mono text-base font-medium text-textMain">
                            {mode === "time" ? `time ${timeLimit}s` : "quote"}
                        </div>
                    </div>
                    <div>
                        <div className="text-xs font-mono text-textMuted mb-1">
                            raw wpm
                        </div>
                        <div className="font-mono text-base font-medium text-textMain tabular-nums">
                            {stats.rawWpm}
                        </div>
                    </div>
                    <div>
                        <div
                            className="text-xs font-mono text-textMuted mb-1"
                            title="correct / incorrect / extra / missed"
                        >
                            characters
                        </div>
                        <div className="font-mono text-base font-medium text-textMain tabular-nums">
                            {stats.correctChars} / {stats.incorrectChars} /{" "}
                            {stats.extraChars} / {stats.missedChars}
                        </div>
                    </div>
                    <div>
                        <div className="text-xs font-mono text-textMuted mb-1">
                            time
                        </div>
                        <div className="font-mono text-base font-medium text-textMain tabular-nums">
                            {Math.round(stats.elapsedSec)}s
                        </div>
                    </div>
                </div>

                {mode === "quote" && currentQuote && (
                    <div className="mt-4 text-xs font-mono text-textSub italic">
                        Quote: — {currentQuote.author}
                    </div>
                )}

                <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
                    <button
                        onClick={onRestart}
                        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-accent hover:bg-accentHover text-white dark:text-[#111214] font-semibold text-sm shadow-[0_4px_14px_rgba(79,70,229,0.28)] dark:shadow-[0_4px_14px_rgba(245,185,66,0.22)] transition-all focus:outline-none"
                    >
                        <svg
                            className="w-4 h-4"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2.4"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                        >
                            <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
                            <path d="M3 3v5h5" />
                        </svg>
                        <span>next test</span>
                    </button>
                </div>
            </div>
        </section>
    )
}
