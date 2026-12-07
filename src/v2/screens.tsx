import type { ReactNode } from 'react'
import { Agent, Badge, BandChip, Device, Glyph, Shell, Wave, Word } from './chrome'
import type { Band, Tab } from './flow'

const ASK = 'What did I miss on Slack this morning, and is anything urgent before the call?'
const ASK_FINAL = 'What did I miss on Slack this morning, and is anything urgent'
const ASK_INTERIM = 'before the call…'
const ANSWER = 'Three threads came in. Content Creator handled two. One needs you: Marta wants a yes on the V2 frames.'
const ANSWER_HEARD = 'Three threads came in. Content Creator handled two. '
const ANSWER_REST = 'One needs you: Marta wants a yes on the V2 frames.'

function SetupHead({ step }: { step: string }) {
  return (
    <div className="top">
      <Word />
      <p className="kicker">{step}</p>
    </div>
  )
}

function Bars({ step }: { step: number }) {
  return (
    <div style={{ padding: '0 20px' }}>
      <div className="bars">
        {[1, 2, 3, 4].map((n) => <i key={n} className={n <= step ? 'on' : ''} />)}
      </div>
    </div>
  )
}

export function Welcome({ onSetup, onSkip }: { onSetup: () => void; onSkip: () => void }) {
  return (
    <Shell tabs={false}>
      <div className="screen">
        <SetupHead step="SETUP · 1 OF 4" />
        <Bars step={1} />
        <div className="col" style={{ paddingTop: 24, paddingBottom: 20 }}>
          <div className="grow" />
          <div className="hero gap4">
            <Agent size={160} color="var(--momo)" />
            <div style={{ height: 8 }} />
            <p className="label dim center" style={{ width: '100%' }}>MEET MOMO</p>
            <p className="h-l center" style={{ width: '100%' }}>Hi, I’m MoMo.</p>
            <p className="body dim center" style={{ width: '100%' }}>
              Your boss assistant. Talk to me and I run the team for you, hands-free, with your phone in your pocket.
            </p>
          </div>
          <div className="grow" />
          <div className="stack gap2">
            <button type="button" className="btn" onClick={onSetup}>SET UP MY BAND</button>
            <button type="button" className="btn secondary" onClick={onSkip}>I ALREADY HAVE ONE PAIRED</button>
          </div>
        </div>
      </div>
    </Shell>
  )
}

export function Power({ onNext }: { onNext: () => void }) {
  return (
    <Shell tabs={false}>
      <div className="screen">
        <SetupHead step="SETUP · 2 OF 4" />
        <Bars step={2} />
        <div className="col gap4" style={{ paddingTop: 24, paddingBottom: 20 }}>
          <div className="stack gap2">
            <p className="label dim">POWER ON</p>
            <p className="h-m">Turn on your MoMo band.</p>
          </div>
          <div className="plate caption">
            <Device w={260} h={200} state="pulse" />
            <p className="label s">LED PULSING GREEN = READY TO PAIR</p>
          </div>
          <div>
            <div className="step">
              <p className="n">01</p>
              <p className="body s" style={{ flex: 1 }}>Hold the button on the right pod for 3 seconds.</p>
            </div>
            <div className="step">
              <p className="n">02</p>
              <p className="body s" style={{ flex: 1 }}>Wait until the light pulses green.</p>
            </div>
          </div>
          <div className="grow" />
          <div className="stack gap2">
            <button type="button" className="btn" onClick={onNext}>IT’S PULSING</button>
            <p className="label s faint center">NO LIGHT? CHARGE THE BAND FOR 10 MIN</p>
          </div>
        </div>
      </div>
    </Shell>
  )
}

export function Pairing({ onConnect, onMissing }: { onConnect: () => void; onMissing: () => void }) {
  return (
    <Shell tabs={false}>
      <div className="screen">
        <SetupHead step="SETUP · 3 OF 4" />
        <Bars step={3} />
        <div className="col gap4" style={{ paddingTop: 24, paddingBottom: 20 }}>
          <div className="stack gap2">
            <p className="label dim">PAIR WITH THIS PHONE</p>
            <p className="h-m">Bluetooth found your band.</p>
          </div>
          <div className="raised-strip">
            <i className="sq" />
            <span className="label s">BLUETOOTH ON</span>
            <span className="label s faint">· SCANNING 3 M</span>
          </div>
          <div className="card found">
            <p className="label s faint">NEARBY · 1 FOUND</p>
            <div style={{ display: 'flex', gap: 16, alignItems: 'center', width: '100%' }}>
              <div className="thumb">
                <Device w={78} h={60} state="pulse" />
              </div>
              <div className="stack gap2" style={{ gap: 4, minWidth: 0 }}>
                <p className="h-s">MoMo band</p>
                <p className="label s dim">ID 2F4A · SIGNAL STRONG</p>
                <p className="body s">Ready to pair</p>
              </div>
            </div>
            <button type="button" className="btn" onClick={onConnect}>CONNECT</button>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span className="dots sm"><i /><i /><i /></span>
            <p className="body s faint">Looking for other bands…</p>
          </div>
          <div className="grow" />
          <button type="button" className="btn secondary" onClick={onMissing}>MY BAND ISN’T LISTED</button>
        </div>
      </div>
    </Shell>
  )
}

