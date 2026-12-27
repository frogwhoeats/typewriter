import crypto from "node:crypto"
import type { IncomingMessage, Server as HttpServer } from "node:http"
import type { Duplex } from "node:stream"

const WS_GUID = "258EAFA5-E914-47DA-95CA-C5AB0DC85B11"
const MAX_PAYLOAD_BYTES = 64 * 1024
const HEARTBEAT_INTERVAL_MS = 25_000

const OPCODE_CONT = 0x0
const OPCODE_TEXT = 0x1
const OPCODE_BINARY = 0x2
const OPCODE_CLOSE = 0x8
const OPCODE_PING = 0x9
const OPCODE_PONG = 0xa

export interface WsConnection {
    id: string
    isOpen: boolean
    isAlive: boolean
    send: (data: string) => void
    sendJson: (payload: unknown) => void
    ping: () => void
    close: (code?: number, reason?: string) => void
}

export interface WsServerOptions {
    path: string
    allowedOrigins?: (origin: string, req: IncomingMessage) => boolean
    onConnection: (conn: WsConnection, req: IncomingMessage) => void
    onMessage: (conn: WsConnection, message: string) => void
    onClose: (conn: WsConnection, code: number, reason: string) => void
}

function encodeFrame(opcode: number, payload: Buffer): Buffer {
    const length = payload.length
    let header: Buffer

    if (length < 126) {
        header = Buffer.alloc(2)
        header[0] = 0x80 | opcode
        header[1] = length
    } else if (length <= 0xffff) {
        header = Buffer.alloc(4)
        header[0] = 0x80 | opcode
        header[1] = 126
        header.writeUInt16BE(length, 2)
    } else {
        header = Buffer.alloc(10)
        header[0] = 0x80 | opcode
        header[1] = 127
        header.writeBigUInt64BE(BigInt(length), 2)
    }

    return Buffer.concat([header, payload])
}

function encodeCloseFrame(code = 1000, reason = ""): Buffer {
    const reasonBuf = Buffer.from(reason, "utf8")
    const payload = Buffer.alloc(2 + reasonBuf.length)
    payload.writeUInt16BE(code, 0)
    reasonBuf.copy(payload, 2)
    return encodeFrame(OPCODE_CLOSE, payload)
}

function defaultOriginAllowed(origin: string, req: IncomingMessage): boolean {
    if (!origin) return true
    try {
        const originUrl = new URL(origin)
        const host = req.headers.host
        if (!host) return false
        return originUrl.host === host
    } catch {
        return false
    }
}

