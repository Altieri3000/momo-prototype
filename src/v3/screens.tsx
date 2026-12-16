import type { ReactNode } from 'react'
import { asset } from './audio'
import type { CloudSpec, Skin } from './cloud'
import type { Screen } from './flow'
import { Frame, Hint, Plate, Rule } from './chrome'
import { joinHeard, type Phrase } from './script'

const STAGE: [number, number, number, number] = [16, 118, 377, 485]
const GLYPH: [number, number, number, number] = [318, 112, 374, 168]
const ASK: [number, number, number, number] = [84, 114, 309, 339]
const TAU = Math.PI * 2

export function cloudFor(screen: Screen): CloudSpec[] {
  switch (screen) {
    case 'home':
      return [{ cx: 196.5, cy: 302, st: 'idle' }]
    case 'listening':
      return [{ cx: 196.5, cy: 302, st: 'listening' }]
    case 'always':
      return [{ cx: 196.5, cy: 290, st: 'listening' }]
    case 'thinking':
      return [{ cx: 196.5, cy: 302, st: 'thinking', caret: 'dots', arc: [0, TAU * 0.38], hole: 0.6, gain: 0.85 }]
    case 'speaking':
      return [{ cx: 196.5, cy: 302, st: 'speaking', wave: true }]
    case 'ask':
      return [{ cx: 196.5, cy: 226, R: 100, fs: 4.2, lh: 6.4, st: 'listening', seed: 61 }]
    case 'memory':
    case 'device':
    case 'permissions':
      return [{ cx: 346, cy: 140, R: 30, fs: 2.6, lh: 4, st: 'idle', seed: 53, hole: 0.4, mgain: 1.6 }]
    default:
      return []
  }
}

function Band({ skin, top, height }: { skin: Skin; top: number; height: number }) {
  // Swap these cut-outs when a newer photo arrives.
  // Dark Midjourney: public/v3/product/momo-white.png
  // Light Nothing: public/v3/product/momo-gray.png
  const src = asset(skin === 'dark' ? 'v3/product/momo-white.png' : 'v3/product/momo-gray.png')
  return (
    <div className="panel" style={{ top, height }}>
      <img src={src} alt="MoMo band" />
    </div>
  )
}

function Quote({ words, count, breakAt }: { words: string[]; count: number; breakAt?: number }) {
  const shown = Math.max(0, Math.min(count, words.length))
  const nodes: ReactNode[] = ['“']
  for (let i = 0; i < shown; i++) {
    if (i > 0) nodes.push(breakAt === i ? <br key={`b${i}`} /> : ' ')
    nodes.push(<span key={i}>{words[i]}</span>)
  }
  if (shown >= words.length && words.length > 0) nodes.push('”')
  nodes.push(<i key="caret" className="caret" />)
  return <p className="h quote">{nodes}</p>
}

export function Pair({ skin, onContinue }: { skin: Skin; onContinue: () => void }) {
  return (
    <>
      <Band skin={skin} top={140} height={248} />
      <span className="meta" style={{ left: 24, top: 408 }}>band · searching</span>
      <span className="meta" style={{ right: 24, top: 408 }}>( 1 / 3 )</span>
      <Rule top={440} />
      <h1 className="h" style={{ left: 24, top: 468, width: 340 }}>pair your band.</h1>
      <p className="sub" style={{ left: 24, top: 516, width: 340 }}>
        hold the button on the band for 3 seconds. momo finds it on its own — you won’t need the phone to talk after this.
      </p>
      <span className="meta" style={{ left: 24, top: 692 }}>band power + bluetooth</span>
      <Plate onClick={onContinue}>continue</Plate>
    </>
  )
}

const PERMS = [
  ['( 1 )', 'microphone — on the band', 'only the band listens. the phone mic is never used.'],
  ['( 2 )', 'contacts', 'so “marco” means the right marco.'],
  ['( 3 )', 'notifications', 'passive reminders only, tied to memory.'],
]