export function Connected({
  heard,
  bins,
  onDone,
}: {
  heard: boolean
  bins?: number[]
  onDone: () => void
}) {
  return (
    <Shell tabs={false}>
      <div className="screen">
        <SetupHead step="SETUP · 4 OF 4" />
        <Bars step={4} />
        <div className="col gap4" style={{ paddingTop: 24, paddingBottom: 20 }}>
          <div className="stack gap2">
            <p className="label dim">CONNECTED</p>
            <p className="h-m">Your band is linked.</p>
          </div>
          <div className="plate slim">
            <Device w={195} h={150} state="green" />
          </div>
          <div className="grid">
            <div className="cell"><p className="label s faint">BAND</p><p className="data">MoMo band</p></div>
            <div className="cell"><p className="label s faint">BATTERY</p><p className="data">82%</p></div>
            <div className="cell"><p className="label s faint">SIGNAL</p><p className="data">Strong</p></div>
          </div>
          <div className="card voice">
            <div className="meta" style={{ width: '100%' }}>
              <Agent size={30} color="var(--momo)" />
              <p className="label s dim" style={{ flex: 1 }}>QUICK VOICE CHECK</p>
            </div>
            <p className="h-s">Say “Hey MoMo”.</p>
            <div style={{ width: '100%', display: 'flex', justifyContent: 'center' }}>
              <Wave tone="lime" bins={bins} />
            </div>
            {heard && <p className="label s">HEARD: “HEY MOMO” ✓</p>}
          </div>
          <div className="grow" />
          <button type="button" className="btn" onClick={onDone}>DONE</button>
        </div>
      </div>
    </Shell>
  )
}

function levelOf(bins?: number[]): number {
  if (!bins?.length) return 0
  return bins.reduce((sum, value) => sum + value, 0) / bins.length
}

function Top({ band, level = 0 }: { band: Band; level?: number }) {
  return (
    <div className="top">
      <Word />
      <BandChip band={band} level={level} />
    </div>
  )
}

export function Home({
  band,
  onHoldStart,
  onHoldEnd,
  onTab,
}: {
  band: Band
  onHoldStart: () => void
  onHoldEnd: () => void
  onTab: (tab: Tab) => void
}) {
  return (
    <Shell tabs active="home" onTab={onTab}>
      <div className="screen">
        <Top band={band} />
        <div className="col gap4" style={{ paddingTop: 8, paddingBottom: 12 }}>
          <div className="grow" />
          <div className="hero gap2">
            <Agent size={160} color="var(--momo)" />
            <div style={{ height: 12 }} />
            <p className="label dim center" style={{ width: '100%' }}>BOSS ASSISTANT</p>
            <p className="h-l center" style={{ width: '100%' }}>MoMo</p>
            <p className="body dim center" style={{ width: '100%' }}>Ready. Nothing needs you right now.</p>
          </div>
          <div className="grow" />
          <div className="grid">
            <div className="cell"><p className="label s faint">STATE</p><p className="data">Standing by</p></div>
            <div className="cell"><p className="label s faint">BAND</p><p className="data">Linked · 82%</p></div>
            <div className="cell"><p className="label s faint">LAST</p><p className="data">Recap 08:02</p></div>
          </div>
          <div
            className="plate"
            role="button"
            tabIndex={0}
            onPointerDown={(event) => {
              event.preventDefault()
              event.currentTarget.setPointerCapture(event.pointerId)
              onHoldStart()
            }}
            onPointerUp={onHoldEnd}
            onPointerCancel={onHoldEnd}
            onContextMenu={(event) => event.preventDefault()}
          >
            <Device w={156} h={120} state="off" />
            <p className="hold">HOLD TO TALK</p>
            <p className="hint">on your MoMo band, or hold here</p>
          </div>
        </div>
      </div>
    </Shell>
  )
}

