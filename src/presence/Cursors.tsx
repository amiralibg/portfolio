import { useEffect, useRef, useState } from 'react'
import './cursors.css'

/** [ms since the trail began, x, y] with x/y as integers 0–1000. */
type Sample = [number, number, number]

type ServerMessage =
  | { t: 'hi'; id: string; peers: [string, number?, number?][]; ghosts: Sample[][] }
  | { t: 'join'; id: string }
  | { t: 'm'; id: string; x: number; y: number }
  | { t: 'bye'; id: string }

/** The socket lives beside the contact API, wherever that is deployed. */
function presenceUrl() {
  const url = new URL(import.meta.env.VITE_CONTACT_API || '/api/contact', window.location.href)
  url.protocol = url.protocol === 'https:' ? 'wss:' : 'ws:'
  url.pathname = '/api/presence'
  url.search = ''
  return url.href
}

const SEND_EVERY_MS = 50
const RETRY_MS = [2000, 6000, 15000]
/** How many replays run at once when nobody else is here. */
const GHOSTS_AT_ONCE = 2
/** Pause between a ghost finishing its trail and starting over. */
const GHOST_REST_MS = 2500

/**
 * Other visitors' cursors on the full-size desktop. Positions are normalised
 * to the desktop area, so a pointer over someone's dock lands near the dock on
 * every screen size, whatever the pixels are.
 *
 * Alone, the last few visitors' trails replay as faint "ghost" cursors. They
 * stop the moment a real person shows up, so a solid cursor always means
 * someone is here now.
 *
 * Everything about this is optional: no API, a blocked socket, or a touch
 * device simply means no cursors.
 */
export function Cursors({ onCount }: { onCount?: (n: number) => void }) {
  const layer = useRef<HTMLDivElement | null>(null)
  const els = useRef(new Map<string, HTMLElement>())
  const at = useRef(new Map<string, [number, number]>())
  const [ids, setIds] = useState<string[]>([])
  const [ghosts, setGhosts] = useState<Sample[][]>([])

  const place = (key: string, x: number, y: number) => {
    at.current.set(key, [x, y])
    const el = els.current.get(key)
    if (!el) return
    el.style.left = `${x / 10}%`
    el.style.top = `${y / 10}%`
    el.dataset.placed = 'true'
  }

  // A cursor's element can mount after its first position arrives.
  const attach = (key: string) => (el: HTMLElement | null) => {
    if (!el) {
      els.current.delete(key)
      return
    }
    els.current.set(key, el)
    const p = at.current.get(key)
    if (p) place(key, p[0], p[1])
  }

  useEffect(() => {
    onCount?.(ids.length)
  }, [ids.length, onCount])
  useEffect(() => () => onCount?.(0), [onCount])

  // ----- the socket -----
  useEffect(() => {
    if (!window.matchMedia('(pointer: fine)').matches) return
    const area = layer.current?.parentElement
    if (!area) return

    let ws: WebSocket | null = null
    let tries = 0
    let retry: ReturnType<typeof setTimeout> | undefined
    let closed = false
    let lastSent = 0

    const connect = () => {
      ws = new WebSocket(presenceUrl())
      ws.onopen = () => {
        tries = 0
      }
      ws.onmessage = (e) => {
        let msg: ServerMessage
        try {
          msg = JSON.parse(String(e.data)) as ServerMessage
        } catch {
          return
        }
        if (msg.t === 'hi') {
          for (const [id, x, y] of msg.peers) {
            if (x !== undefined && y !== undefined) at.current.set(id, [x, y])
          }
          setIds(msg.peers.map(([id]) => id))
          setGhosts(msg.ghosts)
        } else if (msg.t === 'join') {
          const { id } = msg
          setIds((list) => (list.includes(id) ? list : [...list, id]))
        } else if (msg.t === 'm') {
          place(msg.id, msg.x, msg.y)
        } else if (msg.t === 'bye') {
          const { id } = msg
          at.current.delete(id)
          setIds((list) => list.filter((x) => x !== id))
        }
      }
      ws.onclose = () => {
        setIds([])
        if (closed || tries >= RETRY_MS.length) return
        retry = setTimeout(connect, RETRY_MS[tries++])
      }
    }
    connect()

    const onMove = (e: PointerEvent) => {
      const now = performance.now()
      if (now - lastSent < SEND_EVERY_MS || ws?.readyState !== WebSocket.OPEN) return
      const r = area.getBoundingClientRect()
      const x = (e.clientX - r.left) / r.width
      const y = (e.clientY - r.top) / r.height
      if (x < 0 || x > 1 || y < 0 || y > 1) return
      lastSent = now
      ws.send(`[${x.toFixed(3)},${y.toFixed(3)}]`)
    }
    window.addEventListener('pointermove', onMove, { passive: true })

    return () => {
      closed = true
      clearTimeout(retry)
      window.removeEventListener('pointermove', onMove)
      ws?.close()
    }
  }, [])

  // ----- ghosts: replay earlier visitors while nobody else is here -----
  const replaying = ids.length === 0 ? ghosts.slice(0, GHOSTS_AT_ONCE) : []
  const replayKey = replaying.length ? ghosts.length : 0
  useEffect(() => {
    const trails = ids.length === 0 ? ghosts.slice(0, GHOSTS_AT_ONCE) : []
    if (!trails.length) return
    let raf = 0
    // Stagger the starts so two ghosts don't move in lockstep.
    const started = trails.map((_, i) => performance.now() + i * 1800)
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick)
      trails.forEach((trail, i) => {
        const length = trail[trail.length - 1][0]
        let t = now - started[i]
        if (t < 0) return
        if (t > length + GHOST_REST_MS) {
          started[i] = now
          t = 0
        }
        // Find the pair of samples around t and ease between them.
        let k = 1
        while (k < trail.length - 1 && trail[k][0] < t) k++
        const a = trail[k - 1]
        const b = trail[k]
        const f = Math.min(1, Math.max(0, (t - a[0]) / Math.max(1, b[0] - a[0])))
        place(`ghost-${i}`, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f)
      })
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
    // `replayKey` restarts the loop when the set of trails changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [replayKey])

  return (
    <div className="cursors" ref={layer} aria-hidden>
      {ids.map((id) => (
        <span className="cursor" key={id} ref={attach(id)}>
          <Arrow />
        </span>
      ))}
      {replaying.map((_, i) => (
        <span className="cursor ghost" key={`ghost-${i}`} ref={attach(`ghost-${i}`)}>
          <Arrow />
        </span>
      ))}
    </div>
  )
}

/** The macOS arrow: black with a white edge, tip at the element's origin. */
function Arrow() {
  return (
    <svg width="18" height="24" viewBox="0 0 18 24" fill="none">
      <path
        d="M1.5 1.5v18.2l4.6-4.3 3.2 7.1 2.9-1.3-3.1-7h6.4L1.5 1.5Z"
        fill="#0b0b0f"
        stroke="#fff"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
    </svg>
  )
}
