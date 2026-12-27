import crypto from "node:crypto"
import {
    DEFAULT_DURATION,
    MAX_PLAYERS_PER_ROOM,
    MAX_ROOMS,
    RECONNECT_GRACE_MS,
    ROOM_IDLE_TTL_MS,
    type ErrorCode,
    type LeaderboardEntry,
    type MultiplayerDuration,
    type PlayerProgressSnapshot,
    type PublicPlayer,
    type PublicRoomState,
    type RoomPhase,
    type ServerMessage,
} from "../shared/multiplayer.ts"
import { timingSafeStringEqual } from "./validation.ts"
import type { WsConnection } from "./wsServer.ts"

const PASSWORD_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"
const PASSWORD_LENGTH = 8

export interface PlayerRoundState {
    wordIndex: number
    typedHistory: string[]
    totalKeystrokes: number
    correctKeystrokes: number
    finished: boolean
    progress: PlayerProgressSnapshot
}

export interface RoomPlayer {
    id: string
    displayName: string
    normalizedName: string
    sessionToken: string
    joinedAt: number
    connected: boolean
    connection: WsConnection | null
    disconnectTimer: NodeJS.Timeout | null
    roundState: PlayerRoundState
}

export interface ActiveRound {
    roundId: number
    duration: MultiplayerDuration
    words: string[]
    serverStartTime: number
    serverEndTime: number
    startTimer: NodeJS.Timeout | null
    tickInterval: NodeJS.Timeout | null
    endTimer: NodeJS.Timeout | null
    finalizeTimer: NodeJS.Timeout | null
}

export interface Room {
    roomId: string
    password: string
    phase: RoomPhase
    duration: MultiplayerDuration
    ownerId: string
    roundNumber: number
    createdAt: number
    lastActivityAt: number
    players: Map<string, RoomPlayer>
    round: ActiveRound | null
    leaderboard: LeaderboardEntry[]
}

export interface ConnectionMembership {
    roomId: string
    playerId: string
}

export function createEmptyProgress(): PlayerProgressSnapshot {
    return {
        wordIndex: 0,
        progressPct: 0,
        wpm: 0,
        rawWpm: 0,
        acc: 100,
        correctChars: 0,
        incorrectChars: 0,
        extraChars: 0,
        missedChars: 0,
        finished: false,
    }
}

export function createEmptyPlayerRoundState(): PlayerRoundState {
    return {
        wordIndex: 0,
        typedHistory: [],
        totalKeystrokes: 0,
        correctKeystrokes: 0,
        finished: false,
        progress: createEmptyProgress(),
    }
}

function generatePassword(): string {
    let result = ""
    for (let i = 0; i < PASSWORD_LENGTH; i++) {
        result +=
            PASSWORD_ALPHABET[crypto.randomInt(0, PASSWORD_ALPHABET.length)]
    }
    return result
}

function generateSessionToken(): string {
    return crypto.randomBytes(24).toString("base64url")
}

export class RoomManager {
    private readonly rooms = new Map<string, Room>()
    private readonly connectionMap = new Map<string, ConnectionMembership>()
    private readonly sweepInterval: NodeJS.Timeout

    constructor(onRoomUpdated?: (room: Room) => void) {
        this.onRoomUpdated = onRoomUpdated
        this.sweepInterval = setInterval(() => {
            this.cleanupStaleRooms()
        }, 60_000)
        this.sweepInterval.unref?.()
    }

    private readonly onRoomUpdated?: (room: Room) => void

    private generateUniqueRoomId(): string {
        for (let attempt = 0; attempt < 20; attempt++) {
            const candidate = crypto
                .randomBytes(4)
                .toString("hex")
                .toUpperCase()
            if (!this.rooms.has(candidate)) {
                return candidate
            }
        }
        throw new Error("Failed to allocate unique room ID")
    }

