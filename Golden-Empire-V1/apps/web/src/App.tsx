import { useState } from 'react'
import { Map as CampaignMap, Settings2, Swords } from 'lucide-react'
import type { Client, Action } from './adapters/wasm'
import { mission, asset } from './catalog'
import { preferences, type Preferences } from './persistence/preferences'
import { Crest } from './state/ui/Crest'
import { Dialog } from './state/ui/Dialog'
import { Campaign, Briefing } from './features/campaign/Campaign'
import { General } from './features/generals/General'
import { Armory } from './features/armory/Armory'

type Props = { game: Client; initial: Preferences; db?: IDBDatabase }
export function App({ game, initial, db }: Props) {
  const [view, setView] = useState(() => game.read())
  const [prefs, setPrefs] = useState(initial)
  const [saved, setSaved] = useState(!!db)
  const [page, setPage] = useState<'Campaign' | 'Armory'>('Campaign')
  const [panel, setPanel] = useState<'General' | 'Settings' | null>(null)
  const [error, setError] = useState('')
  function send(type: Action) {
    const reply = game.send(view.revision, type, mission.id)
    if (!reply.ok) {
      setView(game.read())
      setError('The mission selection changed. Please try again.')
      return false
    }
    setView(reply)
    setError('')
    return true
  }
  function inspect() {
    if (view.snapshot.selectedMissionId && !send('ClearMission')) return
    setPanel(null)
    setPage('Armory')
  }
  function change(next: Preferences) {
    setPrefs(next)
    if (db)
      void preferences(db, next).then(
        () => setSaved(true),
        () => setSaved(false),
      )
  }
  return (
    <div
      className={`app ${page === 'Campaign' ? 'home' : 'workshop'}${prefs.reduced ? ' reduced' : ''}`}
    >
      <div
        className="backdrop"
        style={{ backgroundImage: `url(${asset('toungoo-portrait').url})` }}
      />
      <header>
        <Crest />
        <nav aria-label="Main">
          <button
            type="button"
            aria-pressed={page === 'Campaign'}
            onClick={() => setPage('Campaign')}
          >
            <CampaignMap />
            Campaign
          </button>
          <button type="button" aria-pressed={page === 'Armory'} onClick={inspect}>
            <Swords />
            Armory
          </button>
        </nav>
        <div className="tools">
          <span className="build">V1 · Preview 0.1</span>
          <button
            type="button"
            className="icon"
            aria-label="Settings"
            onClick={() => setPanel('Settings')}
          >
            <Settings2 />
          </button>
        </div>
      </header>
      {page === 'Campaign' ? (
        <Campaign onSelect={() => send('SelectMission')} onGeneral={() => setPanel('General')} />
      ) : (
        <Armory prefs={prefs} />
      )}
      {error && <p role="alert">{error}</p>}
      {view.snapshot.selectedMissionId === mission.id && (
        <Briefing close={() => send('ClearMission')} inspect={inspect} />
      )}
      {panel === 'General' && <General close={() => setPanel(null)} inspect={inspect} />}
      {panel === 'Settings' && (
        <Dialog title="Settings" onClose={() => setPanel(null)}>
          <div className="eyebrow">Golden Empires · 0.1</div>
          <h2>Display</h2>
          <label>
            Reduce motion
            <input
              type="checkbox"
              checked={prefs.reduced}
              onChange={() => change({ ...prefs, reduced: !prefs.reduced })}
            />
          </label>
          <label>
            Use illustration instead of 3D
            <input
              type="checkbox"
              checked={prefs.portrait}
              onChange={() => change({ ...prefs, portrait: !prefs.portrait })}
            />
          </label>
          <p className="note">
            {saved
              ? 'Display preferences are saved in this browser.'
              : 'Storage is unavailable. Settings apply to this session only.'}
          </p>
        </Dialog>
      )}
    </div>
  )
}
