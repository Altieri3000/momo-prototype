import { useEffect, useRef, useState } from 'react'
import { Listener } from '../speech'
import { asset, probeDuration, sleep, stage } from './audio'
import {
  answerTotalSeconds,
  boot,
  formatClock,
  guestTotalSeconds,
  reduce,
  type Action,
  type Band,
  type Screen,
  type Session,
  type Tab,
} from './flow'
import { matchUtterance } from './match'
import { Answers, Connected, Handoff, Home, Listening, Log, Pairing, Power, Team, Welcome, Working } from './screens'
import { useMeter } from './chrome'

const SETUP_KEY = 'momo-v2-setup'
const FRAMES: Record<string, Screen> = {
  welcome: 'welcome',
  o1: 'welcome',
  power: 'power',
  o2: 'power',
  pairing: 'pairing',
  o3: 'pairing',
  connected: 'connected',
  o4: 'connected',
  home: 'home',
  '01': 'home',
  listening: 'listening',
  '02': 'listening',
  working: 'working',
  '03': 'working',
  answers: 'answers',
  '04': 'answers',
  handoff: 'handoff',
  '05': 'handoff',
  log: 'log',
  '06': 'log',
  team: 'team',
  '07': 'team',
}

const AUDIO = {
  m01: () => asset('v2/audio/m-01-on-it.mp3'),
  m02: () => asset('v2/audio/m-02-answer.mp3'),
  m03: () => asset('v2/audio/m-03-confirm.mp3'),
  m04: () => asset('v2/audio/m-04-back.mp3'),
  p01: () => asset('v2/audio/p-01-loop-intro.mp3'),
  loop: () => asset('v2/audio/loop-92bpm.mp3'),
}

interface Durations {
  m02: number
  m03: number
  p01: number
  loop: number
}

const EMPTY_DURATIONS: Durations = { m02: 0, m03: 0, p01: 0, loop: 0 }

function readSetup(): boolean {
  try {
    return localStorage.getItem(SETUP_KEY) === '1'
  } catch {
    return false
  }
}

function writeSetup(): void {
  try {
    localStorage.setItem(SETUP_KEY, '1')
  } catch {
    /* private mode */
  }
}

function frameFromUrl(): Screen | null {
  const params = new URLSearchParams(window.location.search)
  if (params.has('reset')) {
    try {
      localStorage.removeItem(SETUP_KEY)
    } catch {
      /* ignore */
    }
    params.delete('reset')
    const next = params.toString()
    const path = `${window.location.pathname}${next ? `?${next}` : ''}`
    window.history.replaceState(null, '', path)
  }
  const frame = params.get('frame')
  if (!frame) return null
  return FRAMES[frame.toLowerCase()] ?? null
}

