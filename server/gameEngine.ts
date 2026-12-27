import { generateRandomWords } from "../data/words.ts"
import { calculateTypingStats } from "../shared/typingStats.ts"
import {
    COUNTDOWN_SECONDS,
    ROUND_FINALIZE_GRACE_MS,
    compareLeaderboardEntries,
    type ErrorCode,
    type LeaderboardEntry,
    type MultiplayerDuration,
    type PlayerProgressSnapshot,
} from "../shared/multiplayer.ts"
import {
    createEmptyPlayerRoundState,
    type Room,
    type RoomManager,
    type RoomPlayer,
} from "./roomManager.ts"
import type { SanitizedProgressInput } from "./validation.ts"

export type GameActionResult =
    { ok: true } | { ok: false; code: ErrorCode; message: string }

export class GameEngine {
    private readonly roomManager: RoomManager

    constructor(roomManager: RoomManager) {
        this.roomManager = roomManager
    }

    updateSettings(
        room: Room,
        actorId: string,
        duration: MultiplayerDuration
    ): GameActionResult {
        if (room.ownerId !== actorId) {
            return {
                ok: false,
                code: "UNAUTHORIZED",
                message:
                    "Only the room owner can configure the round duration.",
            }
        }
        if (room.phase !== "lobby") {
            return {
                ok: false,
                code: "INVALID_STATE",
                message: "Duration can only be changed in the lobby.",
            }
        }

        room.duration = duration
        room.lastActivityAt = Date.now()
        this.roomManager.broadcast(room, {
            type: "room_state",
            room: this.roomManager.serializeRoom(room),
        })
        return { ok: true }
    }

    startRound(room: Room, actorId: string): GameActionResult {
        if (room.ownerId !== actorId) {
            return {
                ok: false,
                code: "UNAUTHORIZED",
                message: "Only the room owner can start the round.",
            }
        }
        if (room.phase !== "lobby") {
            return {
                ok: false,
                code: "INVALID_STATE",
                message: "A round can only be started from the lobby.",
            }
        }

        const hasConnectedPlayer = Array.from(room.players.values()).some(
            (p) => p.connected
        )
        if (!hasConnectedPlayer) {
            return {
                ok: false,
                code: "INVALID_STATE",
                message: "No connected players available to start.",
            }
        }

        this.clearTimers(room)

        const now = Date.now()
        const roundId = room.roundNumber + 1
        const duration = room.duration
        const words = generateRandomWords(Math.max(120, duration * 3))
        const serverStartTime = now + COUNTDOWN_SECONDS * 1000
        const serverEndTime = serverStartTime + duration * 1000

        room.roundNumber = roundId
        room.phase = "countdown"
        room.leaderboard = []
        room.lastActivityAt = now

        for (const player of room.players.values()) {
            player.roundState = createEmptyPlayerRoundState()
        }

        room.round = {
            roundId,
            duration,
            words,
            serverStartTime,
            serverEndTime,
            startTimer: null,
            tickInterval: null,
            endTimer: null,
            finalizeTimer: null,
        }

        this.roomManager.broadcast(room, {
            type: "round_scheduled",
            room: this.roomManager.serializeRoom(room, now),
        })

        room.round.startTimer = setTimeout(
            () => {
                this.beginPlaying(room, roundId)
            },
            Math.max(0, serverStartTime - Date.now())
        )
        room.round.startTimer.unref?.()

        room.round.endTimer = setTimeout(
            () => {
                this.beginFinalizing(room, roundId)
            },
            Math.max(0, serverEndTime - Date.now())
        )
        room.round.endTimer.unref?.()

        return { ok: true }
    }

    private beginPlaying(room: Room, roundId: number): void {
        if (!room.round || room.round.roundId !== roundId) return
        if (!this.roomManager.getRoom(room.roomId)) return

        const now = Date.now()
        room.phase = "playing"
        room.lastActivityAt = now

        this.roomManager.broadcast(room, {
            type: "round_started",
            roundId,
            serverNow: now,
            serverStartTime: room.round.serverStartTime,
            serverEndTime: room.round.serverEndTime,
            remainingSeconds: Math.max(
                0,
                Math.ceil((room.round.serverEndTime - now) / 1000)
            ),
        })

        room.round.tickInterval = setInterval(() => {
            this.emitTick(room, roundId)
        }, 1000)
        room.round.tickInterval.unref?.()
    }

