import { useEffect, useState, type ReactNode } from 'react'
import { useDemoApi } from '../useDemo'
import { Band, LedDot } from './Band'
import { Home } from './Home'
import { Projects } from './Projects'
import { Settings } from './Settings'
import { Timeline } from './Timeline'
import type { Tab } from '../types'

const TABS: { id: Tab; label: string }[] = [
  { id: 'home', label: 'Home' },
  { id: 'timeline', label: 'Timeline' },
  { id: 'projects', label: 'Projects' },
  { id: 'settings', label: 'Settings' },
]

const PILL: Record<string, string> = {
  idle: 'Idle',
  wake: 'Wake',
  listening: 'Listening',
  thinking: 'Thinking',
  speaking: 'Speaking',
  recording: 'Recording',
  urgent: 'Confirm',
  muted: 'Muted',
  privacy: 'Private',
}

function useWide() {
  const [wide, setWide] = useState(() => window.matchMedia('(min-width: 820px)').matches)
  useEffect(() => {
    const mq = window.matchMedia('(min-width: 820px)')
    const onChange = () => setWide(mq.matches)
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])
  return wide
}

function Gate() {
  const api = useDemoApi()
  return (
    <div className="gate">
      <p className="eyebrow">Altar · pitch prototype</p>
      <h1>MoMo</h1>
      <p className="lede">Talk to your agents. Hands free.</p>
      <Band led="wake" onTap={api.boot} />
      <p className="quiet">
        A voice-first neckband for Super Sloth, Mr Huddle, Pixel and Pharell. Headline in the ear, detail on the phone. The mic on this phone stands in for the band.
      </p>
      <button type="button" data-testid="gate" onClick={api.boot}>
        Tap to start
      </button>
      <p className="fine">Sample content · not the final product</p>
    </div>
  )
}

export function Shell() {
  const api = useDemoApi()
  const wide = useWide()
  if (!api.booted) return <Gate />
  return (
    <div className={`screen ${api.feed.length ? 'has-feed' : ''} ${wide ? 'framed' : ''}`}>
      {wide ? (
        <div className="status">
          <span>9:41</span>
          <span className="status-glyphs" aria-hidden>
            <i />
            <i />
            <i />
            <b />
          </span>
        </div>
      ) : null}
      <header className="topbar">
        <div>
          <p className="flow">{api.flow ?? 'MoMo'}</p>
          <p className="who">Eugenio</p>
        </div>
        <div className="top-actions">
          <button type="button" className={`icon ${api.muted ? 'on' : ''}`} aria-label={api.muted ? 'Unmute' : 'Mute'} data-testid="mute" onClick={api.toggleMute}>
            {api.muted ? 'Unmute' : 'Mute'}
          </button>
          <button type="button" className="icon reset" aria-label="Reset demo" onClick={api.reset}>
            Reset
          </button>
          <span className="pill" data-led={api.led}>
            <LedDot led={api.led} />
            {PILL[api.led]}
          </span>
        </div>
      </header>
      <div className="panel">
        {api.tab === 'home' ? <Home /> : null}
        {api.tab === 'timeline' ? <Timeline /> : null}
        {api.tab === 'projects' ? <Projects /> : null}
        {api.tab === 'settings' ? <Settings /> : null}
      </div>
      <nav className="tabs">
        {TABS.map((tab) => (
          <button type="button" key={tab.id} data-testid={`tab-${tab.id}`} className={api.tab === tab.id ? 'on' : ''} onClick={() => api.setTab(tab.id)}>
            {tab.label}
          </button>
        ))}
      </nav>
    </div>
  )
}

export function Stage({ children }: { children: ReactNode }) {
  return (
    <div className="stage">
      <div className="stage-copy">
        <p>MoMo · pitch prototype</p>
        <p>Phone mic stands in for the band.</p>
      </div>
      <div className="device">
        <span className="side a" />
        <span className="side b" />
        <span className="side c" />
        <span className="side d" />
        <div className="island" />
        <div className="device-screen">{children}</div>
      </div>
    </div>
  )
}
