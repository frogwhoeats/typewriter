"use client"

import type { LeaderboardEntry, PublicRoomState } from "@/shared/multiplayer"
import type { WpmSample } from "@/types/typing"
import { WpmChart } from "@/components/WpmChart"

interface LeaderboardScreenProps {
    room: PublicRoomState
    currentPlayerId: string | null
    isOwner: boolean
    samples: WpmSample[]
    onReturnToLobby: () => void
    onLeaveRoom: () => void
}

function getRankStyle(rank: number): string {
    if (rank === 1) return "text-accent bg-accentDim border-accent/30"
    if (rank === 2)
        return "text-slate-700 bg-slate-100 border-slate-300 dark:text-slate-200 dark:bg-white/10 dark:border-white/20"
    if (rank === 3)
        return "text-amber-700 bg-amber-50 border-amber-200 dark:text-amber-400 dark:bg-amber-900/25 dark:border-amber-700/40"
    return "text-textMuted bg-bg border-borderSoft"
}

export function LeaderboardScreen({
    room,
    currentPlayerId,
    isOwner,
    samples,
    onReturnToLobby,
    onLeaveRoom,
}: LeaderboardScreenProps) {
    const entries: LeaderboardEntry[] = room.leaderboard
    const myEntry = entries.find((e) => e.playerId === currentPlayerId)
    const chartSamples: WpmSample[] =
        samples.length > 0
            ? samples
            : myEntry
              ? [{ sec: 1, wpm: myEntry.wpm, raw: myEntry.rawWpm }]
              : []

    return (
        <section className="w-full max-w-4xl mx-auto animate-fade-up space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                    <h1 className="font-mono text-2xl sm:text-3xl font-bold text-textMain tracking-tight">
                        Round {room.roundNumber} Leaderboard
                    </h1>
                    <p className="text-xs font-mono text-textMuted mt-0.5">
                        Ranked by WPM, then accuracy • {room.duration}s round
                    </p>
                </div>

                <button
                    onClick={onLeaveRoom}
                    className="px-3 py-1.5 rounded-lg bg-surface hover:bg-error/10 border border-borderSoft hover:border-error/30 text-xs font-mono text-textSub hover:text-error transition-all shadow-sm"
                >
                    Leave Room
                </button>
            </div>

            {/* Leaderboard Table */}
            <div className="rounded-2xl bg-surface border border-borderSoft overflow-hidden shadow-[0_8px_32px_rgba(15,23,42,0.06)]">
                <div className="overflow-x-auto">
                    <table className="w-full text-left font-mono text-sm">
                        <thead className="border-b border-borderSoft text-[11px] uppercase tracking-wider text-textMuted bg-bg/70">
                            <tr>
                                <th className="px-4 py-3 w-16">Rank</th>
                                <th className="px-4 py-3">Player</th>
                                <th className="px-4 py-3 text-right">WPM</th>
                                <th className="px-4 py-3 text-right">Acc</th>
                                <th className="px-4 py-3 text-right hidden sm:table-cell">
                                    Raw
                                </th>
                                <th className="px-4 py-3 text-right hidden md:table-cell">
                                    Chars (C/I/E/M)
                                </th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-borderSoft">
                            {entries.map((entry) => {
                                const isMe = entry.playerId === currentPlayerId
                                return (
                                    <tr
                                        key={entry.playerId}
                                        className={
                                            isMe
                                                ? "bg-accentDim/50"
                                                : "hover:bg-surfaceHover/70"
                                        }
                                    >
                                        <td className="px-4 py-3.5">
                                            <span
                                                className={`inline-flex items-center justify-center w-8 h-7 rounded-lg border text-xs font-bold ${getRankStyle(
                                                    entry.rank
                                                )}`}
                                            >
                                                #{entry.rank}
                                            </span>
                                        </td>
                                        <td className="px-4 py-3.5">
                                            <div className="flex items-center gap-2">
                                                <span
                                                    className={`font-semibold ${
                                                        isMe
                                                            ? "text-accent"
                                                            : "text-textMain"
                                                    }`}
                                                >
                                                    {entry.displayName}
                                                </span>
                                                {isMe && (
                                                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-surfaceHover border border-borderSoft text-textSub">
                                                        you
                                                    </span>
                                                )}
                                                {entry.isOwner && (
                                                    <span className="text-[9px] uppercase px-1.5 py-0.5 rounded bg-accentDim text-accent">
                                                        owner
                                                    </span>
                                                )}
                                                {!entry.connected && (
                                                    <span className="text-[10px] text-textMuted">
                                                        (offline)
                                                    </span>
                                                )}
                                            </div>
                                        </td>
                                        <td className="px-4 py-3.5 text-right text-lg font-bold text-accent tabular-nums">
                                            {entry.wpm}
                                        </td>
                                        <td className="px-4 py-3.5 text-right font-semibold text-textMain tabular-nums">
                                            {entry.acc}%
                                        </td>
                                        <td className="px-4 py-3.5 text-right text-textSub tabular-nums hidden sm:table-cell">
                                            {entry.rawWpm}
                                        </td>
                                        <td className="px-4 py-3.5 text-right text-xs text-textSub tabular-nums hidden md:table-cell">
                                            {entry.correctChars} /{" "}
                                            {entry.incorrectChars} /{" "}
                                            {entry.extraChars} /{" "}
                                            {entry.missedChars}
                                        </td>
                                    </tr>
                                )
                            })}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Personal Chart.js Speed Graph */}
            {myEntry && chartSamples.length > 0 && (
                <div className="rounded-2xl bg-surface border border-borderSoft p-6 shadow-[0_8px_32px_rgba(15,23,42,0.06)]">
                    <div className="text-xs font-mono uppercase tracking-wider text-textMuted mb-4">
                        Your Speed Curve
                    </div>
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
                        <div className="lg:col-span-3 flex flex-row lg:flex-col justify-around lg:justify-center gap-4 lg:gap-6">
                            <div>
                                <div className="text-xs font-mono uppercase tracking-wider text-textMuted mb-1">
                                    wpm
                                </div>
                                <div className="font-mono text-4xl sm:text-5xl font-bold text-accent leading-none tabular-nums">
                                    {myEntry.wpm}
                                </div>
                            </div>
                            <div>
                                <div className="text-xs font-mono uppercase tracking-wider text-textMuted mb-1">
                                    acc
                                </div>
                                <div className="font-mono text-3xl sm:text-4xl font-bold text-textMain leading-none tabular-nums">
                                    {myEntry.acc}%
                                </div>
                            </div>
                        </div>

                        <WpmChart samples={chartSamples} />
                    </div>
                </div>
            )}

            {/* Return to Lobby Control */}
            <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
                {isOwner ? (
                    <button
                        onClick={onReturnToLobby}
                        className="inline-flex items-center gap-2 px-7 py-3 rounded-xl bg-accent hover:bg-accentHover text-white dark:text-[#111214] font-semibold text-sm transition-all shadow-[0_4px_14px_rgba(79,70,229,0.28)] dark:shadow-[0_4px_14px_rgba(245,185,66,0.22)]"
                    >
                        <span>Return to Lobby</span>
                    </button>
                ) : (
                    <div className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-surface border border-borderSoft text-sm font-mono text-textSub shadow-sm">
                        <span className="w-2 h-2 rounded-full bg-accent animate-pulse" />
                        <span>Waiting for owner to return to the lobby...</span>
                    </div>
                )}
            </div>
        </section>
    )
}
