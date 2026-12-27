export interface CalculatedTypingStats {
    wpm: number
    rawWpm: number
    acc: number
    correctChars: number
    incorrectChars: number
    extraChars: number
    missedChars: number
    elapsedSec: number
}

export interface CalculateTypingStatsInput {
    words: string[]
    wordIndex: number
    typedHistory: string[]
    elapsedSec: number
    isFinished?: boolean
    totalKeystrokes?: number
    correctKeystrokes?: number
}

export function calculateTypingStats({
    words,
    wordIndex,
    typedHistory,
    elapsedSec,
    isFinished = false,
    totalKeystrokes,
    correctKeystrokes,
}: CalculateTypingStatsInput): CalculatedTypingStats {
    const safeElapsedSec = Math.max(elapsedSec, 0.25)
    const minutes = safeElapsedSec / 60

    let correctChars = 0
    let incorrectChars = 0
    let extraChars = 0
    let missedChars = 0

    const clampedIdx = Math.max(0, Math.min(wordIndex, words.length - 1))

    for (let i = 0; i <= clampedIdx && i < words.length; i++) {
        const target = words[i]
        const typed = typedHistory[i] || ""
        const isPastWord = i < wordIndex || isFinished

        if (!typed && !isPastWord) continue

        let wordAllCorrect = true
        for (let c = 0; c < target.length; c++) {
            if (c < typed.length) {
                if (typed[c] === target[c]) {
                    correctChars++
                } else {
                    incorrectChars++
                    wordAllCorrect = false
                }
            } else if (isPastWord) {
                missedChars++
                wordAllCorrect = false
            }
        }

        if (typed.length > target.length) {
            extraChars += typed.length - target.length
            wordAllCorrect = false
        }

        if (i < wordIndex && wordAllCorrect) {
            correctChars++
        }
    }

    const totalTypedChars = correctChars + incorrectChars + extraChars
    const wpm = Math.max(0, Math.round(correctChars / 5 / minutes))
    const rawWpm = Math.max(0, Math.round(totalTypedChars / 5 / minutes))

    const totalAttempts =
        totalKeystrokes !== undefined && totalKeystrokes > 0
            ? totalKeystrokes
            : totalTypedChars
    const effectiveCorrect =
        correctKeystrokes !== undefined ? correctKeystrokes : correctChars

    const acc =
        totalAttempts > 0
            ? Math.min(
                  100,
                  Math.max(
                      0,
                      Math.round((effectiveCorrect / totalAttempts) * 100)
                  )
              )
            : 100

    return {
        wpm,
        rawWpm,
        acc,
        correctChars,
        incorrectChars,
        extraChars,
        missedChars,
        elapsedSec: safeElapsedSec,
    }
}
