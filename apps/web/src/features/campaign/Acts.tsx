import { frontActs } from '../battle/roads/atlas'
import { landscapeStyle, provinceStyle } from '../battle/terrainArt'
import { ArrowLeft, ArrowRight, BookOpen, Check, LockKeyhole, Eye, Flag } from 'lucide-react'
import type { BattleView } from '../../adapters/wasm/battle'
import { asset, battleId } from '../../catalog'
import { campaignURL, previewAct } from '../../persistence/preferences'

const acts = [
  {
    numeral: 'I',
    title: 'The Making of a Commander',
    years: '1530s',
    start: 0,
    end: 4,
    art: 'toungoo-portrait',
  },
  { numeral: 'II', title: 'The Broken Crown', years: '1550–1552', start: 4, end: 9, art: 'court' },
  {
    numeral: 'III',
    title: 'The Northern Kingdoms',
    years: '1553–1557',
    start: 9,
    end: 13,
    art: 'realm',
  },
  {
    numeral: 'IV',
    title: 'Beyond the Mountains',
    years: '1557–1563',
    start: 13,
    end: 17,
    art: 'lan-na',
  },
  {
    numeral: 'V',
    title: 'The War of the White Elephants',
    years: '1563–1569',
    start: 17,
    end: 23,
    art: 'ivory',
  },
]

export function PreviewBanner({ unsafe }: { unsafe: boolean }) {
  const act = previewAct()
  if (!act) return null
  return (
    <div className="save-strip">
      <span>
        <Eye />
        Act {act === 6 ? 'VI' : acts[act - 1].numeral} preview ·{' '}
        {unsafe ? 'Session only' : 'Separate save'}
      </span>
      <a href={campaignURL('main')} target={unsafe ? '_blank' : undefined} rel="noopener">
        <ArrowLeft />
        Main campaign{unsafe ? ' · New tab' : ''}
      </a>
    </div>
  )
}

export function Acts({
  snapshot,
  open,
  unsafe,
  guide,
  frontier,
  legacy,
  finished,
}: {
  snapshot: BattleView['snapshot']
  open: (index?: number) => void
  unsafe: boolean
  guide: () => void
  frontier: (m: number) => void
  legacy: () => void
  finished: number
}) {
  const { battle, cleared } = snapshot
  const current = battle && !battle.result ? battle.mission : Math.min(22, cleared)
  return (
    <main className="folio">
      <div className="folio-heading">
        <div>
          <div className="eyebrow">
            <span className="ornament" />
            {previewAct() ? 'Preview progress' : 'Story progress'} · {cleared + finished} / 28
          </div>
          <h1>Choose act</h1>
        </div>
        <button type="button" className="folio-link" onClick={() => open()}>
          <ArrowLeft />
          Back to campaign
        </button>
      </div>
      <div className="act-shelf">
        {acts.map(({ numeral, title, years, start, end, art }, i) => {
          const locked = cleared < start
          const selected = current >= start && current < end
          const completed = Math.min(end - start, Math.max(0, cleared - start))
          const next = selected ? current : Math.min(cleared, end - 1)
          return (
            <section
              key={title}
              className="act-cover"
              data-current={selected}
              style={{
                ...(i < 4
                  ? provinceStyle(
                      i,
                      'linear-gradient(180deg,#070e11a1,#13160d17 26%,#081519ee 66%,#101617 100%)',
                    )
                  : {
                      backgroundImage: `linear-gradient(180deg, #070e1199, #14150a05 24%, #0b1315e8 65%, #0c1415 100%), url(${asset(art).url})`,
                    }),
              }}
            >
              <div className="act-period">
                <span>Act {numeral}</span>
                <span>{years}</span>
              </div>
              <div className="act-copy">
                <div className="eyebrow">
                  {locked ? <LockKeyhole /> : completed === end - start ? <Check /> : <Flag />}
                  {battle?.result === null && selected
                    ? 'In progress'
                    : locked
                      ? 'Locked'
                      : completed === end - start
                        ? 'Complete'
                        : 'Current act'}{' '}
                  · {battleId(start)}–{battleId(end - 1)}
                </div>
                <h2>{title}</h2>
                <div className="act-bars" aria-hidden="true">
                  {Array.from({ length: end - start }, (_, n) => (
                    <span key={battleId(n + start)} data-earned={n < completed} />
                  ))}
                </div>
                <p>
                  {locked
                    ? `Finish ${battleId(start - 1)} to unlock in this campaign.`
                    : `${completed} of ${end - start} missions complete`}
                </p>
                {locked ? (
                  <a
                    href={campaignURL(i === 1 ? 2 : i === 2 ? 3 : i === 3 ? 4 : 5)}
                    target={unsafe ? '_blank' : undefined}
                    rel="noopener"
                    className="secondary"
                  >
                    <Eye />
                    Preview Act {numeral} <ArrowRight />
                  </a>
                ) : (
                  <button
                    type="button"
                    className={selected ? 'primary' : 'secondary'}
                    onClick={() => open(next)}
                  >
                    Open Act {numeral} <ArrowRight />
                  </button>
                )}
              </div>
            </section>
          )
        })}
        <section
          className="act-cover"
          style={{
            backgroundImage: `linear-gradient(180deg,#10171675,transparent 25%,#091513f5 66%),url(${asset('mekong').url})`,
            backgroundPosition: 'center',
          }}
        >
          <div className="act-period">
            <span>Act VI</span>
            <span>1569–1581</span>
          </div>
          <div className="act-copy">
            <div className="eyebrow">
              <Flag /> Tactical · B39–B45
            </div>
            <h2>The Burden of Empire</h2>
            <p>Story · B24–B28 · {finished}/5</p>
            {cleared === 23 ? (
              <button type="button" className="primary" onClick={legacy}>
                Act VI story <ArrowRight />
              </button>
            ) : (
              <a
                className="secondary"
                href={campaignURL(6)}
                target={unsafe ? '_blank' : undefined}
                rel="noopener"
              >
                <Eye /> Preview Act VI story
              </a>
            )}
            <button type="button" className="secondary" onClick={() => frontier(39)}>
              Open Act VI <ArrowRight />
            </button>
          </div>
        </section>
      </div>
      <div className="wide-acts">
        {frontActs.slice(6).map((a) => (
          <button
            type="button"
            key={a.roman}
            style={landscapeStyle(a.ids[0])}
            onClick={() => frontier(a.ids[0])}
          >
            <span>
              <small>Act {a.roman} · Tactical fiction · 7 battles</small>
              {a.title}
            </span>
            <ArrowRight />
          </button>
        ))}
      </div>
      <div className="folio-foot">
        <a className="folio-link cp-link" href="?campaign=companions">
          Companion campaigns
        </a>
        <p>
          {unsafe
            ? 'Saving is unavailable. Previews open in a new tab. Keep this tab open to retain progress.'
            : 'Each preview uses its own save. Victories there stay separate from your main campaign.'}
        </p>
        <button className="folio-link" type="button" onClick={guide}>
          <BookOpen />
          Study Act III
        </button>
      </div>
    </main>
  )
}
