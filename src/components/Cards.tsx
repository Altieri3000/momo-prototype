import { useEffect, useState } from 'react'
import { AGENTS, type AbletonItem, type DraftItem, type FeedItem, type HandoffItem, type PlayingItem, type SpeakerId } from '../types'
import { Mark } from './Mark'

export function speakerName(speaker: SpeakerId): string {
  if (speaker === 'you') return 'You'
  if (speaker === 'momo') return 'MoMo'
  return AGENTS[speaker].name
}

export function Bubble({ speaker, text, time, live }: { speaker: SpeakerId; text: string; time?: string; live?: boolean }) {
  return (
    <article className={`bubble ${speaker === 'you' ? 'you' : ''} ${speaker === 'momo' ? 'system' : ''} ${live ? 'live' : ''}`}>
      <header>
        <Mark speaker={speaker} />
        <span>{speakerName(speaker)}</span>
        {time ? <time>{time}</time> : null}
      </header>
      <p>{speaker === 'you' ? `“${text}”` : text}</p>
    </article>
  )
}

function HandoffCard({ item }: { item: HandoffItem }) {
  return (
    <div className={`card handoff ${item.phase}`}>
      <span className="who">
        <Mark speaker={item.from} /> {AGENTS[item.from].short}
      </span>
      <span className="track" aria-hidden>
        <span className="traveler" />
      </span>
      <span className="who">
        <Mark speaker={item.to} /> {AGENTS[item.to].short}
      </span>
      <span className="tag">{item.phase === 'active' ? 'Handing off' : 'Handed off'}</span>
    </div>
  )
}

function AbletonCard({ item }: { item: AbletonItem }) {
  const [head, setHead] = useState(item.loop ? 8 : 8)
  useEffect(() => {
    if (!item.loop) {
      setHead(8)
      return
    }
    const id = window.setInterval(() => setHead((value) => (value >= 15 ? 8 : value + 1)), 180)
    return () => window.clearInterval(id)
  }, [item.loop])
  return (
    <div className="card ableton">
      <div className="card-top">
        <span>Scene 2 · 128 BPM · sample set</span>
        <span>{item.loop ? 'Loop 9–16' : 'Bar 9'}</span>
      </div>
      <div className="bars" aria-hidden>
        {Array.from({ length: 16 }, (_, index) => (
          <i key={index} className={item.hats === 'darker' && index >= 8 ? 'lit' : ''} data-head={head === index ? '1' : '0'} />
        ))}
      </div>
      <div className="card-foot">Hats · {item.hats === 'darker' ? 'darker from bar 9' : 'original pattern'}</div>
    </div>
  )
}

function DraftCard({ item, onSend, onCancel }: { item: DraftItem; onSend: () => void; onCancel: () => void }) {
  const label = item.state === 'sent' ? 'Sent' : item.state === 'cancelled' ? 'Cancelled' : 'Reading back'
  return (
    <div className={`card draft ${item.state}`}>
      <div className="card-top">
        <span>{label}{item.state === 'sent' ? ' ✓' : ''}</span>
        <span>Via Super Sloth</span>
      </div>
      <p className="to">
        To <strong>Kina Records (sample)</strong>
      </p>
      <p className="body">“I'm in. Send over the dates and I'll confirm by Friday.”</p>
      <p className="hint">
        {item.state === 'sent'
          ? 'Sent. Haptic tick on the band.'
          : item.state === 'cancelled'
            ? 'Nothing left your name.'
            : 'Say “send” or tap send. Interrupt any time.'}
      </p>
      {item.state === 'reading' ? (
        <div className="draft-actions">
          <button type="button" onClick={onCancel}>
            Cancel
          </button>
          <button type="button" className="solid" data-testid="send-card" onClick={onSend}>
            Send
          </button>
        </div>
      ) : null}
    </div>
  )
}

function PlayingCard({ item }: { item: PlayingItem }) {
  const [progress, setProgress] = useState(0)
  useEffect(() => {
    let frame = 0
    const loop = () => {
      const elapsed = (performance.now() - item.startedAt) / 1000
      setProgress(Math.min(0.92, elapsed / 15))
      frame = requestAnimationFrame(loop)
    }
    frame = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(frame)
  }, [item.startedAt])
  const shown = Math.min(14, Math.floor(progress * 15))
  return (
    <div className="card playing">
      <div className="card-top">
        <span>Now playing · sample</span>
        <span>
          0:{String(shown).padStart(2, '0')} / 0:15
        </span>
      </div>
      <p className="body">{item.title}</p>
      <div className="progress" aria-hidden>
        <i style={{ width: `${progress * 100}%` }} />
      </div>
    </div>
  )
}

export function FeedCard({
  item,
  onSend,
  onCancel,
  onOpen,
}: {
  item: FeedItem
  onSend: () => void
  onCancel: () => void
  onOpen: (filter: string) => void
}) {
  if (item.kind === 'bubble') return <Bubble speaker={item.speaker} text={item.text} time={item.time} />
  if (item.kind === 'calendar') {
    return (
      <div className="card calendar">
        <div className="card-top">
          <span>Today</span>
          <span>Calendar</span>
        </div>
        <div className="slot">
          <b>14:00</b>
          <span>Studio block</span>
        </div>
        <div className="slot">
          <b>16:30</b>
          <span>Call</span>
        </div>
      </div>
    )
  }
  if (item.kind === 'handoff') return <HandoffCard item={item} />
  if (item.kind === 'ableton') return <AbletonCard item={item} />
  if (item.kind === 'link') {
    return (
      <button type="button" className="card link" onClick={() => onOpen('pixel')}>
        <span className="arrow" aria-hidden>
          ↗
        </span>
        <span className="link-copy">
          <span className="card-top">
            <span>Link</span>
            <span>{item.time}</span>
          </span>
          <strong>{item.title}</strong>
          <em>{item.meta}</em>
        </span>
      </button>
    )
  }
  if (item.kind === 'draft') return <DraftCard item={item} onSend={onSend} onCancel={onCancel} />
  if (item.kind === 'audio') {
    return (
      <div className="card audio">
        <span className="wave-ico" aria-hidden>
          <i />
          <i />
          <i />
          <i />
        </span>
        <span className="link-copy">
          <span className="card-top">
            <span>Audio</span>
            <span>{item.time}</span>
          </span>
          <strong>{item.title}</strong>
          <em>{item.meta}</em>
        </span>
      </div>
    )
  }
  if (item.kind === 'playing') return <PlayingCard item={item} />
  if (item.kind === 'mail') {
    return (
      <div className="card mail">
        <div className="card-top">
          <span>Inbox · 2 need you</span>
          <span>Sample</span>
        </div>
        <strong>{item.from}</strong>
        <p>{item.body}</p>
      </div>
    )
  }
  return (
    <div className="card thread">
      <div className="card-top">
        <span>{item.channel}</span>
        <span>Mr Huddle</span>
      </div>
      <p>{item.body}</p>
    </div>
  )
}
