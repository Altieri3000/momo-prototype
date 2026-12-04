import { AGENTS, type SpeakerId } from '../types'

export function Mark({ speaker }: { speaker: SpeakerId }) {
  if (speaker === 'you' || speaker === 'momo') return <i className="mark ring" />
  const color = AGENTS[speaker].color
  if (speaker === 'huddle') {
    return (
      <i className="mark dbl" style={{ color }}>
        <b />
        <b />
      </i>
    )
  }
  if (speaker === 'pixel') return <i className="mark tri" style={{ color }} />
  if (speaker === 'pharell') {
    return (
      <i className="mark bars" style={{ color }}>
        <b />
        <b />
        <b />
      </i>
    )
  }
  return <i className="mark dot" style={{ background: color }} />
}
