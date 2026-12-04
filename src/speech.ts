type RecResultEvent = {
  resultIndex: number
  results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }>
}

type RecErrorEvent = { error?: string }

type Rec = {
  lang: string
  interimResults: boolean
  continuous: boolean
  maxAlternatives: number
  onresult: ((event: RecResultEvent) => void) | null
  onerror: ((event: RecErrorEvent) => void) | null
  onend: (() => void) | null
  start: () => void
  stop: () => void
  abort: () => void
}

type RecCtor = new () => Rec

function ctor(): RecCtor | null {
  const w = window as unknown as { SpeechRecognition?: RecCtor; webkitSpeechRecognition?: RecCtor }
  return w.SpeechRecognition || w.webkitSpeechRecognition || null
}

export class Listener {
  readonly supported: boolean
  private rec: Rec | null = null
  private active = false
  private denied = false
  text = ''
  onText: (text: string) => void = () => undefined
  onDenied: () => void = () => undefined

  constructor() {
    const Ctor = ctor()
    this.supported = !!Ctor
    if (!Ctor) return
    const rec = new Ctor()
    rec.lang = 'en-US'
    rec.interimResults = true
    rec.continuous = true
    rec.maxAlternatives = 1
    rec.onresult = (event) => {
      let finalText = ''
      let interim = ''
      for (let i = 0; i < event.results.length; i++) {
        const piece = event.results[i][0]?.transcript ?? ''
        if (event.results[i].isFinal) finalText += piece
        else interim += piece
      }
      this.text = `${finalText} ${interim}`.replace(/\s+/g, ' ').trim()
      this.onText(this.text)
    }
    rec.onerror = (event) => {
      const code = event.error || ''
      if (code === 'not-allowed' || code === 'service-not-allowed') {
        this.denied = true
        this.active = false
        this.onDenied()
      }
    }
    rec.onend = () => {
      if (!this.active || this.denied) return
      try {
        rec.start()
      } catch {
        /* already running, or iOS refused a restart */
      }
    }
    this.rec = rec
  }

  start(): void {
    if (!this.rec) return
    this.text = ''
    this.active = true
    this.denied = false
    try {
      this.rec.start()
    } catch {
      try {
        this.rec.stop()
        this.rec.start()
      } catch {
        /* start requires a gesture; the caller is one */
      }
    }
  }

  stop(): string {
    this.active = false
    try {
      this.rec?.stop()
    } catch {
      /* already stopped */
    }
    return this.text.trim()
  }
}
