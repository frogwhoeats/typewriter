"use client"

import { PlayerProgressSnapshot, PublicPlayer } from "@/shared/multiplayer"

interface PlayerRaceStripProps {
    players: PublicPlayer[]
    currentPlayerId: string | null
    localLiveWpm: number
    localWordIndex: number
    totalWords: number
}

export function PlayerRaceStrip({
    players,
    currentPlayerId,
    localLiveWpm,
    localWordIndex,
    totalWords,
}: PlayerRaceStripProps) {
    const getDisplayProgress = (
        player: PublicPlayer
    ): { pct: number; wpm: number; acc: number } => {
        if (player.id === currentPlayerId) {
            const pct =
                totalWords > 0
                    ? Math.min(
                          100,
                          Math.round((localWordIndex / totalWords) * 100)
                      )
                    : 0
            return {
                pct: Math.max(pct, player.progress.progressPct),
                wpm: Math.max(localLiveWpm, 0),
                acc: player.progress.acc,
            }
        }
        const p: PlayerProgressSnapshot = player.progress
        return { pct: p.progressPct, wpm: p.wpm, acc: p.acc }
    }

    return (
        <div className="mb-6 rounded-2xl bg-surface border border-borderSoft p-4 shadow-[0_2px_12px_rgba(15,23,42,0.04)]">
            <div className="flex items-center justify-between mb-3">
                <span className="text-[11px] font-mono uppercase tracking-wider text-textMuted">
                    Live Race ({players.length})
                </span>
                <span className="text-[11px] font-mono text-textMuted">
                    WPM • ACC
                </span>
            </div>

            <div className="space-y-2.5">
                {players.map((player) => {
                    const isMe = player.id === currentPlayerId
                    const stats = getDisplayProgress(player)
                    const barWidth = Math.max(
                        stats.pct,
                        player.progress.wordIndex > 0 ? 4 : 0
                    )

                    return (
                        <div key={player.id} className="space-y-1">
                            <div className="flex items-center justify-between text-xs font-mono">
                                <div className="flex items-center gap-2 min-w-0">
                                    <span
                                        className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                                            player.connected
                                                ? "bg-emerald-500"
                                                : "bg-amber-500 animate-pulse"
                                        }`}
                                    />
                                    <span
                                        className={`font-semibold truncate ${
                                            isMe
                                                ? "text-accent"
                                                : "text-textMain"
                                        }`}
                                    >
                                        {player.displayName}
                                    </span>
                                    {player.isOwner && (
                                        <span className="text-[9px] px-1.5 py-0.5 rounded bg-accentDim text-accent uppercase">
                                            owner
                                        </span>
                                    )}
                                    {!player.connected && (
                                        <span className="text-[10px] text-amber-600">
                                            reconnecting
                                        </span>
                                    )}
                                </div>
                                <div className="flex items-center gap-3 tabular-nums shrink-0">
                                    <span className="text-textMain font-semibold">
                                        {stats.wpm} wpm
                                    </span>
                                    <span className="text-textSub w-10 text-right">
                                        {stats.acc}%
                                    </span>
                                </div>
                            </div>
                            <div className="h-1.5 w-full rounded-full bg-bg border border-borderSoft/60 overflow-hidden">
                                <div
                                    className={`h-full rounded-full transition-all duration-300 ${
                                        isMe ? "bg-accent" : "bg-textMuted/70"
                                    }`}
                                    style={{ width: `${barWidth}%` }}
                                />
                            </div>
                        </div>
                    )
                })}
            </div>
        </div>
    )
}
