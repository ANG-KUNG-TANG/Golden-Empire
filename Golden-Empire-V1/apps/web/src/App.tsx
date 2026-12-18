import { Restoration } from './features/campaign/Restoration'
import { Battlefield } from './features/battle/Battlefield'
import type { Order } from './adapters/wasm/battle'
import { useState } from 'react'
import { Map as CampaignMap, Settings2, Swords } from 'lucide-react'
import type { Client, Action } from './adapters/wasm'
import { Council } from './features/campaign/Council'
import { mission, asset, battleId } from './catalog'
import { saveBattle, preferences, type Preferences } from './persistence/preferences'
import { Crest } from './state/ui/Crest'
import { Dialog } from './state/ui/Dialog'
import { Campaign, Briefing, Chapters } from './features/campaign/Campaign'
import { General } from './features/generals/General'
import { Armory } from './features/armory/Armory'

type Props = {
  battlePreview: boolean
  corrupt: boolean
  game: Client
  initial: Preferences
  db?: IDBDatabase
}
export function App({ game, initial, db, corrupt, battlePreview }: Props) {
  const [match, setMatch] = useState(() => game.battle.read())
  const [playing, setPlaying] = useState(battlePreview)
  const [warning, setWarning] = useState(corrupt)
  const [storageError, setStorageError] = useState(!db)
  function order(action: Order) {
    const response = game.battle.send(match.revision, action)
    if (!response.ok) {
      setError(response.error.messageKey)
      return false
    }
    setMatch(response)
    setError('')
    if (db) void saveBattle(db, game.battle.save()).catch(() => setStorageError(true))
    return true
  }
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
  const [chapters, showChapters] = useState(false)
  const current = match.snapshot.battle
  if (playing && current?.mission === 12)
    return (
      <Council
        view={match}
        order={order}
        back={() => setPlaying(false)}
        reduced={prefs.reduced}
        error={error || (storageError ? 'Autosave unavailable. Keep this tab open.' : '')}
      />
    )
  if (playing && current)
    return (
      <Battlefield
        battle={current}
        view={match}
        order={order}
        back={() => {
          setPlaying(false)
          if (current.mission < 4 && (current.mission > 0 || current.result === 'victory'))
            showChapters(true)
        }}
        reduced={prefs.reduced}
        error={error || (storageError ? 'Autosave unavailable. Keep this tab open.' : '')}
      />
    )
  return (
    <div
      className={`app ${page === 'Campaign' ? 'home' : 'workshop'}${prefs.reduced ? ' reduced' : ''}`}
    >
      <div
        className="backdrop"
        style={{
          backgroundImage: `url(${asset(match.snapshot.cleared >= 4 ? 'court' : 'toungoo-portrait').url})`,
        }}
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
          <span className="build">V1 · Preview 0.5.0</span>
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
        match.snapshot.cleared >= 4 ? (
          <Restoration
            snapshot={match.snapshot}
            order={order}
            earlier={() => showChapters(true)}
            begin={(i) => {
              if (
                (i === current?.mission && !current.result) ||
                order({ type: 'Start', payload: { mission: battleId(i) } })
              )
                setPlaying(true)
            }}
          />
        ) : (
          <Campaign
            chapters={() => showChapters(true)}
            cleared={Math.min(4, match.snapshot.cleared)}
            progress={
              current?.mission
                ? current.result
                  ? 'Act I missions'
                  : 'Resume mission'
                : current?.result === 'victory'
                  ? 'Act I missions'
                  : current?.result === 'defeat'
                    ? 'Defeat · Retry mission'
                    : current
                      ? 'Resume mission'
                      : match.snapshot.command
                        ? 'Command and W01 unlocked'
                        : 'Mission briefing'
            }
            onSelect={() =>
              current?.mission || current?.result === 'victory'
                ? showChapters(true)
                : send('SelectMission')
            }
            onGeneral={() => setPanel('General')}
          />
        )
      ) : (
        <Armory prefs={prefs} />
      )}
      {chapters && (
        <Chapters
          cleared={Math.min(4, match.snapshot.cleared)}
          current={current}
          close={() => showChapters(false)}
          begin={(i) => {
            if (i !== current?.mission || current.result) {
              if (!order({ type: 'Start', payload: { mission: battleId(i) } })) return
            }
            showChapters(false)
            setPlaying(true)
          }}
        />
      )}
      {warning && (
        <Dialog title="Save unavailable" onClose={() => setWarning(false)}>
          <p>The saved mission is unreadable. Starting B01 will replace it.</p>
          <button type="button" className="secondary" onClick={() => setWarning(false)}>
            Continue
          </button>
        </Dialog>
      )}
      {error && <p role="alert">{error}</p>}
      {view.snapshot.selectedMissionId === mission.id && (
        <Briefing
          resume={!!current}
          unlocked={match.snapshot.command}
          begin={() => {
            if (!send('ClearMission')) return
            if (current || order({ type: 'Start', payload: { mission: mission.id } }))
              setPlaying(true)
          }}
          close={() => send('ClearMission')}
          inspect={inspect}
        />
      )}
      {panel === 'General' && (
        <General unlocked={match.snapshot.command} close={() => setPanel(null)} inspect={inspect} />
      )}
      {panel === 'Settings' && (
        <Dialog title="Settings" onClose={() => setPanel(null)}>
          <div className="eyebrow">Golden Empires · 0.5.0</div>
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