export function Listening({
  seconds,
  scripted,
  live,
  bins,
  onCancel,
  onSend,
}: {
  seconds: string
  scripted: boolean
  live: string
  bins?: number[]
  onCancel: () => void
  onSend: () => void
}) {
  return (
    <Shell tabs={false}>
      <div className="screen">
        <Top band="listening" />
        <div className="col gap4" style={{ paddingTop: 8, paddingBottom: 12 }}>
          <div className="context">
            <span>DRIVING</span>
            <span className="faint">·  HANDS-FREE  ·  SCREEN DIMS IN 5S</span>
          </div>
          <div className="grow" />
          <div className="hero gap4">
            <Agent size={100} color="var(--momo)" />
            <p className="label center" style={{ width: '100%' }}>MOMO IS LISTENING</p>
            {scripted ? (
              <div className="stack" style={{ gap: 4, width: '100%', alignItems: 'center' }}>
                <p className="h-m center" style={{ width: '100%' }}>{ASK_FINAL}</p>
                <div className="interim">
                  <p className="h-m faint">{ASK_INTERIM}</p>
                  <i className="caret" />
                </div>
              </div>
            ) : (
              <div className="interim" style={{ width: '100%', flexWrap: 'wrap' }}>
                <p className="h-m center" style={{ width: '100%' }}>{live}</p>
                <i className="caret" />
              </div>
            )}
          </div>
          <div className="grow" />
          <div className="recorder">
            <div className="meter">
              <Wave tone="neutral" bins={bins} />
              <span className="timer">{seconds}</span>
            </div>
            <div className="btn-row">
              <button type="button" className="btn secondary" onClick={onCancel}><Glyph name="x" />CANCEL</button>
              <button type="button" className="btn" onClick={onSend}><Glyph name="stop" inverse />STOP &amp; SEND</button>
            </div>
            <p className="label s faint">OR SAY “CANCEL”</p>
          </div>
        </div>
      </div>
    </Shell>
  )
}

export function Working({ onTab }: { onTab: (tab: Tab) => void }) {
  return (
    <Shell tabs active="home" onTab={onTab}>
      <div className="screen">
        <Top band="thinking" />
        <div className="col gap4" style={{ paddingTop: 8, paddingBottom: 12 }}>
          <div className="rule" style={{ paddingBottom: 16 }}>
            <div className="line">
              <div className="meta">
                <i className="you-mark" />
                <p className="label s faint">YOU · 08:14:02</p>
              </div>
              <p className="body dim">{ASK}</p>
            </div>
          </div>
          <div className="grow" />
          <div className="hero gap5">
            <Agent size={124} color="var(--momo)" />
            <span className="dots"><i /><i /><i /></span>
            <p className="h-m center" style={{ width: '100%' }}>On it. Checking with the team.</p>
            <div className="asking">
              <span className="icons">
                <Agent size={16} color="var(--cc)" />
                <Agent size={16} color="var(--designer)" />
              </span>
              <p className="body s faint">Asking Content Creator and Designer…</p>
            </div>
          </div>
          <div className="grow" />
          <div className="stack" style={{ gap: 4 }}>
            <p className="label s faint" style={{ whiteSpace: 'pre' }}>TYPICAL WAIT  ·  ~4S</p>
            <p className="label s faint">SAY “CANCEL” TO STOP</p>
          </div>
        </div>
      </div>
    </Shell>
  )
}

