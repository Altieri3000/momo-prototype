export type Screen =
  | 'pair'
  | 'permissions'
  | 'always'
  | 'home'
  | 'listening'
  | 'thinking'
  | 'speaking'
  | 'memory'
  | 'ask'
  | 'device'

export type Tab = 'home' | 'memory' | 'ask' | 'device'

export interface Session {
  screen: Screen
  setupComplete: boolean
  /** Index of the phrase the next conversation will play. Cycles 0 → 1 → 2 → 0. */
  phrase: number
}

export type Action =
  | { type: 'continue' }
  | { type: 'finish' }
  | { type: 'hey' }
  | { type: 'sent' }
  | { type: 'ready' }
  | { type: 'spoken' }
  | { type: 'cancel' }
  | { type: 'tab'; tab: Tab }
  | { type: 'reset' }

export const PAIR: Session = { screen: 'pair', setupComplete: false, phrase: 0 }

const PHRASES = 3

export function boot(setupComplete: boolean, phrase = 0): Session {
  const next = ((phrase % PHRASES) + PHRASES) % PHRASES
  if (!setupComplete) return { screen: 'pair', setupComplete: false, phrase: next }
  return { screen: 'home', setupComplete: true, phrase: next }
}

export function hasTabs(screen: Screen): boolean {
  return (
    screen === 'home' ||
    screen === 'listening' ||
    screen === 'thinking' ||
    screen === 'speaking' ||
    screen === 'memory' ||
    screen === 'ask' ||
    screen === 'device'
  )
}

const TAB_SCREEN: Record<Tab, Screen> = {
  home: 'home',
  memory: 'memory',
  ask: 'ask',
  device: 'device',
}

export function reduce(state: Session, action: Action): Session {
  switch (action.type) {
    case 'reset':
      return { ...PAIR }
    case 'continue':
      if (state.screen === 'pair') return { ...state, screen: 'permissions' }
      if (state.screen === 'permissions') return { ...state, screen: 'always' }
      return state
    case 'finish':
      if (state.screen !== 'always') return state
      return { ...state, screen: 'home', setupComplete: true }
    case 'hey':
      if (state.screen !== 'home') return state
      return { ...state, screen: 'listening' }
    case 'sent':
      if (state.screen !== 'listening') return state
      return { ...state, screen: 'thinking' }
    case 'ready':
      if (state.screen !== 'thinking') return state
      return { ...state, screen: 'speaking' }
    case 'spoken':
      if (state.screen !== 'speaking') return state
      return { ...state, screen: 'home', phrase: (state.phrase + 1) % PHRASES }
    case 'cancel':
      if (state.screen !== 'listening' && state.screen !== 'thinking' && state.screen !== 'speaking') return state
      return { ...state, screen: 'home' }
    case 'tab': {
      if (!hasTabs(state.screen)) return state
      const screen = TAB_SCREEN[action.tab]
      if (screen === state.screen) return state
      return { ...state, screen }
    }
    default:
      return state
  }
}
