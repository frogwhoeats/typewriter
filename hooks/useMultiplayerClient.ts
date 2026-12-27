"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import {
    WS_PATH,
    type ClientMessage,
    type ClientReconnectState,
    type ErrorCode,
    type MultiplayerDuration,
    type PublicRoomState,
    type ServerMessage,
} from "@/shared/multiplayer"

const SESSION_STORAGE_KEY = "typewriter_mp_session"
const MAX_RECONNECT_ATTEMPTS = 8

interface SavedSession {
    roomId: string
    sessionToken: string
    displayName: string
}

export type ConnectionStatus =
    "connecting" | "connected" | "reconnecting" | "disconnected"

export interface ClientError {
    code: ErrorCode | "NETWORK_ERROR"
    message: string
}

function readSavedSession(): SavedSession | null {
    if (typeof window === "undefined") return null
    try {
        const raw = window.sessionStorage.getItem(SESSION_STORAGE_KEY)
        if (!raw) return null
        const parsed = JSON.parse(raw) as Partial<SavedSession>
        if (
            typeof parsed.roomId === "string" &&
            typeof parsed.sessionToken === "string" &&
            typeof parsed.displayName === "string"
        ) {
            return {
                roomId: parsed.roomId,
                sessionToken: parsed.sessionToken,
                displayName: parsed.displayName,
            }
        }
        return null
    } catch {
        return null
    }
}

function writeSavedSession(session: SavedSession | null): void {
    if (typeof window === "undefined") return
    try {
        if (!session) {
            window.sessionStorage.removeItem(SESSION_STORAGE_KEY)
        } else {
            window.sessionStorage.setItem(
                SESSION_STORAGE_KEY,
                JSON.stringify(session)
            )
        }
    } catch {
        // Ignore storage errors
    }
}

