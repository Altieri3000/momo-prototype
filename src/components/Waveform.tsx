import { useEffect, useRef } from 'react'
import { stage } from '../audio'
import type { Tone } from '../types'

const IDLE = [0.18, 0.28, 0.22, 0.46, 0.62, 0.34, 0.78, 0.4, 0.95, 0.52, 0.3, 0.7, 1, 0.48, 0.26, 0.55, 0.82, 0.38, 0.22, 0.44, 0.68, 0.9, 0.5, 0.28, 0.6, 0.36, 0.2, 0.42, 0.58, 0.3, 0.22, 0.16]

export function Waveform({ tone }: { tone: Tone }) {
  const ref = useRef<HTMLDivElement>(null)
  const toneRef = useRef(tone)
  toneRef.current = tone
  useEffect(() => {
    const root = ref.current
    if (!root) return
    const bars = Array.from(root.children) as HTMLElement[]
    return stage.subscribe((frame) => {
      const live = frame.source !== 'idle' && frame.bins.length > 0
      const t = performance.now() / 1000
      const moving = toneRef.current !== 'idle'
      bars.forEach((bar, index) => {
        const env = Math.sin((index / (bars.length - 1)) * Math.PI)
        const synthetic = Math.abs(Math.sin(t * 11 + index * 0.9) * Math.sin(t * 4.3 + index * 0.37))
        const amp = live ? (frame.bins[index] ?? 0) : moving ? synthetic : IDLE[index] * 0.55
        const h = 3 + 32 * env * Math.max(live || moving ? 0.08 : 0.35, amp)
        bar.style.height = `${h}px`
      })
    })
  }, [])
  return (
    <div ref={ref} className={`wave tone-${tone}`} aria-hidden>
      {IDLE.map((_, index) => (
        <i key={index} />
      ))}
    </div>
  )
}
