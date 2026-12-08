import { useEffect, useRef, useState, type ReactNode } from 'react'
import { asset, stage, type MeterFrame } from './audio'
import type { Band, Tab } from './flow'

const SHAPE = [10, 18, 30, 22, 44, 56, 38, 26, 48, 60, 34, 20, 40, 52, 28, 16, 36, 46, 24, 14, 30, 42, 20, 12, 26, 18, 10, 8]
const BAND = asset('v2/assets/band.png')

const FACE =
  'M146.905 129.495C142.005 136.066 139.555 139.351 136.458 139.643C134.045 139.87 131.1 138.397 129.834 136.33C128.209 133.678 129.675 128.704 132.607 118.756C133.804 114.693 134.927 110.539 135.987 106.329C145.919 66.911 141.409 32.329 79.5059 32.329C17.603 32.329 13.3347 67.8721 23.0244 106.329C23.9578 110.033 24.9462 113.711 25.9982 117.332C28.869 127.214 30.3044 132.154 28.6297 134.816C27.3322 136.878 24.3096 138.324 21.8899 138.04C18.7668 137.674 16.4513 134.359 11.8202 127.728C4.32405 116.995 7.9221e-05 104.358 0 90.83C-3.40389e-06 51.8941 35.8174 20.3302 80 20.33C124.183 20.33 160 51.8939 160 90.83C160 105.107 155.184 118.393 146.905 129.495Z'
const EYE_LEFT =
  'M55 70.3289C55 67.0152 57.6863 64.3289 61 64.3289C64.3137 64.3289 67 67.0152 67 70.3289V93.3289C67 96.6426 64.3137 99.3289 61 99.3289C57.6863 99.3289 55 96.6426 55 93.3289V70.3289Z'
const EYE_RIGHT =
  'M92.9993 70.3289C92.9993 67.0152 95.6856 64.3289 98.9993 64.3289C102.313 64.3289 104.999 67.0152 104.999 70.3289V93.3289C104.999 96.6426 102.313 99.3289 98.9993 99.3289C95.6856 99.3289 92.9993 96.6426 92.9993 93.3289V70.3289Z'

type GazeNode = { el: HTMLElement; eyes: SVGGElement; size: number; nx: number; ny: number }

const gazeNodes = new Set<GazeNode>()
const gaze = { x: 0, y: 0, active: false }
let gazeFrame = 0
let gazeListening = false

function gazeTick() {
  if (gazeNodes.size === 0) {
    gazeFrame = 0
    return
  }
  gazeNodes.forEach((node) => {
    const painted = node.el.style.transform
    node.el.style.transform = 'none'
    const box = node.el.getBoundingClientRect()
    node.el.style.transform = painted
    if (box.width < 1 || box.height < 1) return
    let tx = 0
    let ty = 0
    if (gaze.active) {
      const dx = gaze.x - (box.left + box.width / 2)
      const dy = gaze.y - (box.top + box.height / 2)
      const dist = Math.hypot(dx, dy) || 1
      const reach = Math.min(1, dist / 72)
      tx = (dx / dist) * reach
      ty = (dy / dist) * reach
    }
    node.nx += (tx - node.nx) * 0.18
    node.ny += (ty - node.ny) * 0.18
    const shift = node.size * 0.08
    node.el.style.transform = `translate(${node.nx * shift}px, ${node.ny * shift}px) rotate(${node.nx * 14}deg)`
    node.eyes.setAttribute('transform', `translate(${node.nx * 9} ${node.ny * 6})`)
  })
  gazeFrame = requestAnimationFrame(gazeTick)
}

function bindGaze() {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
  if (!gazeListening) {
    gazeListening = true
    const move = (event: PointerEvent) => {
      gaze.x = event.clientX
      gaze.y = event.clientY
      gaze.active = true
    }
    const rest = (event: PointerEvent) => {
      if (event.pointerType === 'touch' || event.pointerType === 'pen') gaze.active = false
    }
    const leave = () => {
      gaze.active = false
    }
    window.addEventListener('pointermove', move, { passive: true })
    window.addEventListener('pointerup', rest)
    window.addEventListener('pointercancel', rest)
    window.addEventListener('blur', leave)
    document.documentElement.addEventListener('mouseleave', leave)
  }
  if (!gazeFrame) gazeFrame = requestAnimationFrame(gazeTick)
}

function trackGaze(el: HTMLElement, eyes: SVGGElement, size: number) {
  const node: GazeNode = { el, eyes, size, nx: 0, ny: 0 }
  gazeNodes.add(node)
  bindGaze()
  return () => {
    gazeNodes.delete(node)
    el.style.transform = ''
    eyes.removeAttribute('transform')
  }
}

const GLYPHS = {
  x: 'icon-x.svg',
  stop: 'icon-stop.svg',
  play: 'icon-play.svg',
  arrow: 'icon-arrow.svg',
  back: 'icon-return.svg',
} as const

export function maskStyle(url: string): { maskImage: string; WebkitMaskImage: string } {
  const value = `url("${url}")`
  return { maskImage: value, WebkitMaskImage: value }
}

export function StatusBar() {
  return (
    <div className="status">
      <span className="time">9:41</span>
      <span className="status-right">
        <span className="gen">5G</span>
        <span className="battery" aria-hidden="true"><i /></span>
      </span>
    </div>
  )
}

export function HomeBar() {
  return (
    <div className="homebar" aria-hidden="true"><i /></div>
  )
}