    private clearRoundTimers(room: Room): void {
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

    private clearPlayerDisconnectTimer(player: RoomPlayer): void {
        if (player.disconnectTimer) {
            clearTimeout(player.disconnectTimer)
            player.disconnectTimer = null
        }
    }

    private ensureOwner(room: Room): void {
        if (room.players.has(room.ownerId)) {
            const currentOwner = room.players.get(room.ownerId)!
            if (currentOwner.connected) return
            // Keep disconnected owner during reconnect grace period
            if (currentOwner.disconnectTimer) return
        }

        const connectedPlayers = Array.from(room.players.values())
            .filter((p) => p.connected)
            .sort((a, b) => a.joinedAt - b.joinedAt)

        if (connectedPlayers.length > 0) {
            room.ownerId = connectedPlayers[0].id
            return
        }

        const anyRemaining = Array.from(room.players.values()).sort(
            (a, b) => a.joinedAt - b.joinedAt
        )
        if (anyRemaining.length > 0) {
            room.ownerId = anyRemaining[0].id
        }
    }

    getRoom(roomId: string): Room | undefined {
        return this.rooms.get(roomId)
    }

    getMembership(connId: string): ConnectionMembership | undefined {
        return this.connectionMap.get(connId)
    }

    getContext(connId: string): { room: Room; player: RoomPlayer } | undefined {
        const membership = this.connectionMap.get(connId)
        if (!membership) return undefined
        const room = this.rooms.get(membership.roomId)
        if (!room) {
            this.connectionMap.delete(connId)
            return undefined
        }
        const player = room.players.get(membership.playerId)
        if (!player) {
            this.connectionMap.delete(connId)
            return undefined
        }
        return { room, player }
    }

    getRoomCount(): number {
        return this.rooms.size
    }

    createRoom(
        conn: WsConnection,
        displayName: string,
        duration: MultiplayerDuration = DEFAULT_DURATION
    ):
        | { ok: true; room: Room; player: RoomPlayer }
        | { ok: false; code: ErrorCode; message: string } {
        if (this.rooms.size >= MAX_ROOMS) {
            return {
                ok: false,
                code: "SERVER_FULL",
                message: "Server room limit reached. Please try again later.",
            }
        }

        // Detach from any previous room first
        if (this.connectionMap.has(conn.id)) {
            this.leaveRoom(conn.id)
        }

        const roomId = this.generateUniqueRoomId()
        const password = generatePassword()
        const now = Date.now()
        const playerId = crypto.randomUUID()

        const player: RoomPlayer = {
            id: playerId,
            displayName,
            normalizedName: displayName.toLowerCase(),
            sessionToken: generateSessionToken(),
            joinedAt: now,
            connected: true,
            connection: conn,
            disconnectTimer: null,
            roundState: createEmptyPlayerRoundState(),
        }

        const room: Room = {
            roomId,
            password,
            phase: "lobby",
            duration,
            ownerId: playerId,
            roundNumber: 0,
            createdAt: now,
            lastActivityAt: now,
            players: new Map([[playerId, player]]),
            round: null,
            leaderboard: [],
        }

        this.rooms.set(roomId, room)
        this.connectionMap.set(conn.id, { roomId, playerId })

        return { ok: true, room, player }
    }

    joinRoom(
        conn: WsConnection,
        roomId: string,
        password: string,
        displayName: string
    ):
        | { ok: true; room: Room; player: RoomPlayer }
        | { ok: false; code: ErrorCode; message: string } {
        const room = this.rooms.get(roomId)
        if (!room || !timingSafeStringEqual(room.password, password)) {
            return {
                ok: false,
                code: "INVALID_CREDENTIALS",
                message: "Invalid room ID or password.",
            }
        }

        if (room.players.size >= MAX_PLAYERS_PER_ROOM) {
            return {
                ok: false,
                code: "ROOM_FULL",
                message: `Room is full (max ${MAX_PLAYERS_PER_ROOM} players).`,
            }
        }

        const normalizedName = displayName.toLowerCase()
        for (const existing of room.players.values()) {
            if (existing.normalizedName === normalizedName) {
                return {
                    ok: false,
                    code: "DUPLICATE_NAME",
                    message: `Display name "${displayName}" is already taken in this room.`,
                }
            }
        }

        if (this.connectionMap.has(conn.id)) {
            this.leaveRoom(conn.id)
        }

        const now = Date.now()
        const playerId = crypto.randomUUID()
        const player: RoomPlayer = {
            id: playerId,
            displayName,
            normalizedName,
            sessionToken: generateSessionToken(),
            joinedAt: now,
            connected: true,
            connection: conn,
            disconnectTimer: null,
            roundState: createEmptyPlayerRoundState(),
        }

        room.players.set(playerId, player)
        room.lastActivityAt = now
        this.connectionMap.set(conn.id, { roomId, playerId })

        return { ok: true, room, player }
    }

    reconnectRoom(
        conn: WsConnection,
        roomId: string,
        sessionToken: string
    ):
        | { ok: true; room: Room; player: RoomPlayer }
        | { ok: false; code: ErrorCode; message: string } {
        const room = this.rooms.get(roomId)
        if (!room) {
            return {
                ok: false,
                code: "SESSION_EXPIRED",
                message: "Room no longer exists.",
            }
        }

        let matched: RoomPlayer | null = null
        for (const player of room.players.values()) {
            if (timingSafeStringEqual(player.sessionToken, sessionToken)) {
                matched = player
                break
            }
        }

        if (!matched) {
            return {
                ok: false,
                code: "SESSION_EXPIRED",
                message: "Session expired or player was removed from the room.",
            }
        }

        if (this.connectionMap.has(conn.id)) {
            this.leaveRoom(conn.id)
        }

        // Replace previous socket if still lingering
        if (matched.connection && matched.connection.id !== conn.id) {
            const oldConn = matched.connection
            this.connectionMap.delete(oldConn.id)
            oldConn.close(1000, "Reconnected from another window")
        }

        this.clearPlayerDisconnectTimer(matched)
        matched.connection = conn
        matched.connected = true
        room.lastActivityAt = Date.now()
        this.connectionMap.set(conn.id, { roomId, playerId: matched.id })

        return { ok: true, room, player: matched }
    }

    handleDisconnect(
        connId: string
    ): { room: Room; player: RoomPlayer } | null {
        const context = this.getContext(connId)
        if (!context) return null
        const { room, player } = context

        this.connectionMap.delete(connId)
        if (player.connection?.id === connId) {
            player.connection = null
        }
        player.connected = false
        room.lastActivityAt = Date.now()

        this.clearPlayerDisconnectTimer(player)
        player.disconnectTimer = setTimeout(() => {
            player.disconnectTimer = null
            if (player.connected) return
            this.removePlayer(room, player.id)
            if (this.rooms.has(room.roomId)) {
                this.onRoomUpdated?.(room)
            }
        }, RECONNECT_GRACE_MS)
        player.disconnectTimer.unref?.()

        return { room, player }
    }

    leaveRoom(connId: string): Room | null {
        const context = this.getContext(connId)
        if (!context) return null
        const { room, player } = context

        this.connectionMap.delete(connId)
        this.removePlayer(room, player.id)

        return this.rooms.has(room.roomId) ? room : null
    }

    kickPlayer(
        room: Room,
        actorId: string,
        targetPlayerId: string
    ):
        | { ok: true; kickedPlayer: RoomPlayer; roomActive: boolean }
        | { ok: false; code: ErrorCode; message: string } {
        if (room.ownerId !== actorId) {
            return {
                ok: false,
                code: "UNAUTHORIZED",
                message: "Only the room owner can kick players.",
            }
        }
        if (targetPlayerId === actorId) {
            return {
                ok: false,
                code: "INVALID_TARGET",
                message: "Owner cannot kick themselves.",
            }
        }
        const target = room.players.get(targetPlayerId)
        if (!target) {
            return {
                ok: false,
                code: "INVALID_TARGET",
                message: "Player not found in this room.",
            }
        }

        const targetConn = target.connection
        if (targetConn) {
            this.connectionMap.delete(targetConn.id)
            targetConn.sendJson({
                type: "kicked",
                reason: "You were removed from the room by the owner.",
            } satisfies ServerMessage)
            targetConn.close(4001, "Kicked by owner")
        }

        this.removePlayer(room, targetPlayerId)
        room.leaderboard = room.leaderboard.filter(
            (entry) => entry.playerId !== targetPlayerId
        )

        return {
            ok: true,
            kickedPlayer: target,
            roomActive: this.rooms.has(room.roomId),
        }
    }

    private removePlayer(room: Room, playerId: string): void {
        const player = room.players.get(playerId)
        if (!player) return
        this.clearPlayerDisconnectTimer(player)
        if (player.connection) {
            this.connectionMap.delete(player.connection.id)
            player.connection = null
        }
        room.players.delete(playerId)
        room.lastActivityAt = Date.now()

        if (room.players.size === 0) {
            this.deleteRoom(room.roomId)
            return
        }

        if (room.ownerId === playerId) {
            this.ensureOwner(room)
        }
    }

    deleteRoom(roomId: string): void {
        const room = this.rooms.get(roomId)
        if (!room) return
        this.clearRoundTimers(room)
        for (const player of room.players.values()) {
            this.clearPlayerDisconnectTimer(player)
            if (player.connection) {
                this.connectionMap.delete(player.connection.id)
                player.connection = null
            }
        }
        this.rooms.delete(roomId)
    }

    cleanupStaleRooms(now = Date.now()): number {
        let removed = 0
        for (const [roomId, room] of this.rooms.entries()) {
            const hasConnected = Array.from(room.players.values()).some(
                (p) => p.connected
            )
            const idleMs = now - room.lastActivityAt
            const expiredEmpty = !hasConnected && idleMs > RECONNECT_GRACE_MS
            const expiredIdle = idleMs > ROOM_IDLE_TTL_MS

            if (expiredEmpty || expiredIdle || room.players.size === 0) {
                this.deleteRoom(roomId)
                removed++
            }
        }
        return removed
    }

    broadcast(room: Room, message: ServerMessage): void {
        const serialized = JSON.stringify(message)
        for (const player of room.players.values()) {
            if (player.connected && player.connection?.isOpen) {
                player.connection.send(serialized)
            }
        }
    }

    serializeRoom(room: Room, now = Date.now()): PublicRoomState {
        const players: PublicPlayer[] = Array.from(room.players.values())
            .sort((a, b) => a.joinedAt - b.joinedAt)
            .map((p) => ({
                id: p.id,
                displayName: p.displayName,
                isOwner: p.id === room.ownerId,
                connected: p.connected,
                joinedAt: p.joinedAt,
                progress: { ...p.roundState.progress },
            }))

        const round = room.round
            ? {
                  roundId: room.round.roundId,
                  duration: room.round.duration,
                  words: room.round.words,
                  serverStartTime: room.round.serverStartTime,
                  serverEndTime: room.round.serverEndTime,
                  remainingSeconds:
                      room.phase === "countdown"
                          ? room.round.duration
                          : Math.max(
                                0,
                                Math.ceil(
                                    (room.round.serverEndTime - now) / 1000
                                )
                            ),
              }
            : null

        return {
            roomId: room.roomId,
            password: room.password,
            phase: room.phase,
            duration: room.duration,
            ownerId: room.ownerId,
            roundNumber: room.roundNumber,
            serverNow: now,
            players,
            round,
            leaderboard: room.leaderboard.map((entry) => ({ ...entry })),
        }
    }

    dispose(): void {
        clearInterval(this.sweepInterval)
        for (const roomId of Array.from(this.rooms.keys())) {
            this.deleteRoom(roomId)
        }
    }
}