export function Permissions({ onContinue }: { onContinue: () => void }) {
  return (
    <>
      <CornersGlyph />
      <h1 className="h" style={{ left: 24, top: 118, width: 250 }}>what momo can hear and see.</h1>
      <p className="sub" style={{ left: 24, top: 196, width: 330 }}>
        everything runs through the band. the phone stays in your pocket.
      </p>
      <span className="meta" style={{ left: 24, top: 252 }}>permissions</span>
      <span className="meta" style={{ right: 24, top: 252 }}>( 3 )</span>
      <div className="list" style={{ top: 276 }}>
        {PERMS.map(([ix, name, note]) => (
          <div className="perm" key={ix}>
            <div className="perm-top">
              <span className="ix">{ix}</span>
              <span className="perm-name">{name}</span>
              <span className="perm-ok">allowed</span>
            </div>
            <p className="perm-note">{note}</p>
          </div>
        ))}
      </div>
      <span className="meta" style={{ left: 24, top: 692 }}>mic on the band · contacts · notifications</span>
      <Plate onClick={onContinue}>continue</Plate>
    </>
  )
}

function CornersGlyph() {
  return <Frame box={GLYPH} tl="" tr="" bl="" br="" />
}

export function Always({ onFinish }: { onFinish: () => void }) {
  return (
    <>
      <Frame box={STAGE} tl="mic on" tr="band mic live" bl="mode listening" br="( 3 / 3 )" />
      <h1 className="h" style={{ left: 24, top: 500, width: 345 }}>always listening on the band.</h1>
      <p className="sub" style={{ left: 24, top: 588, width: 345 }}>
        no buttons, no phone. say <b>“hey momo”</b> and talk. the app only reminds you of what momo remembers.
      </p>
      <span className="meta" style={{ left: 24, top: 692 }}>no tap-to-talk · no phone out · double-tap band to mute</span>
      <Plate onClick={onFinish}>say “hey momo” to finish</Plate>
    </>
  )
}

export function Home({ onHey }: { onHey: () => void }) {
  return (
    <>
      <Frame box={STAGE} tl="mic on" tr={'cloud\u00a0\u00a0489'} bl="mode idle" br="( 1 )" />
      <button type="button" className="home-hit" aria-label="Hey momo" onClick={onHey} />
      <h1 className="h" style={{ left: 24, top: 598, width: 230 }}>with marco</h1>
      <p className="sub static" style={{ left: 24, top: 640 }}>deck review · 12 min · 3 actions</p>
      <div className="doto n3" aria-hidden="true"><span className="ghost">8</span>3</div>
      <Hint>
        <button type="button" className="quiet" onClick={onHey}>
          say <b>“hey momo”</b> · <b>“recap”</b>
        </button>
      </Hint>
    </>
  )
}

export function Listening({ phrase, count, onSend, onCancel }: { phrase: Phrase; count: number; onSend: () => void; onCancel: () => void }) {
  return (
    <>
      <Frame box={STAGE} tl="mic on" tr={'cloud\u00a0\u00a0489'} bl="mode listening" br="band mic live" />
      <button type="button" className="cloud-hit" aria-label="That’s it" onClick={onSend} />
      <div className="quote-wrap">
        <Quote words={phrase.userWords} count={count} breakAt={phrase.breakAt} />
      </div>
      <p className="sub" style={{ left: 24, top: 648, width: 330 }}>hearing you on the band.</p>
      <Hint>
        say <button type="button" className="quiet" onClick={onSend}>“that’s it”</button> to send · <button type="button" className="quiet" onClick={onCancel}>“stop”</button> to cancel
      </Hint>
    </>
  )
}

export function Thinking({ onCancel }: { onCancel: () => void }) {
  return (
    <>
      <Frame box={STAGE} tl="mic on" tr={'cloud\u00a0\u00a0489'} bl="mode thinking" br="stay on the band" />
      <h1 className="h" style={{ left: 24, top: 566, width: 345 }}>
        pulling the call notes<span className="ell">…</span>
      </h1>
      <p className="sub" style={{ left: 24, top: 612, width: 340 }}>working quietly. you’ll hear it on the band.</p>
      <Hint>
        say <button type="button" className="quiet" onClick={onCancel}>“stop”</button> to cancel
      </Hint>
    </>
  )
}

