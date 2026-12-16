import { useEffect, useReducer, useRef, useState } from 'react'
import { ReplyAudio, asset } from './audio'
import { PHONE, drawCloud, type Skin } from './cloud'
import { Header, StatusBar, TabBar, statusFor } from './chrome'
import { boot, hasTabs, reduce, type Action, type Screen, type Session, type Tab } from './flow'
import { phraseAt, wordsHeard } from './script'
import { Approvals, cloudFor, screenBody } from './screens'

const SETUP_KEY = 'momo-v3-setup'
const SKIN_KEY = 'momo-v3-skin'

const FRAME_SCREENS: Screen[] = [
  'pair',
  'permissions',
  'always',
  'home',
  'listening',
  'thinking',
  'speaking',
  'memory',
  'ask',
  'device',
]

interface Launch {
  session: Session
  sheet: boolean
  track: boolean
  freeze: boolean
  skin: Skin | null
}

function readSetup(): boolean {
  try {
    return localStorage.getItem(SETUP_KEY) === '1'
  } catch {
    return false
  }
}

function readLaunch(): Launch {
  const params = new URLSearchParams(window.location.search)
  if (params.has('reset')) {
    try {
      localStorage.removeItem(SETUP_KEY)
    } catch {
      /* private mode */
    }
    params.delete('reset')
    const next = params.toString()
    window.history.replaceState(null, '', `${window.location.pathname}${next ? `?${next}` : ''}`)
  }
  const rawPhrase = params.get('phrase')
  const phrase = rawPhrase ? Number(rawPhrase) - 1 : 0
  const skinParam = params.get('skin')
  const skin: Skin | null = skinParam === 'light' || skinParam === 'dark' ? skinParam : null
  const frame = params.get('frame')
  if (frame === 'track') {
    return { session: { ...boot(true, phrase), screen: 'memory' }, sheet: false, track: true, freeze: true, skin }
  }
  if (frame === 'approvals') {
    return { session: boot(true, phrase), sheet: true, track: false, freeze: true, skin }
  }
  if (frame && FRAME_SCREENS.includes(frame as Screen)) {
    const screen = frame as Screen
    const onboarding = screen === 'pair' || screen === 'permissions' || screen === 'always'
    return {
      session: { screen, setupComplete: !onboarding, phrase: boot(true, phrase).phrase },
      sheet: false,
      track: false,
      freeze: true,
      skin,
    }
  }
  return { session: boot(readSetup(), phrase), sheet: false, track: false, freeze: false, skin }
}

function storedSkin(): Skin {
  try {
    const stored = localStorage.getItem(SKIN_KEY)
    if (stored === 'light' || stored === 'dark') return stored
  } catch {
    /* private mode */
  }
  return 'dark'
}

function useScale() {
  const [scale, setScale] = useState(1)
  useEffect(() => {
    const measure = () => {
      const next = Math.min(1, (window.innerWidth - 16) / PHONE.w, (window.innerHeight - 72) / PHONE.h)
      setScale(next > 0 ? next : 1)
    }
    measure()
    window.addEventListener('resize', measure)
    return () => window.removeEventListener('resize', measure)
  }, [])
  return scale
}