export default function App() {
  const freeze = useRef(frameFromUrl()).current
  const [session, setSession] = useState<Session>(() => boot(freeze ? true : readSetup()))
  const [durations, setDurations] = useState<Durations>(EMPTY_DURATIONS)
  const [clock, setClock] = useState(0)
  const [listenSeconds, setListenSeconds] = useState(0)
  const [scripted, setScripted] = useState(false)
  const [liveText, setLiveText] = useState('')
  const [heardReady, setHeardReady] = useState(false)
  const [replay, setReplay] = useState(0)
  const meter = useMeter()
  const sessionRef = useRef(session)
  sessionRef.current = session
  const durationsRef = useRef(durations)
  durationsRef.current = durations
  const auto = useRef(0)
  const clip = useRef(0)
  const scriptTimer = useRef(0)
  const holdingPointer = useRef(false)
  const scriptedRef = useRef(false)
  const liveRef = useRef('')
  const onSpeech = useRef<(text: string) => void>(() => undefined)
  const listenerRef = useRef<Listener | null>(null)
  const actions = useRef<{ hold: () => void; release: () => void }>({ hold: () => undefined, release: () => undefined })

  function dispatch(action: Action) {
    setSession((current) => {
      const next = reduce(current, action)
      if (!current.setupComplete && next.setupComplete) writeSetup()
      return next
    })
  }

  useEffect(() => {
    let gone = false
    void Promise.all([
      probeDuration(AUDIO.m02()),
      probeDuration(AUDIO.m03()),
      probeDuration(AUDIO.p01()),
      probeDuration(AUDIO.loop()),
    ]).then(([m02, m03, p01, loop]) => {
      if (!gone) setDurations({ m02, m03, p01, loop })
    })
    return () => {
      gone = true
    }
  }, [])

  useEffect(() => {
    const listener = new Listener()
    listener.onText = (text) => onSpeech.current(text)
    listenerRef.current = listener
    return () => {
      listener.stop()
    }
  }, [])

  useEffect(() => {
    if (freeze) return
    const screen = session.screen
    const listen =
      screen === 'listening' ||
      screen === 'connected' ||
      screen === 'working' ||
      (screen === 'answers' && heardReady) ||
      screen === 'handoff'
    if (!listen) {
      listenerRef.current?.stop()
      return
    }
    void stage.openMic()
    listenerRef.current?.start()
    return () => {
      listenerRef.current?.stop()
    }
  }, [session.screen, heardReady, freeze])

  useEffect(() => {
    onSpeech.current = (text) => {
      const screen = sessionRef.current.screen
      if (screen === 'listening') {
        liveRef.current = text
        setLiveText(text)
        if (matchUtterance(text, 'ask') === 'cancel') {
          stage.stop()
          dispatch({ type: 'cancel' })
        }
        return
      }
      if (screen === 'connected') {
        if (matchUtterance(text, 'check') !== 'empty') dispatch({ type: 'heard' })
        return
      }
      if (screen === 'working' && matchUtterance(text, 'cancel') === 'cancel') {
        stage.stop()
        dispatch({ type: 'cancel' })
        return
      }
      if (screen === 'answers') {
        const intent = matchUtterance(text, 'yesno')
        if (intent === 'yes') {
          stage.unlock()
          void stage.play(AUDIO.p01())
          dispatch({ type: 'allow' })
        }
        if (intent === 'no') {
          stage.stop()
          dispatch({ type: 'deny' })
        }
        return
      }
      if (screen === 'handoff' && matchUtterance(text, 'return') === 'return') {
        stage.unlock()
        void stage.play(AUDIO.m04())
        dispatch({ type: 'return' })
      }
    }
  })

  useEffect(() => {
    if (freeze || session.screen !== 'listening' || scripted) return
    const started = performance.now()
    const id = window.setInterval(() => {
      setListenSeconds(Math.floor((performance.now() - started) / 1000))
    }, 200)
    return () => window.clearInterval(id)
  }, [session.screen, scripted, freeze])

  useEffect(() => {
    if (freeze) return
    const id = ++auto.current
    const alive = () => auto.current === id
    const screen = session.screen
    const band = session.band
    const keepsMic = screen === 'listening' || screen === 'connected' || screen === 'working' || screen === 'answers' || screen === 'handoff'
    if (!keepsMic) stage.releaseMic()

    if (screen === 'working') {
      const started = performance.now()
      void (async () => {
        try {
          await stage.play(AUDIO.m01())
        } catch (err) {
          if (!alive() || (err as { name?: string })?.name === 'AbortError') return
        }
        if (!alive()) return
        const left = 4000 - (performance.now() - started)
        if (left > 0) await sleep(left)
        if (alive()) dispatch({ type: 'working-elapsed' })
      })()
    } else if (screen === 'answers') {
      setHeardReady(false)
      setClock(0)
      void (async () => {
        stage.offset = 0
        try {
          await stage.play(AUDIO.m02())
        } catch {
          if (!alive()) return
        }
        if (!alive()) return
        const m02 = durationsRef.current.m02 || stage.elapsed()
        stage.offset = m02
        try {
          await stage.play(AUDIO.m03())
        } catch {
          if (!alive()) return
        }
        if (!alive()) return
        setHeardReady(true)
      })()
    } else if (screen === 'handoff') {
      setClock(0)
      void (async () => {
        if (replay === 0) {
          stage.offset = 0
          try {
            await stage.play(AUDIO.p01())
          } catch {
            if (!alive()) return
          }
          if (!alive()) return
        }
        stage.offset = durationsRef.current.p01 || (replay === 0 ? stage.elapsed() : 0)
        try {
          await stage.play(AUDIO.loop())
        } catch {
          if (!alive()) return
        }
        if (alive()) dispatch({ type: 'return' })
      })()
    } else if (screen === 'home' && band === 'speaking') {
      stage.offset = 0
      void (async () => {
        try {
          await stage.play(AUDIO.m04())
        } catch {
          return
        }
        if (alive()) dispatch({ type: 'm04-ended' })
      })()
    }

    const ticking = screen === 'answers' || screen === 'handoff' || (screen === 'home' && band === 'speaking')
    let raf = 0
    if (ticking) {
      const tick = () => {
        setClock(stage.elapsed())
        raf = requestAnimationFrame(tick)
      }
      raf = requestAnimationFrame(tick)
    }

    return () => {
      if (auto.current === id) auto.current += 1
      cancelAnimationFrame(raf)
    }
  }, [session.screen, session.band, replay, freeze])

  useEffect(() => {
    if (freeze) return
    const down = (event: KeyboardEvent) => {
      if (event.code !== 'Space' || event.repeat) return
      if (event.target instanceof HTMLButtonElement) return
      if (sessionRef.current.screen !== 'home') return
      event.preventDefault()
      actions.current.hold()
    }
    const up = (event: KeyboardEvent) => {
      if (event.code !== 'Space') return
      if (sessionRef.current.screen !== 'listening') return
      event.preventDefault()
      actions.current.release()
    }
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    return () => {
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
    }
  }, [freeze])

  function arm() {
    stage.unlock()
    void stage.openMic()
    listenerRef.current?.start()
  }

  function hold() {
    if (sessionRef.current.screen !== 'home' || holdingPointer.current) return
    arm()
    liveRef.current = ''
    setLiveText('')
    scriptedRef.current = false
    setScripted(false)
    setListenSeconds(0)
    dispatch({ type: 'hold' })
    const end = () => {
      window.removeEventListener('pointerup', end)
      window.removeEventListener('pointercancel', end)
      holdingPointer.current = false
      release()
    }
    holdingPointer.current = true
    window.addEventListener('pointerup', end)
    window.addEventListener('pointercancel', end)
  }

  function release() {
    if (sessionRef.current.screen !== 'listening' || scriptedRef.current) return
    const said = liveRef.current
    if (matchUtterance(said, 'ask') === 'cancel') {
      stage.stop()
      dispatch({ type: 'cancel' })
      return
    }
    // Start the line in this gesture. The talk plate unmounts on press, so a
    // later effect would be outside the browser's audio unlock and stay silent.
    stage.unlock()
    void stage.play(AUDIO.m01())
    scriptedRef.current = true
    setScripted(true)
    window.clearTimeout(scriptTimer.current)
    scriptTimer.current = window.setTimeout(() => {
      scriptedRef.current = false
      setScripted(false)
      if (sessionRef.current.screen === 'listening') dispatch({ type: 'send' })
    }, 700)
  }

  function playList(files: string[]) {
    if (clip.current) {
      clip.current = 0
      stage.stop()
      return
    }
    const id = ++clip.current
    stage.unlock()
    void (async () => {
      for (const file of files) {
        if (clip.current !== id) return
        stage.offset = 0
        try {
          await stage.play(file)
        } catch {
          return
        }
      }
      if (clip.current === id) clip.current = 0
    })()
  }

  actions.current.hold = hold
  actions.current.release = release

  if (freeze) return <Freeze screen={freeze} />

  const answerTotal = answerTotalSeconds(durations.m02, durations.m03)
  const guestTotal = guestTotalSeconds(durations.p01, durations.loop)
  const micBins = meter.source === 'mic' ? meter.bins : undefined
  const outBins = meter.source === 'out' ? meter.bins : undefined
  const spoken = durations.m02 > 0 && clock >= durations.m02
    ? Number.POSITIVE_INFINITY
    : durations.m02 > 0
      ? Math.floor((clock / durations.m02) * ANSWER_WORDS)
      : 0

  const onTab = (tab: Tab) => {
    stage.stop()
    dispatch({ type: 'tab', tab })
  }

  return renderScreen(session.screen, session.band, {
    heard: session.heard,
    micBins,
    outBins,
    listenSeconds: formatClock(listenSeconds, true),
    scripted,
    liveText,
    clock: session.screen === 'answers' ? formatClock(Math.min(clock, answerTotal), false) : formatClock(Math.min(clock, guestTotal || clock), true),
    answerTotal: formatClock(answerTotal, false),
    guestTotal: formatClock(guestTotal, true),
    progress: answerTotal > 0 ? `${Math.min(100, (clock / answerTotal) * 100)}%` : '0%',
    spoken,
    hold,
    release,
    onTab,
    dispatch,
    replay: () => setReplay((n) => n + 1),
    playSession: () => playList([AUDIO.m02(), AUDIO.m03(), AUDIO.p01(), AUDIO.loop(), AUDIO.m04()]),
    playLoop: () => playList([AUDIO.p01(), AUDIO.loop()]),
    unlock: () => stage.unlock(),
    arm,
  })
}

