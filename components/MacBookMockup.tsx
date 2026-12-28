"use client"

import { useEffect, useRef } from "react"
import Image from "next/image"

interface MacBookMockupProps {
    src: string
    alt: string
}

export function MacBookMockup({ src, alt }: MacBookMockupProps) {
    const outerRef = useRef<HTMLDivElement | null>(null)
    const frameRef = useRef<HTMLDivElement | null>(null)

    useEffect(() => {
        const outer = outerRef.current
        const frame = frameRef.current
        if (!outer || !frame) return

        const prefersReducedMotion = window.matchMedia(
            "(prefers-reduced-motion: reduce)"
        ).matches
        if (prefersReducedMotion) {
            frame.style.transform = "scale(1)"
            return
        }

        let rafId = 0

        const updateScale = () => {
            rafId = 0
            const rect = outer.getBoundingClientRect()
            const vh = window.innerHeight
            const isMobile = window.innerWidth < 640

            const minScale = isMobile ? 0.9 : 0.74
            const maxScale = 1

            // At initial load the screen sits lower in the viewport (medium size).
            // As the user scrolls down onto it, it expands smoothly up to maxScale.
            const startTop = vh * 0.68
            const endTop = vh * 0.14
            const raw = (startTop - rect.top) / Math.max(1, startTop - endTop)
            const clamped = Math.min(1, Math.max(0, raw))
            const eased = 1 - Math.pow(1 - clamped, 2.2)

            const scale = minScale + (maxScale - minScale) * eased
            frame.style.transform = `scale(${scale.toFixed(4)})`
        }

        const scheduleUpdate = () => {
            if (!rafId) {
                rafId = window.requestAnimationFrame(updateScale)
            }
        }

        updateScale()
        window.addEventListener("scroll", scheduleUpdate, { passive: true })
        window.addEventListener("resize", scheduleUpdate, { passive: true })

        return () => {
            if (rafId) window.cancelAnimationFrame(rafId)
            window.removeEventListener("scroll", scheduleUpdate)
            window.removeEventListener("resize", scheduleUpdate)
        }
    }, [])

    return (
        <div
            ref={outerRef}
            className="relative mx-auto w-full max-w-5xl select-none"
        >
            {/* Soft ambient glow behind the screen */}
            <div
                aria-hidden="true"
                className="pointer-events-none absolute -inset-x-6 -top-8 -bottom-4 rounded-full bg-gradient-to-b from-indigo-200/45 via-sky-100/30 to-transparent dark:from-amber-400/15 dark:via-indigo-500/10 dark:to-transparent blur-3xl"
            />

            {/* Screen-only MacBook lid / display frame */}
            <div
                ref={frameRef}
                className="relative origin-top will-change-transform transition-[box-shadow] duration-300"
                style={{ transform: "scale(0.74)" }}
            >
                <div className="rounded-[1.25rem] sm:rounded-[1.75rem] bg-gradient-to-b from-[#d8dce3] via-[#c7ccd5] to-[#aeb5c0] dark:from-[#434854] dark:via-[#2c3038] dark:to-[#1d2026] p-[2px] shadow-[0_32px_70px_-24px_rgba(15,23,42,0.32)] dark:shadow-[0_32px_80px_-20px_rgba(0,0,0,0.75)]">
                    {/* Inner Dark Glass Bezel */}
                    <div className="relative rounded-[1.15rem] sm:rounded-[1.6rem] bg-[#141518] p-2 sm:p-3 ring-1 ring-white/10">
                        {/* Top MacBook Notch & Camera */}
                        <div className="absolute left-1/2 top-0 z-20 flex h-3.5 w-16 sm:h-5 sm:w-24 -translate-x-1/2 items-center justify-center rounded-b-lg sm:rounded-b-xl bg-[#141518]">
                            <span className="h-1.5 w-1.5 sm:h-2 sm:w-2 rounded-full bg-[#262930] ring-1 ring-white/10 flex items-center justify-center">
                                <span className="h-0.5 w-0.5 rounded-full bg-indigo-400/70" />
                            </span>
                        </div>

                        {/* Screen Display Area */}
                        <div className="relative overflow-hidden rounded-[0.7rem] sm:rounded-[1rem] bg-[#111214] aspect-[1326/917]">
                            <Image
                                src={src}
                                alt={alt}
                                width={1326}
                                height={917}
                                priority
                                className="h-full w-full object-cover object-top"
                            />
                            {/* Subtle glass sheen overlay */}
                            <div
                                aria-hidden="true"
                                className="pointer-events-none absolute inset-0 bg-gradient-to-tr from-transparent via-white/[0.02] to-white/[0.07]"
                            />
                        </div>
                    </div>
                </div>
            </div>
        </div>
    )
}