    private emitTick(room: Room, roundId: number): void {
        if (!room.round || room.round.roundId !== roundId) return
        if (room.phase !== "playing") return

        const now = Date.now()
        const elapsedSec = Math.max(
            0.25,
            Math.min(
                room.round.duration,
                (now - room.round.serverStartTime) / 1000
            )
        )

        const players = Array.from(room.players.values()).map((player) => {
            player.roundState.progress = this.computeProgress(
                room,
                player,
                elapsedSec,
                false
            )
            return {
                id: player.id,
                connected: player.connected,
                progress: { ...player.roundState.progress },
            }
        })

        this.roomManager.broadcast(room, {
            type: "round_tick",
            roundId,
            serverNow: now,
            remainingSeconds: Math.max(
                0,
                Math.ceil((room.round.serverEndTime - now) / 1000)
            ),
            players,
        })
    }

    private beginFinalizing(room: Room, roundId: number): void {
        if (!room.round || room.round.roundId !== roundId) return
        if (!this.roomManager.getRoom(room.roomId)) return

        if (room.round.tickInterval) {
            clearInterval(room.round.tickInterval)
            room.round.tickInterval = null
        }

        // Brief grace window so clients' final in-flight keystroke snapshot arrives
        room.round.finalizeTimer = setTimeout(() => {
            this.finishRound(room, roundId)
        }, ROUND_FINALIZE_GRACE_MS)
        room.round.finalizeTimer.unref?.()
    }

    private finishRound(room: Room, roundId: number): void {
        if (!room.round || room.round.roundId !== roundId) return
        if (!this.roomManager.getRoom(room.roomId)) return

        this.clearTimers(room)

        const now = Date.now()
        room.phase = "results"
        room.lastActivityAt = now
        const duration = room.round.duration

        const rawEntries: Array<Omit<LeaderboardEntry, "rank">> = []

        for (const player of room.players.values()) {
            const finalProgress = this.computeProgress(
                room,
                player,
                duration,
                true
            )
            finalProgress.finished = true
            player.roundState.finished = true
            player.roundState.progress = finalProgress

            rawEntries.push({
                playerId: player.id,
                displayName: player.displayName,
                wpm: finalProgress.wpm,
                rawWpm: finalProgress.rawWpm,
                acc: finalProgress.acc,
                correctChars: finalProgress.correctChars,
                incorrectChars: finalProgress.incorrectChars,
                extraChars: finalProgress.extraChars,
                missedChars: finalProgress.missedChars,
                elapsedSec: duration,
                connected: player.connected,
                isOwner: player.id === room.ownerId,
            })
        }

        rawEntries.sort(compareLeaderboardEntries)
        room.leaderboard = rawEntries.map((entry, idx) => ({
            ...entry,
            rank: idx + 1,
        }))

        this.roomManager.broadcast(room, {
            type: "round_finished",
            room: this.roomManager.serializeRoom(room, now),
        })
    }

