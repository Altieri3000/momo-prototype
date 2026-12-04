import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { asset, isGestureBlock, speak, stage } from './audio'
import { MISS_LINE, matchUtterance } from './match'
import { intentById, suggestedId } from './script'
import { Listener } from './speech'
import {
  AGENTS,
  EMPTY_FLAGS,
  SEED_MEMORY,
  type Effect,
  type FeedItem,
  type Flags,
  type Intent,
  type Led,
  type LogItem,
  type MatchCtx,
  type MemoryItem,
  type Phase,
  type Prompt,
  type SpeakerId,
  type Tab,
  type Tone,
} from './types'

export interface DemoApi {
  booted: boolean
  phase: Phase
  led: Led
  tone: Tone
  title: string
  subtitle: string
  flow: string | null
  modeLine: string
  active: SpeakerId | null
  feed: FeedItem[]
  live: string
  latch: boolean
  muted: boolean
  privacy: boolean
  recordingCue: boolean
  awaitingSend: boolean
  flags: Flags
  memory: MemoryItem[]
  log: LogItem[]
  micState: 'unknown' | 'ok' | 'denied' | 'unsupported'
  inAppBrowser: boolean
  audioBlocked: boolean
  tab: Tab
  filter: string
  caption: { meta: string; text: string } | null
  suggested: string
  boot: () => void
  tapBand: () => void
  talkDown: () => void
  talkUp: () => void
  chip: (id: string) => void
  typed: (text: string) => void
  reset: () => void
  toggleMute: () => void
  togglePrivacy: () => void
  toggleRecording: () => void
  forget: () => void
  setTab: (tab: Tab) => void
  setFilter: (filter: string) => void
  resumeAudio: () => void
  openTimeline: (filter?: string) => void
}

const DemoContext = createContext<DemoApi | null>(null)

export function useDemoApi(): DemoApi {
  const api = useContext(DemoContext)
  if (!api) throw new Error('Demo context missing')
  return api
}

export { DemoContext }

function nid(): string {
  return Math.random().toString(36).slice(2, 9)
}

function clock(): string {
  return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false })
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, ms))
}

function metaFor(speaker: SpeakerId, cue?: string): string {
  const name = speaker === 'you' ? 'YOU' : speaker === 'momo' ? 'MOMO' : AGENTS[speaker].name.toUpperCase()
  return cue ? `${name} · ${cue}` : name
}

function speechSupported(): boolean {
  const w = window as unknown as { SpeechRecognition?: unknown; webkitSpeechRecognition?: unknown }
  return !!(w.SpeechRecognition || w.webkitSpeechRecognition)
}

