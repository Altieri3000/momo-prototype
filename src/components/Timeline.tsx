import { AGENTS, type MemoryItem, type SpeakerId } from '../types'
import { useDemoApi } from '../useDemo'
import { Mark } from './Mark'

const FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'sloth', label: 'Sloth' },
  { id: 'huddle', label: 'Huddle' },
  { id: 'pixel', label: 'Pixel' },
  { id: 'pharell', label: 'Pharell' },
]

function stamp(item: MemoryItem): string {
  if (item.id === 'seed-acid') return 'Tue 19:02'
  if (item.id === 'seed-techno') return 'Yesterday'
  if (item.id === 'seed-cover') return 'Sample'
  return new Date(item.at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false })
}

function matches(agent: SpeakerId, filter: string): boolean {
  if (filter === 'all') return true
  return agent === filter
}

export function Timeline() {
  const api = useDemoApi()
  const outputs = api.memory.filter((item) => matches(item.agent, api.filter))
  const visibleTurns = api.filter === 'all' ? api.log : api.log.filter((item) => item.agent === api.filter)

  return (
    <div className="page">
      <p className="eyebrow">Memory · this session</p>
      <h1 className="title">Everything said and made.</h1>
      <div className="filters">
        {FILTERS.map((item) => (
          <button type="button" key={item.id} className={api.filter === item.id ? 'on' : ''} onClick={() => api.setFilter(item.id)}>
            {item.label}
          </button>
        ))}
      </div>
      <section>
        <h2>Conversations</h2>
        {visibleTurns.length === 0 ? <p className="empty">A conversation shows up here as soon as you say something.</p> : null}
        {visibleTurns.map((turn) => (
          <article key={turn.id} className="mem-row">
            <header>
              <Mark speaker="you" />
              <span>You</span>
              <time>{turn.scenario}</time>
            </header>
            <p>“{turn.you}”</p>
            <header className="reply">
              <Mark speaker={turn.agent} />
              <span>{turn.agent === 'momo' ? 'MoMo' : turn.agent === 'you' ? 'You' : AGENTS[turn.agent].name}</span>
            </header>
            <p>{turn.reply || '—'}</p>
          </article>
        ))}
      </section>
      <section>
        <h2>Outputs</h2>
        <p className="count">
          {outputs.length} {api.filter === 'all' ? 'kept' : 'matching'}
          {api.privacy ? ' · private mode is on' : ''}
        </p>
        {outputs.map((item) => (
          <article key={item.id} className="mem-row output">
            <header>
              <Mark speaker={item.agent} />
              <span>{item.kind}</span>
              <time>{stamp(item)}</time>
            </header>
            <strong>{item.title}</strong>
            <p>{item.detail}</p>
          </article>
        ))}
      </section>
      <p className="fine">Sample library stays. Reset clears this session. “Forget the last minute” always works.</p>
    </div>
  )
}
