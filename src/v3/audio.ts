/** Plays one MoMo reply and reports its loudness for the text cloud. */

const BARS = 41

export function asset(path: string): string {
  const base = import.meta.env.BASE_URL || '/'
  return `${base}${path.replace(/^\//, '')}`
}

function silentWav(): string {
  const sampleRate = 8000
  const samples = 400
  const buffer = new ArrayBuffer(44 + samples * 2)
  const view = new DataView(buffer)
  const write = (offset: number, text: string) => {
    for (let i = 0; i < text.length; i++) view.setUint8(offset + i, text.charCodeAt(i))
  }
  write(0, 'RIFF')
  view.setUint32(4, 36 + samples * 2, true)
  write(8, 'WAVE')
  write(12, 'fmt ')
  view.setUint32(16, 16, true)
  view.setUint16(20, 1, true)
  view.setUint16(22, 1, true)
  view.setUint32(24, sampleRate, true)
  view.setUint32(28, sampleRate * 2, true)
  view.setUint16(32, 2, true)
  view.setUint16(34, 16, true)
  write(36, 'data')
  view.setUint32(40, samples * 2, true)
  let binary = ''
  const bytes = new Uint8Array(buffer)
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i])
  return `data:audio/wav;base64,${btoa(binary)}`
}

const SILENCE = silentWav()

export class ReplyAudio {
  private el: HTMLAudioElement | null = null
  private ctx: AudioContext | null = null
  private analyser: AnalyserNode | null = null
  private time = new Uint8Array(1024)
  private freq = new Uint8Array(128)
  private wired = false
  private playing = false
  private unlocked = false
  private clear: (() => void) | null = null
  level = 0
  bins: number[] = []

  private element(): HTMLAudioElement {
    if (!this.el) {
      const el = document.createElement('audio')
      el.preload = 'auto'
      el.setAttribute('playsinline', 'true')
      el.style.display = 'none'
      document.body.appendChild(el)
      this.el = el
    }
    return this.el
  }

  private context(): AudioContext {
    if (!this.ctx) {
      const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
      this.ctx = new Ctx()
      this.analyser = this.ctx.createAnalyser()
      this.analyser.fftSize = 2048
      this.analyser.smoothingTimeConstant = 0.55
      this.analyser.connect(this.ctx.destination)
      this.time = new Uint8Array(this.analyser.fftSize)
      this.freq = new Uint8Array(this.analyser.frequencyBinCount)
    }
    return this.ctx
  }

  /** Call inside a tap so later playback is allowed. */
  unlock(): void {
    const ctx = this.context()
    void ctx.resume()
    this.wire()
    if (this.unlocked) return
    this.unlocked = true
    const el = this.element()
    el.src = SILENCE
    void el.play().then(() => el.pause()).catch(() => undefined)
  }

  private wire(): void {
    if (this.wired || !this.ctx || !this.analyser) return
    const node = this.ctx.createMediaElementSource(this.element())
    node.connect(this.analyser)
    this.wired = true
  }

  get currentTime(): number {
    return this.el?.currentTime ?? 0
  }

  play(url: string): Promise<void> {
    this.context()
    void this.ctx?.resume()
    this.wire()
    this.stop()
    this.playing = true
    this.level = 0
    const el = this.element()
    el.volume = 1
    return new Promise((resolve, reject) => {
      const cleanup = () => {
        el.removeEventListener('ended', onEnd)
        el.removeEventListener('error', onErr)
        if (this.clear === cleanup) this.clear = null
      }
      const onEnd = () => {
        cleanup()
        this.playing = false
        this.level = 0
        resolve()
      }
      const onErr = () => {
        cleanup()
        this.playing = false
        reject(new DOMException('audio failed', 'NotSupportedError'))
      }
      this.clear = cleanup
      el.addEventListener('ended', onEnd)
      el.addEventListener('error', onErr)
      el.src = url
      void el.play().catch((err: unknown) => {
        cleanup()
        this.playing = false
        reject(err instanceof DOMException ? err : new DOMException(String(err), 'NotAllowedError'))
      })
    })
  }

  stop(): void {
    this.clear?.()
    this.playing = false
    this.level = 0
    this.bins = []
    const el = this.el
    if (!el) return
    el.pause()
  }

  /** Read the current reply's level. Call once a frame while it plays. */
  sample(): { level: number; bins: number[] } {
    if (!this.playing || !this.analyser) return { level: 0, bins: [] }
    this.analyser.getByteTimeDomainData(this.time)
    let sum = 0
    for (let i = 0; i < this.time.length; i++) {
      const n = (this.time[i] - 128) / 128
      sum += n * n
    }
    const rms = Math.sqrt(sum / this.time.length)
    const target = Math.min(1, rms / 0.085)
    this.level += (target - this.level) * 0.45
    this.analyser.getByteFrequencyData(this.freq)
    const bins: number[] = []
    for (let i = 0; i < BARS; i++) {
      const idx = 1 + Math.floor((i / BARS) * 48)
      bins.push(Math.min(1, (this.freq[idx] || 0) / 160))
    }
    this.bins = bins
    return { level: this.level, bins }
  }
}
