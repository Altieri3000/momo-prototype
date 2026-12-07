import { describe, expect, it } from 'vitest'
import { matchUtterance, normalize } from './match'

describe('normalize', () => {
  it('folds curly quotes and punctuation', () => {
    expect(normalize('Hey MoMo.')).toBe('hey momo')
    expect(normalize('It’s pulsing')).toBe('its pulsing')
    expect(normalize('catch-up')).toBe('catch up')
  })
})

describe('matchUtterance', () => {
  it('matches the morning ask by keyword', () => {
    expect(matchUtterance('What did I miss on Slack this morning?', 'ask')).toBe('ask')
    expect(matchUtterance('anything urgent before the call', 'ask')).toBe('ask')
    expect(matchUtterance('can you catch up my slack', 'ask')).toBe('ask')
    expect(matchUtterance('catchup', 'ask')).toBe('ask')
    expect(matchUtterance('hello there', 'ask')).toBe('miss')
    expect(matchUtterance('   ', 'ask')).toBe('empty')
  })

  it('does not treat lookalike words as keywords', () => {
    expect(matchUtterance('dismissal', 'ask')).toBe('miss')
    expect(matchUtterance('yesterday', 'yesno')).toBe('miss')
    expect(matchUtterance('know', 'yesno')).toBe('miss')
    expect(matchUtterance('playground', 'yesno')).toBe('miss')
  })

  it('matches yes and no on the answer screen', () => {
    expect(matchUtterance('Yes, ship it. Then play me the new loop.', 'yesno')).toBe('yes')
    expect(matchUtterance('yes', 'yesno')).toBe('yes')
    expect(matchUtterance('ship it', 'yesno')).toBe('yes')
    expect(matchUtterance('allow', 'yesno')).toBe('yes')
    expect(matchUtterance('play the loop', 'yesno')).toBe('yes')
    expect(matchUtterance('no', 'yesno')).toBe('no')
    expect(matchUtterance('deny', 'yesno')).toBe('no')
    expect(matchUtterance('no, do not play it', 'yesno')).toBe('no')
  })

  it('matches cancel and return only in those contexts', () => {
    expect(matchUtterance('cancel', 'ask')).toBe('cancel')
    expect(matchUtterance('please cancel that', 'cancel')).toBe('cancel')
    expect(matchUtterance('slack', 'cancel')).toBe('miss')
    expect(matchUtterance('MoMo', 'return')).toBe('return')
    expect(matchUtterance('back', 'return')).toBe('return')
    expect(matchUtterance('go back to momo', 'return')).toBe('return')
    expect(matchUtterance('producer', 'return')).toBe('miss')
  })

  it('treats any speech on the voice check as heard', () => {
    expect(matchUtterance('Hey MoMo', 'check')).toBe('hey')
    expect(matchUtterance('hello', 'check')).toBe('speech')
    expect(matchUtterance('', 'check')).toBe('empty')
  })
})