const ANSWER_WORDS = 'Three threads came in. Content Creator handled two. One needs you: Marta wants a yes on the V2 frames.'.split(' ').length

interface View {
  heard: boolean
  micBins?: number[]
  outBins?: number[]
  listenSeconds: string
  scripted: boolean
  liveText: string
  clock: string
  answerTotal: string
  guestTotal: string
  progress: string
  spoken: number
  hold: () => void
  release: () => void
  onTab: (tab: Tab) => void
  dispatch: (action: Action) => void
  replay: () => void
  playSession: () => void
  playLoop: () => void
  unlock: () => void
  arm: () => void
}

function renderScreen(screen: Screen, band: Band, view: View) {
  if (screen === 'welcome') {
    return (
      <Welcome
        onSetup={() => { view.unlock(); view.dispatch({ type: 'setup' }) }}
        onSkip={() => { view.unlock(); view.dispatch({ type: 'already-paired' }) }}
      />
    )
  }
  if (screen === 'power') return <Power onNext={() => view.dispatch({ type: 'pulsing' })} />
  if (screen === 'pairing') {
    return (
      <Pairing
        onConnect={() => { view.arm(); view.dispatch({ type: 'connect' }) }}
        onMissing={() => view.dispatch({ type: 'inert' })}
      />
    )
  }
  if (screen === 'connected') {
    return <Connected heard={view.heard} bins={view.micBins} onDone={() => view.dispatch({ type: 'done' })} />
  }
  if (screen === 'home') {
    return <Home band={band} onHoldStart={view.hold} onHoldEnd={view.release} onTab={view.onTab} />
  }
  if (screen === 'listening') {
    return (
      <Listening
        seconds={view.listenSeconds}
        scripted={view.scripted}
        live={view.liveText}
        bins={view.micBins}
        onCancel={() => { stage.stop(); view.dispatch({ type: 'cancel' }) }}
        onSend={view.release}
      />
    )
  }
  if (screen === 'working') return <Working onTab={view.onTab} />
  if (screen === 'answers') {
    return (
      <Answers
        clock={view.clock}
        total={view.answerTotal}
        progress={view.progress}
        spoken={view.spoken}
        bins={view.outBins}
        onAllow={() => { view.unlock(); void stage.play(AUDIO.p01()); view.dispatch({ type: 'allow' }) }}
        onDeny={() => { stage.stop(); view.dispatch({ type: 'deny' }) }}
        onOpen={() => view.dispatch({ type: 'inert' })}
      />
    )
  }
  if (screen === 'handoff') {
    return (
      <Handoff
        clock={view.clock}
        total={view.guestTotal}
        bins={view.outBins}
        onBack={() => { view.unlock(); void stage.play(AUDIO.m04()); view.dispatch({ type: 'return' }) }}
        onReplay={() => { view.unlock(); void stage.play(AUDIO.loop()); view.replay() }}
        onAbleton={() => view.dispatch({ type: 'inert' })}
      />
    )
  }
  if (screen === 'log') {
    return (
      <Log
        onTab={view.onTab}
        onSession={view.playSession}
        onThreads={() => view.dispatch({ type: 'inert' })}
        onLoop={view.playLoop}
      />
    )
  }
  return <Team onTab={view.onTab} />
}

