"use client"

import { Header } from "@/components/Header"
import { ModeSelector } from "@/components/ModeSelector"
import { TypingTest } from "@/components/TypingTest"
import { ResultsScreen } from "@/components/ResultsScreen"
import { useTypingEngine } from "@/hooks/useTypingEngine"

export default function PlayPage() {
    const engine = useTypingEngine()

    return (
        <>
            <Header
                brandHref="/"
                onReset={() => engine.resetTest()}
                onFocusInput={engine.focusInput}
                showMultiplayerLink
            />

            <main className="w-full max-w-4xl mx-auto px-5 sm:px-8 flex-1 flex flex-col justify-center py-6">
                <ModeSelector
                    mode={engine.mode}
                    timeLimit={engine.timeLimit}
                    onModeChange={(nextMode) => {
                        if (nextMode !== engine.mode) engine.resetTest(nextMode)
                    }}
                    onTimeChange={(nextTime) =>
                        engine.resetTest(engine.mode, nextTime)
                    }
                />

                {engine.finished && engine.finalStats ? (
                    <ResultsScreen
                        stats={engine.finalStats}
                        samples={engine.wpmSamples}
                        mode={engine.mode}
                        timeLimit={engine.timeLimit}
                        currentQuote={engine.currentQuote}
                        onRestart={() => engine.resetTest()}
                    />
                ) : (
                    <TypingTest
                        mode={engine.mode}
                        timeLimit={engine.timeLimit}
                        currentQuote={engine.currentQuote}
                        words={engine.words}
                        wordIndex={engine.wordIndex}
                        typedHistory={engine.typedHistory}
                        started={engine.started}
                        elapsedSeconds={engine.elapsedSeconds}
                        liveWpm={engine.liveWpm}
                        isFocused={engine.isFocused}
                        scrollOffset={engine.scrollOffset}
                        inputRef={engine.inputRef}
                        viewportRef={engine.viewportRef}
                        wordsWrapperRef={engine.wordsWrapperRef}
                        caretRef={engine.caretRef}
                        onKeyDown={engine.handleKeyDown}
                        onFocus={() => engine.setIsFocused(true)}
                        onBlur={() => {
                            if (!engine.finished) engine.setIsFocused(false)
                        }}
                        onClickFocus={engine.focusInput}
                        onRestart={() => engine.resetTest()}
                    />
                )}
            </main>

            <footer className="w-full max-w-5xl mx-auto px-5 sm:px-8 py-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-textMuted">
                <div className="flex flex-wrap items-center justify-center gap-4">
                    <span className="flex items-center gap-1.5">
                        <span className="kbd">tab</span> +{" "}
                        <span className="kbd">enter</span> restart
                    </span>
                    <span className="flex items-center gap-1.5">
                        <span className="kbd">esc</span> quick reset
                    </span>
                </div>
                <div className="font-mono text-[11px] opacity-80">
                    5 chars = 1 word • real-time engine
                </div>
            </footer>
        </>
    )
}
