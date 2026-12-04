import { useState } from 'react'
import { useDemoApi } from '../useDemo'

function Toggle({ on, label, detail, onClick, testId }: { on: boolean; label: string; detail: string; onClick: () => void; testId?: string }) {
  return (
    <button type="button" className="toggle" role="switch" aria-checked={on} data-testid={testId} onClick={onClick}>
      <span>
        <strong>{label}</strong>
        <em>{detail}</em>
      </span>
      <i className={on ? 'on' : ''} />
    </button>
  )
}

export function Settings() {
  const api = useDemoApi()
  const [raw, setRaw] = useState(true)
  const [perAgent, setPerAgent] = useState(true)
  const [own, setOwn] = useState(false)
  return (
    <div className="page">
      <p className="eyebrow">Settings</p>
      <h1 className="title">Privacy & memory.</h1>
      <Toggle
        testId="recording-cue"
        on={api.recordingCue}
        label="Recording cue"
        detail="LED goes red whenever MoMo is capturing. Off, listening stays green."
        onClick={api.toggleRecording}
      />
      <Toggle on={raw} label="Raw audio, short-term" detail="Kept briefly, then text only. You set the window." onClick={() => setRaw((value) => !value)} />
      <Toggle on={perAgent} label="Per-agent visibility" detail="Pharell sees music projects, not mail." onClick={() => setPerAgent((value) => !value)} />
      <Toggle on={own} label="Own storage" detail="Keep the timeline in your own storage." onClick={() => setOwn((value) => !value)} />
      <Toggle
        testId="privacy"
        on={api.privacy}
        label="Don’t save this"
        detail="Private mode. The band shows a hollow ring when idle. Nothing new is kept."
        onClick={api.togglePrivacy}
      />
      <div className="always">
        <span>Always works, by voice</span>
        <p>“Forget the last minute” · “Don’t save this” · “Mute”</p>
      </div>
      <button type="button" className="wide" data-testid="forget" onClick={api.forget}>
        Forget the last minute
      </button>
      <button type="button" className="wide ghost" data-testid="reset" onClick={api.reset}>
        Reset demo
      </button>
      <p className="fine">Pitch prototype · not the final product · sample content throughout. Add to Home Screen for a full-screen stage.</p>
    </div>
  )
}
