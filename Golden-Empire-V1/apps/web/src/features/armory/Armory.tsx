import { lazy, Suspense, Component, type ReactNode, useState } from 'react'
import { BowArrow, RotateCcw, Shield, Sword, Swords, ZoomIn, ZoomOut, RotateCw } from 'lucide-react'
import { asset, kits, sword } from '../../catalog'
import type { Preferences } from '../../persistence/preferences'
import './armory.css'

const Viewer = lazy(() => import('../../rendering/scene/Viewer'))
const icons = [Sword, Shield, BowArrow]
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
  const [kit, setKit] = useState(kits[0])
  const [failed, setFailed] = useState(false)
  const [ready, setReady] = useState(false)
  const [zoom, setZoom] = useState(1)
  const [angle, setAngle] = useState(0.25)
  const [attack, setAttack] = useState(0)
  const [shown, setShown] = useState(true)
  const isSword = kit.assetId === sword.assetId
  const fallback = failed || prefs.portrait
  const fallbackAsset = asset(asset('rig-h-practice').fallbackId ?? 'toungoo-portrait')
  function adjust(step: number) {
    setZoom((z) => Math.min(1.6, Math.max(0.7, Math.round((z + step) * 10) / 10)))
  }
  function reset() {
    setZoom(1)
    setAngle(0.25)
  }
  return (
    <main className="armory">
      <section className="kit">
        <div className="eyebrow">
          <span className="ornament" /> Training yard
        </div>
        <h1>Armory</h1>
        <p>Inspect a practice figure and compare troop equipment.</p>
        <div className="kits">
          {kits.map((item, i) => {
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
        <h3>{isSword ? sword.name : kit.id === 'U03' ? 'Training spear' : 'Training bow'}</h3>
        <p className="note">
          {isSword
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
              {shown ? 'Hide weapon' : 'Show weapon'}
            </button>
            {isSword && shown && !prefs.reduced && (
              <button type="button" className="primary" onClick={() => setAttack((n) => n + 1)}>
                <Swords />
                Test swing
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
