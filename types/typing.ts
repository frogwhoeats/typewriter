export type TestMode = "time" | "quote"
export type TimeLimit = 15 | 30 | 60

export interface Quote {
    text: string
    author: string
}

export interface WpmSample {
    sec: number
    wpm: number
    raw: number
}

export interface TypingStats {
    wpm: number
    rawWpm: number
    acc: number
    correctChars: number
    incorrectChars: number
    extraChars: number
    missedChars: number
    elapsedSec: number
}
