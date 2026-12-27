import {
    DEFAULT_DURATION,
    type ErrorCode,
    type ServerMessage,
} from "../shared/multiplayer.ts"
import { GameEngine } from "./gameEngine.ts"
import { RoomManager } from "./roomManager.ts"
import {
    SlidingWindowRateLimiter,
    validateDisplayName,
    validateDuration,
    validatePassword,
    validateRoomId,
    validateSessionToken,
    validateTypingProgress,
} from "./validation.ts"
import type { WsConnection } from "./wsServer.ts"

export class EventRouter {
    readonly roomManager: RoomManager
    readonly gameEngine: GameEngine
    private readonly rateLimiter = new SlidingWindowRateLimiter(30, 1000)

    constructor() {
        this.roomManager = new RoomManager((room) => {
            this.roomManager.broadcast(room, {
                type: "room_state",
                room: this.roomManager.serializeRoom(room),
            })
        })
        this.gameEngine = new GameEngine(this.roomManager)
    }

    private sendError(
        conn: WsConnection,
        code: ErrorCode,
        message: string
    ): void {
        conn.sendJson({
            type: "error",
            code,
            message,
        } satisfies ServerMessage)
    }

    handleMessage(conn: WsConnection, rawText: string): void {
        if (!this.rateLimiter.allow(conn.id)) {
            this.sendError(
                conn,
                "RATE_LIMITED",
                "Too many requests. Please slow down."
            )
            return
        }

        let parsed: unknown
        try {
            parsed = JSON.parse(rawText)
        } catch {
            this.sendError(conn, "INVALID_PAYLOAD", "Invalid JSON message.")
            return
        }

        if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
            this.sendError(
                conn,
                "INVALID_PAYLOAD",
                "Message must be an object."
            )
            return
        }

        const msg = parsed as Record<string, unknown>
        const type = msg.type
        if (typeof type !== "string") {
            this.sendError(conn, "INVALID_PAYLOAD", "Message type is required.")
            return
        }

