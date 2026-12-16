/**
 * Text-cloud presence from the Kevin handoff (html/n1s.js, n1l.js, v8.js, common.js).
 * Speaking replaces the synthetic envelope with the reply's loudness when `voice` is set.
 */

export type CloudState = 'idle' | 'listening' | 'thinking' | 'speaking' | 'error'
export type Skin = 'dark' | 'light'
export type Caret = 'block' | 'dots' | 'hollow' | 'none'

export interface CloudSpec {
  cx: number
  cy: number
  R?: number
  fs?: number
  lh?: number
  st: CloudState
  seed?: number
  caret?: Caret
  arc?: [number, number]
  hole?: number
  gain?: number
  matrix?: boolean
  mscale?: number
  mgain?: number
  dash?: boolean
  wave?: boolean
}

interface DrawOptions extends CloudSpec {
  t: number
  /** 0..1 loudness of MoMo's voice. Used while speaking. */
  voice?: number
  /** Per-column loudness for the speaking waveform. */
  bins?: number[]
}

const W = 393
const H = 852
const S = 2
const TAU = Math.PI * 2

const STATE: Record<CloudState, { sc: number; br: number; cen: number; drift: number; rip: number; env: number; tear?: number }> = {
  idle: { sc: 1, br: 1, cen: 0.45, drift: 1, rip: 0, env: 0 },
  listening: { sc: 0.9, br: 1.28, cen: 0.9, drift: 2.1, rip: 0.13, env: 0 },
  thinking: { sc: 0.93, br: 0.5, cen: 0.15, drift: 0.5, rip: 0, env: 0 },
  speaking: { sc: 1.03, br: 1.2, cen: 0.6, drift: 1.5, rip: 0.2, env: 1 },
  error: { sc: 1, br: 0.85, cen: 0.25, drift: 1, rip: 0, env: 0, tear: 1 },
}

function rng(seed: number): () => number {
  let s = seed >>> 0
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0
    return s / 4294967296
  }
}

function hash(a: number, b: number, c: number): number {
  let h = (Math.imul(a + 1, 374761393) + Math.imul(b + 7, 668265263) + Math.imul(c + 13, 2147483629)) >>> 0
  h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0
  h = (h ^ (h >>> 16)) >>> 0
  return h / 4294967296
}

