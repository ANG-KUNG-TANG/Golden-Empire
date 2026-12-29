import { Companions } from './features/campaign/companions/Companions'
import { Legacy } from './features/campaign/legacy/Legacy'
import { restore } from './features/campaign/legacy/journal'
import { previewAct } from './persistence/preferences'
import { Roads } from './features/battle/roads/Roads'
import { Command } from './features/battle/command/Command'
import { frontLevels } from './features/battle/roads/atlas'
import { levels } from './features/battle/command/theater'
import { WarTable } from './features/battle/command/WarTable'
import { Restoration, type Tab } from './features/campaign/Restoration'
import { Battlefield } from './features/battle/Battlefield'
import type { Order } from './adapters/wasm/battle'
import { useState } from 'react'
import { Map as CampaignMap, Settings2, Swords, Crown, BookOpen, Users } from 'lucide-react'
import type { Client, Action } from './adapters/wasm'
import { Demand } from './features/campaign/Demand'
import { EasternCouncil } from './features/campaign/EasternCouncil'
import { Council } from './features/campaign/Council'
import { mission, asset, battleId } from './catalog'
import { saveBattle, preferences, type Preferences } from './persistence/preferences'
import { Crest } from './state/ui/Crest'
import { Dialog } from './state/ui/Dialog'
import { Campaign, Briefing, Chapters } from './features/campaign/Campaign'
import { General } from './features/generals/General'
import { Armory } from './features/armory/Armory'

import { Acts, PreviewBanner } from './features/campaign/Acts'
import { FieldGuide } from './features/guide/FieldGuide'
import { Troops } from './features/guide/Troops'
import { Generals } from './features/guide/Generals'
import './features/guide/guide.css'

const pages = [
  ['Campaign', CampaignMap],
  ['Generals', Crown],
  ['Troops', Users],
  ['Armory', Swords],
  ['Field Guide', BookOpen],
] as const
type Page = (typeof pages)[number][0] | 'Acts'

