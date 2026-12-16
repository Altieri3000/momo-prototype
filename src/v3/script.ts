/** Three showcase lines. Display copy is the brief's lowercase. Times follow the Alice recordings. */

export interface TimedWord {
  text: string
  start: number
  end: number
}

export interface Phrase {
  id: 1 | 2 | 3
  userWords: string[]
  /** Word index that starts the second line, matching the F1 listening still. */
  breakAt?: number
  /** Public path, under the Vite base. */
  src: string
  duration: number
  words: TimedWord[]
  /** How many leading words sit on the large speaking line. */
  leadCount: number
  leadSize: 'm' | 's'
}

function line(rows: [string, number, number][]): TimedWord[] {
  return rows.map(([text, start, end]) => ({ text, start, end }))
}

const reply1: TimedWord[] = line([
  ['three', 0, 0.313],
  ['things', 0.348, 0.604],
  ['came', 0.662, 0.871],
  ['out', 0.906, 1.057],
  ['of', 1.103, 1.161],
  ['it.', 1.231, 1.498],
  ['marco', 1.823, 2.183],
  ['needs', 2.241, 2.461],
  ['the', 2.496, 2.577],
  ['invoice', 2.624, 2.972],
  ['approved,', 3.007, 3.541],
  ['the', 3.657, 3.762],
  ['v2', 3.82, 4.214],
  ['frames', 4.272, 4.574],
  ['shared,', 4.598, 5.062],
  ['and', 5.271, 5.433],
  ['a', 5.492, 5.515],
  ['friday', 5.608, 5.991],
  ['demo', 6.072, 6.374],
  ['slot.', 6.42, 7.105],
])

const reply2: TimedWord[] = line([
  ['two', 0, 0.244],
  ['things', 0.313, 0.557],
  ['are', 0.592, 0.673],
  ['waiting', 0.697, 0.998],
  ['on', 1.045, 1.115],
  ['your', 1.184, 1.335],
  ['yes:', 1.405, 1.881],
  ['approve', 2.159, 2.635],
  ["marco's", 2.682, 3.088],
  ['invoice,', 3.158, 3.75],
  ['and', 3.901, 4.052],
  ['hold', 4.122, 4.307],
  ['friday', 4.365, 4.737],
  ['15:00', 4.818, 5.619],
  ['for', 5.654, 5.747],
  ['the', 5.793, 5.863],
  ['demo.', 5.921, 6.687],
])

const reply3: TimedWord[] = line([
  ['marco', 0, 0.395],
  ['wants', 0.453, 0.685],
  ['the', 0.731, 0.813],
  ['invoice', 0.894, 1.3],
  ['approved,', 1.324, 1.881],
  ['the', 1.974, 2.067],
  ['v2', 2.125, 2.519],
  ['frames', 2.601, 2.914],
  ['shared,', 2.961, 3.402],
  ['and', 3.576, 3.704],
  ['a', 3.762, 3.785],
  ['friday', 3.843, 4.168],
  ['slot', 4.214, 4.458],
  ['for', 4.505, 4.586],
  ['the', 4.632, 4.702],
  ['demo.', 4.748, 5.271],
  ['i', 5.654, 5.735],
  ['can', 5.828, 5.956],
  ['do', 6.002, 6.107],
  ['all', 6.165, 6.281],
  ['three.', 6.339, 7.059],
])

export const PHRASES: Phrase[] = [
  {
    id: 1,
    userWords: ['what', 'came', 'out', 'of', 'the', 'marco', 'call?'],
    breakAt: 5,
    src: 'v3/audio/reply-1.mp3',
    duration: 7.105,
    words: reply1,
    leadCount: 6,
    leadSize: 'm',
  },
  {
    id: 2,
    userWords: ["what's", 'pending?'],
    src: 'v3/audio/reply-2.mp3',
    duration: 6.687,
    words: reply2,
    leadCount: 7,
    leadSize: 'm',
  },
  {
    id: 3,
    userWords: ['recap'],
    src: 'v3/audio/reply-3.mp3',
    duration: 7.059,
    words: reply3,
    leadCount: 16,
    leadSize: 's',
  },
]

export function phraseAt(index: number): Phrase {
  const n = PHRASES.length
  return PHRASES[((index % n) + n) % n]
}

/** Words whose start has been reached. A small lead keeps the line with the voice. */
export function wordsHeard(words: TimedWord[], time: number): number {
  let n = 0
  for (const word of words) {
    if (word.start <= time + 0.04) n += 1
    else break
  }
  return n
}

export function joinHeard(words: TimedWord[], count: number): string {
  return words.slice(0, Math.max(0, Math.min(count, words.length))).map((word) => word.text).join(' ')
}