export function Speaking({ phrase, count, onCancel }: { phrase: Phrase; count: number; onCancel: () => void }) {
  const lead = joinHeard(phrase.words, Math.min(count, phrase.leadCount))
  const rest = count > phrase.leadCount ? joinHeard(phrase.words.slice(phrase.leadCount), count - phrase.leadCount) : ''
  return (
    <>
      <Frame box={STAGE} tl="mic on" tr={'cloud\u00a0\u00a0489'} bl="mode speaking" br={'say “stop” to cut in'} />
      <div className="say">
        <p className={phrase.leadSize === 's' ? 'h s' : 'h'}>{lead}</p>
        <p className="sub static">{rest}</p>
      </div>
      <Hint>
        say <b>“walk me through it”</b> · <button type="button" className="quiet" onClick={onCancel}>“stop”</button>
      </Hint>
    </>
  )
}

function GlyphTitle({ title, sub }: { title: string; sub: string }) {
  return (
    <>
      <Frame box={GLYPH} tl="" tr="" bl="" br="" />
      <h1 className="h" style={{ left: 24, top: 122 }}>{title}</h1>
      <span className="meta" style={{ left: 24, top: 164 }}>{sub}</span>
    </>
  )
}

const CONTACTS = [
  ['MR', 'marco rossi', 'deck review · waiting on the demo slot', 'call 16:40'],
  ['LB', 'luca bianchi', 'sound engineer · mix due thursday', 'msg 09:12'],
  ['SC', 'sara conti', 'investor · intro via luca', 'mail mon'],
  ['TH', 'tom hale', 'band firmware · ships 1.5 next week', 'call fri'],
]

export function Memory({ segment, onSegment }: { segment: 'contacts' | 'track'; onSegment: (segment: 'contacts' | 'track') => void }) {
  return (
    <>
      <GlyphTitle title="memory" sub="4 contacts · 4 in track record" />
      <div className="seg" style={{ top: 188 }}>
        <button type="button" className={segment === 'contacts' ? 'on' : ''} onClick={() => onSegment('contacts')}>contacts</button>
        <button type="button" className={segment === 'track' ? 'on' : ''} onClick={() => onSegment('track')}>track record</button>
      </div>
      {segment === 'contacts' ? (
        <div className="list" style={{ top: 232 }}>
          {CONTACTS.map(([ini, name, note, when]) => (
            <div className="row" key={ini}>
              <span className="ini">{ini}</span>
              <div className="tx">
                <div className="tt">{name}</div>
                <div className="ss">{note}</div>
              </div>
              <span className="rr">{when}</span>
            </div>
          ))}
        </div>
      ) : (
        <>
          <span className="meta" style={{ left: 24, top: 240 }}>pending</span>
          <span className="meta" style={{ right: 24, top: 240 }}>( 1 )</span>
          <div className="list" style={{ top: 258 }}>
            <div className="row">
              <i className="sq" />
              <div className="tx">
                <div className="tt">hold friday 15:00 for the demo</div>
                <div className="ss">from the 16:40 call · in ask</div>
              </div>
              <span className="rr">say “yes”</span>
            </div>
          </div>
          <span className="meta" style={{ left: 24, top: 348 }}>executed</span>
          <span className="meta" style={{ right: 24, top: 348 }}>( 3 )</span>
          <div className="list" style={{ top: 366 }}>
            {[
              ['approved marco’s invoice · €2,400', 'executed 16:58 · by voice'],
              ['sent v2 frames to #launch', 'executed 16:59 · by voice'],
              ['booked luca for thursday mix', 'executed mon · by voice'],
            ].map(([title, note]) => (
              <div className="row dim" key={title}>
                <i className="sq on" />
                <div className="tx">
                  <div className="tt">{title}</div>
                  <div className="ss">{note}</div>
                </div>
                <span className="rr">done</span>
              </div>
            ))}
          </div>
        </>
      )}
      <div className="strip">
        <div className="mono">reminder · from memory</div>
        <div className="tt">friday 15:00 demo hold is still pending. i’ll raise it on the band at 18:00.</div>
      </div>
    </>
  )
}