export function TabBar({ active, onTab }: { active: Tab; onTab: (tab: Tab) => void }) {
  const tabs: { id: Tab; label: string }[] = [
    { id: 'home', label: 'MOMO' },
    { id: 'log', label: 'LOG' },
    { id: 'team', label: 'TEAM' },
  ]
  return (
    <div>
      <div className="tabs">
        {tabs.map((tab) => (
          <button key={tab.id} type="button" className={tab.id === active ? 'tab on' : 'tab'} onClick={() => onTab(tab.id)}>
            {tab.label}
          </button>
        ))}
      </div>
      <HomeBar />
    </div>
  )
}

export function Word() {
  return <p className="word">momo</p>
}

export function Agent({ size, color }: { size: number; color: string }) {
  const root = useRef<HTMLElement>(null)
  const eyes = useRef<SVGGElement>(null)
  useEffect(() => {
    const el = root.current
    const group = eyes.current
    if (!el || !group) return
    return trackGaze(el, group, size)
  }, [size])
  return (
    <i ref={root} className="agent" style={{ width: size, height: size, color }}>
      <svg viewBox="0 0 160 160" width="100%" height="100%" aria-hidden="true">
        <path d={FACE} fill="currentColor" />
        <g ref={eyes}>
          <path d={EYE_LEFT} fill="currentColor" />
          <path d={EYE_RIGHT} fill="currentColor" />
        </g>
      </svg>
    </i>
  )
}

export function Glyph({ name, inverse = false }: { name: keyof typeof GLYPHS; inverse?: boolean }) {
  return <i className={inverse ? 'glyph on-inverse' : 'glyph'} style={maskStyle(asset(`v2/assets/${GLYPHS[name]}`))} />
}

const LED_A = { top: '81.5%', right: '84.62%', bottom: '14.5%', left: '12.31%' }
const LED_B = { top: '84.5%', right: '13.08%', bottom: '11.5%', left: '83.85%' }
const RING_A = { top: '80%', right: '83.46%', bottom: '13%', left: '11.15%' }
const RING_B = { top: '83%', right: '11.92%', bottom: '10%', left: '82.69%' }
const RING2_A = { top: '78%', right: '81.92%', bottom: '11%', left: '9.62%' }
const RING2_B = { top: '81%', right: '10.38%', bottom: '8%', left: '81.15%' }

export function Device({ w, h, state }: { w: number; h: number; state: 'off' | 'green' | 'pulse' }) {
  const ring = state === 'pulse' ? 0.6 : 0.4
  const outer = 0.25
  return (
    <div className={`device ${state}`} style={{ width: w, height: h }}>
      <img src={BAND} alt="" />
      {state === 'pulse' && (
        <>
          <i className="ring" style={{ ...RING2_A, opacity: outer }} />
          <i className="ring" style={{ ...RING2_B, opacity: outer }} />
        </>
      )}
      {state !== 'off' && (
        <>
          <i className="ring" style={{ ...RING_A, opacity: ring }} />
          <i className="ring" style={{ ...RING_B, opacity: ring }} />
        </>
      )}
      <i className="pod" style={LED_A} />
      <i className="pod" style={LED_B} />
    </div>
  )
}

const BAND_LINE: Record<Band, string> = {
  connected: 'CONNECTED · 82%',
  listening: 'LISTENING · 82%',
  thinking: 'THINKING · 82%',
  speaking: 'SPEAKING · 82%',
}

export function BandChip({ band, level = 0 }: { band: Band; level?: number }) {
  const mode = band === 'speaking' ? 'pulse' : band === 'connected' ? 'off' : 'on'
  const live = band === 'speaking' && level > 0
  const glow = 0.25 + level * 0.7
  return (
    <div className="band">
      <img className="render" src={BAND} alt="" />
      <span className={`chip-led ${mode}${live ? ' live' : ''}`}>
        {band === 'speaking' && (
          <>
            <i className="r2" style={live ? { opacity: glow * 0.4 } : undefined} />
            <i className="r1" style={live ? { opacity: glow } : undefined} />
          </>
        )}
        <i className="dot" />
      </span>
      <span className="band-copy">
        <b>MOMO BAND</b>
        <span>{BAND_LINE[band]}</span>
      </span>
    </div>
  )
}

export function Wave({
  tone,
  bins,
}: {
  tone: 'neutral' | 'lime' | 'producer'
  bins?: number[]
}) {
  return (
    <div className={`wave ${tone}`}>
      {SHAPE.map((height, index) => {
        const gain = bins && bins.length ? Math.max(0.18, bins[index] ?? 0) : 1
        const faded = !bins?.length && index >= SHAPE.length - 6
        return <i key={index} style={{ height: Math.max(2, Math.round(height * gain)), opacity: faded ? 0.35 : 1 }} />
      })}
    </div>
  )
}

export function Badge({ kind }: { kind: 'needs' | 'lead' | 'work' | 'idle' }) {
  const label = kind === 'needs' ? 'NEEDS YOU' : kind === 'lead' ? 'LEAD' : kind === 'work' ? 'WORKING' : 'IDLE'
  return (
    <span className={`badge badge-${kind}`}>
      <span className="pip" />
      {label}
    </span>
  )
}

export function useMeter(): MeterFrame {
  const [frame, setFrame] = useState<MeterFrame>({ level: 0, bins: [], source: 'idle' })
  useEffect(() => stage.subscribe(setFrame), [])
  return frame
}

export function Shell({
  tabs,
  active,
  onTab,
  still,
  children,
}: {
  tabs: boolean
  active?: Tab
  onTab?: (tab: Tab) => void
  still?: boolean
  children: ReactNode
}) {
  return (
    <div className="stage">
      <div className={still ? 'phone still' : 'phone'} data-screen={active ?? 'flow'}>
        <StatusBar />
        {children}
        {tabs && active && onTab ? <TabBar active={active} onTab={onTab} /> : <HomeBar />}
      </div>
    </div>
  )
}
