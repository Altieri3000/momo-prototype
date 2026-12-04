export type AgentId = 'sloth' | 'huddle' | 'pixel' | 'pharell'
export type SpeakerId = AgentId | 'you' | 'momo'

export type Led =
  | 'idle'
  | 'wake'
  | 'listening'
  | 'thinking'
  | 'speaking'
  | 'recording'
  | 'urgent'
  | 'muted'
  | 'privacy'

export type Phase = 'idle' | 'wake' | 'listening' | 'thinking' | 'speaking'
export type Tab = 'home' | 'timeline' | 'projects' | 'settings'
export type Scenario = 'A' | 'B' | 'C' | 'D' | 'E'
export type Prompt = 'send' | 'thread' | 'session'
export type Tone = 'idle' | 'user' | 'agent' | 'music'

export interface Agent {
  id: AgentId
  name: string
  short: string
  color: string
  role: string
  voice: string
  blurb: string
}

export const AGENTS: Record<AgentId, Agent> = {
  sloth: {
    id: 'sloth',
    name: 'Super Sloth',
    short: 'SLOTH',
    color: '#8eb4ff',
    role: 'Mail + calendar',
    voice: 'Sarah',
    blurb: 'Morning, inbox, calendar, reminders. Routes everyone else.',
  },
  huddle: {
    id: 'huddle',
    name: 'Mr Huddle',
    short: 'HUDDLE',
    color: '#c4b5fd',
    role: 'Slack',
    voice: 'Daniel',
    blurb: 'Threads, mentions, replies. #altar-design lives here.',
  },
  pixel: {
    id: 'pixel',
    name: 'Pixel',
    short: 'PIXEL',
    color: '#f0c36a',
    role: 'Figma',
    voice: 'Jessica',
    blurb: 'Frames, mood, reviews. Takes a loop and starts directions.',
  },
  pharell: {
    id: 'pharell',
    name: 'Pharell',
    short: 'PHARELL',
    color: '#f0a0c0',
    role: 'Music · Ableton',
    voice: 'Roger',
    blurb: 'Clips, loops, bounces. Scene 2, 128 BPM.',
  },
}

export interface BubbleItem {
  kind: 'bubble'
  id: string
  speaker: SpeakerId
  text: string
  time: string
  cue?: string
  live?: boolean
}

export interface CalendarItem {
  kind: 'calendar'
  id: string
}

export interface HandoffItem {
  kind: 'handoff'
  id: string
  from: AgentId
  to: AgentId
  phase: 'active' | 'done'
}

export interface AbletonItem {
  kind: 'ableton'
  id: string
  hats: 'original' | 'darker'
  loop: boolean
}

export interface LinkItem {
  kind: 'link'
  id: string
  title: string
  meta: string
  time: string
}

export interface DraftItem {
  kind: 'draft'
  id: string
  state: 'reading' | 'sent' | 'cancelled'
}

export interface AudioItem {
  kind: 'audio'
  id: string
  title: string
  meta: string
  time: string
}

export interface PlayingItem {
  kind: 'playing'
  id: string
  title: string
  startedAt: number
}

export interface MailItem {
  kind: 'mail'
  id: string
  from: string
  body: string
}

export interface ThreadItem {
  kind: 'thread'
  id: string
  channel: string
  body: string
}

export type FeedItem =
  | BubbleItem
  | CalendarItem
  | HandoffItem
  | AbletonItem
  | LinkItem
  | DraftItem
  | AudioItem
  | PlayingItem
  | MailItem
  | ThreadItem

export interface MemoryItem {
  id: string
  at: number
  session: boolean
  agent: SpeakerId
  kind: string
  title: string
  detail: string
  scenario?: Scenario
}

export interface LogItem {
  id: string
  at: number
  scenario?: Scenario
  you: string
  reply: string
  agent: SpeakerId
}

export interface Flags {
  morning: boolean
  calendar: boolean
  mail: boolean
  slack: boolean
  hats: boolean
  loop: boolean
  pixel: boolean
  email: boolean
  drafted: boolean
  sent: boolean
  acid: boolean
  studio: boolean
}

export const EMPTY_FLAGS: Flags = {
  morning: false,
  calendar: false,
  mail: false,
  slack: false,
  hats: false,
  loop: false,
  pixel: false,
  email: false,
  drafted: false,
  sent: false,
  acid: false,
  studio: false,
}

export type Effect =
  | 'calendar'
  | 'handoff-huddle'
  | 'handoff-huddle-done'
  | 'ableton-dark'
  | 'ableton-loop'
  | 'handoff-pixel'
  | 'handoff-pixel-done'
  | 'link-pixel'
  | 'mail-kina'
  | 'draft'
  | 'draft-sent'
  | 'draft-cancel'
  | 'audio-acid'
  | 'playing'
  | 'thread'
  | 'memory-pixel-session'
  | 'memory-pixel-sample'
  | 'memory-session-keep'

export interface Beat {
  speaker: SpeakerId
  cue?: string
  tts?: string
  earcon?: 'knock' | 'glass' | 'tick' | 'hats'
  hold?: number
  led?: Led
  tone?: Tone
  title: string
  subtitle: string
  bubble?: string
  time?: string
  effects?: Effect[]
  flag?: keyof Flags
  prompt?: Prompt | null
}

export interface Intent {
  id: string
  scenario: Scenario
  chip: string
  say: string
  userTime: string
  mode: string
  flow: string
  phrases: string[]
  keys: string[]
  beats: (ctx: MatchCtx) => Beat[]
  flag?: keyof Flags
}

export interface MatchCtx {
  awaitingSend: boolean
  lastPrompt: Prompt | null
  pixel: boolean
  studio: boolean
}

export type Match =
  | { type: 'empty' }
  | { type: 'wake' }
  | { type: 'privacy' }
  | { type: 'forget' }
  | { type: 'mute' }
  | { type: 'unmute' }
  | { type: 'miss'; heard: string }
  | { type: 'hint'; heard: string; text: string }
  | { type: 'intent'; id: string; heard: string }

export const SEED_MEMORY: MemoryItem[] = [
  {
    id: 'seed-techno',
    at: Date.now() - 1000 * 60 * 60 * 26,
    session: false,
    agent: 'pharell',
    kind: 'AUDIO',
    title: 'Techno Drums 128, 16-beat clip',
    detail: 'Pharell · Studio_3000 · sample',
  },
  {
    id: 'seed-acid',
    at: Date.now() - 1000 * 60 * 60 * 20,
    session: false,
    agent: 'pharell',
    kind: 'AUDIO',
    title: 'Acid Am 128, bars 1–8 bounce',
    detail: 'Pharell · Studio_3000 · Tuesday',
  },
  {
    id: 'seed-cover',
    at: Date.now() - 1000 * 60 * 60 * 48,
    session: false,
    agent: 'pixel',
    kind: 'FRAME',
    title: 'Altar cover study',
    detail: 'Pixel · sample · last saved output',
  },
]
