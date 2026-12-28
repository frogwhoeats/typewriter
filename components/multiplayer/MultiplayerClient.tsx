"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import { Header } from "@/components/Header"
import { TypingTest } from "@/components/TypingTest"
import {
    useTypingEngine,
    type TypingProgressData,
} from "@/hooks/useTypingEngine"
import { useMultiplayerClient } from "@/hooks/useMultiplayerClient"
import { LobbyView } from "./LobbyView"
import { PlayerRaceStrip } from "./PlayerRaceStrip"
import { LeaderboardScreen } from "./LeaderboardScreen"

export function MultiplayerClient() {
    const mp = useMultiplayerClient()
    const [countdownDisplay, setCountdownDisplay] = useState<number | null>(
        null
    )

    const loadedRoundIdRef = useRef<number | null>(null)
    const startedRoundIdRef = useRef<number | null>(null)
    const finalizedRoundIdRef = useRef<number | null>(null)
    const lastProgressSentAtRef = useRef(0)
    const pendingFlushTimerRef = useRef<NodeJS.Timeout | null>(null)
    const activeRoundIdRef = useRef<number | null>(null)

    const sendProgressThrottled = useCallback(
        (data: TypingProgressData, force = false) => {
            const roundId = activeRoundIdRef.current
            if (!roundId) return

            const now = Date.now()
            const elapsed = now - lastProgressSentAtRef.current

            if (force || elapsed >= 150) {
                lastProgressSentAtRef.current = now
                if (pendingFlushTimerRef.current) {
                    clearTimeout(pendingFlushTimerRef.current)
                    pendingFlushTimerRef.current = null
                }
                mp.sendProgress({
                    roundId,
                    wordIndex: data.wordIndex,
                    typedHistory: data.typedHistory,
                    totalKeystrokes: data.totalKeystrokes,
                    correctKeystrokes: data.correctKeystrokes,
                })
                return
            }

            if (!pendingFlushTimerRef.current) {
                pendingFlushTimerRef.current = setTimeout(() => {
                    pendingFlushTimerRef.current = null
                    const currentRoundId = activeRoundIdRef.current
                    if (!currentRoundId) return
                    lastProgressSentAtRef.current = Date.now()
                    mp.sendProgress({
                        roundId: currentRoundId,
                        wordIndex: data.wordIndex,
                        typedHistory: data.typedHistory,
                        totalKeystrokes: data.totalKeystrokes,
                        correctKeystrokes: data.correctKeystrokes,
                    })
                }, 150 - elapsed)
            }
        },
        [mp]
    )

    const engine = useTypingEngine({
        external: true,
        disabled: mp.room?.phase !== "playing",
        allowReset: false,
        onProgress: (data) => {
            if (mp.room?.phase === "playing") {
                sendProgressThrottled(data)
            }
        },
    })

    const {
        room,
        reconnectState,
        clockOffsetMs,
        sendProgress,
        consumeReconnectState,
    } = mp
    const round = room?.round ?? null
    const {
        loadExternalRound,
        startExternalTimer,
        finishExternalTest,
        focusInput,
        getSnapshot,
    } = engine

    activeRoundIdRef.current =
        room &&
        (room.phase === "countdown" || room.phase === "playing") &&
        round
            ? round.roundId
            : null

    // Reset round refs when returning to lobby or leaving room
    useEffect(() => {
        if (!room || room.phase === "lobby") {
            loadedRoundIdRef.current = null
            startedRoundIdRef.current = null
            finalizedRoundIdRef.current = null
            setCountdownDisplay(null)
            if (pendingFlushTimerRef.current) {
                clearTimeout(pendingFlushTimerRef.current)
                pendingFlushTimerRef.current = null
            }
        }
    }, [room])

    // Load words whenever a new round is scheduled or reconnected into an active round
    useEffect(() => {
        if (!room || !round) return
        if (room.phase !== "countdown" && room.phase !== "playing") return

        if (loadedRoundIdRef.current !== round.roundId) {
            loadedRoundIdRef.current = round.roundId
            loadExternalRound(
                round.words,
                round.duration,
                reconnectState ?? undefined
            )
            if (reconnectState) {
                consumeReconnectState()
            }
        }
    }, [room, round, reconnectState, loadExternalRound, consumeReconnectState])

    // Synchronized countdown display using server-authoritative start time
    useEffect(() => {
        if (!room || !round || room.phase !== "countdown") {
            setCountdownDisplay(null)
            return
        }

        const tickCountdown = () => {
            const estimatedServerNow = Date.now() + clockOffsetMs
            const msRemaining = round.serverStartTime - estimatedServerNow
            setCountdownDisplay(Math.max(0, Math.ceil(msRemaining / 1000)))
        }

        tickCountdown()
        const interval = setInterval(tickCountdown, 100)
        return () => clearInterval(interval)
    }, [room, round, clockOffsetMs])

    // Start local engine timer when server transitions round to playing
    useEffect(() => {
        if (!room || !round || room.phase !== "playing") return
        if (startedRoundIdRef.current === round.roundId) return

        startedRoundIdRef.current = round.roundId
        const estimatedServerNow = Date.now() + clockOffsetMs
        const initialElapsed = Math.max(
            0,
            Math.min(
                round.duration,
                (estimatedServerNow - round.serverStartTime) / 1000
            )
        )
        startExternalTimer(initialElapsed)
        focusInput()
    }, [room, round, clockOffsetMs, startExternalTimer, focusInput])

    // Proactively send final snapshot just before serverEndTime so no keystroke is missed
    useEffect(() => {
        if (!room || !round || room.phase !== "playing") return

        const estimatedServerNow = Date.now() + clockOffsetMs
        const msUntilEnd = round.serverEndTime - estimatedServerNow
        const sendAtMs = Math.max(0, msUntilEnd - 50)

        const timer = setTimeout(() => {
            if (finalizedRoundIdRef.current === round.roundId) return
            finalizedRoundIdRef.current = round.roundId
            const snap = getSnapshot()
            sendProgress({
                roundId: round.roundId,
                wordIndex: snap.wordIndex,
                typedHistory: snap.typedHistory,
                totalKeystrokes: snap.totalKeystrokes,
                correctKeystrokes: snap.correctKeystrokes,
                isFinal: true,
            })
        }, sendAtMs)

        return () => clearTimeout(timer)
    }, [room, round, clockOffsetMs, getSnapshot, sendProgress])

    // Also flush final snapshot when server broadcasts round_finished
    useEffect(() => {
        if (!room || room.phase !== "results") return
        finishExternalTest(room.duration)
    }, [room, finishExternalTest])

    // Cleanup pending flush timer on unmount
    useEffect(() => {
        return () => {
            if (pendingFlushTimerRef.current) {
                clearTimeout(pendingFlushTimerRef.current)
            }
        }
    }, [])

    const displayElapsed =
        room &&
        round &&
        room.phase === "playing" &&
        mp.lastTickRemaining !== null
            ? Math.max(0, round.duration - mp.lastTickRemaining)
            : 0

    return (
        <>
            <Header
                backToSoloHref="/play"
                brandHref="/"
                onFocusInput={
                    room?.phase === "playing" ? engine.focusInput : undefined
                }
            />

            <main className="w-full max-w-4xl mx-auto px-5 sm:px-8 flex-1 flex flex-col justify-center py-6">
                {!room || room.phase === "lobby" ? (
                    <LobbyView
                        connectionStatus={mp.connectionStatus}
                        room={room}
                        playerId={mp.playerId}
                        isOwner={mp.isOwner}
                        error={mp.error}
                        kickedReason={mp.kickedReason}
                        pendingAction={mp.pendingAction}
                        onCreateRoom={mp.createRoom}
                        onJoinRoom={mp.joinRoom}
                        onLeaveRoom={mp.leaveRoom}
                        onUpdateDuration={mp.updateSettings}
                        onStartRound={mp.startRound}
                        onKickPlayer={mp.kickPlayer}
                        onRetryConnect={mp.retryConnect}
                        onClearError={mp.clearError}
                        onClearKicked={mp.clearKicked}
                    />
                ) : room.phase === "results" ? (
                    <LeaderboardScreen
                        room={room}
                        currentPlayerId={mp.playerId}
                        isOwner={mp.isOwner}
                        samples={engine.wpmSamples}
                        onReturnToLobby={mp.returnToLobby}
                        onLeaveRoom={mp.leaveRoom}
                    />
                ) : (
                    <div className="w-full relative">
                        {mp.error && (
                            <div className="mb-4 px-4 py-2.5 rounded-xl bg-error/10 border border-error/30 text-xs font-mono text-error flex items-center justify-between gap-3">
                                <span>{mp.error.message}</span>
                                <button
                                    onClick={mp.clearError}
                                    className="underline shrink-0"
                                >
                                    dismiss
                                </button>
                            </div>
                        )}

                        <PlayerRaceStrip
                            players={room.players}
                            currentPlayerId={mp.playerId}
                            localLiveWpm={engine.liveWpm}
                            localWordIndex={engine.wordIndex}
                            totalWords={engine.words.length}
                        />

                        {room.phase === "countdown" && (
                            <div className="mb-4 px-4 py-3 rounded-xl bg-accentDim border border-accent/20 flex items-center justify-between font-mono">
                                <span className="text-sm text-accent font-semibold">
                                    Round {round?.roundId} starting in...
                                </span>
                                <span className="text-3xl font-bold text-accent tabular-nums">
                                    {countdownDisplay && countdownDisplay > 0
                                        ? countdownDisplay
                                        : "GO!"}
                                </span>
                            </div>
                        )}

                        <div
                            className={
                                room.phase === "countdown"
                                    ? "pointer-events-none opacity-80"
                                    : ""
                            }
                        >
                            <TypingTest
                                mode="time"
                                timeLimit={round?.duration ?? room.duration}
                                currentQuote={null}
                                words={engine.words}
                                wordIndex={engine.wordIndex}
                                typedHistory={engine.typedHistory}
                                started={room.phase === "playing"}
                                elapsedSeconds={
                                    room.phase === "playing"
                                        ? displayElapsed
                                        : 0
                                }
                                liveWpm={engine.liveWpm}
                                isFocused={
                                    room.phase === "countdown"
                                        ? true
                                        : engine.isFocused
                                }
                                scrollOffset={engine.scrollOffset}
                                inputRef={engine.inputRef}
                                viewportRef={engine.viewportRef}
                                wordsWrapperRef={engine.wordsWrapperRef}
                                caretRef={engine.caretRef}
                                onKeyDown={engine.handleKeyDown}
                                onFocus={() => engine.setIsFocused(true)}
                                onBlur={() => {
                                    if (room.phase === "playing") {
                                        engine.setIsFocused(false)
                                    }
                                }}
                                onClickFocus={engine.focusInput}
                                onRestart={() => {}}
                                showRestartButton={false}
                            />
                        </div>
                    </div>
                )}
            </main>

            <footer className="w-full max-w-5xl mx-auto px-5 sm:px-8 py-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-textMuted">
                <div className="flex flex-wrap items-center justify-center gap-4">
                    <span className="font-mono text-[11px]">
                        multiplayer • server-authoritative timing
                    </span>
                </div>
                <div className="font-mono text-[11px] opacity-70">
                    5 chars = 1 word • real-time engine
                </div>
            </footer>
        </>
    )
}