export function Ask() {
  return (
    <>
      <Frame box={ASK} tl="mic on" tr="ask" bl="mode listening" br="( 2 )" />
      <Rule top={370} ticks />
      <h1 className="h" style={{ left: 24, top: 392 }}>ask</h1>
      <div className="doto n2">2</div>
      <p className="sub" style={{ left: 24, top: 444, width: 320 }}>
        everything here is confirmable from the band. say <b>“what’s pending?”</b>
      </p>
      <span className="meta" style={{ left: 24, top: 508 }}>from your track record</span>
      <div className="list" style={{ top: 528 }}>
        {[
          ['( 1 )', 'approve marco’s invoice · €2,400', 'from the 16:40 call'],
          ['( 2 )', 'hold friday 15:00 for the demo', 'from the 16:40 call'],
        ].map(([ix, title, note]) => (
          <div className="row" key={ix}>
            <span className="ix">{ix}</span>
            <div className="tx">
              <div className="tt">{title}</div>
              <div className="ss">{note}</div>
            </div>
            <span className="rr">say “yes”</span>
          </div>
        ))}
      </div>
      <Hint>
        say <b>“what’s pending?”</b> · <b>“yes”</b> · <b>“later”</b>
      </Hint>
    </>
  )
}

export function Device({ skin }: { skin: Skin }) {
  return (
    <>
      <GlyphTitle title="device" sub="passive · nothing to talk to here" />
      <Band skin={skin} top={200} height={249} />
      <span className="meta" style={{ left: 24, top: 468 }}>battery</span>
      <div className="doto batt">82<span>%</span></div>
      <div className="charge">
        <div className="mono ink">≈ 14 h left</div>
        <div className="mono">charged 07:30</div>
      </div>
      <div className="list" style={{ top: 584 }}>
        {[
          ['pairing', 'momo band · paired'],
          ['microphone', 'on the band'],
          ['firmware', '1.4.2'],
        ].map(([name, value]) => (
          <div className="row flat" key={name}>
            <div className="tt">{name}</div>
            <span className="rr">{value}</span>
          </div>
        ))}
      </div>
    </>
  )
}

export function Approvals({ onClose }: { onClose: () => void }) {
  return (
    <div className="sheet-wrap">
      <div className="sheet-dim" />
      <div className="sheet">
        <i className="grab" />
        <div className="sheet-top">
          <span className="mono ink"><i className="sq on tiny" /> approvals · 2 waiting</span>
          <button type="button" className="quiet meta-btn" onClick={onClose}>close ✕</button>
        </div>
        <div className="sheet-title">
          <h1 className="h">two things need a yes.</h1>
          <div className="doto">2</div>
        </div>
        <div className="list">
          {[
            ['( 1 )', 'approve marco’s invoice · €2,400', 'from the 16:40 call'],
            ['( 2 )', 'hold friday 15:00 for the demo', 'from the 16:40 call'],
          ].map(([ix, title, note]) => (
            <div className="row" key={ix}>
              <span className="ix">{ix}</span>
              <div className="tx">
                <div className="tt">{title}</div>
                <div className="ss">{note}</div>
              </div>
              <span className="rr">say “yes”</span>
            </div>
          ))}
        </div>
        <p className="sub static sheet-note">say <b>“approvals”</b> on the band anytime and i’ll read these out.</p>
        <Plate line top="end" onClick={onClose}>say “later”</Plate>
      </div>
    </div>
  )
}

export function screenBody(
  screen: Screen,
  skin: Skin,
  phrase: Phrase,
  heard: number,
  said: number,
  segment: 'contacts' | 'track',
  go: {
    hey: () => void
    sent: () => void
    cancel: () => void
    cont: () => void
    finish: () => void
    segment: (segment: 'contacts' | 'track') => void
    close: () => void
  },
) {
  switch (screen) {
    case 'pair':
      return <Pair skin={skin} onContinue={go.cont} />
    case 'permissions':
      return <Permissions onContinue={go.cont} />
    case 'always':
      return <Always onFinish={go.finish} />
    case 'home':
      return <Home onHey={go.hey} />
    case 'listening':
      return <Listening phrase={phrase} count={heard} onSend={go.sent} onCancel={go.cancel} />
    case 'thinking':
      return <Thinking onCancel={go.cancel} />
    case 'speaking':
      return <Speaking phrase={phrase} count={said} onCancel={go.cancel} />
    case 'memory':
      return <Memory segment={segment} onSegment={go.segment} />
    case 'ask':
      return <Ask />
    case 'device':
      return <Device skin={skin} />
    default:
      return null
  }
}