        switch (type) {
            case "ping": {
                conn.sendJson({
                    type: "pong",
                    serverNow: Date.now(),
                    clientTime:
                        typeof msg.clientTime === "number"
                            ? msg.clientTime
                            : undefined,
                } satisfies ServerMessage)
                return
            }

            case "create_room": {
                const nameRes = validateDisplayName(msg.displayName)
                if (nameRes.ok === false) {
                    this.sendError(conn, "INVALID_NAME", nameRes.message)
                    return
                }
                const duration =
                    msg.duration === undefined
                        ? DEFAULT_DURATION
                        : (() => {
                              const d = validateDuration(msg.duration)
                              return d.ok ? d.value : null
                          })()

                if (duration === null) {
                    this.sendError(
                        conn,
                        "INVALID_DURATION",
                        "Duration must be 15, 30, or 60 seconds."
                    )
                    return
                }

                const result = this.roomManager.createRoom(
                    conn,
                    nameRes.value,
                    duration
                )
                if (result.ok === false) {
                    this.sendError(conn, result.code, result.message)
                    return
                }

                conn.sendJson({
                    type: "room_joined",
                    room: this.roomManager.serializeRoom(result.room),
                    playerId: result.player.id,
                    sessionToken: result.player.sessionToken,
                    reconnected: false,
                } satisfies ServerMessage)
                return
            }

            case "join_room": {
                const nameRes = validateDisplayName(msg.displayName)
                if (nameRes.ok === false) {
                    this.sendError(conn, "INVALID_NAME", nameRes.message)
                    return
                }
                const roomIdRes = validateRoomId(msg.roomId)
                const passwordRes = validatePassword(msg.password)
                if (!roomIdRes.ok || !passwordRes.ok) {
                    this.sendError(
                        conn,
                        "INVALID_CREDENTIALS",
                        "Invalid room ID or password."
                    )
                    return
                }

                const result = this.roomManager.joinRoom(
                    conn,
                    roomIdRes.value,
                    passwordRes.value,
                    nameRes.value
                )
                if (result.ok === false) {
                    this.sendError(conn, result.code, result.message)
                    return
                }

                const serialized = this.roomManager.serializeRoom(result.room)
                conn.sendJson({
                    type: "room_joined",
                    room: serialized,
                    playerId: result.player.id,
                    sessionToken: result.player.sessionToken,
                    reconnected: false,
                } satisfies ServerMessage)

                this.roomManager.broadcast(result.room, {
                    type: "room_state",
                    room: serialized,
                })
                return
            }

            case "reconnect_room": {
                const roomIdRes = validateRoomId(msg.roomId)
                const tokenRes = validateSessionToken(msg.sessionToken)
                if (!roomIdRes.ok || !tokenRes.ok) {
                    this.sendError(
                        conn,
                        "SESSION_EXPIRED",
                        "Invalid reconnect session."
                    )
                    return
                }

                const result = this.roomManager.reconnectRoom(
                    conn,
                    roomIdRes.value,
                    tokenRes.value
                )
                if (result.ok === false) {
                    this.sendError(conn, result.code, result.message)
                    return
                }

                const serialized = this.roomManager.serializeRoom(result.room)
                conn.sendJson({
                    type: "room_joined",
                    room: serialized,
                    playerId: result.player.id,
                    sessionToken: result.player.sessionToken,
                    reconnected: true,
                    reconnectState: {
                        wordIndex: result.player.roundState.wordIndex,
                        typedHistory: [
                            ...result.player.roundState.typedHistory,
                        ],
                        totalKeystrokes:
                            result.player.roundState.totalKeystrokes,
                        correctKeystrokes:
                            result.player.roundState.correctKeystrokes,
                    },
                } satisfies ServerMessage)

                this.roomManager.broadcast(result.room, {
                    type: "room_state",
                    room: serialized,
                })
                return
            }

            case "leave_room": {
                const remainingRoom = this.roomManager.leaveRoom(conn.id)
                conn.sendJson({ type: "left_room" } satisfies ServerMessage)
                if (remainingRoom) {
                    this.roomManager.broadcast(remainingRoom, {
                        type: "room_state",
                        room: this.roomManager.serializeRoom(remainingRoom),
                    })
                }
                return
            }

            case "update_settings": {
                const ctx = this.roomManager.getContext(conn.id)
                if (!ctx) {
                    this.sendError(
                        conn,
                        "ROOM_NOT_FOUND",
                        "You are not currently in a room."
                    )
                    return
                }
                const durationRes = validateDuration(msg.duration)
                if (durationRes.ok === false) {
                    this.sendError(
                        conn,
                        "INVALID_DURATION",
                        durationRes.message
                    )
                    return
                }
                const res = this.gameEngine.updateSettings(
                    ctx.room,
                    ctx.player.id,
                    durationRes.value
                )
                if (res.ok === false) {
                    this.sendError(conn, res.code, res.message)
                }
                return
            }

            case "kick_player": {
                const ctx = this.roomManager.getContext(conn.id)
                if (!ctx) {
                    this.sendError(
                        conn,
                        "ROOM_NOT_FOUND",
                        "You are not currently in a room."
                    )
                    return
                }
                if (
                    typeof msg.targetPlayerId !== "string" ||
                    msg.targetPlayerId.length === 0
                ) {
                    this.sendError(
                        conn,
                        "INVALID_TARGET",
                        "Target player ID is required."
                    )
                    return
                }
                const res = this.roomManager.kickPlayer(
                    ctx.room,
                    ctx.player.id,
                    msg.targetPlayerId
                )
                if (res.ok === false) {
                    this.sendError(conn, res.code, res.message)
                    return
                }
                if (res.roomActive) {
                    this.roomManager.broadcast(ctx.room, {
                        type: "room_state",
                        room: this.roomManager.serializeRoom(ctx.room),
                    })
                }
                return
            }

            case "start_round": {
                const ctx = this.roomManager.getContext(conn.id)
                if (!ctx) {
                    this.sendError(
                        conn,
                        "ROOM_NOT_FOUND",
                        "You are not currently in a room."
                    )
                    return
                }
                const res = this.gameEngine.startRound(ctx.room, ctx.player.id)
                if (res.ok === false) {
                    this.sendError(conn, res.code, res.message)
                }
                return
            }

            case "return_to_lobby": {
                const ctx = this.roomManager.getContext(conn.id)
                if (!ctx) {
                    this.sendError(
                        conn,
                        "ROOM_NOT_FOUND",
                        "You are not currently in a room."
                    )
                    return
                }
                const res = this.gameEngine.returnToLobby(
                    ctx.room,
                    ctx.player.id
                )
                if (res.ok === false) {
                    this.sendError(conn, res.code, res.message)
                }
                return
            }

            case "typing_progress": {
                const ctx = this.roomManager.getContext(conn.id)
                if (!ctx) {
                    this.sendError(
                        conn,
                        "ROOM_NOT_FOUND",
                        "You are not currently in a room."
                    )
                    return
                }
                if (!ctx.room.round) {
                    this.sendError(
                        conn,
                        "INVALID_STATE",
                        "No active round in this room."
                    )
                    return
                }
                const progressRes = validateTypingProgress(
                    msg,
                    ctx.room.round.words,
                    ctx.room.round.duration
                )
                if (progressRes.ok === false) {
                    this.sendError(conn, "INVALID_PAYLOAD", progressRes.message)
                    return
                }
                const res = this.gameEngine.applyProgress(
                    ctx.room,
                    ctx.player,
                    progressRes.value
                )
                if (res.ok === false) {
                    this.sendError(conn, res.code, res.message)
                }
                return
            }

            default: {
                this.sendError(
                    conn,
                    "INVALID_PAYLOAD",
                    `Unknown message type: ${type}`
                )
            }
        }
    }

    handleClose(conn: WsConnection): void {
        this.rateLimiter.remove(conn.id)
        const disconnected = this.roomManager.handleDisconnect(conn.id)
        if (disconnected) {
            this.roomManager.broadcast(disconnected.room, {
                type: "room_state",
                room: this.roomManager.serializeRoom(disconnected.room),
            })
        }
    }

    dispose(): void {
        this.roomManager.dispose()
    }
}
