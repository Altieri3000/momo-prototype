export type Screen =
  | 'welcome'
  | 'power'
  | 'pairing'
  | 'connected'
  | 'home'
  | 'listening'
  | 'working'
  | 'answers'
  | 'handoff'
  | 'log'
  | 'team'

export type Band = 'connected' | 'listening' | 'thinking' | 'speaking'

export type Tab = 'home' | 'log' | 'team'

export interface Session {
  screen: Screen
  setupComplete: boolean
  band: Band
  heard: boolean
}

export type Action =
  | { type: 'setup' }
  | { type: 'already-paired' }
  | { type: 'pulsing' }
  | { type: 'connect' }
  | { type: 'heard' }
  | { type: 'done' }
  | { type: 'hold' }
  | { type: 'send' }
  | { type: 'cancel' }
  | { type: 'working-elapsed' }
  | { type: 'allow' }
  | { type: 'deny' }
  | { type: 'return' }
  | { type: 'm04-ended' }
  | { type: 'tab'; tab: Tab }
  | { type: 'inert' }

export const WELCOME: Session = {
  screen: 'welcome',
  setupComplete: false,
  band: 'connected',
  heard: false,
}

export function boot(setupComplete: boolean): Session {
  if (!setupComplete) return { ...WELCOME }
  return { screen: 'home', setupComplete: true, band: 'connected', heard: false }
}

export function hasTabs(screen: Screen): boolean {
  return screen === 'home' || screen === 'working' || screen === 'log' || screen === 'team'
}

const TAB_SCREEN: Record<Tab, Screen> = {
  home: 'home',
  log: 'log',
  team: 'team',
}

function homeConnected(state: Session): Session {
  return { ...state, screen: 'home', band: 'connected', heard: false }
}

export function reduce(state: Session, action: Action): Session {
  switch (action.type) {
    case 'inert':
      return state
    case 'setup':
      if (state.screen !== 'welcome') return state
      return { ...state, screen: 'power' }
    case 'already-paired':
      if (state.screen !== 'welcome') return state
      return { ...homeConnected(state), setupComplete: true }
    case 'pulsing':
      if (state.screen !== 'power') return state
      return { ...state, screen: 'pairing' }
    case 'connect':
      if (state.screen !== 'pairing') return state
      return { ...state, screen: 'connected', heard: false }
    case 'heard':
      if (state.screen !== 'connected') return state
      return { ...state, heard: true }
    case 'done':
      if (state.screen !== 'connected') return state
      return { ...homeConnected(state), setupComplete: true }
    case 'hold':
      if (state.screen !== 'home') return state
      return { ...state, screen: 'listening', band: 'listening' }
    case 'send':
      if (state.screen !== 'listening') return state
      return { ...state, screen: 'working', band: 'thinking' }
    case 'cancel':
      if (state.screen !== 'listening' && state.screen !== 'working') return state
      return homeConnected(state)
    case 'working-elapsed':
      if (state.screen !== 'working') return state
      return { ...state, screen: 'answers', band: 'speaking' }
    case 'allow':
      if (state.screen !== 'answers') return state
      return { ...state, screen: 'handoff', band: 'speaking' }
    case 'deny':
      if (state.screen !== 'answers') return state
      return homeConnected(state)
    case 'return':
      if (state.screen !== 'handoff') return state
      return { ...state, screen: 'home', band: 'speaking', heard: false }
    case 'm04-ended':
      if (state.screen !== 'home' || state.band !== 'speaking') return state
      return { ...state, screen: 'log', band: 'connected' }
    case 'tab': {
      if (!hasTabs(state.screen)) return state
      const screen = TAB_SCREEN[action.tab]
      if (screen === state.screen && state.band === 'connected') return state
      return { ...state, screen, band: 'connected', heard: false }
    }
    default:
      return state
  }
}

/** Display total for 04. 10.1s of speech is the frame's 0:11. */
export function answerTotalSeconds(m02: number, m03: number): number {
  if (!Number.isFinite(m02) || !Number.isFinite(m03) || m02 + m03 <= 0) return 11
  return Math.ceil(m02 + m03 - 1e-3)
}

/** Display total for 05. Read from the files; never a hard-coded loop length. */
export function guestTotalSeconds(intro: number, loop: number): number {
  if (!Number.isFinite(intro) || !Number.isFinite(loop) || intro + loop <= 0) return 0
  return Math.ceil(intro + loop - 1e-3)
}

export function formatClock(seconds: number, padMinutes: boolean): string {
  const whole = Math.max(0, Math.floor(seconds))
  const minutes = Math.floor(whole / 60)
  const remain = whole % 60
  const mm = padMinutes ? String(minutes).padStart(2, '0') : String(minutes)
  return `${mm}:${String(remain).padStart(2, '0')}`
}
