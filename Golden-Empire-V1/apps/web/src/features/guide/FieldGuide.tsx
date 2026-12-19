import { useState, type ReactNode } from 'react'
import {
  ArrowRight,
  Castle,
  Map as MapIcon,
  Mountain,
  RotateCcw,
  Scale,
  ShieldCheck,
  Users,
  Wheat,
} from 'lucide-react'
import { asset } from '../../catalog'
import { council, forecast, itinerary, missions, type Scenario } from './planner'
import { RouteMap } from './RouteMap'

function Choice({
  label,
  options,
  value,
  choose,
}: {
  label: string
  options: string[]
  value: number
  choose: (i: number) => void
}) {
  return (
    <fieldset className="switches">
      <legend>{label}</legend>
      <div>
        {options.map((option, i) => (
          <button type="button" key={option} aria-pressed={value === i} onClick={() => choose(i)}>
            {option}
          </button>
        ))}
      </div>
    </fieldset>
  )
}
export function Figures({ entries }: { entries: [string, ReactNode][] }) {
  return (
    <dl className="figures">
      {entries.map(([label, value]) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  )
}
function Feedback({ bad, children }: { bad: boolean; children: ReactNode }) {
  return (
    <output className="guide-feedback" data-warning={bad}>
      {children}
    </output>
  )
}
const subjects = ['Supply', 'Fortifications', 'Terrain', 'Diplomacy']
const icons = [Wheat, Castle, Mountain, Scale]
const lessons = [
  'Move the archers off B2 before taking the depot route. Passing through D2 resupplies the cart once. Both bridges cost two movement points.',
  'Leave one company at D3 while another advances. Protect the free guard from B5. A breach removes the defense bonus. You still need to defeat the garrison.',
  'The posts remain yours until recaptured. Clear the hill archers at F2 before crossing the valley. A dismounted infantry company can also cross the ridge.',
  'Either treaty leaves the local court in power. Your first agreement is permanent. A replay lets you try the Oath without changing the original terms.',
]
function ScenarioPanel({ index, reset }: { index: number; reset: () => void }) {
  const [mode, modeSet] = useState(0)
  const [spears, formation] = useState(0)
  const [delays, setDelays] = useState(0)
  const [lost, guard] = useState(0)
  const [terms, agree] = useState(0)
  const [settled, settle] = useState(false)
  const [relief, give] = useState(false)
  const [replay, period] = useState(0)
  const [oath, invoke] = useState(false)
  const scenario = index as Scenario
  const f = index === 0 || index === 2 ? forecast(scenario, !!mode, !!spears, delays) : null
  const { stability, loyalty, canRatify } = council(terms, settled, relief, oath)
  const mission = missions[index]
  const decision = !!terms || settled || relief
  return (
    <div className="study-grid">
      <section className="page-panel practice-map">
        <div className="book-line">
          <h2>{mission.title}</h2>
          <span className="eyebrow">{mission.year}</span>
        </div>
        {index === 3 ? (
          <div
            className="agreement"
            style={{
              backgroundImage: `linear-gradient(0deg,#0a1718 3%, #12141310 100%),url(${asset('court').url})`,
            }}
          >
            <Scale />
            <span className="eyebrow">Local court · {settled ? 'Settled' : 'Contested'}</span>
            <h2>{['Independent', 'Allied', 'Tributary'][terms]}</h2>
            <p>
              {canRatify
                ? 'The ruler keeps authority over the region.'
                : 'The council awaits your decision.'}
            </p>
          </div>
        ) : (
          <RouteMap
            scenario={scenario}
            path={itinerary(scenario, !!mode, !!spears)}
            blocked={index === 2 && !f}
            lost={!!lost}
            breach={!!mode}
          />
        )}
        <div className="map-notes">
          <h3>{mission.objective}</h3>
          <p>{lessons[index]}</p>
        </div>
      </section>
      <section className="page-panel controls">
        <div className="book-line">
          <div className="eyebrow">
            B{10 + index} · {subjects[index]}
          </div>
          <button type="button" className="folio-link" onClick={reset}>
            <RotateCcw />
            Reset
          </button>
        </div>
        <p>{mission.brief}</p>
        {index === 1 ? (
          <>
            <Choice
              label="Fort condition"
              options={['Intact', 'Breached']}
              value={mode}
              choose={modeSet}
            />
            <Choice label="Relief guard" options={['Alive', 'Lost']} value={lost} choose={guard} />
            <Figures
              entries={[
                ['Base DEF', 80],
                ['Fort', mode ? '0%' : '+25%'],
                ['Defense', mode ? 80 : 100],
              ]}
            />
            <Feedback bad={!!lost}>
              {lost
                ? 'Defeat. The relief guard must survive.'
                : mode
                  ? 'The breach is open. Defeat the garrison and hold both posts.'
                  : 'Move infantry beside H3 and spend its attack to breach the fort.'}
            </Feedback>
          </>
        ) : index === 3 ? (
          <>
            <Choice
              label="Council"
              options={['First council', 'After B13']}
              value={replay}
              choose={(i) => {
                period(i)
                invoke(false)
              }}
            />
            <Choice
              label="Agreement"
              options={['None', 'Alliance', 'Tribute']}
              value={terms}
              choose={(i) => {
                agree(i)
                if (!i && !relief && !settled) invoke(false)
              }}
            />
            <div className="toggles">
              <button
                type="button"
                aria-pressed={settled}
                onClick={() => {
                  settle(!settled)
                  if (settled && !terms && !relief) invoke(false)
                }}
              >
                {settled ? 'Boundary settled' : 'Settle boundary'}
              </button>
              <button
                type="button"
                aria-pressed={relief}
                onClick={() => {
                  give(!relief)
                  if (relief && !terms && !settled) invoke(false)
                }}
              >
                {relief ? 'Relief granted' : 'Grant relief'}
              </button>
            </div>
            <Figures
              entries={[
                ['Stability', stability],
                ['Loyalty', loyalty],
                ['Target', 60],
              ]}
            />
            <button
              className="oath-test"
              type="button"
              disabled={!replay || !decision || oath}
              onClick={() => invoke(true)}
            >
              {!replay ? 'Oath unlocks after B13' : oath ? 'Oath used' : 'Use Oath · +10 loyalty'}
            </button>
            <Feedback bad={!canRatify}>
              {canRatify
                ? 'Ready to ratify. Local rule continues.'
                : !settled
                  ? 'Settle the boundary dispute to ratify.'
                  : !terms
                    ? 'Choose an agreement.'
                    : 'Grant relief for 10 stability and 5 loyalty.'}
            </Feedback>
          </>
        ) : (
          <>
            {index === 2 && (
              <Choice
                label="Formation"
                options={['Infantry · 3', 'Spearmen · 2']}
                value={spears}
                choose={formation}
              />
            )}
            <Choice
              label="Route"
              options={
                index === 0 ? ['Main crossing', 'Depot detour'] : ['Mountain ridge', 'Valley road']
              }
              value={mode}
              choose={modeSet}
            />
            <div>
              <label className="delay-label" htmlFor="delay">
                Enemy delays{' '}
                <span>
                  +{delays} {delays === 1 ? 'round' : 'rounds'}
                </span>
              </label>
              <input
                type="range"
                id="delay"
                min="0"
                max="3"
                value={delays}
                onChange={(e) => setDelays(e.target.valueAsNumber)}
              />
            </div>
            {f ? (
              <>
                <Figures
                  entries={[
                    ['Start food', mission.food],
                    ['Rounds', f.rounds + delays],
                    ['Food left', Math.max(0, f.food)],
                  ]}
                />
                <Feedback bad={!f.supplied}>
                  {!f.supplied
                    ? 'Food runs out.'
                    : f.food === 1
                      ? 'Last ration.'
                      : 'Route supplied.'}{' '}
                  {mission.food} food{f.depot ? ' + 3 at D2' : ''} − {f.rounds} travel rounds −{' '}
                  {delays} delays.
                </Feedback>
              </>
            ) : (
              <Feedback bad>E4 costs 3 movement. Spearmen have 2. Try the valley road.</Feedback>
            )}
          </>
        )}
        <div className="guide-reward">
          <ShieldCheck />
          First victory · {mission.reward}
        </div>
      </section>
    </div>
  )
}

export function FieldGuide({
  troops,
  chooseAct,
  rules,
}: {
  rules: () => void
  troops: () => void
  chooseAct: () => void
}) {
  const [index, setIndex] = useState(0)
  const [version, renew] = useState(0)
  return (
    <main className="folio">
      <div className="folio-heading">
        <div>
          <div className="eyebrow">
            <span className="ornament" />
            Act III · The Northern Kingdoms
          </div>
          <h1>Field Guide</h1>
        </div>
        <div className="guide-links">
          <button type="button" className="folio-link" onClick={rules}>
            <ArrowRight />
            Battle rules
          </button>
          <button type="button" className="folio-link" onClick={troops}>
            <Users />
            Troops &amp; gear
          </button>
          <button type="button" className="folio-link" onClick={chooseAct}>
            <MapIcon />
            Choose act
            <ArrowRight />
          </button>
        </div>
      </div>
      <div className="lesson-tabs">
        {subjects.map((subject, i) => {
          const Icon = icons[i]
          return (
            <button
              type="button"
              key={subject}
              aria-pressed={index === i}
              onClick={() => setIndex(i)}
            >
              <Icon />
              <span>B{10 + i}</span>
              {subject}
            </button>
          )
        })}
      </div>
      <ScenarioPanel key={`${index}-${version}`} index={index} reset={() => renew((v) => v + 1)} />
      <p className="folio-caption">
        Practice only. Route estimates assume clear paths. Changing these examples leaves your
        campaign untouched.
      </p>
    </main>
  )
}