function Freeze({ screen }: { screen: Screen }) {
  useEffect(() => {
    document.documentElement.classList.add('still')
    return () => document.documentElement.classList.remove('still')
  }, [])
  const noop = () => undefined
  const onTab = () => undefined
  if (screen === 'welcome') return <Welcome onSetup={noop} onSkip={noop} />
  if (screen === 'power') return <Power onNext={noop} />
  if (screen === 'pairing') return <Pairing onConnect={noop} onMissing={noop} />
  if (screen === 'connected') return <Connected heard bins={undefined} onDone={noop} />
  if (screen === 'home') return <Home band="connected" onHoldStart={noop} onHoldEnd={noop} onTab={onTab} />
  if (screen === 'listening') {
    return <Listening seconds="00:07" scripted live="" onCancel={noop} onSend={noop} />
  }
  if (screen === 'working') return <Working onTab={onTab} />
  if (screen === 'answers') {
    return (
      <Answers
        clock="0:06"
        total="0:11"
        progress="192px"
        spoken="still"
        onAllow={noop}
        onDeny={noop}
        onOpen={noop}
      />
    )
  }
  if (screen === 'handoff') {
    return <Handoff clock="00:24" total="00:32" onBack={noop} onReplay={noop} onAbleton={noop} />
  }
  if (screen === 'log') return <Log onTab={onTab} onSession={noop} onThreads={noop} onLoop={noop} />
  return <Team onTab={onTab} />
}