export function useMultiplayerClient() {
    const [connectionStatus, setConnectionStatus] =
        useState<ConnectionStatus>("connecting")
    const [room, setRoom] = useState<PublicRoomState | null>(null)
    const [playerId, setPlayerId] = useState<string | null>(null)
    const [error, setError] = useState<ClientError | null>(null)
    const [kickedReason, setKickedReason] = useState<string | null>(null)
    const [pendingAction, setPendingAction] = useState(false)
    const [reconnectState, setReconnectState] =
        useState<ClientReconnectState | null>(null)
    const [clockOffsetMs, setClockOffsetMs] = useState(0)
    const [lastTickRemaining, setLastTickRemaining] = useState<number | null>(
        null
    )

    const wsRef = useRef<WebSocket | null>(null)
    const reconnectTimerRef = useRef<NodeJS.Timeout | null>(null)
    const reconnectAttemptsRef = useRef(0)
    const manualCloseRef = useRef(false)
    const intentionallyLeftRef = useRef(false)
    const pingIntervalRef = useRef<NodeJS.Timeout | null>(null)
    const pendingConnectRef = useRef(false)
    const connectRef = useRef<() => void>(() => {})

    const updateClockOffset = useCallback(
        (serverNow: number, clientTime?: number) => {
            const now = Date.now()
            if (typeof clientTime === "number") {
                const rtt = Math.max(0, now - clientTime)
                setClockOffsetMs(serverNow - (now - rtt / 2))
            } else {
                setClockOffsetMs(serverNow - now)
            }
        },
        []
    )

    const sendMessage = useCallback((msg: ClientMessage): boolean => {
        const ws = wsRef.current
        if (!ws || ws.readyState !== WebSocket.OPEN) {
            return false
        }
        ws.send(JSON.stringify(msg))
        return true
    }, [])

    const clearTimers = useCallback(() => {
        if (reconnectTimerRef.current) {
            clearTimeout(reconnectTimerRef.current)
            reconnectTimerRef.current = null
        }
        if (pingIntervalRef.current) {
            clearInterval(pingIntervalRef.current)
            pingIntervalRef.current = null
        }
    }, [])

    const connect = useCallback(() => {
        if (typeof window === "undefined") return
        if (
            wsRef.current &&
            (wsRef.current.readyState === WebSocket.OPEN ||
                wsRef.current.readyState === WebSocket.CONNECTING)
        ) {
            return
        }
        if (pendingConnectRef.current) return
        pendingConnectRef.current = true

        const protocol = window.location.protocol === "https:" ? "wss:" : "ws:"
        const wsUrl = `${protocol}//${window.location.host}${WS_PATH}`

        setConnectionStatus((prev) =>
            prev === "reconnecting" ? "reconnecting" : "connecting"
        )

        const ws = new WebSocket(wsUrl)
        wsRef.current = ws

        ws.onopen = () => {
            pendingConnectRef.current = false
            reconnectAttemptsRef.current = 0
            setConnectionStatus("connected")
            ws.send(JSON.stringify({ type: "ping", clientTime: Date.now() }))

            if (pingIntervalRef.current) clearInterval(pingIntervalRef.current)
            pingIntervalRef.current = setInterval(() => {
                if (ws.readyState === WebSocket.OPEN) {
                    ws.send(
                        JSON.stringify({
                            type: "ping",
                            clientTime: Date.now(),
                        })
                    )
                }
            }, 15_000)

            // Automatically attempt session recovery if we have a saved session
            const saved = readSavedSession()
            if (saved && !intentionallyLeftRef.current) {
                ws.send(
                    JSON.stringify({
                        type: "reconnect_room",
                        roomId: saved.roomId,
                        sessionToken: saved.sessionToken,
                    } satisfies ClientMessage)
                )
            }
        }

        ws.onmessage = (event) => {
            if (typeof event.data !== "string") return
            let msg: ServerMessage
            try {
                msg = JSON.parse(event.data) as ServerMessage
            } catch {
                return
            }

            switch (msg.type) {
                case "pong": {
                    updateClockOffset(msg.serverNow, msg.clientTime)
                    break
                }

                case "room_joined": {
                    setPendingAction(false)
                    setError(null)
                    setKickedReason(null)
                    intentionallyLeftRef.current = false
                    updateClockOffset(msg.room.serverNow)
                    setRoom(msg.room)
                    setPlayerId(msg.playerId)
                    setLastTickRemaining(
                        msg.room.round?.remainingSeconds ?? null
                    )
                    setReconnectState(
                        msg.reconnected ? (msg.reconnectState ?? null) : null
                    )

                    const me = msg.room.players.find(
                        (p) => p.id === msg.playerId
                    )
                    writeSavedSession({
                        roomId: msg.room.roomId,
                        sessionToken: msg.sessionToken,
                        displayName: me?.displayName ?? "",
                    })
                    break
                }

                case "room_state": {
                    updateClockOffset(msg.room.serverNow)
                    setRoom(msg.room)
                    setLastTickRemaining(
                        msg.room.round?.remainingSeconds ?? null
                    )
                    break
                }

                case "round_scheduled": {
                    updateClockOffset(msg.room.serverNow)
                    setError(null)
                    setReconnectState(null)
                    setRoom(msg.room)
                    setLastTickRemaining(msg.room.round?.duration ?? null)
                    break
                }

                case "round_started": {
                    updateClockOffset(msg.serverNow)
                    setLastTickRemaining(msg.remainingSeconds)
                    setRoom((prev) => {
                        if (!prev || prev.round?.roundId !== msg.roundId) {
                            return prev
                        }
                        return {
                            ...prev,
                            phase: "playing",
                            serverNow: msg.serverNow,
                            round: {
                                ...prev.round,
                                serverStartTime: msg.serverStartTime,
                                serverEndTime: msg.serverEndTime,
                                remainingSeconds: msg.remainingSeconds,
                            },
                        }
                    })
                    break
                }

                case "round_tick": {
                    updateClockOffset(msg.serverNow)
                    setLastTickRemaining(msg.remainingSeconds)
                    setRoom((prev) => {
                        if (!prev || prev.round?.roundId !== msg.roundId) {
                            return prev
                        }
                        const progressById = new Map(
                            msg.players.map((p) => [p.id, p])
                        )
                        return {
                            ...prev,
                            serverNow: msg.serverNow,
                            round: {
                                ...prev.round,
                                remainingSeconds: msg.remainingSeconds,
                            },
                            players: prev.players.map((player) => {
                                const update = progressById.get(player.id)
                                if (!update) return player
                                return {
                                    ...player,
                                    connected: update.connected,
                                    progress: update.progress,
                                }
                            }),
                        }
                    })
                    break
                }

                case "round_finished": {
                    updateClockOffset(msg.room.serverNow)
                    setRoom(msg.room)
                    setLastTickRemaining(0)
                    setReconnectState(null)
                    break
                }

                case "left_room": {
                    setPendingAction(false)
                    intentionallyLeftRef.current = true
                    writeSavedSession(null)
                    setRoom(null)
                    setPlayerId(null)
                    setReconnectState(null)
                    setLastTickRemaining(null)
                    break
                }

                case "kicked": {
                    setPendingAction(false)
                    intentionallyLeftRef.current = true
                    writeSavedSession(null)
                    setRoom(null)
                    setPlayerId(null)
                    setReconnectState(null)
                    setLastTickRemaining(null)
                    setKickedReason(msg.reason)
                    break
                }

                case "error": {
                    setPendingAction(false)
                    if (msg.code === "SESSION_EXPIRED") {
                        writeSavedSession(null)
                        setRoom(null)
                        setPlayerId(null)
                        setReconnectState(null)
                        // Silent cleanup on stale session reload
                        return
                    }
                    setError({ code: msg.code, message: msg.message })
                    break
                }
            }
        }

        ws.onerror = () => {
            pendingConnectRef.current = false
        }

        ws.onclose = () => {
            pendingConnectRef.current = false
            wsRef.current = null
            if (pingIntervalRef.current) {
                clearInterval(pingIntervalRef.current)
                pingIntervalRef.current = null
            }

            if (manualCloseRef.current) {
                setConnectionStatus("disconnected")
                return
            }

            if (reconnectAttemptsRef.current < MAX_RECONNECT_ATTEMPTS) {
                reconnectAttemptsRef.current += 1
                const delay = Math.min(
                    5000,
                    500 * Math.pow(1.6, reconnectAttemptsRef.current - 1)
                )
                setConnectionStatus("reconnecting")
                reconnectTimerRef.current = setTimeout(() => {
                    connectRef.current()
                }, delay)
            } else {
                setConnectionStatus("disconnected")
                setError({
                    code: "NETWORK_ERROR",
                    message:
                        "Connection lost. Please retry connecting to the server.",
                })
            }
        }
    }, [updateClockOffset])

    useEffect(() => {
        connectRef.current = connect
    }, [connect])

    useEffect(() => {
        manualCloseRef.current = false
        connect()
        return () => {
            manualCloseRef.current = true
            clearTimers()
            if (wsRef.current) {
                wsRef.current.close(1000, "Component unmounted")
                wsRef.current = null
            }
        }
    }, [clearTimers, connect])

    const createRoom = useCallback(
        (displayName: string, duration: MultiplayerDuration = 30) => {
            setError(null)
            setKickedReason(null)
            intentionallyLeftRef.current = false
            setPendingAction(true)
            const sent = sendMessage({
                type: "create_room",
                displayName,
                duration,
            })
            if (!sent) {
                setPendingAction(false)
                setError({
                    code: "NETWORK_ERROR",
                    message: "Not connected to server yet. Please wait.",
                })
            }
        },
        [sendMessage]
    )

    const joinRoom = useCallback(
        (roomId: string, password: string, displayName: string) => {
            setError(null)
            setKickedReason(null)
            intentionallyLeftRef.current = false
            setPendingAction(true)
            const sent = sendMessage({
                type: "join_room",
                roomId,
                password,
                displayName,
            })
            if (!sent) {
                setPendingAction(false)
                setError({
                    code: "NETWORK_ERROR",
                    message: "Not connected to server yet. Please wait.",
                })
            }
        },
        [sendMessage]
    )

    const leaveRoom = useCallback(() => {
        intentionallyLeftRef.current = true
        writeSavedSession(null)
        sendMessage({ type: "leave_room" })
        setRoom(null)
        setPlayerId(null)
        setReconnectState(null)
        setLastTickRemaining(null)
        setError(null)
    }, [sendMessage])

    const updateSettings = useCallback(
        (duration: MultiplayerDuration) => {
            setError(null)
            sendMessage({ type: "update_settings", duration })
        },
        [sendMessage]
    )

    const startRound = useCallback(() => {
        setError(null)
        sendMessage({ type: "start_round" })
    }, [sendMessage])

    const kickPlayer = useCallback(
        (targetPlayerId: string) => {
            setError(null)
            sendMessage({ type: "kick_player", targetPlayerId })
        },
        [sendMessage]
    )

    const returnToLobby = useCallback(() => {
        setError(null)
        sendMessage({ type: "return_to_lobby" })
    }, [sendMessage])

    const sendProgress = useCallback(
        (payload: {
            roundId: number
            wordIndex: number
            typedHistory: string[]
            totalKeystrokes: number
            correctKeystrokes: number
            isFinal?: boolean
        }) => {
            sendMessage({
                type: "typing_progress",
                ...payload,
            })
        },
        [sendMessage]
    )

    const retryConnect = useCallback(() => {
        setError(null)
        reconnectAttemptsRef.current = 0
        manualCloseRef.current = false
        connect()
    }, [connect])

    const clearError = useCallback(() => setError(null), [])
    const clearKicked = useCallback(() => setKickedReason(null), [])
    const consumeReconnectState = useCallback(() => setReconnectState(null), [])

    const isOwner = Boolean(room && playerId && room.ownerId === playerId)

    return {
        connectionStatus,
        room,
        playerId,
        isOwner,
        error,
        kickedReason,
        pendingAction,
        reconnectState,
        clockOffsetMs,
        lastTickRemaining,
        createRoom,
        joinRoom,
        leaveRoom,
        updateSettings,
        startRound,
        kickPlayer,
        returnToLobby,
        sendProgress,
        retryConnect,
        clearError,
        clearKicked,
        consumeReconnectState,
    }
}