function smooth(a: number, b: number, x: number): number {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

/** Synthetic envelope from v8.js, used until a real level is available. */
export function voiceEnvelope(t: number): number {
  const e = 0.55 + 0.45 * Math.sin(t * 2.3 + Math.sin(t * 0.7) * 2)
  return e * (0.6 + 0.4 * Math.sin(t * 5.1 + 1.3) * Math.sin(t * 1.7))
}

const CORPUS = (
  'remind marco about the deck on thursday /recap call with marco 3 actions send it to giulia ' +
  'book the studio friday 10am what is pending /listen hey momo summarise the call with ana move standup to 11 ' +
  'call back luca after lunch draft reply to kevin about the v2 flow /note pick up the band charger skip ' +
  'read me the last message add milk and coffee to the list set focus mode until 6pm /memory done ask ' +
  'the invoice for altar is due monday translate this into italian how long to the airport /speak quiet mode ' +
  'remind me when i get home play the 92 bpm loop share the recap with the team mark done what did marco say '
).split(' ')

const EXTRA = (
  'studio altar italian deck invoice /memory /recap /note /speak /listen /remind about the lunch charger kevin v2 flow shared loop 92 bpm airport quiet mode translate summarise team call back marco monday thursday pending list coffee milk'
).split(' ')

const WORDS = CORPUS.concat(EXTRA)

interface Cell {
  ch: string
  a: number
  br: number
  ph: number
  sp: number
}
interface Line {
  cells: Cell[]
  dir: number
  spd: number
  off0: number
}
interface Lattice {
  lines: Line[]
  cw: number
  P: number
  rows: number
  fs: number
  lh: number
}

const lattices = new Map<string, Lattice>()

function build(R: number, fs: number, lh: number, seed: number): Lattice {
  const key = [R, fs, lh, seed].join()
  const hit = lattices.get(key)
  if (hit) return hit
  const cw = fs * 0.6
  const P = Math.ceil((2 * R + 60) / cw)
  const rows = Math.ceil((2 * (R + 12)) / lh)
  const random = rng(seed)
  const lines: Line[] = []
  for (let y = 0; y < rows; y++) {
    let s = ''
    while (s.length < P + 8) {
      let w = WORDS[Math.floor(random() * WORDS.length)]
      if (random() < 0.08) w = w.slice(0, 1 + Math.floor(random() * w.length))
      s += w
    }
    s = s.slice(0, P)
    const cells: Cell[] = []
    for (let i = 0; i < P; i++) {
      cells.push({
        ch: s[i],
        a: 0.5 + 0.5 * hash(i, y, 1),
        br: hash(i, y, 2) < 0.22 ? 1.55 : 1,
        ph: hash(i, y, 3),
        sp: 0.35 + 0.7 * hash(i, y, 4),
      })
    }
    lines.push({
      cells,
      dir: hash(y, 0, 9) < 0.5 ? -1 : 1,
      spd: 0.7 + 0.6 * hash(y, 1, 9),
      off0: hash(y, 2, 9) * P * cw,
    })
  }
  const lattice = { lines, cw, P, rows, fs, lh }
  lattices.set(key, lattice)
  return lattice
}

let offscreen: HTMLCanvasElement | null = null
let glow: HTMLCanvasElement | null = null

function buffers(): { off: HTMLCanvasElement; glow: HTMLCanvasElement } {
  if (!offscreen || !glow) {
    offscreen = document.createElement('canvas')
    glow = document.createElement('canvas')
    offscreen.width = glow.width = W * S
    offscreen.height = glow.height = H * S
  }
  return { off: offscreen, glow }
}

function drawWave(
  g: CanvasRenderingContext2D,
  skin: Skin,
  cx: number,
  cy: number,
  cols: number,
  pitch: number,
  hmax: number,
  t: number,
  voice: number | undefined,
  bins: number[] | undefined,
): void {
  const loud = voice == null ? voiceEnvelope(t) : voice
  for (let i = 0; i < cols; i++) {
    const u = (i - (cols - 1) / 2) / ((cols - 1) / 2)
    const env = Math.exp(-u * u * 2.2)
    const synth = 0.3 + 0.7 * Math.abs(Math.sin(i * 1.7 + t * 3) * Math.sin(i * 0.53 + 1.1))
    const amp = bins && bins.length === cols ? Math.max(0.08, bins[i]) : synth * (0.4 + 0.75 * loud)
    const n = Math.round(env * amp * hmax)
    for (let j = -n; j <= n; j++) {
      const a = (0.35 + 0.6 * env) * (1 - (0.5 * Math.abs(j)) / (n + 1))
      const hot = Math.abs(j) <= n * 0.5
      if (skin === 'dark') g.fillStyle = `rgba(${hot ? '236,240,250' : '150,180,240'},${a})`
      else g.fillStyle = `rgba(${hot ? '25,24,25' : '72,71,72'},${a})`
      g.beginPath()
      g.arc(cx + (i - (cols - 1) / 2) * pitch, cy + j * pitch * 0.9, 1.15, 0, 7)
      g.fill()
    }
  }
}

export function drawCloud(g: CanvasRenderingContext2D, skin: Skin, o: DrawOptions): void {
  const cx = o.cx
  const cy = o.cy
  const preset = STATE[o.st]
  const t = o.t
  const R0 = o.R || 180
  const k = R0 / 180
  const fs = o.fs || 5.3
  const lh = o.lh || 8.2
  const lattice = build(R0, fs, lh, o.seed || 23)
  const light = skin === 'light'

  if (o.matrix !== false) {
    const pitch = 14.4 * k * (o.mscale || 1)
    const n25 = 25
    const h = 12
    for (let j = 0; j < n25; j++) {
      for (let i = 0; i < n25; i++) {
        const dx = i - h
        const dy = j - h
        const rr = Math.hypot(dx, dy)
        if (rr > 12.4) continue
        const r = rr / 12.4
        let a = (0.07 + 0.3 * smooth(0.35, 0.92, r) - 0.25 * smooth(0.95, 1.01, r)) * (o.mgain || 1)
        let rad = (0.9 + 0.4 * smooth(0.4, 0.95, r)) * Math.max(0.55, Math.sqrt(k))
        let arcHot = false
        if (o.arc && rr > 10.9) {
          const ang = (Math.atan2(dy, dx) + TAU * 1.25) % TAU
          const [a0, a1] = o.arc
          if (ang >= a0 && ang <= a1) {
            const u = (ang - a0) / (a1 - a0)
            a = 0.3 + 0.65 * u
            rad *= 1.35 + 0.35 * u
            arcHot = true
          }
        }
        if (o.dash && rr > 10.9) {
          const ang = Math.atan2(dy, dx)
          a = Math.floor(((ang + Math.PI) / TAU) * 28) % 2 ? 0.05 : 0.55
          rad *= 1.15
        }
        if (light) {
          const mat = arcHot ? a : Math.min(1, a * 1.8)
          g.fillStyle = `rgba(${arcHot ? '25,24,25' : '150,158,166'},${mat})`
        } else {
          g.fillStyle = `rgba(${arcHot ? '236,240,250' : '150,164,214'},${a})`
        }
        g.beginPath()
        g.arc(cx + dx * pitch, cy + dy * pitch, rad, 0, 7)
        g.fill()
      }
    }
  }

  const voiced = preset.env * (o.voice == null ? voiceEnvelope(t) : o.voice)
  const breath = Math.sin(t * 0.85)
  const scl = preset.sc * (1 + 0.022 * breath + 0.03 * voiced)
  const R = R0 * scl
  const bright = preset.br * (1 + 0.07 * breath + 0.12 * voiced) * (o.gain || 1)
  const { off, glow: glowCanvas } = buffers()
  const og = off.getContext('2d')
  if (!og) return
  og.setTransform(1, 0, 0, 1, 0, 0)
  og.clearRect(0, 0, off.width, off.height)
  og.setTransform(S, 0, 0, S, 0, 0)
  og.font = `400 ${fs}px JBM`
  og.textBaseline = 'middle'
  const phase = t * preset.drift
  const width = lattice.P * lattice.cw
  const hole0 = o.hole == null ? 1 : o.hole
  for (let y = 0; y < lattice.rows; y++) {
    const line = lattice.lines[y]
    const py0 = cy + (y - lattice.rows / 2 + 0.5) * lh
    let sh = line.off0 + line.dir * line.spd * phase * 4.2 * k
    let tearRow = false
    if (preset.tear) {
      const ry = (py0 - cy) / R0
      if (ry > -0.12 && ry < 0.2) {
        tearRow = true
        sh += (hash(y, 5, 5) - 0.5) * 60 * k
      }
    }
    for (let i = 0; i < lattice.P; i++) {
      const cell = line.cells[i]
      if (cell.ch === ' ') continue
      const x = (((i * lattice.cw + sh) % width) + width) % width + cx - width / 2
      const dx = (x - cx) * scl
      const dy = (py0 - cy) * scl
      const r = Math.hypot(dx, dy)
      if (r > R * 1.02) continue
      const fade = 1 - smooth(0.48 * R, 1.02 * R, r)
      const centre = 1 + preset.cen * Math.exp(-(r * r) / (2 * (70 * k) ** 2))
      const e = Math.hypot(dx / (24 * k), dy / (9 * k))
      const hole = 1 - hole0 * (1 - (0.12 + 0.88 * smooth(0.55, 1.5, e)))
      let a = 1.12 * cell.a * cell.br * fade * hole * centre * bright * (1 + 0.2 * Math.sin(t * cell.sp + cell.ph * 40))
      if (preset.rip > 0) a *= 1 + preset.rip * Math.sin(TAU * (r / (72 * k) - t * 0.55)) * smooth(30 * k, 80 * k, r)
      if (preset.tear) {
        if (tearRow && hash(i, y, 7) < 0.45) continue
        if (hash(i, y, 8) < 0.12) continue
      }
      if (a < 0.012) continue
      a = Math.min(0.95, a)
      if (light) og.fillStyle = `rgba(${cell.br > 1 ? '0,0,0' : '25,24,25'},${Math.min(0.95, a * 1.4)})`
      else og.fillStyle = `rgba(${cell.br > 1 ? '150,196,248' : '92,156,232'},${a})`
      og.fillText(cell.ch, cx + dx, cy + dy)
    }
  }
  g.drawImage(off, 0, 0, W, H)
  if (!light) {
    const gg = glowCanvas.getContext('2d')
    if (gg) {
      gg.setTransform(1, 0, 0, 1, 0, 0)
      gg.clearRect(0, 0, glowCanvas.width, glowCanvas.height)
      gg.filter = `blur(${1.6 * S}px)`
      gg.drawImage(off, 0, 0)
      gg.filter = 'none'
      g.save()
      g.globalCompositeOperation = 'lighter'
      g.globalAlpha = 0.45
      g.drawImage(glowCanvas, 0, 0, W, H)
      g.restore()
    }
  }

  const cs = Math.max(0.45, Math.min(1, k * 1.4))
  const cw = 5.6 * cs
  const ch = 8 * cs
  const caret = o.caret || 'block'
  g.save()
  if (light) {
    g.fillStyle = '#191819'
    g.strokeStyle = '#191819'
  } else {
    g.shadowColor = 'rgba(190,205,255,.9)'
    g.shadowBlur = 9 * cs
    g.fillStyle = 'rgba(246,246,246,.95)'
    g.strokeStyle = 'rgba(246,246,246,.95)'
  }
  if (caret === 'block') g.fillRect(cx - cw / 2, cy - ch / 2, cw, ch)
  if (caret === 'dots') {
    for (let i = -1; i <= 1; i++) {
      g.globalAlpha = i === 1 ? 1 : i === 0 ? 0.6 : 0.3
      g.fillRect(cx + i * 9 * cs - 2 * cs, cy - 2 * cs, 4 * cs, 4 * cs)
    }
  }
  if (caret === 'hollow') {
    g.lineWidth = 1.1
    g.strokeRect(cx - cw / 2 + 0.5, cy - ch / 2 + 0.5, cw - 1, ch - 1)
  }
  g.restore()

  if (o.wave) drawWave(g, skin, cx, 511, 41, 7, 3.4, t, o.voice, o.bins)
}

export const PHONE = { w: W, h: H, scale: S }
