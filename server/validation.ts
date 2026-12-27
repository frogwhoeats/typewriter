import crypto from "node:crypto"
import {
    ALLOWED_DURATIONS,
    MAX_DISPLAY_NAME_LENGTH,
    MAX_EXTRA_CHARS_PER_WORD,
    type MultiplayerDuration,
} from "../shared/multiplayer.ts"

const DISPLAY_NAME_PATTERN = /^[a-zA-Z0-9_-]+$/
const ROOM_ID_PATTERN = /^[A-Z0-9]{4,16}$/
const PASSWORD_PATTERN = /^[A-Z0-9]{4,16}$/
const MAX_KEYSTROKES_PER_SEC = 30

export type ValidationResult<T> =
    { ok: true; value: T } | { ok: false; message: string }

export function timingSafeStringEqual(a: string, b: string): boolean {
    const bufA = Buffer.from(a, "utf8")
    const bufB = Buffer.from(b, "utf8")
    if (bufA.length !== bufB.length) return false
    return crypto.timingSafeEqual(bufA, bufB)
}

export function validateDisplayName(raw: unknown): ValidationResult<string> {
    if (typeof raw !== "string") {
        return { ok: false, message: "Display name must be a string." }
    }
    const trimmed = raw.trim()
    if (trimmed.length === 0) {
        return { ok: false, message: "Display name is required." }
    }
    if (trimmed.length > MAX_DISPLAY_NAME_LENGTH) {
        return {
            ok: false,
            message: `Display name must be at most ${MAX_DISPLAY_NAME_LENGTH} characters.`,
        }
    }
    if (!DISPLAY_NAME_PATTERN.test(trimmed)) {
        return {
            ok: false,
            message:
                "Display name can only use letters, numbers, underscores, and hyphens.",
        }
    }
    return { ok: true, value: trimmed }
}

export function validateRoomId(raw: unknown): ValidationResult<string> {
    if (typeof raw !== "string") {
        return { ok: false, message: "Room ID must be a string." }
    }
    const normalized = raw.trim().toUpperCase()
    if (!ROOM_ID_PATTERN.test(normalized)) {
        return { ok: false, message: "Invalid room ID or password." }
    }
    return { ok: true, value: normalized }
}

export function validatePassword(raw: unknown): ValidationResult<string> {
    if (typeof raw !== "string") {
        return { ok: false, message: "Password must be a string." }
    }
    const normalized = raw.trim().toUpperCase()
    if (!PASSWORD_PATTERN.test(normalized)) {
        return { ok: false, message: "Invalid room ID or password." }
    }
    return { ok: true, value: normalized }
}

export function validateSessionToken(raw: unknown): ValidationResult<string> {
    if (typeof raw !== "string" || raw.length < 16 || raw.length > 128) {
        return { ok: false, message: "Invalid session token." }
    }
    return { ok: true, value: raw }
}

export function validateDuration(
    raw: unknown
): ValidationResult<MultiplayerDuration> {
    if (
        typeof raw !== "number" ||
        !ALLOWED_DURATIONS.includes(raw as MultiplayerDuration)
    ) {
        return {
            ok: false,
            message: `Duration must be one of ${ALLOWED_DURATIONS.join(", ")} seconds.`,
        }
    }
    return { ok: true, value: raw as MultiplayerDuration }
}

export interface SanitizedProgressInput {
    roundId: number
    wordIndex: number
    typedHistory: string[]
    totalKeystrokes: number
    correctKeystrokes: number
    isFinal: boolean
}

export function validateTypingProgress(
    raw: Record<string, unknown>,
    words: string[],
    durationSec: number
): ValidationResult<SanitizedProgressInput> {
    const roundId = raw.roundId
    const wordIndex = raw.wordIndex
    const typedHistory = raw.typedHistory
    const totalKeystrokes = raw.totalKeystrokes
    const correctKeystrokes = raw.correctKeystrokes
    const isFinal = Boolean(raw.isFinal)

    if (
        typeof roundId !== "number" ||
        !Number.isInteger(roundId) ||
        roundId < 1
    ) {
        return { ok: false, message: "Invalid round ID." }
    }

    if (
        typeof wordIndex !== "number" ||
        !Number.isInteger(wordIndex) ||
        wordIndex < 0 ||
        wordIndex > words.length
    ) {
        return { ok: false, message: "Invalid word index." }
    }

    if (!Array.isArray(typedHistory) || typedHistory.length > words.length) {
        return { ok: false, message: "Invalid typed history." }
    }

    const sanitizedHistory: string[] = new Array(typedHistory.length)
    for (let i = 0; i < typedHistory.length; i++) {
        const entry = typedHistory[i]
        if (typeof entry !== "string") {
            return {
                ok: false,
                message: "Typed history entries must be strings.",
            }
        }
        const maxLen = words[i].length + MAX_EXTRA_CHARS_PER_WORD
        if (entry.length > maxLen) {
            return { ok: false, message: "Word input exceeds maximum length." }
        }
        sanitizedHistory[i] = entry
    }

    const maxAllowedKeystrokes = Math.max(
        50,
        Math.ceil(durationSec * MAX_KEYSTROKES_PER_SEC)
    )
    if (
        typeof totalKeystrokes !== "number" ||
        !Number.isInteger(totalKeystrokes) ||
        totalKeystrokes < 0 ||
        totalKeystrokes > maxAllowedKeystrokes
    ) {
        return { ok: false, message: "Invalid keystroke count." }
    }

    if (
        typeof correctKeystrokes !== "number" ||
        !Number.isInteger(correctKeystrokes) ||
        correctKeystrokes < 0 ||
        correctKeystrokes > totalKeystrokes
    ) {
        return { ok: false, message: "Invalid correct keystroke count." }
    }

    return {
        ok: true,
        value: {
            roundId,
            wordIndex,
            typedHistory: sanitizedHistory,
            totalKeystrokes,
            correctKeystrokes,
            isFinal,
        },
    }
}

export class SlidingWindowRateLimiter {
    private readonly maxEvents: number
    private readonly windowMs: number
    private readonly buckets = new Map<string, number[]>()

    constructor(maxEvents: number, windowMs: number) {
        this.maxEvents = maxEvents
        this.windowMs = windowMs
    }

    allow(key: string, now = Date.now()): boolean {
        const cutoff = now - this.windowMs
        const existing = this.buckets.get(key)
        if (!existing) {
            this.buckets.set(key, [now])
            return true
        }
        const recent = existing.filter((ts) => ts > cutoff)
        if (recent.length >= this.maxEvents) {
            this.buckets.set(key, recent)
            return false
        }
        recent.push(now)
        this.buckets.set(key, recent)
        return true
    }

    remove(key: string): void {
        this.buckets.delete(key)
    }
}
