import { Gallery } from '../battle/command/Muster'
import { Sprite } from '../battle/command/Landscape'
import data from '../../../../../content/campaigns/restoration.json'
import { lazy, Suspense, Component, type ReactNode, useState } from 'react'
import {
  Mountain,
  BowArrow,
  RotateCcw,
  Shield,
  Sword,
  Swords,
  ZoomIn,
  ZoomOut,
  RotateCw,
} from 'lucide-react'
import { asset, kits, sword } from '../../catalog'
import type { Preferences } from '../../persistence/preferences'
import './armory.css'

const Viewer = lazy(() => import('../../rendering/scene/Viewer'))
const elephant = data.recruits.find((t) => t.id === 'U06')
if (!elephant) throw new Error('Missing elephant kit')
const [attack, defense, move, range] = elephant.stats
const training = [
  ...kits,
  {
    id: elephant.id,
    name: 'Elephants',
    attack,
    defense,
    move,
    range,
    gold: elephant.price,
    assetId: 'lan-na',
  },
]
const icons = [Sword, Shield, BowArrow, Mountain]
class ViewerGuard extends Component<
  { children: ReactNode; onFailure: () => void },
  { failed: boolean }
> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  componentDidCatch() {
    this.props.onFailure()
  }
  render() {
    return this.state.failed ? null : this.props.children
  }
}

export function Armory({ prefs }: { prefs: Preferences }) {
  const [painted, show] = useState(false)
  const [kit, setKit] = useState(kits[0])
  const [failed, setFailed] = useState(false)
  const [ready, setReady] = useState(false)
  const [zoom, setZoom] = useState(1)
  const [angle, setAngle] = useState(0.25)
  const [attack, setAttack] = useState(0)
  const [shown, setShown] = useState(true)
  const mounted = kit.id === 'U06'
  const isSword = kit.assetId === sword.assetId
  const fallback = failed || prefs.portrait
  const fallbackAsset = mounted
    ? asset('lan-na')
    : asset(asset('rig-h-practice').fallbackId ?? 'toungoo-portrait')
  function adjust(step: number) {
    setZoom((z) => Math.min(1.6, Math.max(0.7, Math.round((z + step) * 10) / 10)))
  }
  function reset() {
    setZoom(1)
    setAngle(0.25)
  }
  if (painted)
    return (
      <main className="cr-armory">
        <Gallery back={() => show(false)} />
      </main>
    )
  return (
    <main className="armory">
      <section className="kit">
        <div className="eyebrow">
          <span className="ornament" /> Training yard
        </div>
        <h1>Armory</h1>
        <button type="button" className="cr-open" onClick={() => show(true)}>
          <Sprite sheet="captains" id={0} />
          <span>
            Painted roster<small>8 companies · 6 commanders</small>
          </span>
          <Swords />
        </button>
        <div className="kits">
          {training.map((item, i) => {
            const Icon = icons[i]
            return (
              <button
                key={item.id}
                type="button"
                aria-pressed={kit.id === item.id}
                onClick={() => {
                  setKit(item)
                  setShown(true)
                  setAttack(0)
                }}
              >
                <Icon />
                {item.name}
              </button>
            )
          })}
        </div>
        <dl className="stats">
          {(['attack', 'defense', 'move', 'range'] as const).map((key) => (
            <div key={key}>
              <dt>{key}</dt>
              <dd>{kit[key]}</dd>
            </div>
          ))}
        </dl>
        <h3>
          {mounted
            ? 'Elephant harness'
            : isSword
              ? sword.name
              : kit.id === 'U03'
                ? 'Training spear'
                : 'Training bow'}
        </h3>
        <p className="note">
          {mounted
            ? 'W06 adds 5 defense to elephant commands after B17. Inspect the training harness here at any time.'
            : isSword
              ? 'W01 grants +' +
                sword.attackBonus +
                ' attack after the first B01 victory. The values above are base attributes.'
              : 'This kit is for inspection only. Previewing it does not unlock a unit.'}
        </p>
        {!fallback && ready && (
          <div className="actions">
            <button
              type="button"
              className="secondary"
              onClick={() => {
                setShown(!shown)
                setAttack(0)
              }}
            >
              {(shown ? 'Hide ' : 'Show ') + (mounted ? 'harness' : 'weapon')}
            </button>
            {(mounted || isSword) && shown && !prefs.reduced && (
              <button type="button" className="primary" onClick={() => setAttack((n) => n + 1)}>
                <Swords />
                {mounted ? 'Test charge' : 'Test swing'}
              </button>
            )}
          </div>
        )}
      </section>
      <section className="stage" aria-label="Equipment preview">
        {fallback ? (
          <div className="portrait" style={{ backgroundImage: `url(${fallbackAsset.url})` }}>
            <div>
              <output>
                {prefs.portrait ? 'Illustration mode' : '3D unavailable. Showing campaign artwork.'}
              </output>
              {!prefs.portrait && (
                <button
                  className="secondary"
                  type="button"
                  onClick={() => {
                    setReady(false)
                    setFailed(false)
                  }}
                >
                  Retry 3D
                </button>
              )}
            </div>
          </div>
        ) : (
          <>
            <ViewerGuard onFailure={() => setFailed(true)}>
              <Suspense fallback={null}>
                <Viewer
                  kit={kit}
                  visible={shown}
                  reduced={prefs.reduced}
                  angle={angle}
                  zoom={zoom}
                  swing={attack}
                  onReady={setReady}
                  onError={setFailed}
                  rotate={setAngle}
                  scale={adjust}
                />
              </Suspense>
            </ViewerGuard>
            {ready ? (
              <div className="camera">
                <button
                  type="button"
                  className="icon"
                  aria-label="Rotate left"
                  onClick={() => setAngle((a) => a - 0.4)}
                >
                  <RotateCcw />
                </button>
                <button
                  type="button"
                  className="icon"
                  aria-label="Rotate right"
                  onClick={() => setAngle((a) => a + 0.4)}
                >
                  <RotateCw />
                </button>
                <button
                  type="button"
                  className="icon"
                  aria-label="Zoom out"
                  disabled={zoom <= 0.7}
                  onClick={() => adjust(-0.1)}
                >
                  <ZoomOut />
                </button>
                <button
                  type="button"
                  className="icon"
                  aria-label="Zoom in"
                  disabled={zoom >= 1.6}
                  onClick={() => adjust(0.1)}
                >
                  <ZoomIn />
                </button>
                <button type="button" className="reset" onClick={reset}>
                  Reset view
                </button>
              </div>
            ) : (
              <output className="loading">Loading equipment…</output>
            )}
          </>
        )}
      </section>
    </main>
  )
}
