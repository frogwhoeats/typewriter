"use client"

import { useState } from "react"
import { useTypewriterAudio } from "../lib/useTypewriterAudio"

export default function WritingPad() {
  const [val, setVal] = useState("")

  const {
    initialize,
    playKey,
    playSpace,
    playEnter,
    toggleMute,
    isLoading,
    isReady,
    isMuted,
    error,
  } = useTypewriterAudio()

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    // Ignore keyboard events during IME composition.
    if (e.nativeEvent.isComposing) return

    if (e.key === "Enter") {
      playEnter()
      return
    }

    if (e.key === " ") {
      playSpace()
      return
    }

    // Printable characters and Backspace.
    if (e.key.length === 1 || e.key === "Backspace") {
      playKey()
    }
  }

  const handleChange = (e) => {
    const value = e.target.value

    setVal(value)
  }

  return (
    <div className="textarea-wrapper">
      {!isReady ? (
        <button onClick={initialize} disabled={isLoading}>
          {isLoading ? "loading.." : "enable sound"}
        </button>
      ) : (
        <button onClick={toggleMute}>{isMuted ? "unmute" : "mute"} </button>
      )}

      <textarea
        id="pad"
        spellCheck={false}
        onChange={handleChange}
        value={val}
        onKeyDown={handleKeyDown}
        autoFocus
      />
    </div>
  )
}