type Props = {
  battlePreview: boolean
  corrupt: boolean
  game: Client
  initial: Preferences
  db?: IDBDatabase
}
export function App({ game, initial, db, corrupt, battlePreview }: Props) {
  const [match, setMatch] = useState(() => game.battle.read())
  const [field, setField] = useState(() => {
    const q = new URLSearchParams(location.search)
    const requested =
      q.get('field') ??
      (q.has('act')
        ? null
        : document.querySelector('meta[name="field-start"]')?.getAttribute('content'))
    const n = Number(requested?.replace(/^B/i, ''))
    return frontLevels(n) ? n : 0
  })
  const [legacy, setLegacy] = useState(() => {
    const p = new URLSearchParams(location.search)
    return p.get('story') === '6' || (previewAct() === 6 && !p.has('story') && !field)
  })
  const [finished, mark] = useState(() =>
    match.snapshot.cleared === 23
      ? restore(match.snapshot, game.battle.save()).state.ledger.length
      : 0,
  )
  function openLegacy(on = true) {
    try {
      const url = new URL(location.href)
      url.searchParams.set('story', on ? '6' : 'map')
      url.searchParams.delete('field')
      history.replaceState(null, '', url)
    } catch {}
    setLegacy(on)
  }
  const [rules, showRules] = useState(new URLSearchParams(location.search).has('rules'))
  const [playing, setPlaying] = useState(battlePreview)
  const [warning, setWarning] = useState(corrupt)
  const [storageError, setStorageError] = useState(!db)
  function order(action: Order, attackAfter?: string) {
    const response =
      attackAfter && action.type === 'Move'
        ? game.battle.advanceAndAttack(match.revision, action, attackAfter)
        : game.battle.send(match.revision, action)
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
  const [page, setPage] = useState<Page>('Campaign')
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
    navigate('Armory')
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
  const [destination, setDestination] = useState<{ index?: number; tab?: Tab }>({})
  function navigate(next: Page) {
    setPage(next)
    window.scrollTo(0, 0)
  }
  function campaign(index?: number, tab?: Tab) {
    setDestination({ index: index !== undefined && index >= 4 ? index : undefined, tab })
    showChapters(index !== undefined && index < 4)
    navigate('Campaign')
  }
  function prepare(tab: Tab) {
    campaign(undefined, tab)
  }
  function chooseAct() {
    navigate('Acts')
  }
  function play() {
    setDestination({})
    setPlaying(true)
  }
  const linePage =
    new URLSearchParams(location.search).get('campaign') ??
    (document.querySelector('meta[name="companions-start"]') ? 'companions' : 'main')
  if (['companions', 'bagan', 'konbaung'].includes(linePage))
    return <Companions page={linePage} reduced={prefs.reduced} />
  if (legacy && match.snapshot.cleared === 23)
    return (
      <Legacy
        save={game.battle.save()}
        snapshot={match.snapshot}
        reduced={prefs.reduced}
        mark={mark}
        close={() => openLegacy(false)}
      />
    )
  if (rules) return <WarTable back={() => showRules(false)} />
  if (field && (!levels(field) || !new URLSearchParams(location.search).has('classic')))
    return (
      <Roads
        mission={field}
        reduced={prefs.reduced}
        back={() => setField(0)}
        guide={(n) => {
          setField(n)
          showRules(true)
        }}
      />
    )
  if (field)
    return (
      <Command
        mission={field}
        back={() => setField(0)}
        reduced={prefs.reduced}
        story={(n) => {
          const i = n - 1
          if ((current && !current.result && current.mission !== i) || i > match.snapshot.cleared) {
            setField(0)
            setPlaying(false)
            chooseAct()
          } else if (
            (current?.mission === i && !current.result) ||
            order({ type: 'Start', payload: { mission: battleId(i) } })
          ) {
            setField(0)
            play()
          }
        }}
      />
    )
  if (playing && current?.mission === 17)
    return (
      <Demand
        view={match}
        order={order}
        back={() => setPlaying(false)}
        error={error || (storageError ? 'Autosave unavailable. Keep this tab open.' : '')}
      />
    )
  if (playing && current?.mission === 15)
    return (
      <EasternCouncil
        view={match}
        order={order}
        back={() => setPlaying(false)}
        reduced={prefs.reduced}
        error={error || (storageError ? 'Autosave unavailable. Keep this tab open.' : '')}
      />
    )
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
        expand={() => setField(current.mission + 1)}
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
      className={`app ${page === 'Campaign' ? 'home' : page === 'Armory' ? 'workshop' : 'archive'}${prefs.reduced ? ' reduced' : ''}`}
    >
      <div
        className="backdrop"
        style={{
          backgroundImage: `url(${asset(match.snapshot.cleared >= 17 ? 'ayutthaya' : match.snapshot.cleared >= 13 ? 'lan-na' : match.snapshot.cleared >= 4 ? 'court' : 'toungoo-portrait').url})`,
        }}
      />
      <header>
        <Crest />
        <nav className="main-nav" aria-label="Main">
          {pages.map(([name, Icon]) => (
            <button
              key={name}
              type="button"
              aria-pressed={page === name || (page === 'Acts' && name === 'Campaign')}
              onClick={() => (name === 'Armory' ? inspect() : navigate(name))}
            >
              <Icon />
              {name}
            </button>
          ))}
        </nav>
        <div className="tools">
          <span className="build">V1 · Preview 0.9.0</span>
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
      <PreviewBanner unsafe={storageError || corrupt} />
      {page === 'Acts' && (
        <Acts
          legacy={() => openLegacy()}
          finished={finished}
          frontier={setField}
          snapshot={match.snapshot}
          open={campaign}
          unsafe={storageError || corrupt}
          guide={() => navigate('Field Guide')}
        />
      )}
      {page === 'Field Guide' && (
        <FieldGuide
          rules={() => showRules(true)}
          troops={() => navigate('Troops')}
          chooseAct={chooseAct}
        />
      )}
      {page === 'Troops' && (
        <Troops snapshot={match.snapshot} prepare={prepare} guide={() => navigate('Field Guide')} />
      )}
      {page === 'Generals' && (
        <Generals snapshot={match.snapshot} prepare={prepare} troops={() => navigate('Troops')} />
      )}
      {page === 'Armory' && <Armory prefs={prefs} />}
      {page === 'Campaign' &&
        (match.snapshot.cleared >= 4 ? (
          <Restoration
            legacy={() => openLegacy()}
            finished={finished}
            expand={setField}
            key={String(destination.index) + destination.tab}
            chooseAct={chooseAct}
            initialIndex={destination.index}
            initialTab={destination.tab}
            snapshot={match.snapshot}
            order={order}
            earlier={() => showChapters(true)}
            begin={(i) => {
              if (
                (i === current?.mission && !current.result) ||
                order({ type: 'Start', payload: { mission: battleId(i) } })
              )
                play()
            }}
          />
        ) : (
          <Campaign
            expand={setField}
            chooseAct={chooseAct}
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
        ))}
      {chapters && (
        <Chapters
          nextAct={() => campaign(Math.min(8, match.snapshot.cleared))}
          cleared={Math.min(4, match.snapshot.cleared)}
          current={current}
          close={() => showChapters(false)}
          begin={(i) => {
            if (i !== current?.mission || current.result) {
              if (!order({ type: 'Start', payload: { mission: battleId(i) } })) return
            }
            showChapters(false)
            play()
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
            if (current || order({ type: 'Start', payload: { mission: mission.id } })) play()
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
          <div className="eyebrow">Golden Empires · 0.7.8</div>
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
