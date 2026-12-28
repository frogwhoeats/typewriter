"use client"

import { useState } from "react"

interface RoomCredentialsCardProps {
    roomId: string
    password: string
}

type CopyField = "roomId" | "password" | "both"

export function RoomCredentialsCard({
    roomId,
    password,
}: RoomCredentialsCardProps) {
    const [copied, setCopied] = useState<CopyField | null>(null)

    const copyText = async (value: string, field: CopyField) => {
        try {
            await navigator.clipboard.writeText(value)
        } catch {
            // Fallback for older/non-HTTPS contexts
            const textarea = document.createElement("textarea")
            textarea.value = value
            textarea.style.position = "fixed"
            textarea.style.opacity = "0"
            document.body.appendChild(textarea)
            textarea.select()
            document.execCommand("copy")
            document.body.removeChild(textarea)
        }
        setCopied(field)
        setTimeout(() => {
            setCopied((prev) => (prev === field ? null : prev))
        }, 1600)
    }

    return (
        <div className="rounded-2xl bg-surface border border-borderSoft p-5 shadow-[0_4px_20px_rgba(15,23,42,0.04)]">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                <h3 className="text-xs font-mono uppercase tracking-wider text-textMuted">
                    Room Credentials
                </h3>
                <button
                    onClick={() =>
                        copyText(
                            `Typewriter Room — ID: ${roomId} | Password: ${password}`,
                            "both"
                        )
                    }
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-bg hover:bg-surfaceHover border border-borderSoft text-[11px] font-mono text-textSub hover:text-textMain transition-colors"
                >
                    {copied === "both" ? (
                        <span className="text-accent">Copied invite!</span>
                    ) : (
                        <>
                            <svg
                                className="w-3.5 h-3.5"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="2"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                            >
                                <rect
                                    x="9"
                                    y="9"
                                    width="13"
                                    height="13"
                                    rx="2"
                                    ry="2"
                                />
                                <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                            </svg>
                            <span>Copy Invite</span>
                        </>
                    )}
                </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="flex items-center justify-between gap-3 px-4 py-3 rounded-xl bg-bg border border-borderSoft">
                    <div>
                        <div className="text-[10px] font-mono uppercase tracking-wider text-textMuted mb-0.5">
                            Room ID
                        </div>
                        <div className="font-mono text-lg font-semibold tracking-widest text-accent">
                            {roomId}
                        </div>
                    </div>
                    <button
                        onClick={() => copyText(roomId, "roomId")}
                        aria-label="Copy room ID"
                        className="px-3 py-1.5 rounded-lg bg-surface hover:bg-surfaceHover border border-borderSoft text-xs font-mono text-textSub hover:text-textMain transition-colors shrink-0 shadow-sm"
                    >
                        {copied === "roomId" ? (
                            <span className="text-accent">Copied</span>
                        ) : (
                            "Copy"
                        )}
                    </button>
                </div>

                <div className="flex items-center justify-between gap-3 px-4 py-3 rounded-xl bg-bg border border-borderSoft">
                    <div>
                        <div className="text-[10px] font-mono uppercase tracking-wider text-textMuted mb-0.5">
                            Password
                        </div>
                        <div className="font-mono text-lg font-semibold tracking-widest text-textMain">
                            {password}
                        </div>
                    </div>
                    <button
                        onClick={() => copyText(password, "password")}
                        aria-label="Copy room password"
                        className="px-3 py-1.5 rounded-lg bg-surface hover:bg-surfaceHover border border-borderSoft text-xs font-mono text-textSub hover:text-textMain transition-colors shrink-0 shadow-sm"
                    >
                        {copied === "password" ? (
                            <span className="text-accent">Copied</span>
                        ) : (
                            "Copy"
                        )}
                    </button>
                </div>
            </div>
        </div>
    )
}
