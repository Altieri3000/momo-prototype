export type MeterSource = 'idle' | 'mic' | 'out'

export interface MeterFrame {
  level: number
  bins: number[]
  source: MeterSource
}

const BARS = 28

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

type MeterFn = (frame: MeterFrame) => void

export class StageAudio {
  private el: HTMLAudioElement | null = null
  private ctx: AudioContext | null = null
  private master: AnalyserNode | null = null
  private micAnalyser: AnalyserNode | null = null
  private micStream: MediaStream | null = null
  private wired = false
  private unlocked = false
  private priming = false
  private pendingReject: ((err: DOMException) => void) | null = null
  private clearPlay: (() => void) | null = null
  private pending: Promise<void> | null = null
  private pendingUrl = ''
  private listeners = new Set<MeterFn>()
  private raf = 0
  private source: MeterSource = 'idle'
  /** Seconds already played in the current multi-file cue, before `el.currentTime`. */
  offset = 0

  private element(): HTMLAudioElement {
    if (!this.el) {
      const el = document.createElement('audio')
      el.preload = 'auto'
      el.setAttribute('playsinline', 'true')
      el.setAttribute('webkit-playsinline', 'true')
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
      this.master = this.ctx.createAnalyser()
      this.master.fftSize = 256
      this.master.smoothingTimeConstant = 0.72
      this.master.connect(this.ctx.destination)
    }
    return this.ctx
  }

  /** Call inside the first tap so iOS will start the audio context. */
  unlock(): void {
    const ctx = this.context()
    void ctx.resume()
    this.wire()
    if (this.unlocked) return
    this.unlocked = true
    this.priming = true
    const el = this.element()
    el.volume = 1
    el.muted = false
    el.src = SILENCE
    const pending = el.play()
    if (pending) {
      pending
        .then(() => {
          if (this.priming) el.pause()
          this.priming = false
        })
        .catch(() => {
          this.priming = false
        })
    } else {
      this.priming = false
    }
  }

  private wire(): void {
    if (this.wired || !this.ctx || !this.master) return
    const node = this.ctx.createMediaElementSource(this.element())
    node.connect(this.master)
    this.wired = true
  }

  play(url: string): Promise<void> {
    if (this.pending && this.pendingUrl === url) return this.pending
    this.context()
    void this.ctx?.resume()
    this.priming = false
    this.wire()
    this.abortPlay()
    this.source = 'out'
    const el = this.element()
    el.volume = 1
    el.muted = false
    const promise = new Promise<void>((resolve, reject) => {
      const finish = () => {
        if (this.pending === promise) {
          this.pending = null
          this.pendingUrl = ''
        }
      }
      const onEnd = () => {
        cleanup()
        finish()
        if (this.source === 'out') this.source = this.micAnalyser ? 'mic' : 'idle'
        resolve()
      }
      const onErr = () => {
        cleanup()
        finish()
        reject(new DOMException('audio failed', 'NotSupportedError'))
      }
      const cleanup = () => {
        el.removeEventListener('ended', onEnd)
        el.removeEventListener('error', onErr)
        if (this.clearPlay === cleanup) this.clearPlay = null
        if (this.pendingReject === reject) this.pendingReject = null
      }
      this.clearPlay = cleanup
      this.pendingReject = reject
      el.addEventListener('ended', onEnd)
      el.addEventListener('error', onErr)
      el.src = url
      el.play().catch((err: unknown) => {
        cleanup()
        finish()
        reject(err instanceof DOMException ? err : new DOMException(String(err), 'NotAllowedError'))
      })
    })
    this.pending = promise
    this.pendingUrl = url
    return promise
  }

  private abortPlay(): void {
    const reject = this.pendingReject
    const clear = this.clearPlay
    this.pendingReject = null
    this.clearPlay = null
    clear?.()
    reject?.(new DOMException('aborted', 'AbortError'))
  }

  stop(): void {
    this.pending = null
    this.pendingUrl = ''
    this.abortPlay()
    this.el?.pause()
    this.offset = 0
    this.source = this.micAnalyser ? 'mic' : 'idle'
  }

  elapsed(): number {
    const current = this.el && this.source === 'out' ? this.el.currentTime : 0
    return this.offset + (Number.isFinite(current) ? current : 0)
  }

  async openMic(): Promise<void> {
    if (this.micAnalyser) {
      if (this.source !== 'out') this.source = 'mic'
      return
    }
    if (!navigator.mediaDevices?.getUserMedia) return
    const ctx = this.context()
    void ctx.resume()
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true },
        video: false,
      })
      const source = ctx.createMediaStreamSource(stream)
      const analyser = ctx.createAnalyser()
      analyser.fftSize = 256
      analyser.smoothingTimeConstant = 0.62
      source.connect(analyser)
      this.micStream = stream
      this.micAnalyser = analyser
      if (this.source !== 'out') this.source = 'mic'
    } catch {
      /* permission denied: the scripted fallback still runs */
    }
  }

  releaseMic(): void {
    this.micStream?.getTracks().forEach((track) => track.stop())
    this.micStream = null
    this.micAnalyser = null
    if (this.source === 'mic') this.source = 'idle'
  }

  subscribe(fn: MeterFn): () => void {
    this.listeners.add(fn)
    if (!this.raf) this.pump()
    return () => {
      this.listeners.delete(fn)
      if (!this.listeners.size) {
        cancelAnimationFrame(this.raf)
        this.raf = 0
      }
    }
  }

  private pump = (): void => {
    const frame = this.sample()
    this.listeners.forEach((fn) => fn(frame))
    this.raf = requestAnimationFrame(this.pump)
  }

  private sample(): MeterFrame {
    const node = this.source === 'mic' ? this.micAnalyser : this.source === 'out' ? this.master : null
    if (!node) return { level: 0, bins: [], source: this.source }
    const freq = new Uint8Array(node.frequencyBinCount)
    node.getByteFrequencyData(freq)
    let sum = 0
    const bins: number[] = []
    for (let i = 0; i < BARS; i++) {
      const t = i / (BARS - 1)
      const center = Math.abs(t - 0.5) * 2
      const idx = Math.min(freq.length - 1, 1 + Math.floor(center * 40 + (1 - center) * 3))
      const value = freq[idx] / 255
      bins.push(Math.min(1, Math.sqrt(value) * (0.75 + center * 0.9)))
      sum += value
    }
    return { level: Math.min(1, (sum / BARS) * 3.4), bins, source: this.source }
  }
}

export const stage = new StageAudio()

export function probeDuration(url: string): Promise<number> {
  return new Promise((resolve) => {
    const el = new Audio()
    el.preload = 'metadata'
    el.src = url
    const finish = (value: number) => resolve(Number.isFinite(value) && value > 0 ? value : 0)
    el.addEventListener('loadedmetadata', () => finish(el.duration), { once: true })
    el.addEventListener('error', () => finish(0), { once: true })
  })
}

export function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, ms))
}
