import type { IncomingMessage, Server } from 'node:http'
import { randomBytes } from 'node:crypto'
import { WebSocket, WebSocketServer } from 'ws'
import { config } from '../config'
import { db } from '../db'

/**
 * Shared cursors for the portfolio's desktop: everyone looking at the site sees
 * everyone else's pointer. A visitor who arrives alone gets "ghosts" instead —
 * replays of the last few visitors' cursor trails — so the desktop never feels
 * empty.
 *
 * Deliberately tiny and anonymous. A client can send exactly one thing, a
 * normalised [x, y] pair; there is no text, no name and no identity, so there
 * is nothing to moderate. Trails are stored as coordinates and timings only —
 * no IP, no user agent. The IP is used in memory for the per-address cap and
 * is gone when the socket closes.
 */

const PATH = '/api/presence'
const MAX_CLIENTS = 120
const MAX_PER_IP = 4
/** A browser sends ~20 moves a second. Past this it isn't a browser. */
const MAX_MSGS_PER_SEC = 60
/** Trails are sampled at 10 Hz and capped, so one visit is a few kB at most. */
const SAMPLE_MS = 100
const MAX_TRAIL = 450
/** A pointer left idle doesn't make the replay sit still for minutes. */
const MAX_GAP_MS = 1200
/** Anything shorter than ~3s of movement isn't worth replaying. */
const MIN_TRAIL = 30
const GHOSTS_KEPT = 12
const GHOSTS_SENT = 4

/** [ms since the trail began, x, y] with x/y as integers 0–1000. */
type Sample = [number, number, number]

interface Peer {
  id: string
  ip: string
  /** Last known position, 0–1000, or null until the first move. */
  at: [number, number] | null
  trail: Sample[]
  /** Replay clock: wall time with long idle gaps squeezed out. */
  clock: number
  lastSample: number
  windowStart: number
  windowCount: number
  alive: boolean
}

db.exec(`
  CREATE TABLE IF NOT EXISTS ghosts (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    trail      TEXT    NOT NULL,
    created_at TEXT    NOT NULL DEFAULT (datetime('now'))
  );
`)

const insertGhost = db.prepare('INSERT INTO ghosts (trail) VALUES (?)')
const pruneGhosts = db.prepare(
  'DELETE FROM ghosts WHERE id NOT IN (SELECT id FROM ghosts ORDER BY id DESC LIMIT ?)',
)
const recentGhosts = db.prepare('SELECT trail FROM ghosts ORDER BY id DESC LIMIT ?')

function loadGhosts(): Sample[][] {
  const rows = recentGhosts.all(GHOSTS_SENT) as { trail: string }[]
  return rows.map((r) => JSON.parse(r.trail) as Sample[])
}

const clientIp = (req: IncomingMessage) => {
  // Same trust as the HTTP side (`trust proxy 1`): the last hop is the proxy's
  // word for who connected.
  const forwarded = req.headers['x-forwarded-for']
  const chain = (Array.isArray(forwarded) ? forwarded.join(',') : (forwarded ?? '')).split(',')
  return chain[chain.length - 1].trim() || req.socket.remoteAddress || 'unknown'
}

export function attachPresence(server: Server) {
  const wss = new WebSocketServer({ noServer: true, maxPayload: 64 })
  const peers = new Map<WebSocket, Peer>()
  let ghosts = loadGhosts()

  const broadcast = (from: WebSocket | null, message: unknown) => {
    const data = JSON.stringify(message)
    for (const ws of peers.keys()) {
      if (ws !== from && ws.readyState === WebSocket.OPEN) ws.send(data)
    }
  }

  server.on('upgrade', (req, socket, head) => {
    const { pathname } = new URL(req.url ?? '/', 'http://localhost')
    if (pathname !== PATH) {
      socket.destroy()
      return
    }
    const origin = req.headers.origin
    const ip = clientIp(req)
    const fromIp = [...peers.values()].filter((p) => p.ip === ip).length
    if (
      (origin && !config.corsOrigins.includes(origin.replace(/\/$/, ''))) ||
      peers.size >= MAX_CLIENTS ||
      fromIp >= MAX_PER_IP
    ) {
      socket.write('HTTP/1.1 403 Forbidden\r\n\r\n')
      socket.destroy()
      return
    }
    wss.handleUpgrade(req, socket, head, (ws) => {
      const now = Date.now()
      const peer: Peer = {
        id: randomBytes(4).toString('hex'),
        ip,
        at: null,
        trail: [],
        clock: 0,
        lastSample: now,
        windowStart: now,
        windowCount: 0,
        alive: true,
      }
      const others = [...peers.values()].map((p) => [p.id, ...(p.at ?? [])])
      peers.set(ws, peer)
      ws.send(JSON.stringify({ t: 'hi', id: peer.id, peers: others, ghosts }))
      broadcast(ws, { t: 'join', id: peer.id })

      ws.on('pong', () => {
        peer.alive = true
      })

      ws.on('message', (raw) => {
        const now = Date.now()
        if (now - peer.windowStart > 1000) {
          peer.windowStart = now
          peer.windowCount = 0
        }
        if (++peer.windowCount > MAX_MSGS_PER_SEC) {
          ws.close(1008, 'slow down')
          return
        }
        let parsed: unknown
        try {
          parsed = JSON.parse(String(raw))
        } catch {
          return
        }
        if (!Array.isArray(parsed) || parsed.length !== 2) return
        const [x, y] = parsed as unknown[]
        if (typeof x !== 'number' || typeof y !== 'number') return
        if (!(x >= 0 && x <= 1 && y >= 0 && y <= 1)) return

        const at: [number, number] = [Math.round(x * 1000), Math.round(y * 1000)]
        peer.at = at
        broadcast(ws, { t: 'm', id: peer.id, x: at[0], y: at[1] })

        const gap = now - peer.lastSample
        if (gap >= SAMPLE_MS && peer.trail.length < MAX_TRAIL) {
          peer.clock += peer.trail.length ? Math.min(gap, MAX_GAP_MS) : 0
          peer.lastSample = now
          peer.trail.push([peer.clock, at[0], at[1]])
        }
      })

      ws.on('close', () => {
        peers.delete(ws)
        broadcast(null, { t: 'bye', id: peer.id })
        if (peer.trail.length < MIN_TRAIL) return
        try {
          insertGhost.run(JSON.stringify(peer.trail))
          pruneGhosts.run(GHOSTS_KEPT)
          ghosts = loadGhosts()
        } catch (err) {
          console.error('[presence] could not store trail', err)
        }
      })

      ws.on('error', () => ws.terminate())
    })
  })

  // Drop sockets whose tab died without a close frame; otherwise their cursors
  // would sit frozen on everyone's screen until the process restarted.
  const heartbeat = setInterval(() => {
    for (const [ws, peer] of peers) {
      if (!peer.alive) {
        ws.terminate()
        continue
      }
      peer.alive = false
      ws.ping()
    }
  }, 30_000)
  heartbeat.unref()

  console.log(`[server] presence socket on ${PATH}`)
}
