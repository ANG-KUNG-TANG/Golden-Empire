import { ArrowRight, Flag, MapPin, ScrollText, Sword, UserRound } from 'lucide-react'
import { asset, character, mission, sword } from '../../catalog'
import { Dialog } from '../../state/ui/Dialog'

export function Campaign({
  progress,
  onSelect,
  onGeneral,
}: {
  progress: string
  onSelect: () => void
  onGeneral: () => void
}) {
  return (
    <main className="campaign">
      <div className="hero">
        <div className="eyebrow">
          <span className="ornament" />
          Act I <span className="dot" /> {mission.act}
        </div>
        <h1>{mission.title}</h1>
        <p className="story">{mission.story}</p>
        <div className="actions">
          <button type="button" className="primary" onClick={onSelect}>
            <ScrollText /> {progress} <ArrowRight />
          </button>
          <button type="button" className="secondary" onClick={onGeneral}>
            <UserRound /> View general
          </button>
        </div>
      </div>
      <section className="summary" aria-label="Mission details">
        <div className="label-rule">
          <span className="eyebrow">Mission 01</span>
          <span />
          <small>
            {mission.region} · {mission.period}
          </small>
        </div>
        <div className="facts">
          <div
            className="thumbnail"
            style={{ backgroundImage: `url(${asset('act-one-road').url})` }}
            role="img"
            aria-label="A supply cart on the road to Toungoo"
          />
          <div>
            <Flag />
            <span>
              <small>Objective</small>Supply escort
            </span>
          </div>
          <div>
            <UserRound />
            <span>
              <small>Commander</small>
              {character.name}
            </span>
          </div>
          <div>
            <Sword />
            <span>
              <small>First victory</small>
              {sword.name}
            </span>
          </div>
        </div>
      </section>
    </main>
  )
}

export function Briefing({
  resume,
  unlocked,
  begin,
  close,
  inspect,
}: {
  resume: boolean
  unlocked: boolean
  begin: () => void
  close: () => void
  inspect: () => void
}) {
  return (
    <Dialog title="Mission briefing" onClose={close}>
      <span className="eyebrow">
        <MapPin />
        {mission.region} · {mission.period} · {mission.id}
      </span>
      <h2>{mission.title}</h2>
      <blockquote>“{mission.opening}”</blockquote>
      <h3>Objectives</h3>
      <ol>
        {mission.objectives.map((o) => (
          <li key={o.id}>{o.text}</li>
        ))}
      </ol>
      <h3>First victory</h3>
      <p>
        Unlock {mission.firstClear.unlock} and receive the {sword.name.toLowerCase()} (+
        {sword.attackBonus} attack).
      </p>
      <p className="note">
        Move Bayinnaung once. Bring the cart to I3 by turn 8. Losing either unit ends the mission.
        This encounter is dramatized.
        {unlocked && ' Command and W01 already earned. Replays give no extra reward.'}
      </p>
      <button type="button" className="primary" onClick={begin}>
        {resume ? 'Continue battle' : 'Begin mission'}
      </button>
      <button type="button" className="secondary" onClick={inspect}>
        Inspect equipment <ArrowRight />
      </button>
    </Dialog>
  )
}