export function Answers({
  clock,
  total,
  progress,
  spoken,
  bins,
  onAllow,
  onDeny,
  onOpen,
}: {
  clock: string
  total: string
  progress: string
  spoken: number | 'still'
  bins?: number[]
  onAllow: () => void
  onDeny: () => void
  onOpen: () => void
}) {
  const words = ANSWER.split(' ')
  return (
    <Shell tabs={false}>
      <div className="screen">
        <Top band="speaking" level={levelOf(bins)} />
        <div className="col gap3" style={{ paddingTop: 14, paddingBottom: 8 }}>
          <div className="hero" style={{ gap: 12 }}>
            <Agent size={80} color="var(--momo)" />
            <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
              <p className="label">MOMO · SPEAKING</p>
              <p className="label s faint">{clock} / {total}</p>
            </div>
            <div className="track"><i style={{ width: progress }} /></div>
            {spoken === 'still' ? (
              <p className="body faint center" style={{ width: '100%' }}>
                <span style={{ color: 'var(--text)' }}>{ANSWER_HEARD}</span>
                <span>{ANSWER_REST}</span>
              </p>
            ) : (
              <p className="body center" style={{ width: '100%' }}>
                {words.map((word, index) => (
                  <span key={`${word}-${index}`} style={{ color: index < spoken ? 'var(--text)' : 'var(--text-3)' }}>
                    {word}{index < words.length - 1 ? ' ' : ''}
                  </span>
                ))}
              </p>
            )}
          </div>
          <div className="card result">
            <div className="meta" style={{ width: '100%' }}>
              <Agent size={16} color="var(--cc)" />
              <p className="label s dim" style={{ flex: 1, textAlign: 'left' }}>VIA CONTENT CREATOR · SLACK</p>
              <button type="button" onClick={onOpen} aria-label="Open Slack"><Glyph name="arrow" /></button>
            </div>
            <div className="stack" style={{ gap: 4 }}>
              <p className="h-m">3 Slack threads</p>
              <p className="body s dim">1 needs you · 2 handled by Content Creator</p>
            </div>
            <div className="rowline">
              <p className="channel">#launch</p>
              <p className="body s" style={{ flex: 1 }}>Marta: OK to ship the V2 frames?</p>
              <Badge kind="needs" />
            </div>
          </div>
          <div className="ask">
            <div className="meta">
              <Badge kind="needs" />
              <p className="label s dim">MOMO ASKS</p>
            </div>
            <div className="stack" style={{ gap: 4, width: '100%' }}>
              <p className="h-s">Tell Marta yes, ship the V2 frames?</p>
              <p className="body s dim">Content Creator replies in #launch as you.</p>
            </div>
            <div className="btn-row">
              <button type="button" className="btn secondary" onClick={onDeny}>DENY</button>
              <button type="button" className="btn" onClick={onAllow}>ALLOW</button>
            </div>
            <p className="label s faint">OR SAY “YES” / “NO”</p>
          </div>
        </div>
      </div>
    </Shell>
  )
}

export function Handoff({
  clock,
  total,
  bins,
  onBack,
  onReplay,
  onAbleton,
}: {
  clock: string
  total: string
  bins?: number[]
  onBack: () => void
  onReplay: () => void
  onAbleton: () => void
}) {
  return (
    <Shell tabs={false}>
      <div className="screen">
        <Top band="speaking" level={levelOf(bins)} />
        <div className="col" style={{ gap: 20, paddingTop: 20, paddingBottom: 8 }}>
          <div className="hero gap2">
            <Agent size={80} color="var(--momo)" />
            <p className="label center" style={{ width: '100%' }}>MOMO · STILL IN CHARGE</p>
            <p className="body s dim center" style={{ width: '100%' }}>Passed the mic to Producer for one loop.</p>
          </div>
          <div className="guest">
            <div className="guest-head">
              <p className="tag">GUEST ON AIR</p>
              <p className="label s faint spread">{clock} / {total}</p>
            </div>
            <div style={{ display: 'flex', gap: 16, alignItems: 'center' }}>
              <Agent size={64} color="var(--producer)" />
              <div className="stack" style={{ gap: 4 }}>
                <p className="h-m">Producer</p>
                <p className="label s dim">MUSIC · ABLETON LIVE</p>
              </div>
            </div>
            <p className="body">“Here’s loop four, slowed to 92 BPM.”</p>
            <Wave tone="producer" bins={bins} />
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <button type="button" className="chip" onClick={onReplay}><Glyph name="play" />REPLAY LOOP_04</button>
              <button type="button" className="chip" onClick={onAbleton}><Glyph name="arrow" />OPEN IN ABLETON</button>
            </div>
          </div>
          <div className="stack gap2" style={{ width: '100%' }}>
            <button type="button" className="btn" onClick={onBack}><Glyph name="back" inverse />BACK TO MOMO</button>
            <p className="label s faint" style={{ whiteSpace: 'pre-wrap' }}>OR SAY “MOMO”  ·  RETURNS BY ITSELF WHEN THE LOOP ENDS</p>
          </div>
        </div>
      </div>
    </Shell>
  )
}

function YouLine({ meta, text }: { meta: string; text: string }) {
  return (
    <div className="line">
      <div className="meta">
        <i className="you-mark" />
        <p className="label s faint">{meta}</p>
      </div>
      <p className="body dim">{text}</p>
    </div>
  )
}

function AgentLine({ who, meta, text }: { who: 'momo' | 'producer'; meta: string; text: string }) {
  return (
    <div className="line">
      <div className="meta">
        <Agent size={who === 'momo' ? 20 : 16} color={who === 'momo' ? 'var(--momo)' : 'var(--producer)'} />
        <p className="label s dim">{meta}</p>
      </div>
      <p className="body">{text}</p>
    </div>
  )
}

