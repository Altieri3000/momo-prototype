import { CUES } from './script'

export type Earcon = 'knock' | 'glass' | 'tick' | 'hats'
export type MeterSource = 'idle' | 'mic' | 'out'

export interface MeterFrame {
  level: number
  bins: number[]
  source: MeterSource
}

type MeterFn = (frame: MeterFrame) => void

const BARS = 32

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

export function asset(path: string): string {
  const base = import.meta.env.BASE_URL || '/'
  return `${base}${path.replace(/^\//, '')}`
}

export class StageAudio {
  readonly el: HTMLAudioElement
  private ctx: AudioContext | null = null
  private master: AnalyserNode | null = null
  private micAnalyser: AnalyserNode | null = null
  private micStream: MediaStream | null = null
  private wired = false
  private noise: AudioBuffer | null = null
  private pendingReject: ((err: DOMException) => void) | null = null
  private clearPlay: (() => void) | null = null
  private listeners = new Set<MeterFn>()
  private raf = 0
  source: MeterSource = 'idle'
  unlocked = false

  constructor() {
    const el = document.createElement('audio')
    el.preload = 'auto'
    el.setAttribute('playsinline', 'true')
    el.setAttribute('webkit-playsinline', 'true')
    el.style.display = 'none'
    document.body.appendChild(el)
    this.el = el
  }

  private context(): AudioContext {
    if (!this.ctx) {
      const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
      this.ctx = new Ctx()
      this.master = this.ctx.createAnalyser()
      this.master.fftSize = 256
      this.master.smoothingTimeConstant = 0.78
      this.master.connect(this.ctx.destination)
    }
    return this.ctx
  }

  /** Call inside the first tap. Must not await before the play() call. */
  private priming = false

  unlock(): void {
    const ctx = this.context()
    void ctx.resume()
    if (this.unlocked) return
    this.unlocked = true
    this.priming = true
    this.el.src = SILENCE
    const pending = this.el.play()
    if (pending) {
      pending
        .then(() => {
          if (this.priming) this.el.pause()
          this.priming = false
        })
        .catch(() => {
          this.priming = false
        })
    } else {
      this.priming = false
    }
    const synth = window.speechSynthesis
    if (synth) {
      try {
        const primer = new SpeechSynthesisUtterance(' ')
        primer.volume = 0
        synth.speak(primer)
        synth.cancel()
      } catch {
        /* ignore */
      }
    }
  }

  preload(): void {
    for (const cue of CUES) {
      const el = new Audio()
      el.preload = 'auto'
      el.src = asset(`audio/${cue}.mp3`)
    }
  }

  private wire(): void {
    if (this.wired || !this.ctx || !this.master) return
    const node = this.ctx.createMediaElementSource(this.el)
    node.connect(this.master)
    this.wired = true
  }

  play(url: string): Promise<void> {
    this.context()
    void this.ctx?.resume()
    this.priming = false
    this.wire()
    this.abortPlay()
    this.source = 'out'
    return new Promise((resolve, reject) => {
      const onEnd = () => {
        cleanup()
        resolve()
      }
      const onErr = () => {
        cleanup()
        reject(new DOMException('audio failed', 'NotSupportedError'))
      }
      const cleanup = () => {
        this.el.removeEventListener('ended', onEnd)
        this.el.removeEventListener('error', onErr)
        if (this.clearPlay === cleanup) this.clearPlay = null
        if (this.pendingReject === reject) this.pendingReject = null
      }
      this.clearPlay = cleanup
      this.pendingReject = reject
      this.el.addEventListener('ended', onEnd)
      this.el.addEventListener('error', onErr)
      this.el.src = url
      try {
        this.el.currentTime = 0
      } catch {
        /* not seekable yet */
      }
      this.el.play().catch((err: unknown) => {
        cleanup()
        reject(err instanceof DOMException ? err : new DOMException(String(err), 'NotAllowedError'))
      })
    })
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
    this.abortPlay()
    this.el.pause()
    this.source = 'idle'
  }

  async openMic(): Promise<void> {
    if (this.micAnalyser) {
      this.source = 'mic'
      return
    }
    if (!navigator.mediaDevices?.getUserMedia) return
    const ctx = this.context()
    void ctx.resume()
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
    this.source = 'mic'
  }

