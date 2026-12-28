"use client"

import { TestMode, TimeLimit } from "@/types/typing"

interface ModeSelectorProps {
    mode: TestMode
    timeLimit: TimeLimit
    onModeChange: (mode: TestMode) => void
    onTimeChange: (time: TimeLimit) => void
}

const TIME_OPTIONS: TimeLimit[] = [15, 30, 60]

export function ModeSelector({
    mode,
    timeLimit,
    onModeChange,
    onTimeChange,
}: ModeSelectorProps) {
    return (
        <div className="mx-auto mb-10 inline-flex flex-wrap items-center justify-center gap-1 p-1.5 rounded-xl bg-surface border border-borderSoft shadow-[0_2px_10px_rgba(15,23,42,0.04)]">
            <button
                onClick={() => onModeChange("time")}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-all ${
                    mode === "time"
                        ? "text-accent bg-accentDim"
                        : "text-textSub hover:text-textMain"
                }`}
            >
                <span className="flex items-center gap-1.5">
                    <svg
                        className="w-3.5 h-3.5"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                    >
                        <circle cx="12" cy="12" r="10" />
                        <polyline points="12 6 12 12 16 14" />
                    </svg>
                    time
                </span>
            </button>

            <button
                onClick={() => onModeChange("quote")}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-all ${
                    mode === "quote"
                        ? "text-accent bg-accentDim"
                        : "text-textSub hover:text-textMain"
                }`}
            >
                <span className="flex items-center gap-1.5">
                    <svg
                        className="w-3.5 h-3.5"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                    >
                        <path d="M3 21c3 0 7-1 7-8V5c0-1.25-.756-2.017-2-2H4c-1.25 0-2 .75-2 1.972V11c0 1.25.75 2 2 2 1 0 1 0 1 1v1c0 1-1 2-2 2s-1 .008-1 1.031V20c0 1 0 1 1 1z" />
                        <path d="M15 21c3 0 7-1 7-8V5c0-1.25-.757-2.017-2-2h-4c-1.25 0-2 .75-2 1.972V11c0 1.25.75 2 2 2h.75c0 2.25.25 4-2.75 4v3c0 1 0 1 1 1z" />
                    </svg>
                    quote
                </span>
            </button>

            {mode === "time" && (
                <>
                    <div className="w-px h-5 bg-borderSoft mx-1" />
                    <div className="flex items-center gap-1">
                        {TIME_OPTIONS.map((t) => (
                            <button
                                key={t}
                                onClick={() => onTimeChange(t)}
                                className={`px-3 py-1.5 rounded-lg text-xs font-mono font-medium transition-all ${
                                    timeLimit === t
                                        ? "text-accent bg-accentDim"
                                        : "text-textSub hover:text-textMain"
                                }`}
                            >
                                {t}
                            </button>
                        ))}
                    </div>
                </>
            )}
        </div>
    )
}