export default function App() {
  const launch = useState(readLaunch)[0]
  const [session, dispatch] = useReducer(reduce, launch.session)
  const [skin, setSkin] = useState<Skin>(launch.skin ?? storedSkin())
  const [sheet, setSheet] = useState(launch.sheet)
  const [segment, setSegment] = useState<'contacts' | 'track'>(launch.track ? 'track' : 'contacts')
  const [heard, setHeard] = useState(0)
  const [said, setSaid] = useState(0)
  const audio = useRef<ReplyAudio | null>(null)
  if (!audio.current) audio.current = new ReplyAudio()
  const canvas = useRef<HTMLCanvasElement>(null)
  const scale = useScale()
  const freeze = launch.freeze
  const phrase = phraseAt(session.phrase)
  const sessionRef = useRef(session)
  sessionRef.current = session

  useEffect(() => {
    document.documentElement.dataset.skin = skin
    const theme = document.querySelector('meta[name="theme-color"]')
    if (theme) theme.setAttribute('content', skin === 'dark' ? '#010638' : '#F6F6F6')
    try {
      localStorage.setItem(SKIN_KEY, skin)
    } catch {
      /* private mode */
    }
  }, [skin])

  useEffect(() => {
    if (freeze || !session.setupComplete) return
    try {
      localStorage.setItem(SETUP_KEY, '1')
    } catch {
      /* private mode */
    }
  }, [session.setupComplete, freeze])

  useEffect(() => {
    const node = canvas.current
    if (!node) return
    const g = node.getContext('2d')
    if (!g) return
    let live = true
    let ready = false
    let armed = false
    void Promise.race([
      document.fonts.load('400 10px JBM'),
      new Promise((resolve) => window.setTimeout(resolve, 1500)),
    ]).then(() => {
      ready = true
    })
    const t0 = performance.now()
    let raf = 0
    const frame = (now: number) => {
      if (!live) return
      const screen = sessionRef.current.screen
      const speaking = screen === 'speaking'
      if (!speaking) armed = false
      const sample = speaking ? audio.current?.sample() : undefined
      if (sample && sample.level > 0.05) armed = true
      g.setTransform(1, 0, 0, 1, 0, 0)
      g.clearRect(0, 0, node.width, node.height)
      if (ready) {
        g.setTransform(PHONE.scale, 0, 0, PHONE.scale, 0, 0)
        const specs = cloudFor(screen)
        const level = speaking && armed ? sample?.level ?? 0 : 0
        for (const spec of specs) {
          drawCloud(g, skin, {
            ...spec,
            t: (now - t0) / 1000,
            voice: speaking && armed ? level : undefined,
            bins: speaking && armed ? sample?.bins : undefined,
          })
        }
      }
      raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)
    return () => {
      live = false
      cancelAnimationFrame(raf)
    }
  }, [skin])

  useEffect(() => {
    if (freeze || session.screen !== 'listening') {
      setHeard(0)
      return
    }
    const words = phraseAt(session.phrase).userWords
    setHeard(1)
    let count = 1
    const step = window.setInterval(() => {
      count += 1
      setHeard(Math.min(count, words.length))
      if (count >= words.length) window.clearInterval(step)
    }, 260)
    return () => window.clearInterval(step)
  }, [session.screen, session.phrase, freeze])

  useEffect(() => {
    if (freeze || session.screen !== 'listening') return
    const words = phraseAt(session.phrase).userWords
    if (heard < words.length) return
    const id = window.setTimeout(() => dispatch({ type: 'sent' }), 700)
    return () => window.clearTimeout(id)
  }, [session.screen, session.phrase, heard, freeze])

  useEffect(() => {
    if (freeze || session.screen !== 'thinking') return
    const id = window.setTimeout(() => dispatch({ type: 'ready' }), 1700)
    return () => window.clearTimeout(id)
  }, [session.screen, freeze])

  useEffect(() => {
    if (freeze || session.screen !== 'speaking') {
      setSaid(0)
      return
    }
    const line = phraseAt(session.phrase)
    const player = audio.current
    if (!player) return
    let live = true
    let failed = false
    const started = performance.now()
    setSaid(0)
    player.play(asset(line.src)).then(() => {
      if (live) dispatch({ type: 'spoken' })
    }).catch(() => {
      failed = true
      const left = Math.max(400, line.duration * 1000 - (performance.now() - started))
      window.setTimeout(() => {
        if (live) dispatch({ type: 'spoken' })
      }, left)
    })
    const id = window.setInterval(() => {
      if (!live) return
      const time = failed || player.currentTime < 0.02 ? (performance.now() - started) / 1000 : player.currentTime
      setSaid(wordsHeard(line.words, time))
    }, 40)
    return () => {
      live = false
      window.clearInterval(id)
      player.stop()
    }
  }, [session.screen, session.phrase, freeze])

  const act = (action: Action) => {
    try {
      audio.current?.unlock()
    } catch {
      /* playback still starts from the speaking step */
    }
    if (action.type === 'tab' || action.type === 'cancel') setSheet(false)
    dispatch(action)
  }

  const shownHeard = freeze && session.screen === 'listening' ? phrase.userWords.length : heard
  const shownSaid = freeze && session.screen === 'speaking' ? phrase.words.length : said
  const badge = hasTabs(session.screen) || sheet

  return (
    <div className={`stage ${skin}`}>
      <div className="skins" role="group" aria-label="Colour">
        <button type="button" className={skin === 'dark' ? 'on' : ''} onClick={() => setSkin('dark')}>Dark Midjourney</button>
        <button type="button" className={skin === 'light' ? 'on' : ''} onClick={() => setSkin('light')}>Light Nothing</button>
      </div>
      <div className="fit" style={{ width: PHONE.w * scale, height: PHONE.h * scale }}>
        <div className={`phone ${skin}`} data-screen={session.screen} data-freeze={freeze ? '1' : undefined} style={{ transform: `scale(${scale})` }}>
          <canvas ref={canvas} className="cloud" width={PHONE.w * PHONE.scale} height={PHONE.h * PHONE.scale} />
          <StatusBar badge={badge} onApprovals={() => badge && setSheet(true)} />
          <Header label={statusFor(session.screen)} />
          {screenBody(session.screen, skin, phrase, shownHeard, shownSaid, segment, {
            hey: () => act({ type: 'hey' }),
            sent: () => act({ type: 'sent' }),
            cancel: () => act({ type: 'cancel' }),
            cont: () => act({ type: 'continue' }),
            finish: () => act({ type: 'finish' }),
            segment: setSegment,
            close: () => setSheet(false),
          })}
          <TabBar screen={session.screen} onTab={(tab: Tab) => act({ type: 'tab', tab })} />
          {sheet && <Approvals onClose={() => setSheet(false)} />}
        </div>
      </div>
    </div>
  )
}