export function attachWebSocketServer(
    server: HttpServer,
    options: WsServerOptions
): { close: () => void; connectionCount: () => number } {
    const connections = new Set<WsConnection>()
    const originCheck = options.allowedOrigins ?? defaultOriginAllowed

    const heartbeat = setInterval(() => {
        for (const conn of connections) {
            if (!conn.isAlive) {
                conn.close(1001, "Heartbeat timeout")
                continue
            }
            conn.isAlive = false
            conn.ping()
        }
    }, HEARTBEAT_INTERVAL_MS)
    heartbeat.unref?.()

    const handleUpgrade = (
        req: IncomingMessage,
        socket: Duplex,
        head: Buffer
    ) => {
        const urlStr = req.url || ""
        let pathname = ""
        try {
            pathname = new URL(
                urlStr,
                `http://${req.headers.host || "localhost"}`
            ).pathname
        } catch {
            socket.destroy()
            return
        }

        if (pathname !== options.path) {
            // Let Next.js / other handlers handle non-matching upgrade paths (e.g. HMR)
            return
        }

        const upgrade = (req.headers.upgrade || "").toLowerCase()
        const key = req.headers["sec-websocket-key"]
        const version = req.headers["sec-websocket-version"]
        const origin = req.headers.origin || ""

        if (
            upgrade !== "websocket" ||
            typeof key !== "string" ||
            version !== "13" ||
            !originCheck(origin, req)
        ) {
            socket.write("HTTP/1.1 400 Bad Request\r\n\r\n")
            socket.destroy()
            return
        }

        const acceptKey = crypto
            .createHash("sha1")
            .update(key + WS_GUID)
            .digest("base64")

        socket.write(
            [
                "HTTP/1.1 101 Switching Protocols",
                "Upgrade: websocket",
                "Connection: Upgrade",
                `Sec-WebSocket-Accept: ${acceptKey}`,
                "",
                "",
            ].join("\r\n")
        )

        if ("setNoDelay" in socket && typeof socket.setNoDelay === "function") {
            socket.setNoDelay(true)
        }

        let closed = false
        let closeCode = 1005
        let closeReason = ""
        let buffer: Buffer =
            head.length > 0 ? Buffer.from(head) : Buffer.alloc(0)
        let fragmentedOpcode: number | null = null
        let fragmentedChunks: Buffer[] = []
        let fragmentedBytes = 0

        const conn: WsConnection = {
            id: crypto.randomUUID(),
            get isOpen() {
                return !closed && !socket.destroyed
            },
            isAlive: true,
            send(data: string) {
                if (closed || socket.destroyed) return
                try {
                    socket.write(
                        encodeFrame(OPCODE_TEXT, Buffer.from(data, "utf8"))
                    )
                } catch {
                    cleanup(1006, "Write failed")
                }
            },
            sendJson(payload: unknown) {
                this.send(JSON.stringify(payload))
            },
            ping() {
                if (closed || socket.destroyed) return
                try {
                    socket.write(encodeFrame(OPCODE_PING, Buffer.alloc(0)))
                } catch {
                    cleanup(1006, "Ping failed")
                }
            },
            close(code = 1000, reason = "") {
                if (closed) return
                closeCode = code
                closeReason = reason
                try {
                    if (!socket.destroyed) {
                        socket.write(encodeCloseFrame(code, reason))
                    }
                } catch {
                    // ignore
                }
                cleanup(code, reason)
                socket.end()
                setTimeout(() => {
                    if (!socket.destroyed) socket.destroy()
                }, 150).unref?.()
            },
        }

        const cleanup = (code = closeCode, reason = closeReason) => {
            if (closed) return
            closed = true
            connections.delete(conn)
            options.onClose(conn, code, reason)
        }

        const processBuffer = () => {
            while (!closed && buffer.length >= 2) {
                const firstByte = buffer[0]
                const secondByte = buffer[1]
                const fin = (firstByte & 0x80) !== 0
                const rsv = firstByte & 0x70
                const opcode = firstByte & 0x0f
                const masked = (secondByte & 0x80) !== 0

                if (rsv !== 0) {
                    conn.close(1002, "Reserved bits not supported")
                    return
                }

                // RFC 6455: client frames MUST be masked
                if (!masked) {
                    conn.close(1002, "Unmasked client frame")
                    return
                }

                let payloadLen = secondByte & 0x7f
                let offset = 2

                if (payloadLen === 126) {
                    if (buffer.length < 4) return
                    payloadLen = buffer.readUInt16BE(2)
                    offset = 4
                } else if (payloadLen === 127) {
                    if (buffer.length < 10) return
                    const bigLen = buffer.readBigUInt64BE(2)
                    if (bigLen > BigInt(MAX_PAYLOAD_BYTES)) {
                        conn.close(1009, "Message too large")
                        return
                    }
                    payloadLen = Number(bigLen)
                    offset = 10
                }

                if (payloadLen > MAX_PAYLOAD_BYTES) {
                    conn.close(1009, "Message too large")
                    return
                }

                // Control frames must not be fragmented and <= 125 bytes
                if (opcode >= 0x8 && (!fin || payloadLen > 125)) {
                    conn.close(1002, "Invalid control frame")
                    return
                }

                const totalLen = offset + 4 + payloadLen
                if (buffer.length < totalLen) return

                const mask = buffer.subarray(offset, offset + 4)
                const rawPayload = buffer.subarray(offset + 4, totalLen)
                const payload = Buffer.allocUnsafe(payloadLen)
                for (let i = 0; i < payloadLen; i++) {
                    payload[i] = rawPayload[i] ^ mask[i & 3]
                }

                buffer = buffer.subarray(totalLen)
                conn.isAlive = true

                if (opcode === OPCODE_CLOSE) {
                    let cCode = 1005
                    let cReason = ""
                    if (payload.length >= 2) {
                        cCode = payload.readUInt16BE(0)
                        cReason = payload.subarray(2).toString("utf8")
                    }
                    conn.close(cCode, cReason)
                    return
                }

                if (opcode === OPCODE_PING) {
                    if (!socket.destroyed) {
                        socket.write(encodeFrame(OPCODE_PONG, payload))
                    }
                    continue
                }

                if (opcode === OPCODE_PONG) {
                    continue
                }

                if (opcode === OPCODE_BINARY) {
                    conn.close(1003, "Binary messages not supported")
                    return
                }

                if (opcode === OPCODE_TEXT || opcode === OPCODE_CONT) {
                    if (opcode === OPCODE_TEXT) {
                        if (fragmentedOpcode !== null) {
                            conn.close(1002, "Unexpected new message")
                            return
                        }
                        if (fin) {
                            options.onMessage(conn, payload.toString("utf8"))
                            continue
                        }
                        fragmentedOpcode = opcode
                        fragmentedChunks = [payload]
                        fragmentedBytes = payload.length
                    } else {
                        if (fragmentedOpcode === null) {
                            conn.close(1002, "Unexpected continuation frame")
                            return
                        }
                        fragmentedBytes += payload.length
                        if (fragmentedBytes > MAX_PAYLOAD_BYTES) {
                            conn.close(1009, "Message too large")
                            return
                        }
                        fragmentedChunks.push(payload)
                        if (fin) {
                            const full = Buffer.concat(fragmentedChunks)
                            fragmentedOpcode = null
                            fragmentedChunks = []
                            fragmentedBytes = 0
                            options.onMessage(conn, full.toString("utf8"))
                        }
                    }
                    continue
                }

                conn.close(1002, "Unsupported opcode")
                return
            }
        }

        connections.add(conn)
        options.onConnection(conn, req)

        socket.on("data", (chunk: Buffer) => {
            if (closed) return
            buffer =
                buffer.length === 0 ? chunk : Buffer.concat([buffer, chunk])
            if (buffer.length > MAX_PAYLOAD_BYTES * 2) {
                conn.close(1009, "Buffer overflow")
                return
            }
            processBuffer()
        })

        socket.on("close", () => cleanup(closeCode, closeReason))
        socket.on("error", () => cleanup(1006, "Socket error"))

        if (buffer.length > 0) {
            processBuffer()
        }
    }

    server.on("upgrade", handleUpgrade)

    return {
        close() {
            clearInterval(heartbeat)
            server.off("upgrade", handleUpgrade)
            for (const conn of connections) {
                conn.close(1001, "Server shutting down")
            }
        },
        connectionCount() {
            return connections.size
        },
    }
}
