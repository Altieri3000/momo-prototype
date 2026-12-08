export type ListenFor = 'ask' | 'yesno' | 'cancel' | 'return' | 'check'

export type Intent = 'ask' | 'yes' | 'no' | 'cancel' | 'return' | 'hey' | 'speech' | 'miss' | 'empty'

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

function hasPhrase(text: string, phrase: string): boolean {
  if (phrase.includes(' ')) return text.includes(phrase)
  return hasWord(text, phrase)
}

const ASK = ['slack', 'miss', 'urgent', 'catch up', 'catchup']
const YES = ['yes', 'ship it', 'allow', 'play', 'loop']
const NO = ['no', 'deny']

export function matchUtterance(raw: string, listenFor: ListenFor): Intent {
  const body = normalize(raw)
  if (!body) return 'empty'

  if (listenFor === 'check') {
    if (hasPhrase(body, 'hey momo') || body === 'momo' || body === 'hey') return 'hey'
    return 'speech'
  }

  if (listenFor === 'cancel') {
    return hasWord(body, 'cancel') ? 'cancel' : 'miss'
  }

  if (listenFor === 'return') {
    return hasWord(body, 'momo') || hasWord(body, 'back') ? 'return' : 'miss'
  }

  if (listenFor === 'ask') {
    if (hasWord(body, 'cancel')) return 'cancel'
    if (ASK.some((phrase) => hasPhrase(body, phrase))) return 'ask'
    return 'miss'
  }

  if (NO.some((phrase) => hasPhrase(body, phrase))) return 'no'
  if (YES.some((phrase) => hasPhrase(body, phrase))) return 'yes'
  return 'miss'
}