  releaseMic(): void {
    if (this.source === 'mic') this.source = 'idle'
    this.micStream?.getTracks().forEach((track) => track.stop())
    this.micStream = null
    this.micAnalyser = null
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
      const idx = Math.min(freq.length - 1, 1 + Math.floor(center * 36 + (1 - center) * 4))
      const value = freq[idx] / 255
      bins.push(Math.min(1, Math.sqrt(value) * (0.85 + center * 0.9)))
      sum += value
    }
    const level = Math.min(1, (sum / BARS) * 3.2)
    return { level, bins, source: this.source }
  }

  private noiseBuffer(): AudioBuffer {
    const ctx = this.context()
    if (!this.noise) {
      const buffer = ctx.createBuffer(1, ctx.sampleRate * 0.4, ctx.sampleRate)
      const data = buffer.getChannelData(0)
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
      this.noise = buffer
    }
    return this.noise
  }

  private burst(when: number, frequency: number, dur: number, gainValue: number, kind: 'noise' | 'tone'): void {
    const ctx = this.context()
    if (!this.master) return
    const gain = ctx.createGain()
    gain.connect(this.master)
    gain.gain.setValueAtTime(0.0001, when)
    gain.gain.exponentialRampToValueAtTime(gainValue, when + 0.012)
    gain.gain.exponentialRampToValueAtTime(0.0001, when + dur)
    if (kind === 'tone') {
      const osc = ctx.createOscillator()
      osc.type = 'sine'
      osc.frequency.setValueAtTime(frequency, when)
      osc.connect(gain)
      osc.start(when)
      osc.stop(when + dur + 0.02)
      return
    }
    const src = ctx.createBufferSource()
    src.buffer = this.noiseBuffer()
    const filter = ctx.createBiquadFilter()
    filter.type = 'bandpass'
    filter.frequency.value = frequency
    filter.Q.value = kind === 'noise' ? 0.7 : 4
    src.connect(filter)
    filter.connect(gain)
    src.start(when)
    src.stop(when + dur + 0.02)
  }

  earcon(kind: Earcon): Promise<void> {
    this.context()
    void this.ctx?.resume()
    const now = this.ctx!.currentTime + 0.02
    this.source = 'out'
    if (kind === 'knock') {
      this.burst(now, 180, 0.09, 0.22, 'noise')
      this.burst(now + 0.16, 140, 0.1, 0.18, 'noise')
      return wait(460)
    }
    if (kind === 'glass') {
      this.burst(now, 680, 0.22, 0.08, 'tone')
      this.burst(now + 0.14, 1020, 0.28, 0.07, 'tone')
      return wait(520)
    }
    if (kind === 'tick') {
      this.burst(now, 2400, 0.05, 0.12, 'noise')
      return wait(260)
    }
    for (let i = 0; i < 16; i++) this.burst(now + i * 0.12, 6200, 0.04, i % 4 === 0 ? 0.09 : 0.045, 'noise')
    return wait(2000)
  }
}

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

export const stage = new StageAudio()

export function speak(text: string): Promise<void> {
  const synth = window.speechSynthesis
  if (!synth) return wait(Math.min(4000, 900 + text.length * 32))
  return new Promise((resolve) => {
    const utterance = new SpeechSynthesisUtterance(text)
    utterance.lang = 'en-US'
    utterance.rate = 1.02
    const voices = synth.getVoices()
    const voice =
      voices.find((item) => /en[-_]US/i.test(item.lang) && /samantha|aaron|daniel|google/i.test(item.name)) ||
      voices.find((item) => item.lang.toLowerCase().startsWith('en'))
    if (voice) utterance.voice = voice
    let settled = false
    const finish = () => {
      if (settled) return
      settled = true
      resolve()
    }
    const timer = window.setTimeout(finish, Math.min(12000, 1400 + text.length * 48))
    utterance.onend = () => {
      window.clearTimeout(timer)
      finish()
    }
    utterance.onerror = () => {
      window.clearTimeout(timer)
      finish()
    }
    try {
      synth.cancel()
      synth.speak(utterance)
    } catch {
      window.clearTimeout(timer)
      finish()
    }
  })
}

export function isGestureBlock(err: unknown): boolean {
  return (err as { name?: string } | null)?.name === 'NotAllowedError'
}
