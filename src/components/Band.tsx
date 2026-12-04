import { useEffect, useRef } from 'react'
import { stage } from '../audio'
import type { Led } from '../types'

const LEDS = [
  { x: 71 / 520, y: 333.5 / 400 },
  { x: 444 / 520, y: 346.5 / 400 },
]

export function LedDot({ led }: { led: Led }) {
  const ref = useRef<HTMLElement>(null)
  const ledRef = useRef(led)
  ledRef.current = led
  useEffect(() => {
    return stage.subscribe((frame) => {
      const node = ref.current
      if (!node) return
      const current = ledRef.current
      const spoken = current === 'speaking' ? 0.35 + 0.45 * Math.abs(Math.sin(performance.now() / 150)) : 0
      const level = frame.source === 'idle' ? spoken : Math.max(frame.level, spoken * 0.35)
      node.style.setProperty('--lv', level.toFixed(3))
    })
  }, [])
  return <i ref={ref} className={`led led-${led}`} />
}

export function Band({ led, onTap }: { led: Led; onTap?: () => void }) {
  return (
    <div
      className="band"
      role={onTap ? 'button' : undefined}
      tabIndex={onTap ? 0 : undefined}
      onClick={onTap}
      onKeyDown={(event) => {
        if (!onTap) return
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault()
          onTap()
        }
      }}
      aria-label="Wake MoMo"
      data-testid="band"
    >
      <img src={`${import.meta.env.BASE_URL}frames/band-idle-key.png`} alt="" />
      {LEDS.map((ledPoint, index) => (
        <span key={index} className="band-led" style={{ left: `${ledPoint.x * 100}%`, top: `${ledPoint.y * 100}%` }}>
          <LedDot led={led} />
        </span>
      ))}
    </div>
  )
}
