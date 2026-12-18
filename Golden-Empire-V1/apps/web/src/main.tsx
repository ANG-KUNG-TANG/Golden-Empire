import { createRoot } from 'react-dom/client'
import { openGame } from './adapters/wasm'
import {
  actThreePreview,
  actTwoPreview,
  restoreBattle,
  openPreferences,
  parsePreferences,
  preferences,
} from './persistence/preferences'
import { mission } from './catalog'
import { App } from './App'
import '@fontsource/cinzel/latin-600.css'
import '@fontsource/eb-garamond/latin-500.css'
import '@fontsource/inter/latin-400.css'
import '@fontsource/inter/latin-600.css'
import './styles/global.css'

const element = document.getElementById('root')
if (!element) throw new Error('Missing application root')
const root = createRoot(element)
async function boot() {
  const game = await openGame()
  let db: IDBDatabase | undefined
  let raw: unknown
  let corrupt = false
  try {
    db = await openPreferences()
    raw = await preferences(db)
    corrupt = !(await restoreBattle(db, game.battle.load))
  } catch {
    db = undefined
  }
  const initial = parsePreferences(raw, matchMedia('(prefers-reduced-motion: reduce)').matches)
  const restoration = actThreePreview()
    ? (document.querySelector('#north-checkpoint')?.textContent ??
      JSON.stringify((await import('../../../scripts/b10-checkpoint.json')).default))
    : (document.querySelector('#restoration-checkpoint')?.textContent ??
      (actTwoPreview()
        ? JSON.stringify((await import('../../../scripts/b05-checkpoint.json')).default)
        : null))
  if (!corrupt && restoration && !game.battle.read().revision && !game.battle.load(restoration))
    throw new Error('Invalid campaign checkpoint')
  const battlePreview =
    !corrupt &&
    (location.hash === '#battle' || document.querySelector('meta[name="battle-preview"]') !== null)
  if (battlePreview) {
    const checkpoint = document.querySelector('#act-checkpoint')?.textContent
    if (checkpoint && !game.battle.read().snapshot.battle && !game.battle.load(checkpoint))
      throw new Error('Invalid preview checkpoint')
    const saved = game.battle.read()
    if (!saved.snapshot.battle)
      game.battle.send(saved.revision, { type: 'Start', payload: { mission: mission.id } })
  }
  root.render(
    <App battlePreview={battlePreview} corrupt={corrupt} game={game} initial={initial} db={db} />,
  )
}
boot().catch(() =>
  root.render(
    <main className="boot-error">
      <h1>Game unavailable</h1>
      <p>Check the connection and WebAssembly support in this browser.</p>
      <button className="primary" type="button" onClick={() => location.reload()}>
        Retry
      </button>
    </main>,
  ),
)
