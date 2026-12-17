import { ArrowRight, Shield } from 'lucide-react'
import { character, mission, sword } from '../../catalog'
import { Dialog } from '../../state/ui/Dialog'

export function General({
  unlocked,
  close,
  inspect,
}: {
  unlocked: boolean
  close: () => void
  inspect: () => void
}) {
  return (
    <Dialog title={character.name} onClose={close}>
      <span className="eyebrow">
        <Shield />
        {mission.region} · Stage I
      </span>
      <h2>{character.name}</h2>
      <p>Field commander under King Tabinshwehti.</p>
      <dl className="stats">
        {Object.entries(character.attributes).map(([key, value]) => (
          <div key={key}>
            <dt>{key}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      <p className="note">
        {unlocked
          ? 'Command and W01 unlocked. B01 replays use starting attributes.'
          : `The ${sword.name.toLowerCase()} unlocks after ${mission.id}.`}
      </p>
      <button type="button" className="primary" onClick={inspect}>
        Inspect equipment <ArrowRight />
      </button>
    </Dialog>
  )
}
