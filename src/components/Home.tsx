import { useEffect, useRef, useState } from 'react'
import { CHIP_IDS, intentById } from '../script'
import { useDemoApi } from '../useDemo'
import { Band } from './Band'
import { FeedCard, Bubble } from './Cards'
import { Waveform } from './Waveform'

export function Home() {
  const api = useDemoApi()
  const scroller = useRef<HTMLDivElement>(null)
  const end = useRef<HTMLDivElement>(null)
  const [draft, setDraft] = useState('')

  useEffect(() => {
    end.current?.scrollIntoView({ block: 'end' })
  }, [api.feed, api.phase, api.live, api.caption])

  const caption =
    api.phase === 'listening'
      ? { meta: 'You · live', text: api.live ? `“${api.live}”` : 'Listening…' }
      : api.caption

  return (
    <div className="home">
      <div className="scroll" ref={scroller}>
        <div className="hero">
          <h1 className="title">{api.title}</h1>
          <p className="kicker">{api.subtitle}</p>
          <div className={`band-wrap ${api.feed.length ? 'slim' : ''}`}>
            <Band led={api.led} onTap={api.tapBand} />
          </div>
        </div>
        <div className="spacer" />
        <p className="mode-line">{api.modeLine}</p>
        {api.privacy ? <p className="private-note">Private · this stretch is not kept</p> : null}
        <div className="feed">
          {api.feed.map((item) => (
            <FeedCard
              key={item.id}
              item={item}
              onSend={() => api.chip('d-send')}
              onCancel={() => api.chip('d-cancel')}
              onOpen={api.openTimeline}
            />
          ))}
          {api.phase === 'listening' ? <Bubble speaker="you" text={api.live || '…'} live /> : null}
          {api.phase === 'thinking' ? <p className="thinking">Thinking…</p> : null}
          <div ref={end} />
        </div>
      </div>
      <div className="dock">
        {api.micState === 'denied' ? (
          <p className="banner">Microphone is blocked. Prompts and the keyboard still run every flow.</p>
        ) : null}
        {api.micState === 'unsupported' ? (
          <p className="banner">This browser can’t hear you. Prompts and the keyboard still run every flow.</p>
        ) : null}
        {api.inAppBrowser ? <p className="banner">For the mic, open this link in Safari.</p> : null}
        {api.audioBlocked ? (
          <button type="button" className="hear" data-testid="hear" onClick={api.resumeAudio}>
            Tap to hear
          </button>
        ) : null}
        <div className="meter">
          {caption ? (
            <p className="caption">
              <span>{caption.meta}</span>
              {caption.text}
            </p>
          ) : null}
          <Waveform tone={api.phase === 'listening' ? 'user' : api.tone} />
        </div>
        <div className="chips" data-testid="chips">
          {CHIP_IDS.map((id) => {
            const intent = intentById(id)
            return (
              <button
                type="button"
                key={id}
                data-testid={`chip-${id}`}
                className={api.suggested === id ? 'next' : ''}
                onClick={() => api.chip(id)}
              >
                {intent.chip}
              </button>
            )
          })}
          {api.awaitingSend ? (
            <button type="button" data-testid="chip-d-cancel" onClick={() => api.chip('d-cancel')}>
              Cancel
            </button>
          ) : null}
        </div>
        <form
          className="composer"
          onSubmit={(event) => {
            event.preventDefault()
            const text = draft.trim()
            if (!text) return
            api.typed(text)
            setDraft('')
          }}
        >
          <input
            data-testid="composer"
            value={draft}
            placeholder="Or type a line"
            enterKeyHint="send"
            onChange={(event) => setDraft(event.target.value)}
          />
          <button type="submit" aria-label="Send typed line">
            Send
          </button>
        </form>
        <button
          type="button"
          data-testid="talk"
          className={`talk ${api.phase === 'listening' ? 'hot' : ''}`}
          onPointerDown={(event) => {
            event.currentTarget.setPointerCapture(event.pointerId)
            api.talkDown()
          }}
          onPointerUp={() => api.talkUp()}
          onPointerCancel={() => api.talkUp()}
          onContextMenu={(event) => event.preventDefault()}
        >
          {api.phase === 'listening' ? (api.latch ? 'Tap to stop' : 'Release to send') : api.phase === 'thinking' ? 'Thinking' : api.phase === 'speaking' ? 'Tap to interrupt' : 'Hold to talk'}
        </button>
      </div>
    </div>
  )
}