export function Log({
  onTab,
  onSession,
  onThreads,
  onLoop,
}: {
  onTab: (tab: Tab) => void
  onSession: () => void
  onThreads: () => void
  onLoop: () => void
}) {
  return (
    <Shell tabs active="log" onTab={onTab}>
      <div className="screen">
        <Top band="connected" />
        <div className="col gap4" style={{ paddingTop: 8, paddingBottom: 12, overflow: 'hidden' }}>
          <div className="session-head">
            <p className="label s faint">SESSION · TODAY 08:14–08:19 · DRIVING</p>
            <p className="h-m">Morning Slack catch-up</p>
            <button type="button" className="chip" onClick={onSession}><Glyph name="play" />PLAY SESSION · 5:12</button>
          </div>
          <YouLine meta="YOU · 08:14:02" text="What did I miss on Slack this morning, and is anything urgent?" />
          <div className="entry">
            <AgentLine who="momo" meta="MOMO · 08:14:09" text="Three threads. Content Creator handled two. Marta wants a yes on the V2 frames." />
            <button type="button" className="chip" onClick={onThreads}><Glyph name="arrow" />OPEN 3 THREADS</button>
          </div>
          <YouLine meta="YOU · 08:14:31" text="Yes, ship it. Then play me the new loop." />
          <div className="entry">
            <AgentLine who="producer" meta="PRODUCER · GUEST · 08:15:40" text="Here’s loop four, slowed to 92 BPM." />
            <button type="button" className="chip" onClick={onLoop}><Glyph name="play" />0:32 · LOOP_04</button>
          </div>
          <AgentLine who="momo" meta="MOMO · 08:16:15" text="Back with you. Loop saved, Marta has her yes." />
        </div>
      </div>
    </Shell>
  )
}

function TeamRow({
  color,
  name,
  role,
  task,
  badge,
  faint,
}: {
  color: string
  name: string
  role: string
  task: string
  badge: ReactNode
  faint?: boolean
}) {
  return (
    <div className="trow">
      <Agent size={40} color={color} />
      <div className="stack" style={{ gap: 4, flex: 1, minWidth: 0 }}>
        <div className="title-row">
          <p className="h-s" style={{ flex: 1 }}>{name}</p>
          {badge}
        </div>
        <p className="label s dim">{role}</p>
        <p className={faint ? 'body s faint' : 'body s'}>{task}</p>
      </div>
    </div>
  )
}

export function Team({ onTab }: { onTab: (tab: Tab) => void }) {
  return (
    <Shell tabs active="team" onTab={onTab}>
      <div className="screen">
        <Top band="connected" />
        <div className="col gap3" style={{ paddingTop: 8, paddingBottom: 8 }}>
          <div className="title-row" style={{ alignItems: 'flex-end' }}>
            <p className="h-m" style={{ flex: 1 }}>Team</p>
            <p className="label s faint">5 ACTIVE</p>
          </div>
          <div className="lead">
            <Agent size={50} color="var(--momo)" />
            <div className="stack" style={{ gap: 4, flex: 1, minWidth: 0 }}>
              <div className="title-row">
                <p className="h-s" style={{ flex: 1, textAlign: 'left' }}>MoMo</p>
                <Badge kind="lead" />
              </div>
              <p className="label s dim">BOSS ASSISTANT</p>
              <p className="body s">Runs your morning. Briefs the team, brings back the point.</p>
            </div>
          </div>
          <div style={{ width: '100%' }}>
            <div className="rule" style={{ paddingBottom: 4 }}>
              <p className="label s faint">REPORTS TO MOMO · 4</p>
            </div>
            <TeamRow color="var(--designer)" name="Designer" role="FIGMA" task="V2 export is ready. Waiting for your yes." badge={<Badge kind="needs" />} />
            <TeamRow color="var(--cc)" name="Content Creator" role="SLACK & POSTS" task="Replying to Marta in #launch." badge={<Badge kind="work" />} />
            <TeamRow color="var(--producer)" name="Producer" role="MUSIC" task="Rendering loop 05 at 92 BPM." badge={<Badge kind="work" />} />
            <TeamRow color="var(--developer)" name="Developer" role="CODE & PLUGINS" task="Nothing running." badge={<Badge kind="idle" />} faint />
          </div>
        </div>
      </div>
    </Shell>
  )
}

export const COPY = { ASK, ANSWER }
