import { describe, expect, it } from 'vitest'
import { matchUtterance } from './match'
import type { MatchCtx } from './types'

const idle: MatchCtx = { awaitingSend: false, lastPrompt: null, pixel: false, studio: false }
const draft: MatchCtx = { ...idle, awaitingSend: true, lastPrompt: 'send' }

function id(raw: string, ctx: MatchCtx = idle) {
  const result = matchUtterance(raw, ctx)
  return result.type === 'intent' ? result.id : result.type
}

describe('matchUtterance', () => {
  it('routes the scripted lines', () => {
    expect(id("Sloth, what's today?")).toBe('a-morning')
    expect(id("what's today")).toBe('a-morning')
    expect(id('MoMo, what’s today?')).toBe('a-morning')
    expect(id("what's on my calendar")).toBe('a-calendar')
    expect(id('calendar')).toBe('a-calendar')
    expect(id('any mail')).toBe('a-mail')
    expect(id('email')).toBe('a-mail')
    expect(id('What about Slack?')).toBe('a-slack')
    expect(id('huddle')).toBe('a-slack')
    expect(id('button radius')).toBe('a-slack')
    expect(id('Pharell, darker hats from bar 9.')).toBe('b-hats')
    expect(id('darker hats from bar nine')).toBe('b-hats')
    expect(id('ableton')).toBe('b-hats')
    expect(id('Loop the last 8 bars.')).toBe('b-loop')
    expect(id('loop the last eight bars')).toBe('b-loop')
    expect(id('Pharell, send this loop to Pixel for the cover mood.')).toBe('c-pixel')
    expect(id('figma')).toBe('c-pixel')
    expect(id('Read me the email from Kina Records.')).toBe('d-read')
    expect(id('kina')).toBe('d-read')
    expect(id("Reply that I'm in, but draft it.")).toBe('d-draft')
    expect(id('Play the acid loop from Tuesday.')).toBe('e-acid')
    expect(id('what did Pixel make')).toBe('e-retrieve')
  })

  it('keeps send and pixel apart', () => {
    expect(id('send')).toBe('hint')
    expect(id('Send.')).toBe('hint')
    expect(id('send', draft)).toBe('d-send')
    expect(id('yes', draft)).toBe('d-send')
    expect(id('send this loop to pixel')).toBe('c-pixel')
    expect(id('send to pixel', draft)).toBe('c-pixel')
    expect(id('cancel', draft)).toBe('d-cancel')
    expect(id('cancel')).toBe('hint')
  })

  it('uses follow-up context', () => {
    const thread: MatchCtx = { ...idle, lastPrompt: 'thread' }
    const session: MatchCtx = { ...idle, lastPrompt: 'session' }
    expect(id('read it out', thread)).toBe('a-thread')
    expect(id('yes', thread)).toBe('a-thread')
    expect(id('yes', session)).toBe('e-keep')
    expect(id('read it out')).toBe('miss')
    expect(id('loop', { ...idle, studio: true })).toBe('b-loop')
    expect(id('loop')).toBe('hint')
    expect(id('pixel')).toBe('c-pixel')
    expect(id('pixel', { ...idle, pixel: true })).toBe('e-retrieve')
  })

  it('handles wake, privacy, and misses', () => {
    expect(id('MoMo')).toBe('wake')
    expect(id('hey momo')).toBe('wake')
    expect(id('ok MoMo')).toBe('wake')
    expect(id("don't save this")).toBe('privacy')
    expect(id('forget the last minute')).toBe('forget')
    expect(id('mute')).toBe('mute')
    expect(id("what's the weather")).toBe('miss')
    expect(id('hello there')).toBe('miss')
    expect(id('order a pizza')).toBe('miss')
    expect(id('   ')).toBe('empty')
    expect(id('sloth')).toBe('hint')
    expect(id('pharell')).toBe('hint')
  })
})
