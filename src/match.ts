import { INTENTS } from './script'
import type { Match, MatchCtx } from './types'

export function normalize(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/[’‘]/g, "'")
    .replace(/'/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function hasWord(text: string, word: string): boolean {
  const escaped = word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  return new RegExp(`(?:^|\\s)${escaped}(?:\\s|$)`).test(text)
}

function phraseScore(body: string, phrase: string): number {
  if (!phrase) return 0
  if (phrase.includes(' ')) {
    if (body === phrase) return 240 + phrase.length
    if (body.includes(phrase)) return 140 + phrase.length
    return 0
  }
  if (body === phrase) return 220 + phrase.length
  if (hasWord(body, phrase)) return 100 + phrase.length
  return 0
}

const MISS_FLOOR = 28

export function matchUtterance(raw: string, ctx: MatchCtx): Match {
  let body = normalize(raw)
  if (!body) return { type: 'empty' }

  body = body.replace(/^(hey|ok|okay)\s+/, '')
  if (/^(momo|wake|wake up|hey band)$/.test(body)) return { type: 'wake' }
  if (body.startsWith('momo ')) body = body.slice(5).trim()
  if (!body) return { type: 'wake' }

  if (/\bdont save\b/.test(body) || /\bdo not save\b/.test(body) || body === 'private mode' || body === 'private' || body === 'privacy') {
    return { type: 'privacy' }
  }
  if (/\bforget the last\b/.test(body) || /\bforget last\b/.test(body) || body === 'forget that' || body === 'forget') {
    return { type: 'forget' }
  }
  if (/^(mute|be quiet|hush)$/.test(body)) return { type: 'mute' }
  if (/^(unmute|listen again)$/.test(body)) return { type: 'unmute' }

  if (/^(send|send it|send the email|send the draft|yes send)$/.test(body)) {
    if (ctx.awaitingSend) return { type: 'intent', id: 'd-send', heard: body }
    return {
      type: 'hint',
      heard: body,
      text: 'Nothing is waiting to send. Draft the Kina reply, or say send the loop to Pixel.',
    }
  }

  if (/^(cancel|dont send|do not send|never mind|nevermind)$/.test(body)) {
    if (ctx.awaitingSend) return { type: 'intent', id: 'd-cancel', heard: body }
    return { type: 'hint', heard: body, text: 'Nothing to cancel.' }
  }

  if (/^(yes|yeah|yep|yup|go ahead|do it|sure)$/.test(body) || body === 'read it' || body === 'read it out') {
    if (ctx.lastPrompt === 'send' && /^(yes|yeah|yep|yup|go ahead|do it|sure)$/.test(body)) {
      return { type: 'intent', id: 'd-send', heard: body }
    }
    if (ctx.lastPrompt === 'thread' && (body === 'read it' || body === 'read it out' || /^(yes|yeah|yep|yup|go ahead|do it|sure)$/.test(body))) {
      return { type: 'intent', id: 'a-thread', heard: body }
    }
    if (ctx.lastPrompt === 'session' && /^(yes|yeah|yep|yup|go ahead|do it|sure|keep it)$/.test(body)) {
      return { type: 'intent', id: 'e-keep', heard: body }
    }
  }

  if (body === 'loop' || body === 'loop it' || body === 'loop that') {
    if (ctx.studio) return { type: 'intent', id: 'b-loop', heard: body }
    return {
      type: 'hint',
      heard: body,
      text: 'Loop the last 8 bars, or play the acid loop from Tuesday.',
    }
  }

  if (body === 'pixel' || body === 'hey pixel') {
    return { type: 'intent', id: ctx.pixel ? 'e-retrieve' : 'c-pixel', heard: body }
  }

  if (body === 'sloth' || body === 'super sloth') {
    return {
      type: 'hint',
      heard: body,
      text: 'Sloth has mail and the calendar. Try “what’s today”, or “read the email from Kina”.',
    }
  }
  if (body === 'pharell') {
    return {
      type: 'hint',
      heard: body,
      text: 'Pharell is on the session. Try “darker hats from bar 9”, “loop the last 8”, or “play the acid loop from Tuesday”.',
    }
  }

  let bestId = ''
  let best = 0
  for (const intent of INTENTS) {
    if (intent.id === 'd-send' || intent.id === 'd-cancel') continue
    let score = 0
    for (const phrase of intent.phrases) score = Math.max(score, phraseScore(body, phrase))
    if (score === 0) {
      for (const key of intent.keys) {
        if (hasWord(body, key)) score = Math.max(score, 18 + key.length * 3)
      }
    }
    if (intent.id === 'a-thread' && ctx.lastPrompt !== 'thread') score = 0
    if (intent.id === 'e-keep' && ctx.lastPrompt !== 'session') score = 0
    if (score > best) {
      best = score
      bestId = intent.id
    }
  }

  if (!bestId || best < MISS_FLOOR) return { type: 'miss', heard: body }
  return { type: 'intent', id: bestId, heard: body }
}

export const MISS_LINE =
  "Didn't catch that. Try mail, calendar, Slack, Figma, or Ableton — or tap a prompt."
