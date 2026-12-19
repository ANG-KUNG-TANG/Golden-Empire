import { levels } from '../battle/command/theater'
import { Swords } from 'lucide-react'
import { useState } from 'react'
import { Layers3, Lock, Check, ChevronRight } from 'lucide-react'
import type { Battle } from '../../adapters/wasm/battle'
import allBoards from '../../../../../content/campaigns/B01-board.json'
import './chapters.css'
import { ArrowRight, Flag, MapPin, ScrollText, Sword, UserRound } from 'lucide-react'
import { battleId, asset, character, mission, sword } from '../../catalog'
import { Dialog } from '../../state/ui/Dialog'

const boards = allBoards.slice(0, 4)
export function Campaign({
  expand,
  chooseAct,
  progress,
  chapters,
  cleared,
  onSelect,
  onGeneral,
}: {
  expand: (mission: number) => void
  chooseAct: () => void
  chapters: () => void
  cleared: number
  progress: string
  onSelect: () => void
  onGeneral: () => void
}) {
  const next = Math.min(cleared, 3)
  return (
    <main className="campaign">
      <div className="hero">
        <div className="eyebrow">
          <span className="ornament" />
          Act I <span className="dot" /> {mission.act}
        </div>
        <h1>{cleared ? 'Act I' : mission.title}</h1>
        <p className="story">
          {cleared
            ? `The Making of a Commander · ${cleared} of 4 missions complete.`
            : mission.story}
        </p>
        <div className="actions">
          <button type="button" className="primary" onClick={onSelect}>
            <ScrollText /> {progress} <ArrowRight />
          </button>
          <button type="button" className="secondary" onClick={onGeneral}>
            <UserRound /> View general
          </button>
        </div>
        <div className="chapter-links">
          <button
            type="button"
            className="choose-act cr-story-link"
            onClick={() => expand(next + 1)}
          >
            <Swords />
            Battle levels · {levels(next + 1)}
          </button>
          <button type="button" className="chapter-link" onClick={chapters}>
            Campaign map · {cleared}/4 <ChevronRight />
          </button>
          <button type="button" className="choose-act" onClick={chooseAct}>
            <Layers3 /> Choose act
          </button>
        </div>
      </div>
      <section className="summary" aria-label="Mission details">
        <div className="label-rule">
          <span className="eyebrow">Mission 0{next + 1}</span>
          <span />
          <small>
            {mission.region} · {mission.period}
          </small>
        </div>
        <div className="facts">
          <div
            className="thumbnail"
            style={{ backgroundImage: `url(${asset('act-one-road').url})` }}
            role="img"
            aria-label="A supply cart on the road to Toungoo"
          />
          <div>
            <Flag />
            <span>
              <small>Objective</small>
              {cleared
                ? ['Escort', 'Protect infantry', 'Take the crossing', 'Defend the king'][next]
                : 'Supply escort'}
            </span>
          </div>
          <div>
            <UserRound />
            <span>
              <small>Commander</small>
              {character.name}
            </span>
          </div>
          <div>
            <Sword />
            <span>
              <small>First victory</small>
              {cleared ? ['W01', 'S-B1', 'W02 spear', 'W09 banner'][next] : sword.name}
            </span>
          </div>
        </div>
      </section>
    </main>
  )
}

export function Briefing({
  resume,
  unlocked,
  begin,
  close,
  inspect,
}: {
  resume: boolean
  unlocked: boolean
  begin: () => void
  close: () => void
  inspect: () => void
}) {
  return (
    <Dialog title="Mission briefing" onClose={close}>
      <span className="eyebrow">
        <MapPin />
        {mission.region} · {mission.period} · {mission.id}
      </span>
      <h2>{mission.title}</h2>
      <blockquote>“{mission.opening}”</blockquote>
      <h3>Objectives</h3>
      <ol>
        {mission.objectives.map((o) => (
          <li key={o.id}>{o.text}</li>
        ))}
      </ol>
      <h3>First victory</h3>
      <p>
        Unlock {mission.firstClear.unlock} and receive the {sword.name.toLowerCase()} (+
        {sword.attackBonus} attack).
      </p>
      <p className="note">
        Move Bayinnaung once. Bring the cart to I3 by turn 8. Losing either unit ends the mission.
        This encounter is dramatized.
        {unlocked && ' Command and W01 already earned. Replays give no extra reward.'}
      </p>
      <button type="button" className="primary" onClick={begin}>
        {resume ? 'Continue battle' : 'Begin mission'}
      </button>
      <button type="button" className="secondary" onClick={inspect}>
        Inspect equipment <ArrowRight />
      </button>
    </Dialog>
  )
}

export function Chapters({
  cleared,
  current,
  close,
  begin,
  nextAct,
}: {
  nextAct: () => void
  cleared: number
  current: Battle | null
  close: () => void
  begin: (i: number) => void
}) {
  const [index, select] = useState(
    current && !current.result && current.mission < 4 ? current.mission : Math.min(cleared, 3),
  )
  const board = boards[index]
  const inProgress = current && !current.result
  const blocked = inProgress && current.mission !== index
  const resume = inProgress && current.mission === index
  return (
    <Dialog title="Act I missions" onClose={close}>
      {cleared === 4 && (
        <button type="button" className="secondary" onClick={nextAct}>
          Enter Act II <ArrowRight />
        </button>
      )}
      <div className="eyebrow">Act I · {cleared} / 4 complete</div>
      <div className="mission-list">
        {boards.map((entry, i) => (
          <button
            key={entry.title}
            type="button"
            aria-pressed={i === index}
            disabled={i > cleared}
            onClick={() => select(i)}
          >
            <b>{battleId(i)}</b>
            {entry.title}
            {i > cleared ? <Lock /> : i < cleared ? <Check /> : <ChevronRight />}
          </button>
        ))}
      </div>
      <div
        className="scene"
        style={{
          backgroundImage:
            'linear-gradient(0deg,#090f10f2,#08121422),url(' +
            asset(index === 0 ? 'act-one-road' : 'valley').url +
            ')',
        }}
      >
        <small>DRAMATIZED · {board.limit} TURNS</small>
        <p>“{board.opening}”</p>
      </div>
      <p>{board.brief}</p>
      <div className="loot">
        {index < cleared ? 'Earned' : 'First victory'} · {board.reward}
      </div>
      {blocked ? (
        <p>Finish {battleId(current.mission)} before switching missions.</p>
      ) : (
        <button type="button" className="primary" onClick={() => begin(index)}>
          {resume ? 'Continue battle' : index < cleared ? 'Replay' : 'Begin mission'} <ArrowRight />
        </button>
      )}
      <details className="codex">
        <summary>Act I codex · Rewards</summary>
        <p>
          Tabinshwehti serves as mentor through B04. These encounters and dialogue are dramatized.
        </p>
        {boards.map((m, i) => (
          <p key={m.title}>
            {i < cleared ? '✓' : '○'} {battleId(i)} · {m.reward}
          </p>
        ))}
        <p>
          Rally is available for training from B02. Equipment bonuses are reserved for the next act.
        </p>
      </details>
    </Dialog>
  )
}
