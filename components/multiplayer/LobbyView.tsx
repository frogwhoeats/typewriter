"use client"

import { useState } from "react"
import {
    ALLOWED_DURATIONS,
    MAX_DISPLAY_NAME_LENGTH,
    type MultiplayerDuration,
    type PublicRoomState,
} from "@/shared/multiplayer"
import type {
    ClientError,
    ConnectionStatus,
} from "@/hooks/useMultiplayerClient"
import { RoomCredentialsCard } from "./RoomCredentialsCard"

interface LobbyViewProps {
    connectionStatus: ConnectionStatus
    room: PublicRoomState | null
    playerId: string | null
    isOwner: boolean
    error: ClientError | null
    kickedReason: string | null
    pendingAction: boolean
    onCreateRoom: (displayName: string, duration: MultiplayerDuration) => void
    onJoinRoom: (roomId: string, password: string, displayName: string) => void
    onLeaveRoom: () => void
    onUpdateDuration: (duration: MultiplayerDuration) => void
    onStartRound: () => void
    onKickPlayer: (targetPlayerId: string) => void
    onRetryConnect: () => void
    onClearError: () => void
    onClearKicked: () => void
}

export function LobbyView({
    connectionStatus,
    room,
    playerId,
    isOwner,
    error,
    kickedReason,
    pendingAction,
    onCreateRoom,
    onJoinRoom,
    onLeaveRoom,
    onUpdateDuration,
    onStartRound,
    onKickPlayer,
    onRetryConnect,
    onClearError,
    onClearKicked,
}: LobbyViewProps) {
    const [tab, setTab] = useState<"create" | "join">("create")
    const [displayName, setDisplayName] = useState("")
    const [duration, setDuration] = useState<MultiplayerDuration>(30)
    const [roomIdInput, setRoomIdInput] = useState("")
    const [passwordInput, setPasswordInput] = useState("")

    const isConnected = connectionStatus === "connected"

    const handleCreateSubmit = (e: React.FormEvent) => {
        e.preventDefault()
        onCreateRoom(displayName.trim(), duration)
    }

    const handleJoinSubmit = (e: React.FormEvent) => {
        e.preventDefault()
        onJoinRoom(
            roomIdInput.trim().toUpperCase(),
            passwordInput.trim().toUpperCase(),
            displayName.trim()
        )
    }

    if (!room) {
        return (
            <section className="w-full max-w-xl mx-auto animate-fade-up">
                <div className="text-center mb-8">
                    <h1 className="font-mono text-3xl sm:text-4xl font-bold text-textMain tracking-tight mb-2">
                        Play with Friends
                    </h1>
                    <p className="text-sm text-textSub">
                        Create a private room or join with a Room ID and
                        password.
                    </p>
                </div>

                {/* Connection Status Pill */}
                <div className="flex justify-center mb-5">
                    <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-surface border border-borderSoft text-xs font-mono text-textSub shadow-sm">
                        <span
                            className={`w-2 h-2 rounded-full ${
                                connectionStatus === "connected"
                                    ? "bg-emerald-500"
                                    : connectionStatus === "disconnected"
                                      ? "bg-error"
                                      : "bg-accent animate-pulse"
                            }`}
                        />
                        <span>
                            {connectionStatus === "connected"
                                ? "server connected"
                                : connectionStatus === "reconnecting"
                                  ? "reconnecting..."
                                  : connectionStatus === "connecting"
                                    ? "connecting..."
                                    : "disconnected"}
                        </span>
                        {connectionStatus === "disconnected" && (
                            <button
                                onClick={onRetryConnect}
                                className="ml-1 text-accent hover:underline"
                            >
                                retry
                            </button>
                        )}
                    </div>
                </div>

                {kickedReason && (
                    <div className="mb-4 px-4 py-3 rounded-xl bg-error/10 border border-error/30 text-sm text-error flex items-center justify-between gap-3">
                        <span>{kickedReason}</span>
                        <button
                            onClick={onClearKicked}
                            className="text-xs font-mono underline shrink-0"
                        >
                            dismiss
                        </button>
                    </div>
                )}

                {error && (
                    <div className="mb-4 px-4 py-3 rounded-xl bg-error/10 border border-error/30 text-sm text-error flex items-center justify-between gap-3">
                        <span>{error.message}</span>
                        <button
                            onClick={onClearError}
                            className="text-xs font-mono underline shrink-0"
                        >
                            dismiss
                        </button>
                    </div>
                )}

                <div className="rounded-2xl bg-surface border border-borderSoft p-6 shadow-[0_8px_32px_rgba(15,23,42,0.06)]">
                    {/* Tabs */}
                    <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-bg border border-borderSoft mb-6">
                        <button
                            type="button"
                            onClick={() => {
                                setTab("create")
                                onClearError()
                            }}
                            className={`py-2 rounded-lg text-xs font-mono font-semibold transition-all ${
                                tab === "create"
                                    ? "bg-accentDim text-accent"
                                    : "text-textSub hover:text-textMain"
                            }`}
                        >
                            Create Room
                        </button>
                        <button
                            type="button"
                            onClick={() => {
                                setTab("join")
                                onClearError()
                            }}
                            className={`py-2 rounded-lg text-xs font-mono font-semibold transition-all ${
                                tab === "join"
                                    ? "bg-accentDim text-accent"
                                    : "text-textSub hover:text-textMain"
                            }`}
                        >
                            Join Room
                        </button>
                    </div>

                    <form
                        onSubmit={
                            tab === "create"
                                ? handleCreateSubmit
                                : handleJoinSubmit
                        }
                        className="space-y-4"
                    >
                        <div>
                            <div className="flex items-center justify-between mb-1.5">
                                <label
                                    htmlFor="mp-display-name"
                                    className="text-xs font-mono text-textSub"
                                >
                                    Display Name
                                </label>
                                <span className="text-[11px] font-mono text-textMuted">
                                    {displayName.trim().length}/
                                    {MAX_DISPLAY_NAME_LENGTH}
                                </span>
                            </div>
                            <input
                                id="mp-display-name"
                                type="text"
                                value={displayName}
                                onChange={(e) => setDisplayName(e.target.value)}
                                maxLength={MAX_DISPLAY_NAME_LENGTH}
                                placeholder="e.g. Alex"
                                autoComplete="off"
                                required
                                className="w-full px-4 py-2.5 rounded-xl bg-bg border border-borderSoft focus:border-accent/60 focus:bg-surface focus:outline-none font-mono text-sm text-textMain placeholder:text-textMuted transition-colors"
                            />
                            <p className="mt-1 text-[11px] text-textMuted">
                                Unique per room, max {MAX_DISPLAY_NAME_LENGTH}{" "}
                                chars (letters, numbers, _ or -).
                            </p>
                        </div>

                        {tab === "create" ? (
                            <div>
                                <div className="text-xs font-mono text-textSub mb-1.5">
                                    Round Duration
                                </div>
                                <div className="grid grid-cols-3 gap-2">
                                    {ALLOWED_DURATIONS.map((d) => (
                                        <button
                                            key={d}
                                            type="button"
                                            onClick={() => setDuration(d)}
                                            className={`py-2.5 rounded-xl font-mono text-sm font-semibold border transition-all ${
                                                duration === d
                                                    ? "bg-accentDim text-accent border-accent/35"
                                                    : "bg-bg text-textSub border-borderSoft hover:text-textMain hover:bg-surfaceHover"
                                            }`}
                                        >
                                            {d}s
                                        </button>
                                    ))}
                                </div>
                            </div>
                        ) : (
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <div>
                                    <label
                                        htmlFor="mp-room-id"
                                        className="block text-xs font-mono text-textSub mb-1.5"
                                    >
                                        Room ID
                                    </label>
                                    <input
                                        id="mp-room-id"
                                        type="text"
                                        value={roomIdInput}
                                        onChange={(e) =>
                                            setRoomIdInput(
                                                e.target.value.toUpperCase()
                                            )
                                        }
                                        placeholder="A1B2C3D4"
                                        autoComplete="off"
                                        required
                                        className="w-full px-4 py-2.5 rounded-xl bg-bg border border-borderSoft focus:border-accent/60 focus:bg-surface focus:outline-none font-mono text-sm uppercase tracking-wider text-textMain placeholder:text-textMuted transition-colors"
                                    />
                                </div>
                                <div>
                                    <label
                                        htmlFor="mp-room-password"
                                        className="block text-xs font-mono text-textSub mb-1.5"
                                    >
                                        Password
                                    </label>
                                    <input
                                        id="mp-room-password"
                                        type="text"
                                        value={passwordInput}
                                        onChange={(e) =>
                                            setPasswordInput(
                                                e.target.value.toUpperCase()
                                            )
                                        }
                                        placeholder="8-char code"
                                        autoComplete="off"
                                        required
                                        className="w-full px-4 py-2.5 rounded-xl bg-bg border border-borderSoft focus:border-accent/60 focus:bg-surface focus:outline-none font-mono text-sm uppercase tracking-wider text-textMain placeholder:text-textMuted transition-colors"
                                    />
                                </div>
                            </div>
                        )}

                        <button
                            type="submit"
                            disabled={!isConnected || pendingAction}
                            className="w-full mt-2 py-3 rounded-xl bg-accent hover:bg-accentHover text-white dark:text-[#111214] font-semibold text-sm shadow-[0_4px_14px_rgba(79,70,229,0.28)] dark:shadow-[0_4px_14px_rgba(245,185,66,0.22)] disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                        >
                            {pendingAction
                                ? "Connecting..."
                                : tab === "create"
                                  ? "Create Private Room"
                                  : "Join Room"}
                        </button>
                    </form>
                </div>
            </section>
        )
    }

    // Active Lobby View
    return (
        <section className="w-full max-w-3xl mx-auto animate-fade-up space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                    <h1 className="font-mono text-2xl sm:text-3xl font-bold text-textMain tracking-tight">
                        Room Lobby
                    </h1>
                    <p className="text-xs font-mono text-textMuted mt-0.5">
                        Round {room.roundNumber + 1} • {room.players.length}{" "}
                        {room.players.length === 1 ? "player" : "players"}
                    </p>
                </div>

                <div className="flex items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-surface border border-borderSoft text-[11px] font-mono text-textSub shadow-sm">
                        <span
                            className={`w-1.5 h-1.5 rounded-full ${
                                isConnected
                                    ? "bg-emerald-500"
                                    : "bg-accent animate-pulse"
                            }`}
                        />
                        {connectionStatus}
                    </span>
                    <button
                        onClick={onLeaveRoom}
                        className="px-3 py-1.5 rounded-lg bg-surface hover:bg-error/10 border border-borderSoft hover:border-error/30 text-xs font-mono text-textSub hover:text-error transition-all shadow-sm"
                    >
                        Leave Room
                    </button>
                </div>
            </div>

            {error && (
                <div className="px-4 py-3 rounded-xl bg-error/10 border border-error/30 text-sm text-error flex items-center justify-between gap-3">
                    <span>{error.message}</span>
                    <button
                        onClick={onClearError}
                        className="text-xs font-mono underline shrink-0"
                    >
                        dismiss
                    </button>
                </div>
            )}

            <RoomCredentialsCard
                roomId={room.roomId}
                password={room.password}
            />

            {/* Duration Config */}
            <div className="rounded-2xl bg-surface border border-borderSoft p-5 shadow-[0_4px_20px_rgba(15,23,42,0.04)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <div className="text-xs font-mono uppercase tracking-wider text-textMuted">
                        Round Duration
                    </div>
                    <div className="text-xs text-textSub mt-0.5">
                        {isOwner
                            ? "Configure the typing test length before starting."
                            : "Configured by the room owner."}
                    </div>
                </div>
                <div className="flex items-center gap-2">
                    {ALLOWED_DURATIONS.map((d) => {
                        const active = room.duration === d
                        return (
                            <button
                                key={d}
                                disabled={!isOwner}
                                onClick={() => onUpdateDuration(d)}
                                className={`px-4 py-2 rounded-xl font-mono text-sm font-semibold border transition-all ${
                                    active
                                        ? "bg-accentDim text-accent border-accent/35"
                                        : "bg-bg text-textSub border-borderSoft hover:text-textMain hover:bg-surfaceHover"
                                } ${!isOwner ? "cursor-default opacity-80" : ""}`}
                            >
                                {d}s
                            </button>
                        )
                    })}
                </div>
            </div>

            {/* Player List */}
            <div className="rounded-2xl bg-surface border border-borderSoft p-5 shadow-[0_4px_20px_rgba(15,23,42,0.04)]">
                <div className="text-xs font-mono uppercase tracking-wider text-textMuted mb-4">
                    Players in Lobby ({room.players.length})
                </div>

                <div className="divide-y divide-borderSoft">
                    {room.players.map((player) => {
                        const isMe = player.id === playerId
                        return (
                            <div
                                key={player.id}
                                className="py-3 flex items-center justify-between gap-3"
                            >
                                <div className="flex items-center gap-3 min-w-0">
                                    <span
                                        className={`w-2 h-2 rounded-full shrink-0 ${
                                            player.connected
                                                ? "bg-emerald-500"
                                                : "bg-amber-500 animate-pulse"
                                        }`}
                                        title={
                                            player.connected
                                                ? "Connected"
                                                : "Reconnecting"
                                        }
                                    />
                                    <span className="font-mono font-semibold text-base text-textMain truncate">
                                        {player.displayName}
                                    </span>
                                    {isMe && (
                                        <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-surfaceHover border border-borderSoft text-textSub">
                                            you
                                        </span>
                                    )}
                                    {player.isOwner && (
                                        <span className="text-[10px] font-mono uppercase px-1.5 py-0.5 rounded bg-accentDim text-accent border border-accent/20">
                                            owner
                                        </span>
                                    )}
                                    {!player.connected && (
                                        <span className="text-[11px] font-mono text-amber-600">
                                            reconnecting...
                                        </span>
                                    )}
                                </div>

                                {isOwner && !isMe && (
                                    <button
                                        onClick={() => onKickPlayer(player.id)}
                                        className="px-2.5 py-1 rounded-lg bg-bg hover:bg-error/10 border border-borderSoft hover:border-error/30 text-[11px] font-mono text-textSub hover:text-error transition-colors shrink-0"
                                    >
                                        Kick
                                    </button>
                                )}
                            </div>
                        )
                    })}
                </div>
            </div>

            {/* Owner Start Controls */}
            <div className="flex flex-col items-center pt-1">
                {isOwner ? (
                    <button
                        onClick={onStartRound}
                        disabled={!isConnected}
                        className="inline-flex items-center gap-2 px-8 py-3 rounded-xl bg-accent hover:bg-accentHover text-white dark:text-[#111214] font-semibold text-sm disabled:opacity-50 transition-all shadow-[0_4px_14px_rgba(79,70,229,0.28)] dark:shadow-[0_4px_14px_rgba(245,185,66,0.22)]"
                    >
                        <svg
                            className="w-4 h-4"
                            viewBox="0 0 24 24"
                            fill="currentColor"
                        >
                            <polygon points="5 3 19 12 5 21 5 3" />
                        </svg>
                        <span>Start Round ({room.duration}s)</span>
                    </button>
                ) : (
                    <div className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-surface border border-borderSoft text-sm font-mono text-textSub shadow-sm">
                        <span className="w-2 h-2 rounded-full bg-accent animate-pulse" />
                        <span>Waiting for room owner to start...</span>
                    </div>
                )}
            </div>
        </section>
    )
}
