import { describe, expect, it } from 'vitest'
import { PAIR, boot, reduce, type Session } from './flow'
import { PHRASES, phraseAt, wordsHeard } from './script'

function go(actions: Parameters<typeof reduce>[1][], start: Session = PAIR): Session {
  return actions.reduce(reduce, start)
}

describe('connection', () => {
  it('starts on pair until setup is stored', () => {
    expect(boot(false).screen).toBe('pair')
    expect(boot(true)).toMatchObject({ screen: 'home', setupComplete: true, phrase: 0 })
  })

  it('walks pair, permissions, always listening, then home', () => {
    const session = go([{ type: 'continue' }, { type: 'continue' }, { type: 'finish' }])
    expect(session).toMatchObject({ screen: 'home', setupComplete: true })
  })

  it('ignores continue once the conversation screens are up', () => {
    const home = boot(true)
    expect(reduce(home, { type: 'continue' })).toBe(home)
    expect(reduce(home, { type: 'finish' })).toBe(home)
  })
})

describe('transcription', () => {
  const home = boot(true)

  it('plays the three phrases in order, then cycles', () => {
    let session = home
    const seen: number[] = []
    for (let i = 0; i < 4; i++) {
      seen.push(session.phrase)
      session = go([{ type: 'hey' }, { type: 'sent' }, { type: 'ready' }, { type: 'spoken' }], session)
      expect(session.screen).toBe('home')
    }
    expect(seen).toEqual([0, 1, 2, 0])
  })

  it('does not advance the phrase when the line is cancelled', () => {
    const listening = reduce(home, { type: 'hey' })
    expect(reduce(listening, { type: 'cancel' })).toMatchObject({ screen: 'home', phrase: 0 })
    const thinking = reduce(listening, { type: 'sent' })
    expect(reduce(thinking, { type: 'cancel' })).toMatchObject({ screen: 'home', phrase: 0 })
    const speaking = reduce(thinking, { type: 'ready' })
    expect(reduce(speaking, { type: 'cancel' })).toMatchObject({ screen: 'home', phrase: 0 })
  })

  it('leaves a tab without counting the phrase', () => {
    const listening = reduce(home, { type: 'hey' })
    expect(reduce(listening, { type: 'tab', tab: 'device' })).toMatchObject({ screen: 'device', phrase: 0 })
  })

  it('keeps onboarding free of tabs', () => {
    expect(reduce(PAIR, { type: 'tab', tab: 'ask' })).toBe(PAIR)
  })
})

describe('phrases', () => {
  it('points each reply at its own file and follows the word times', () => {
    expect(PHRASES.map((phrase) => phrase.src)).toEqual([
      'v3/audio/reply-1.mp3',
      'v3/audio/reply-2.mp3',
      'v3/audio/reply-3.mp3',
    ])
    expect(phraseAt(0).userWords.join(' ')).toBe('what came out of the marco call?')
    expect(phraseAt(1).userWords.join(' ')).toBe("what's pending?")
    expect(phraseAt(2).userWords.join(' ')).toBe('recap')
    const first = phraseAt(0)
    expect(wordsHeard(first.words, 0)).toBe(1)
    expect(wordsHeard(first.words, 1)).toBe(4)
    expect(wordsHeard(first.words, 1.27)).toBe(6)
    expect(wordsHeard(first.words, first.duration)).toBe(first.words.length)
    expect(first.words.slice(0, first.leadCount).map((word) => word.text).join(' ')).toBe('three things came out of it.')
    expect(phraseAt(1).words.map((word) => word.text).join(' ')).toBe(
      "two things are waiting on your yes: approve marco's invoice, and hold friday 15:00 for the demo.",
    )
    expect(phraseAt(2).words.map((word) => word.text).join(' ')).toBe(
      'marco wants the invoice approved, the v2 frames shared, and a friday slot for the demo. i can do all three.',
    )
  })
})
