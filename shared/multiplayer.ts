export type RoomPhase = "lobby" | "countdown" | "playing" | "results"
export type MultiplayerDuration = 15 | 30 | 60

export const MAX_DISPLAY_NAME_LENGTH = 6
export const ALLOWED_DURATIONS: readonly MultiplayerDuration[] = [15, 30, 60]
export const DEFAULT_DURATION: MultiplayerDuration = 30
export const COUNTDOWN_SECONDS = 3
export const MAX_PLAYERS_PER_ROOM = 12
export const MAX_ROOMS = 500
export const RECONNECT_GRACE_MS = 60_000
export const ROOM_IDLE_TTL_MS = 30 * 60_000
export const ROUND_FINALIZE_GRACE_MS = 350
export const WS_PATH = "/ws"
export const MAX_EXTRA_CHARS_PER_WORD = 10

export type ErrorCode =
    | "INVALID_PAYLOAD"
    | "INVALID_NAME"
    | "INVALID_CREDENTIALS"
    | "DUPLICATE_NAME"
    | "ROOM_FULL"
    | "SERVER_FULL"
    | "ROOM_NOT_FOUND"
    | "SESSION_EXPIRED"
    | "UNAUTHORIZED"
    | "INVALID_STATE"
    | "INVALID_DURATION"
    | "INVALID_TARGET"
    | "RATE_LIMITED"
    | "KICKED"

export interface PlayerProgressSnapshot {
    wordIndex: number
    progressPct: number
    wpm: number
    rawWpm: number
    acc: number
    correctChars: number
    incorrectChars: number
    extraChars: number
    missedChars: number
    finished: boolean
}

export interface PublicPlayer {
    id: string
    displayName: string
    isOwner: boolean
    connected: boolean
    joinedAt: number
    progress: PlayerProgressSnapshot
}

export interface LeaderboardEntry {
    rank: number
    playerId: string
    displayName: string
    wpm: number
    rawWpm: number
    acc: number
    correctChars: number
    incorrectChars: number
    extraChars: number
    missedChars: number
    elapsedSec: number
    connected: boolean
    isOwner: boolean
}

export interface PublicRoundState {
    roundId: number
    duration: MultiplayerDuration
    words: string[]
    serverStartTime: number
    serverEndTime: number
    remainingSeconds: number
}

export interface PublicRoomState {
    roomId: string
    password: string
    phase: RoomPhase
    duration: MultiplayerDuration
    ownerId: string
    roundNumber: number
    serverNow: number
    players: PublicPlayer[]
    round: PublicRoundState | null
    leaderboard: LeaderboardEntry[]
}

export interface ClientReconnectState {
    wordIndex: number
    typedHistory: string[]
    totalKeystrokes: number
    correctKeystrokes: number
}

export type ClientMessage =
    | {
          type: "create_room"
          displayName: string
          duration?: MultiplayerDuration
      }
    | {
          type: "join_room"
          roomId: string
          password: string
          displayName: string
      }
    | { type: "reconnect_room"; roomId: string; sessionToken: string }
    | { type: "leave_room" }
    | { type: "update_settings"; duration: MultiplayerDuration }
    | { type: "kick_player"; targetPlayerId: string }
    | { type: "start_round" }
    | { type: "return_to_lobby" }
    | {
          type: "typing_progress"
          roundId: number
          wordIndex: number
          typedHistory: string[]
          totalKeystrokes: number
          correctKeystrokes: number
          isFinal?: boolean
      }
    | { type: "ping"; clientTime?: number }

export type ServerMessage =
    | {
          type: "room_joined"
          room: PublicRoomState
          playerId: string
          sessionToken: string
          reconnected: boolean
          reconnectState?: ClientReconnectState
      }
    | { type: "room_state"; room: PublicRoomState }
    | {
          type: "round_scheduled"
          room: PublicRoomState
      }
    | {
          type: "round_started"
          roundId: number
          serverNow: number
          serverStartTime: number
          serverEndTime: number
          remainingSeconds: number
      }
    | {
          type: "round_tick"
          roundId: number
          serverNow: number
          remainingSeconds: number
          players: Array<{
              id: string
              connected: boolean
              progress: PlayerProgressSnapshot
          }>
      }
    | {
          type: "round_finished"
          room: PublicRoomState
      }
    | { type: "left_room" }
    | { type: "kicked"; reason: string }
    | { type: "error"; code: ErrorCode; message: string }
    | { type: "pong"; serverNow: number; clientTime?: number }

export function compareLeaderboardEntries(
    a: Omit<LeaderboardEntry, "rank">,
    b: Omit<LeaderboardEntry, "rank">
): number {
    if (b.wpm !== a.wpm) return b.wpm - a.wpm
    if (b.acc !== a.acc) return b.acc - a.acc
    if (b.rawWpm !== a.rawWpm) return b.rawWpm - a.rawWpm
    return a.displayName.localeCompare(b.displayName)
}