export function useDemo(): DemoApi {
  const [booted, setBooted] = useState(false)
  const [phase, setPhase] = useState<Phase>('idle')
  const [led, setLed] = useState<Led>('idle')
  const [tone, setTone] = useState<Tone>('idle')
  const [title, setTitle] = useState('MoMo.')
  const [subtitle, setSubtitle] = useState('Hold to talk · or tap a prompt')
  const [flow, setFlow] = useState<string | null>(null)
  const [modeLine, setModeLine] = useState('Walking · ear gets what needs you')
  const [active, setActive] = useState<SpeakerId | null>(null)
  const [feed, setFeed] = useState<FeedItem[]>([])
  const [live, setLive] = useState('')
  const [latch, setLatch] = useState(false)
  const [muted, setMuted] = useState(false)
  const [privacy, setPrivacy] = useState(false)
  const [recordingCue, setRecordingCue] = useState(false)
  const [awaitingSend, setAwaitingSend] = useState(false)
  const [flags, setFlags] = useState<Flags>(EMPTY_FLAGS)
  const [memory, setMemory] = useState<MemoryItem[]>(() => [...SEED_MEMORY])
  const [log, setLog] = useState<LogItem[]>([])
  const [micState, setMicState] = useState<'unknown' | 'ok' | 'denied' | 'unsupported'>(speechSupported() ? 'unknown' : 'unsupported')
  const [audioBlocked, setAudioBlocked] = useState(false)
  const [tab, setTab] = useState<Tab>('home')
  const [filter, setFilter] = useState('all')
  const [caption, setCaption] = useState<{ meta: string; text: string } | null>(null)
  const [inAppBrowser] = useState(() => {
    const ua = navigator.userAgent
    return /iPad|iPhone|iPod/.test(ua) && /CriOS|FxiOS|EdgiOS|OPiOS|GSA|Instagram|FBAN/.test(ua)
  })

  const runRef = useRef(0)
  const phaseRef = useRef<Phase>('idle')
  const flagsRef = useRef<Flags>(EMPTY_FLAGS)
  const awaitingRef = useRef(false)
  const promptRef = useRef<Prompt | null>(null)
  const privacyRef = useRef(false)
  const mutedRef = useRef(false)
  const recordingRef = useRef(false)
  const liveRef = useRef('')
  const feedIds = useRef<Record<string, string>>({})
  const listenerRef = useRef<Listener | null>(null)
  const latched = useRef(false)
  const downAt = useRef(0)
  const silenceTimer = useRef(0)
  const maxTimer = useRef(0)
  const finishing = useRef(false)
  const listenGen = useRef(0)
  const resumeWait = useRef<((ok: boolean) => void) | null>(null)
  const bootedRef = useRef(false)
  const finishRef = useRef<() => void>(() => undefined)
  const onDeniedRef = useRef<() => void>(() => undefined)
  const talkDownRef = useRef<() => void>(() => undefined)
  const talkUpRef = useRef<() => void>(() => undefined)

  const setPhaseSafe = (next: Phase) => {
    phaseRef.current = next
    setPhase(next)
  }

  const idleLed = (): Led => {
    if (mutedRef.current) return 'muted'
    if (awaitingRef.current) return 'urgent'
    if (privacyRef.current) return 'privacy'
    return 'idle'
  }

  const markFlag = (key: keyof Flags) => {
    flagsRef.current = { ...flagsRef.current, [key]: true }
    setFlags(flagsRef.current)
  }

  const getCtx = (): MatchCtx => ({
    awaitingSend: awaitingRef.current,
    lastPrompt: promptRef.current,
    pixel: flagsRef.current.pixel,
    studio: flagsRef.current.studio,
  })

  const push = (item: FeedItem) => setFeed((items) => [...items, item])

  const patch = (key: string, fn: (item: FeedItem) => FeedItem) => {
    const id = feedIds.current[key]
    if (!id) return
    setFeed((items) => items.map((item) => (item.id === id ? fn(item) : item)))
  }

  const ensure = (key: string, factory: () => FeedItem) => {
    if (feedIds.current[key]) return
    const item = factory()
    feedIds.current[key] = item.id
    push(item)
  }

  const remember = (partial: Omit<MemoryItem, 'id' | 'at' | 'session'> & { session?: boolean }) => {
    if (privacyRef.current) return
    const title = partial.title
    setMemory((items) => {
      if (items.some((item) => item.session && item.title === title)) return items
      return [{ id: nid(), at: Date.now(), session: true, ...partial }, ...items]
    })
  }

  const applyEffect = (effect: Effect) => {
    if (effect === 'calendar') {
      ensure('calendar', () => ({ kind: 'calendar', id: nid() }))
      remember({ agent: 'sloth', kind: 'CALENDAR', title: 'Studio block 14:00 · Call 16:30', detail: 'Today · sample', scenario: 'A' })
    } else if (effect === 'mail-kina') {
      ensure('mail', () => ({ kind: 'mail', id: nid(), from: 'Kina Records (sample)', body: 'Asking for dates. The rest can wait.' }))
      remember({ agent: 'sloth', kind: 'MAIL', title: 'Kina Records is asking for dates', detail: 'Inbox · 2 need you · sample', scenario: 'A' })
    } else if (effect === 'handoff-huddle') {
      ensure('handoff-huddle', () => ({ kind: 'handoff', id: nid(), from: 'sloth', to: 'huddle', phase: 'active' }))
    } else if (effect === 'handoff-huddle-done') {
      patch('handoff-huddle', (item) => (item.kind === 'handoff' ? { ...item, phase: 'done' } : item))
    } else if (effect === 'ableton-dark') {
      markFlag('studio')
      if (!feedIds.current.ableton) ensure('ableton', () => ({ kind: 'ableton', id: nid(), hats: 'darker', loop: false }))
      else patch('ableton', (item) => (item.kind === 'ableton' ? { ...item, hats: 'darker' } : item))
      remember({ agent: 'pharell', kind: 'CLIP', title: 'Scene 2 · darker hats from bar 9', detail: 'Clip armed · 128 BPM · sample', scenario: 'B' })
    } else if (effect === 'ableton-loop') {
      markFlag('studio')
      if (!feedIds.current.ableton) ensure('ableton', () => ({ kind: 'ableton', id: nid(), hats: 'darker', loop: true }))
      else patch('ableton', (item) => (item.kind === 'ableton' ? { ...item, hats: 'darker', loop: true } : item))
      remember({ agent: 'pharell', kind: 'LOOP', title: 'Looping bars 9–16', detail: 'Scene 2 · darker hats', scenario: 'B' })
    } else if (effect === 'handoff-pixel') {
      ensure('handoff-pixel', () => ({ kind: 'handoff', id: nid(), from: 'pharell', to: 'pixel', phase: 'active' }))
    } else if (effect === 'handoff-pixel-done') {
      patch('handoff-pixel', (item) => (item.kind === 'handoff' ? { ...item, phase: 'done' } : item))
    } else if (effect === 'link-pixel') {
      ensure('link-pixel', () => ({
        kind: 'link',
        id: nid(),
        title: 'Handoff: loop → Pixel, cover mood',
        meta: 'Pharell → Pixel · sample',
        time: 'Today 14:24',
      }))
    } else if (effect === 'draft') {
      if (!feedIds.current.draft) ensure('draft', () => ({ kind: 'draft', id: nid(), state: 'reading' }))
      else patch('draft', (item) => (item.kind === 'draft' ? { ...item, state: 'reading' } : item))
      awaitingRef.current = true
      setAwaitingSend(true)
      promptRef.current = 'send'
    } else if (effect === 'draft-sent') {
      patch('draft', (item) => (item.kind === 'draft' ? { ...item, state: 'sent' } : item))
      awaitingRef.current = false
      setAwaitingSend(false)
      promptRef.current = null
      remember({ agent: 'sloth', kind: 'SENT', title: "Reply to Kina Records · I'm in", detail: 'Sent · sample · haptic tick', scenario: 'D' })
      navigator.vibrate?.(18)
    } else if (effect === 'draft-cancel') {
      patch('draft', (item) => (item.kind === 'draft' ? { ...item, state: 'cancelled' } : item))
      awaitingRef.current = false
      setAwaitingSend(false)
      promptRef.current = null
    } else if (effect === 'audio-acid') {
      ensure('audio-acid', () => ({
        kind: 'audio',
        id: nid(),
        title: 'Acid Am 128, bars 1–8 bounce',
        meta: 'Pharell · Studio_3000 · sample',
        time: 'Tue 19:02',
      }))
    } else if (effect === 'playing') {
      const startedAt = performance.now()
      if (!feedIds.current.playing) ensure('playing', () => ({ kind: 'playing', id: nid(), title: 'Acid Am 128 · bars 1–8', startedAt }))
      else patch('playing', (item) => (item.kind === 'playing' ? { ...item, startedAt } : item))
      remember({ agent: 'pharell', kind: 'AUDIO', title: 'Acid Am 128, bars 1–8', detail: 'From Tuesday · playing', scenario: 'E' })
    } else if (effect === 'thread') {
      push({
        kind: 'thread',
        id: nid(),
        channel: '#altar-design',
        body: '“Can we take the button radius from 8 to 12?” Second thread is handoff-chip padding.',
      })
      remember({ agent: 'huddle', kind: 'THREAD', title: 'Button radius · #altar-design', detail: '8 → 12 · sample', scenario: 'A' })
    } else if (effect === 'memory-pixel-session') {
      remember({ agent: 'pixel', kind: 'FRAME', title: 'Cover mood directions', detail: 'From the loop · on your phone', scenario: 'C' })
    } else if (effect === 'memory-pixel-sample') {
      push({
        kind: 'link',
        id: nid(),
        title: 'Altar cover study',
        meta: 'Pixel · sample · last saved output',
        time: 'Earlier',
      })
    } else if (effect === 'memory-session-keep') {
      remember({ agent: 'pharell', kind: 'SESSION', title: "Acid loop in tonight's session", detail: 'Scene 2 · bars 1–8', scenario: 'E' })
    }
  }

  const settle = (token: number) => {
    if (token !== runRef.current) return
    setPhaseSafe('idle')
    setTone('idle')
    setLed(idleLed())
    setActive(null)
    stage.source = 'idle'
  }

  const saySystem = async (text: string, heard?: string) => {
    listenGen.current += 1
    const token = ++runRef.current
    listenerRef.current?.stop()
    stage.stop()
    if (heard) push({ kind: 'bubble', id: nid(), speaker: 'you', text: heard, time: clock() })
    push({ kind: 'bubble', id: nid(), speaker: 'momo', text, time: clock() })
    setCaption({ meta: 'MOMO', text })
    setTab('home')
    setPhaseSafe('speaking')
    setLed(privacyRef.current && !mutedRef.current ? 'privacy' : 'speaking')
    setTone('agent')
    setTitle('MoMo.')
    setSubtitle('Band')
    setActive('momo')
    await speak(text)
    settle(token)
  }

  const playCue = async (cue: string, token: number): Promise<boolean> => {
    const url = asset(`audio/${cue}.mp3`)
    for (let attempt = 0; attempt < 2; attempt++) {
      if (token !== runRef.current) return false
      try {
        await stage.play(url)
        return true
      } catch (err) {
        if (token !== runRef.current) return false
        const name = (err as { name?: string }).name
        if (name === 'AbortError') return false
        if (!isGestureBlock(err)) return true
        setAudioBlocked(true)
        const ok = await new Promise<boolean>((resolve) => {
          resumeWait.current = resolve
        })
        setAudioBlocked(false)
        if (!ok || token !== runRef.current) return false
      }
    }
    return true
  }

  const runIntent = async (intent: Intent, heard: string) => {
    listenGen.current += 1
    const token = ++runRef.current
    listenerRef.current?.stop()
    latched.current = false
    setLatch(false)
    finishing.current = false
    stage.stop()
    window.speechSynthesis?.cancel()
    setAudioBlocked(false)
    setTab('home')
    const beats = intent.beats(getCtx())
    push({ kind: 'bubble', id: nid(), speaker: 'you', text: heard, time: intent.userTime })
    let logId = ''
    if (!privacyRef.current) {
      logId = nid()
      setLog((items) => [...items, { id: logId, at: Date.now(), scenario: intent.scenario, you: heard, reply: '…', agent: beats[0]?.speaker ?? 'momo' }])
    }
    setFlow(intent.flow)
    setModeLine(intent.mode)
    setPhaseSafe('thinking')
    setLed('thinking')
    setTone('idle')
    setTitle('Thinking...')
    setSubtitle('Routing')
    setActive(beats[0]?.speaker ?? 'momo')
    setCaption({ meta: 'MOMO', text: 'Thinking...' })
    await sleep(520)
    if (token !== runRef.current) return

    for (const beat of beats) {
      if (token !== runRef.current) return
      for (const effect of beat.effects ?? []) applyEffect(effect)
      if (beat.prompt !== undefined) {
        promptRef.current = beat.prompt
      }
      if (beat.flag) markFlag(beat.flag)
      setTitle(beat.title)
      setSubtitle(beat.subtitle)
      setActive(beat.speaker)
      if (beat.bubble) {
        push({ kind: 'bubble', id: nid(), speaker: beat.speaker, text: beat.bubble, time: beat.time || clock(), cue: beat.cue })
        if (logId) {
          const spoken = beat.bubble
          const who = beat.speaker
          setLog((items) => items.map((item) => (item.id === logId ? { ...item, reply: spoken, agent: who } : item)))
        }
        setCaption({ meta: metaFor(beat.speaker, beat.cue), text: beat.bubble })
      }
      const speaking = !!(beat.cue || beat.tts || beat.earcon)
      setTone(beat.tone ?? (speaking ? 'agent' : 'idle'))
      setLed(beat.led ?? (speaking ? 'speaking' : 'thinking'))
      setPhaseSafe(speaking ? 'speaking' : 'thinking')
      if (beat.cue) {
        const ok = await playCue(beat.cue, token)
        if (!ok || token !== runRef.current) return
      }
      if (beat.tts && token === runRef.current) await speak(beat.tts)
      if (beat.earcon && token === runRef.current) await stage.earcon(beat.earcon)
      if (beat.hold && token === runRef.current) await sleep(beat.hold)
      if (token !== runRef.current) return
      await sleep(160)
    }
    if (token !== runRef.current) return
    if (intent.flag) markFlag(intent.flag)
    settle(token)
  }

  const runHeard = async (text: string) => {
    const result = matchUtterance(text, getCtx())
    if (result.type === 'empty') {
      settle(++runRef.current)
      return
    }
    if (result.type === 'wake') {
      latched.current = true
      setLatch(true)
      beginListen({ wake: true })
      return
    }
    if (result.type === 'privacy') {
      privacyRef.current = true
      setPrivacy(true)
      await saySystem('Private mode. Nothing from here is kept.', text)
      setLed('privacy')
      return
    }
    if (result.type === 'forget') {
      const cutoff = Date.now() - 60_000
      setMemory((items) => items.filter((item) => !item.session || item.at < cutoff))
      setLog((items) => items.filter((item) => item.at < cutoff))
      await saySystem('Forgot the last minute.', text)
      return
    }
    if (result.type === 'mute') {
      mutedRef.current = true
      setMuted(true)
      await saySystem('Muted. Tap the mic, or use a prompt.', text)
      setLed('muted')
      return
    }
    if (result.type === 'unmute') {
      mutedRef.current = false
      setMuted(false)
      await saySystem('Listening again.', text)
      return
    }
    if (result.type === 'hint') {
      await saySystem(result.text, text)
      return
    }
    if (result.type === 'miss') {
      await saySystem(MISS_LINE, text)
      return
    }
    await runIntent(intentById(result.id), text)
  }

  const stopListenTimers = () => {
    window.clearTimeout(silenceTimer.current)
    window.clearTimeout(maxTimer.current)
  }

  const finishListen = () => {
    if (finishing.current) return
    if (phaseRef.current !== 'listening' && phaseRef.current !== 'wake') return
    finishing.current = true
    latched.current = false
    setLatch(false)
    stopListenTimers()
    const gen = listenGen.current
    window.setTimeout(() => {
      if (listenGen.current !== gen) {
        finishing.current = false
        return
      }
      const text = (listenerRef.current?.stop() || liveRef.current).trim()
      stage.releaseMic()
      liveRef.current = ''
      setLive('')
      finishing.current = false
      if (!text) {
        setPhaseSafe('idle')
        setTone('idle')
        setLed(idleLed())
        setTitle('MoMo.')
        setSubtitle('Hold to talk · or tap a prompt')
        setCaption(null)
        setActive(null)
        return
      }
      void runHeard(text)
    }, 280)
  }
  finishRef.current = finishListen

  const beginListen = (opts?: { wake?: boolean }) => {
    if (mutedRef.current) {
      void saySystem('Muted. Tap the mic to listen again, or use a prompt.')
      return
    }
    listenGen.current += 1
    runRef.current += 1
    stage.stop()
    window.speechSynthesis?.cancel()
    setAudioBlocked(false)
    setTab('home')
    finishing.current = false
    liveRef.current = ''
    setLive('')
    setPhaseSafe('listening')
    setTone('user')
    setTitle('Listening...')
    setSubtitle(opts?.wake ? 'Wake word' : 'Follow-up window · no name needed')
    setActive('you')
    setCaption({ meta: 'YOU · LIVE', text: 'Listening…' })
    setLed(opts?.wake ? 'wake' : recordingRef.current ? 'recording' : 'listening')
    if (opts?.wake) {
      window.setTimeout(() => {
        if (phaseRef.current === 'listening') setLed(recordingRef.current ? 'recording' : 'listening')
      }, 640)
    }
    const listener = listenerRef.current
    if (!listener?.supported) setMicState('unsupported')
    else listener.start()
    stage.openMic().then(
      () => setMicState((state) => (state === 'denied' ? state : 'ok')),
      (err: { name?: string }) => {
        if (err?.name === 'NotAllowedError' || err?.name === 'PermissionDeniedError') setMicState('denied')
      },
    )
    stopListenTimers()
    maxTimer.current = window.setTimeout(() => finishRef.current(), 12000)
  }

  onDeniedRef.current = () => {
    setMicState('denied')
    latched.current = false
    setLatch(false)
    if (phaseRef.current === 'listening') {
      setPhaseSafe('idle')
      setLed(idleLed())
      setTone('idle')
      setTitle('MoMo.')
      setSubtitle('Hold to talk · or tap a prompt')
      setCaption(null)
      setActive(null)
    }
  }

  useEffect(() => {
    const listener = new Listener()
    listener.onText = (text) => {
      liveRef.current = text
      setLive(text)
      if (latched.current && text) {
        window.clearTimeout(silenceTimer.current)
        silenceTimer.current = window.setTimeout(() => finishRef.current(), 1700)
      }
    }
    listener.onDenied = () => onDeniedRef.current()
    listenerRef.current = listener
    if (!listener.supported) setMicState('unsupported')
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.code !== 'Space' || event.repeat) return
      const el = event.target as HTMLElement | null
      if (el?.closest('input, textarea')) return
      if (el?.closest('button') && !el.closest('[data-testid=talk]')) return
      event.preventDefault()
      talkDownRef.current()
    }
    const onKeyUp = (event: KeyboardEvent) => {
      if (event.code !== 'Space') return
      const el = event.target as HTMLElement | null
      if (el?.closest('input, textarea')) return
      if (el?.closest('button') && !el.closest('[data-testid=talk]')) return
      event.preventDefault()
      talkUpRef.current()
    }
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)
    return () => {
      listener.stop()
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
    }
  }, [])

  const boot = () => {
    stage.unlock()
    if (bootedRef.current) return
    bootedRef.current = true
    setBooted(true)
    window.speechSynthesis?.getVoices()
    window.setTimeout(() => stage.preload(), 80)
  }

  const tapBand = () => {
    stage.unlock()
    if (!bootedRef.current) boot()
    latched.current = true
    setLatch(true)
    beginListen({ wake: true })
  }

  const talkDown = () => {
    stage.unlock()
    if (!bootedRef.current) boot()
    downAt.current = performance.now()
    if (latched.current) return
    beginListen()
  }

  const talkUp = () => {
    const dt = performance.now() - downAt.current
    if (latched.current) {
      finishRef.current()
      return
    }
    if (phaseRef.current !== 'listening') return
    if (dt < 280) {
      latched.current = true
      setLatch(true)
      return
    }
    finishRef.current()
  }

  talkDownRef.current = talkDown
  talkUpRef.current = talkUp

  const chip = (id: string) => {
    stage.unlock()
    if (!bootedRef.current) boot()
    if ((id === 'd-send' || id === 'd-cancel') && !awaitingRef.current) {
      void runHeard(id === 'd-send' ? 'send' : 'cancel')
      return
    }
    const intent = intentById(id)
    void runIntent(intent, intent.say)
  }

  const typed = (text: string) => {
    stage.unlock()
    if (!bootedRef.current) boot()
    void runHeard(text)
  }

  const reset = () => {
    listenGen.current += 1
    runRef.current += 1
    resumeWait.current?.(false)
    resumeWait.current = null
    listenerRef.current?.stop()
    stage.stop()
    window.speechSynthesis?.cancel()
    stopListenTimers()
    latched.current = false
    finishing.current = false
    feedIds.current = {}
    flagsRef.current = { ...EMPTY_FLAGS }
    awaitingRef.current = false
    promptRef.current = null
    privacyRef.current = false
    mutedRef.current = false
    setMuted(false)
    setPrivacy(false)
    setAwaitingSend(false)
    setFlags({ ...EMPTY_FLAGS })
    setFeed([])
    setLog([])
    setMemory([...SEED_MEMORY])
    setAudioBlocked(false)
    setLive('')
    setLatch(false)
    setFlow(null)
    setModeLine('Walking · ear gets what needs you')
    setTitle('MoMo.')
    setSubtitle('Hold to talk · or tap a prompt')
    setActive(null)
    setCaption(null)
    setPhaseSafe('idle')
    setLed('idle')
    setTone('idle')
    setTab('home')
    setFilter('all')
  }

  const toggleMute = () => {
    const next = !mutedRef.current
    mutedRef.current = next
    setMuted(next)
    if (next) {
      listenerRef.current?.stop()
      latched.current = false
      setLatch(false)
      if (phaseRef.current === 'listening') {
        setPhaseSafe('idle')
        setTone('idle')
      }
      setLed('muted')
    } else if (phaseRef.current === 'idle') setLed(idleLed())
  }

  const togglePrivacy = () => {
    const next = !privacyRef.current
    privacyRef.current = next
    setPrivacy(next)
    if (phaseRef.current === 'idle') setLed(idleLed())
  }

  const toggleRecording = () => {
    const next = !recordingRef.current
    recordingRef.current = next
    setRecordingCue(next)
    if (phaseRef.current === 'listening') setLed(next ? 'recording' : 'listening')
  }

  const forget = () => {
    const cutoff = Date.now() - 60_000
    setMemory((items) => items.filter((item) => !item.session || item.at < cutoff))
    setLog((items) => items.filter((item) => item.at < cutoff))
    push({ kind: 'bubble', id: nid(), speaker: 'momo', text: 'Forgot the last minute.', time: clock() })
  }

  const resumeAudio = () => {
    stage.unlock()
    setAudioBlocked(false)
    const wait = resumeWait.current
    resumeWait.current = null
    wait?.(true)
  }

  const openTimeline = (next?: string) => {
    setTab('timeline')
    if (next) setFilter(next)
  }

  const suggested = suggestedId({ ...flags, awaitingSend })

  return {
    booted,
    phase,
    led,
    tone,
    title,
    subtitle,
    flow,
    modeLine,
    active,
    feed,
    live,
    latch,
    muted,
    privacy,
    recordingCue,
    awaitingSend,
    flags,
    memory,
    log,
    micState,
    inAppBrowser,
    audioBlocked,
    tab,
    filter,
    caption,
    suggested,
    boot,
    tapBand,
    talkDown,
    talkUp,
    chip,
    typed,
    reset,
    toggleMute,
    togglePrivacy,
    toggleRecording,
    forget,
    setTab,
    setFilter,
    resumeAudio,
    openTimeline,
  }
}

export function DemoProvider({ children }: { children: ReactNode }) {
  const api = useDemo()
  return <DemoContext.Provider value={api}>{children}</DemoContext.Provider>
}
