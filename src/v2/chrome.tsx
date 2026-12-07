import { useEffect, useState, type ReactNode } from 'react'
import { asset, stage, type MeterFrame } from './audio'
import type { Band, Tab } from './flow'

const SHAPE = [10, 18, 30, 22, 44, 56, 38, 26, 48, 60, 34, 20, 40, 52, 28, 16, 36, 46, 24, 14, 30, 42, 20, 12, 26, 18, 10, 8]
const MASK = asset('v2/assets/momo.svg')
const BAND = asset('v2/assets/band.png')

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
  return <i className="agent" style={{ width: size, height: size, background: color, ...maskStyle(MASK) }} />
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
