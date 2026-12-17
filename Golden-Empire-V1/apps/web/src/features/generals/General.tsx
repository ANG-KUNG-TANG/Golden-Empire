import { ArrowRight, Shield } from 'lucide-react'
import { character, mission, sword } from '../../catalog'
import { Dialog } from '../../state/ui/Dialog'

export function General({ close, inspect }: { close: () => void; inspect: () => void }) {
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
        These six attributes are starting game values. The {sword.name.toLowerCase()} unlocks after{' '}
        {mission.id}.
      </p>
      <button type="button" className="primary" onClick={inspect}>
        Inspect equipment <ArrowRight />
      </button>
    </Dialog>
  )
}