    applyProgress(
        room: Room,
        player: RoomPlayer,
        input: SanitizedProgressInput
    ): GameActionResult {
        if (!room.round || room.round.roundId !== input.roundId) {
            return {
                ok: false,
                code: "INVALID_STATE",
                message: "Progress does not match the active round.",
            }
        }

        const now = Date.now()
        const acceptingFinalGrace =
            room.round.finalizeTimer !== null &&
            now <= room.round.serverEndTime + ROUND_FINALIZE_GRACE_MS + 100

        if (room.phase !== "playing" && !acceptingFinalGrace) {
            return {
                ok: false,
                code: "INVALID_STATE",
                message: "Round is not currently accepting typing input.",
            }
        }

        // Enforce monotonic keystroke counts to prevent resetting errors
        if (input.totalKeystrokes < player.roundState.totalKeystrokes) {
            return {
                ok: false,
                code: "INVALID_PAYLOAD",
                message: "Keystroke counter cannot decrease.",
            }
        }

        const deltaTotal =
            input.totalKeystrokes - player.roundState.totalKeystrokes
        const deltaCorrect =
            input.correctKeystrokes - player.roundState.correctKeystrokes
        if (deltaCorrect < 0 || deltaCorrect > deltaTotal) {
            return {
                ok: false,
                code: "INVALID_PAYLOAD",
                message: "Invalid keystroke progression.",
            }
        }

        const elapsedSec = Math.max(
            0.25,
            Math.min(
                room.round.duration,
                (now - room.round.serverStartTime) / 1000
            )
        )

        const typedCharsCount =
            input.typedHistory.reduce((sum, w) => sum + w.length, 0) +
            Math.min(input.wordIndex, input.typedHistory.length)
        if (input.totalKeystrokes < typedCharsCount) {
            return {
                ok: false,
                code: "INVALID_PAYLOAD",
                message: "Typed content exceeds recorded keystrokes.",
            }
        }
        const maxElapsedKeystrokes = Math.ceil((elapsedSec + 1.5) * 30)
        if (input.totalKeystrokes > maxElapsedKeystrokes) {
            return {
                ok: false,
                code: "RATE_LIMITED",
                message: "Typing speed exceeds server limits.",
            }
        }

        player.roundState.wordIndex = input.wordIndex
        player.roundState.typedHistory = input.typedHistory
        player.roundState.totalKeystrokes = input.totalKeystrokes
        player.roundState.correctKeystrokes = input.correctKeystrokes
        if (input.isFinal) {
            player.roundState.finished = true
        }

        player.roundState.progress = this.computeProgress(
            room,
            player,
            elapsedSec,
            input.isFinal
        )
        room.lastActivityAt = now

        return { ok: true }
    }

    returnToLobby(room: Room, actorId: string): GameActionResult {
        if (room.ownerId !== actorId) {
            return {
                ok: false,
                code: "UNAUTHORIZED",
                message:
                    "Only the room owner can return the room to the lobby.",
            }
        }
        if (room.phase !== "results") {
            return {
                ok: false,
                code: "INVALID_STATE",
                message: "Can only return to the lobby after a round finishes.",
            }
        }

        this.clearTimers(room)
        room.phase = "lobby"
        room.round = null
        room.leaderboard = []
        room.lastActivityAt = Date.now()

        // Remove players who disconnected and are no longer present
        for (const [playerId, player] of room.players.entries()) {
            player.roundState = createEmptyPlayerRoundState()
            if (!player.connected && !player.disconnectTimer) {
                room.players.delete(playerId)
            }
        }

        this.roomManager.broadcast(room, {
            type: "room_state",
            room: this.roomManager.serializeRoom(room),
        })
        return { ok: true }
    }

    private computeProgress(
        room: Room,
        player: RoomPlayer,
        elapsedSec: number,
        isFinished: boolean
    ): PlayerProgressSnapshot {
        const words = room.round?.words ?? []
        const stats = calculateTypingStats({
            words,
            wordIndex: player.roundState.wordIndex,
            typedHistory: player.roundState.typedHistory,
            elapsedSec,
            isFinished,
            totalKeystrokes: player.roundState.totalKeystrokes,
            correctKeystrokes: player.roundState.correctKeystrokes,
        })

        const progressPct =
            words.length > 0
                ? Math.min(
                      100,
                      Math.round(
                          (Math.min(player.roundState.wordIndex, words.length) /
                              words.length) *
                              100
                      )
                  )
                : 0

        return {
            wordIndex: player.roundState.wordIndex,
            progressPct,
            wpm: stats.wpm,
            rawWpm: stats.rawWpm,
            acc: stats.acc,
            correctChars: stats.correctChars,
            incorrectChars: stats.incorrectChars,
            extraChars: stats.extraChars,
            missedChars: stats.missedChars,
            finished: isFinished || player.roundState.finished,
        }
    }

    private clearTimers(room: Room): void {
        if (!room.round) return
        if (room.round.startTimer) clearTimeout(room.round.startTimer)
        if (room.round.tickInterval) clearInterval(room.round.tickInterval)
        if (room.round.endTimer) clearTimeout(room.round.endTimer)
        if (room.round.finalizeTimer) clearTimeout(room.round.finalizeTimer)
        room.round.startTimer = null
        room.round.tickInterval = null
        room.round.endTimer = null
        room.round.finalizeTimer = null
    }
}
