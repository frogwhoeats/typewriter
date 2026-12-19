"use client"

import { useCallback, useEffect, useRef, useState } from "react"

const KEY_SOUNDS = [
  "/sounds/key-1.wav",
  "/sounds/key-2.wav",
  "/sounds/key-3.wav",
  "/sounds/key-4.wav",
  "/sounds/key-5.wav",
  "/sounds/key-6.wav",
]

const SPACE_SOUND = "/sounds/space.wav"
const ENTER_SOUND = "/sounds/bell.wav"

type SoundBuffers = {
  keys: AudioBuffer[]
  space: AudioBuffer
  enter: AudioBuffer
}

export function useTypewriterAudio() {
  const audioContextRef = useRef<AudioContext | null>(null)
  const buffersRef = useRef<SoundBuffers | null>(null)
  const lastKeyIndexRef = useRef(-1)
  const masterGainRef = useRef(null)

  const [isLoading, setIsLoading] = useState(false)
  const [isReady, setIsReady] = useState(false)
  const [isMuted, setIsMuted] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Fetch and decode a sound file.
  const loadSound = useCallback(async (context: AudioContext, url: string) => {
    const response = await fetch(url)

    if (!response.ok) {
      throw new Error(`Failed to load sound: ${url}`)
    }

    const arrayBuffer = await response.arrayBuffer()
    return context.decodeAudioData(arrayBuffer)
  }, [])

  // Call this from a user click to satisfy browser audio policies.
  const initialize = useCallback(async () => {
    if (buffersRef.current) {
      await audioContextRef.current?.resume()
      return
    }

    if (isLoading) return

    setIsLoading(true)
    setError(null)

    try {
      const context =
        audioContextRef.current ??
        new AudioContext({
          latencyHint: "interactive",
        })

      audioContextRef.current = context

      // master volume once
      if (!masterGainRef.current) {
        const masterGain = context.createGain()
        masterGain.gain.value = 0.4

        masterGain.connect(context.destination)
        masterGainRef.current = masterGain
      }
      await context.resume()

      const [keys, space, enter] = await Promise.all([
        Promise.all(KEY_SOUNDS.map((url) => loadSound(context, url))),
        loadSound(context, SPACE_SOUND),
        loadSound(context, ENTER_SOUND),
      ])

      buffersRef.current = { keys, space, enter }
      setIsReady(true)
    } catch (err) {
      console.error("Audio initialization failed:", err)
      setError("Could not load typewriter sounds.")
    } finally {
      setIsLoading(false)
    }
  }, [isLoading, loadSound])

  // Play a decoded sound without interrupting other sounds.
  const playBuffer = useCallback(
    (buffer: AudioBuffer, volume = 0.8, pitch = 1) => {
      const context = audioContextRef.current

      if (!context || context.state !== "running" || isMuted) {
        return
      }

      const source = context.createBufferSource()
      const gain = context.createGain()

      source.buffer = buffer
      source.playbackRate.value = pitch

      gain.gain.value = volume

      source.connect(gain)
      gain.connect(masterGainRef.current!)

      source.onended = () => {
        source.disconnect()
        gain.disconnect()
      }

      source.start()
    },
    [isMuted]
  )

  // Avoid repeating the same key sample consecutively when possible.
  const getRandomKeyBuffer = useCallback(() => {
    const keys = buffersRef.current?.keys

    if (!keys?.length) return null

    let index = Math.floor(Math.random() * keys.length)

    if (keys.length > 1 && index === lastKeyIndexRef.current) {
      index = (index + 1) % keys.length
    }

    lastKeyIndexRef.current = index

    return keys[index]
  }, [])

  const playKey = useCallback(() => {
    if (!buffersRef.current) return

    const buffer = getRandomKeyBuffer()

    if (buffer) {
      const pitch = 0.97 + Math.random() * 0.06
      const volume = 0.75 + Math.random() * 0.2

      playBuffer(buffer, volume, pitch)
    }
  }, [getRandomKeyBuffer, playBuffer])

  const playSpace = useCallback(() => {
    const buffer = buffersRef.current?.space

    if (buffer) {
      playBuffer(buffer, 0.85, 1)
    }
  }, [playBuffer])

  const playEnter = useCallback(() => {
    const buffer = buffersRef.current?.enter

    if (buffer) {
      playBuffer(buffer, 0.9, 1)
    }
  }, [playBuffer])

  const toggleMute = useCallback(() => {
    setIsMuted((previous) => !previous)
  }, [])

  // Release the audio context when the component using this hook unmounts.
  useEffect(() => {
    return () => {
      const context = audioContextRef.current
      audioContextRef.current = null
      buffersRef.current = null

      if (context && context.state !== "closed") {
        void context.close()
      }
    }
  }, [])

  return {
    initialize,
    playKey,
    playSpace,
    playEnter,
    toggleMute,
    isLoading,
    isReady,
    isMuted,
    error,
  }
}
