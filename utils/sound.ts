class SoundEngine {
    private enabled = false
    private ctx: AudioContext | null = null

    public toggle(): boolean {
        this.enabled = !this.enabled
        if (this.enabled && !this.ctx && typeof window !== "undefined") {
            const AudioCtx =
                window.AudioContext ||
                (
                    window as unknown as {
                        webkitAudioContext: typeof AudioContext
                    }
                ).webkitAudioContext
            this.ctx = new AudioCtx()
        }
        if (this.ctx && this.ctx.state === "suspended") {
            this.ctx.resume()
        }
        return this.enabled
    }

    public isEnabled(): boolean {
        return this.enabled
    }

    public playClick(isError = false, isSpace = false): void {
        if (!this.enabled || !this.ctx) return
        try {
            const now = this.ctx.currentTime
            const osc = this.ctx.createOscillator()
            const gain = this.ctx.createGain()

            osc.type = isError ? "sawtooth" : "triangle"
            const baseFreq = isError
                ? 180
                : isSpace
                  ? 130
                  : 320 + Math.random() * 60
            osc.frequency.setValueAtTime(baseFreq, now)
            osc.frequency.exponentialRampToValueAtTime(
                baseFreq * 0.45,
                now + 0.038
            )

            gain.gain.setValueAtTime(isError ? 0.05 : 0.04, now)
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.042)

            osc.connect(gain)
            gain.connect(this.ctx.destination)
            osc.start(now)
            osc.stop(now + 0.045)
        } catch {
            // Fail silently if audio is blocked
        }
    }
}

export const soundEngine = new SoundEngine()
