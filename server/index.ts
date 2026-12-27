import http from "node:http"
import next from "next"
import { WS_PATH } from "../shared/multiplayer.ts"
import { EventRouter } from "./eventRouter.ts"
import { attachWebSocketServer } from "./wsServer.ts"

const dev =
    process.env.NODE_ENV !== "production" && !process.argv.includes("--prod")
const hostname = process.env.HOSTNAME || "localhost"
const port = Number(process.env.PORT || 3000)

const app = next({ dev, hostname, port })
const handle = app.getRequestHandler()

await app.prepare()

const router = new EventRouter()

const server = http.createServer((req, res) => {
    handle(req, res)
})

const wsServer = attachWebSocketServer(server, {
    path: WS_PATH,
    onConnection: () => {
        // Player joins or reconnects via explicit WS messages
    },
    onMessage: (conn, message) => {
        router.handleMessage(conn, message)
    },
    onClose: (conn) => {
        router.handleClose(conn)
    },
})

const shutdown = () => {
    wsServer.close()
    router.dispose()
    server.close(() => {
        process.exit(0)
    })
    setTimeout(() => process.exit(1), 5000).unref?.()
}

process.on("SIGINT", shutdown)
process.on("SIGTERM", shutdown)

server.listen(port, hostname, () => {
    console.log(
        `> Typewriter ready on http://${hostname}:${port} (ws://${hostname}:${port}${WS_PATH})`
    )
})
