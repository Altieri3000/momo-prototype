import { describe, expect, it } from 'vitest'
import {
  WELCOME,
  answerTotalSeconds,
  boot,
  formatClock,
  guestTotalSeconds,
  hasTabs,
  reduce,
  type Session,
} from './flow'

function go(actions: Parameters<typeof reduce>[1][], start: Session = WELCOME): Session {
  return actions.reduce(reduce, start)
}

describe('boot', () => {
  it('starts on welcome until setup is stored', () => {
    expect(boot(false).screen).toBe('welcome')
    expect(boot(true)).toMatchObject({ screen: 'home', setupComplete: true, band: 'connected' })
  })
})

describe('setup', () => {
  it('walks O1 to O4 and lands on home', () => {
    const session = go([
      { type: 'setup' },
      { type: 'pulsing' },
      { type: 'connect' },
      { type: 'heard' },
      { type: 'done' },
    ])
    expect(session).toMatchObject({ screen: 'home', setupComplete: true, band: 'connected', heard: false })
  })

  it('skips to home when a band is already paired', () => {
    expect(reduce(WELCOME, { type: 'already-paired' })).toMatchObject({
      screen: 'home',
      setupComplete: true,
      band: 'connected',
    })
  })

  it('keeps the unlisted-band button inert', () => {
    const pairing = go([{ type: 'setup' }, { type: 'pulsing' }])
    expect(pairing.screen).toBe('pairing')
    expect(reduce(pairing, { type: 'inert' })).toBe(pairing)
  })

  it('hides the heard line until speech arrives', () => {
    const connected = go([{ type: 'setup' }, { type: 'pulsing' }, { type: 'connect' }])
    expect(connected.heard).toBe(false)
    expect(reduce(connected, { type: 'heard' }).heard).toBe(true)
  })
})

describe('conversation', () => {
  const home = boot(true)

  it('holds to listen, sends to working, then answers', () => {
    const listening = reduce(home, { type: 'hold' })
    expect(listening).toMatchObject({ screen: 'listening', band: 'listening' })
    const working = reduce(listening, { type: 'send' })
    expect(working).toMatchObject({ screen: 'working', band: 'thinking' })
    expect(reduce(working, { type: 'working-elapsed' })).toMatchObject({
      screen: 'answers',
      band: 'speaking',
    })
  })

  it('cancels from listening or working back to a silent home', () => {
    const listening = reduce(home, { type: 'hold' })
    expect(reduce(listening, { type: 'cancel' })).toMatchObject({ screen: 'home', band: 'connected' })
    const working = reduce(listening, { type: 'send' })
    expect(reduce(working, { type: 'cancel' })).toMatchObject({ screen: 'home', band: 'connected' })
  })

  it('allows the handoff and returns home speaking, then opens the log', () => {
    const answers = go([{ type: 'hold' }, { type: 'send' }, { type: 'working-elapsed' }], home)
    const handoff = reduce(answers, { type: 'allow' })
    expect(handoff).toMatchObject({ screen: 'handoff', band: 'speaking' })
    const back = reduce(handoff, { type: 'return' })
    expect(back).toMatchObject({ screen: 'home', band: 'speaking' })
    expect(reduce(back, { type: 'm04-ended' })).toMatchObject({ screen: 'log', band: 'connected' })
  })

  it('denies back to home with no speaking state', () => {
    const answers = go([{ type: 'hold' }, { type: 'send' }, { type: 'working-elapsed' }], home)
    expect(reduce(answers, { type: 'deny' })).toMatchObject({ screen: 'home', band: 'connected' })
  })

  it('ignores a late working timer after the user has left', () => {
    const working = go([{ type: 'hold' }, { type: 'send' }], home)
    const team = reduce(working, { type: 'tab', tab: 'team' })
    expect(team.screen).toBe('team')
    expect(reduce(team, { type: 'working-elapsed' })).toBe(team)
  })

  it('does not open the log when home is not speaking', () => {
    expect(reduce(home, { type: 'm04-ended' })).toBe(home)
  })
})

describe('tabs', () => {
  const home = boot(true)

  it('shows the tab bar only on home, working, log, and team', () => {
    expect(hasTabs('home')).toBe(true)
    expect(hasTabs('working')).toBe(true)
    expect(hasTabs('log')).toBe(true)
    expect(hasTabs('team')).toBe(true)
    expect(hasTabs('listening')).toBe(false)
    expect(hasTabs('answers')).toBe(false)
    expect(hasTabs('handoff')).toBe(false)
    expect(hasTabs('welcome')).toBe(false)
  })

  it('switches log and team from home and ignores tabs on the talk screens', () => {
    expect(reduce(home, { type: 'tab', tab: 'log' }).screen).toBe('log')
    expect(reduce(home, { type: 'tab', tab: 'team' }).screen).toBe('team')
    const listening = reduce(home, { type: 'hold' })
    expect(reduce(listening, { type: 'tab', tab: 'team' })).toBe(listening)
    const answers = go([{ type: 'hold' }, { type: 'send' }, { type: 'working-elapsed' }], home)
    expect(reduce(answers, { type: 'tab', tab: 'log' })).toBe(answers)
  })
})

describe('clocks', () => {
  it('formats the answer and guest timers', () => {
    expect(formatClock(6, false)).toBe('0:06')
    expect(formatClock(11, false)).toBe('0:11')
    expect(formatClock(24, true)).toBe('00:24')
    expect(formatClock(32, true)).toBe('00:32')
    expect(answerTotalSeconds(7.654, 2.456)).toBe(11)
    expect(guestTotalSeconds(3.056, 25.051)).toBe(29)
    expect(guestTotalSeconds(3, 29)).toBe(32)
  })
})
