import { AGENTS, type AgentId } from '../types'
import { useDemoApi } from '../useDemo'
import { Mark } from './Mark'

const PROJECTS: { id: string; name: string; meta: string; agent: AgentId; blurb: string; filter: string }[] = [
  { id: 'studio', name: 'Studio_3000', meta: 'Ableton · 128 BPM', agent: 'pharell', blurb: 'Techno drums, darker hats, the Tuesday acid loop.', filter: 'pharell' },
  { id: 'altar', name: 'Altar', meta: 'Figma · Slack', agent: 'pixel', blurb: 'Cover mood and #altar-design. Pixel and Huddle share it.', filter: 'pixel' },
  { id: 'inbox', name: 'Inbox', meta: 'Mail · calendar', agent: 'sloth', blurb: 'Kina Records, studio block at 14:00, call at 16:30.', filter: 'sloth' },
]

export function Projects() {
  const api = useDemoApi()
  return (
    <div className="page">
      <p className="eyebrow">Projects</p>
      <h1 className="title">Where the work lives.</h1>
      <p className="lede">You don’t open a chat. You name who you need, or Sloth routes it.</p>
      <div className="roster">
        {(Object.keys(AGENTS) as AgentId[]).map((id) => {
          const agent = AGENTS[id]
          const on = api.active === id
          return (
            <div key={id} className={`roster-card ${on ? 'on' : ''}`}>
              <Mark speaker={id} />
              <div>
                <strong>{agent.name}</strong>
                <em>{agent.role}</em>
                <p>{agent.blurb}</p>
              </div>
            </div>
          )
        })}
      </div>
      {PROJECTS.map((project) => (
        <button type="button" key={project.id} className="project" onClick={() => api.openTimeline(project.filter)}>
          <span className="card-top">
            <span>{project.meta}</span>
            <Mark speaker={project.agent} />
          </span>
          <strong>{project.name}</strong>
          <p>{project.blurb}</p>
        </button>
      ))}
    </div>
  )
}
