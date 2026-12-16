import type { ReactNode } from 'react'
import type { Screen, Tab } from './flow'
import { hasTabs } from './flow'

export function statusFor(screen: Screen): string {
  switch (screen) {
    case 'pair':
      return 'step 1 / 3'
    case 'permissions':
      return 'step 2 / 3'
    case 'always':
      return 'step 3 / 3'
    case 'listening':
    case 'ask':
      return 'listening'
    case 'thinking':
      return 'thinking'
    case 'speaking':
      return 'speaking'
    default:
      return 'idle'
  }
}

export function Corners({ box }: { box: [number, number, number, number] }) {
  const [x0, y0, x1, y1] = box
  const corners = [
    { left: x0, top: y0, borderTopWidth: 1, borderLeftWidth: 1 },
    { left: x1 - 9, top: y0, borderTopWidth: 1, borderRightWidth: 1 },
    { left: x0, top: y1 - 9, borderBottomWidth: 1, borderLeftWidth: 1 },
    { left: x1 - 9, top: y1 - 9, borderBottomWidth: 1, borderRightWidth: 1 },
  ]
  return (
    <>
      {corners.map((style) => (
        <i key={`${style.left}-${style.top}`} className="ck" style={style} />
      ))}
    </>
  )
}

export function Frame({
  box,
  tl,
  tr,
  bl,
  br,
}: {
  box: [number, number, number, number]
  tl: string
  tr: string
  bl: string
  br: string
}) {
  const [x0, y0, x1, y1] = box
  const right = 393 - x1 + 14
  const mark = (text: string, style: { left?: number; right?: number; top: number }) =>
    text ? <span className="meta" style={style}>{text}</span> : null
  return (
    <>
      <Corners box={box} />
      {mark(tl, { left: x0 + 14, top: y0 + 3 })}
      {mark(tr, { right, top: y0 + 3 })}
      {mark(bl, { left: x0 + 14, top: y1 - 17 })}
      {mark(br, { right, top: y1 - 17 })}
    </>
  )
}

export function Rule({ top, ticks = false }: { top: number; ticks?: boolean }) {
  return (
    <>
      <div className="rule" style={{ top }} />
      {ticks && (
        <>
          <i className="tick" style={{ left: 24, top }} />
          <i className="tick" style={{ left: 196, top }} />
          <i className="tick" style={{ right: 24, top }} />
        </>
      )}
    </>
  )
}

function Signal() {
  return (
    <span className="icons" aria-hidden="true">
      <svg width="17" height="12" viewBox="0 0 17 12">
        <rect x="0" y="8" width="3" height="4" />
        <rect x="4.5" y="5" width="3" height="7" />
        <rect x="9" y="2.5" width="3" height="9.5" />
        <rect x="13.5" y="0" width="3" height="12" />
      </svg>
      <svg width="25" height="12" viewBox="0 0 25 12">
        <rect x="0.6" y="0.6" width="20" height="10.8" rx="2.2" fill="none" stroke="currentColor" strokeWidth="1" />
        <rect x="2.2" y="2.2" width="15.2" height="7.6" rx="1" />
        <path d="M22.4 3.6v4.8c.9-.5 1.5-1.4 1.5-2.4s-.6-1.9-1.5-2.4z" />
      </svg>
    </span>
  )
}

export function StatusBar({ badge, onApprovals }: { badge: boolean; onApprovals: () => void }) {
  return (
    <div className="status">
      <span className="time">17:10</span>
      <span className="status-right">
        {badge && (
          <>
            <button type="button" className="appr" onClick={onApprovals}>
              approvals <b>2</b>
            </button>
            <span className="av">EA</span>
          </>
        )}
        <Signal />
      </span>
    </div>
  )
}

export function Header({ label }: { label: string }) {
  return (
    <>
      <header className="hdr">
        <div className="wm">MOMO</div>
        <span className="stat"><i className="dot" />{label}</span>
      </header>
      <Rule top={100} />
    </>
  )
}

const TABS: { id: Tab; label: string }[] = [
  { id: 'home', label: 'home' },
  { id: 'memory', label: 'memory' },
  { id: 'ask', label: 'ask' },
  { id: 'device', label: 'device' },
]

export function tabFor(screen: Screen): Tab {
  if (screen === 'memory') return 'memory'
  if (screen === 'ask') return 'ask'
  if (screen === 'device') return 'device'
  return 'home'
}

export function TabBar({ screen, onTab }: { screen: Screen; onTab: (tab: Tab) => void }) {
  if (!hasTabs(screen)) return null
  const active = tabFor(screen)
  return (
    <nav className="tabs">
      {TABS.map((tab) => (
        <button key={tab.id} type="button" className={tab.id === active ? 'tab on' : 'tab'} onClick={() => onTab(tab.id)}>
          {tab.label}
        </button>
      ))}
    </nav>
  )
}

export function Plate({ children, onClick, line = false, top = 740 }: { children: ReactNode; onClick: () => void; line?: boolean; top?: number | 'end' }) {
  const docked = top === 'end'
  return (
    <button type="button" className={line ? `plate line${docked ? ' end' : ''}` : 'plate'} style={docked ? undefined : { top: top ?? 740 }} onClick={onClick}>
      {children}
    </button>
  )
}

export function Hint({ children, top = 716 }: { children: ReactNode; top?: number }) {
  return <p className="hint" style={{ top }}>{children}</p>
}
