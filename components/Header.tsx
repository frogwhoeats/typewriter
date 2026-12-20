"use client"

import { useState } from "react"
import { soundEngine } from "@/utils/sound"

interface HeaderProps {
    onReset: () => void
    onFocusInput: () => void
}

export function Header({ onReset, onFocusInput }: HeaderProps) {
    const [soundOn, setSoundOn] = useState(false)

    const handleToggleSound = () => {
        const enabled = soundEngine.toggle()
        setSoundOn(enabled)
        onFocusInput()
    }

    return (
        <header className="w-full max-w-5xl mx-auto px-5 sm:px-8 pt-6 pb-4 flex items-center justify-between">
            <button
                onClick={onReset}
                className="flex items-center gap-2.5 group focus:outline-none"
            >
                <div className="w-8 h-8 rounded-lg bg-accentDim border border-accent/30 flex items-center justify-center text-accent group-hover:bg-accent group-hover:text-bg transition-colors">
                    <svg
                        className="w-4 h-4"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.4"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                    >
                        <path d="M4 17l6-6-6-6M12 19h8" />
                    </svg>
                </div>
                <div className="text-left">
                    <span className="font-mono font-semibold text-lg tracking-tight text-textMain group-hover:text-accent transition-colors">
                        typewriter
                    </span>
                    <span className="hidden sm:inline-block ml-1.5 text-[10px] font-mono uppercase tracking-widest text-textMuted px-1.5 py-0.5 rounded bg-surface border border-white/5">
                        v1.0
                    </span>
                </div>
            </button>

            <div className="flex items-center gap-2">
                <button
                    onClick={handleToggleSound}
                    title="Toggle keypress sound"
                    className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-surface hover:bg-surfaceHover border border-white/5 text-textSub hover:text-textMain text-xs font-medium transition-all focus:outline-none"
                >
                    {soundOn ? (
                        <svg
                            className="w-4 h-4 text-accent"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                        >
                            <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
                            <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
                            <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
                        </svg>
                    ) : (
                        <svg
                            className="w-4 h-4"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                        >
                            <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
                            <line x1="23" y1="9" x2="17" y2="15" />
                            <line x1="17" y1="9" x2="23" y2="15" />
                        </svg>
                    )}
                    <span className="hidden sm:inline">
                        {soundOn ? "sound on" : "sound off"}
                    </span>
                </button>
            </div>
        </header>
    )
}
