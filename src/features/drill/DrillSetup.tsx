import { useState, type FormEvent } from 'react'

import {
  DRILL_DEFAULTS,
  findVariationSummary,
  listOpenings,
  type OpponentMode,
  type Side,
} from '../../domain'
import { maxUserMovesForSide } from './drillLogic'
import type { DrillConfig } from './types'

type DrillSetupProps = {
  onStart: (config: DrillConfig) => void
  /** Optional: watch/auto-play the selected line before drilling. */
  onWatch?: (config: DrillConfig) => void
  onCancel: () => void
  initial?: Partial<DrillConfig>
}

function defaultVariationId(): string {
  const openings = listOpenings()
  const first = openings[0]?.variations[0]
  return first?.id ?? 'caro-kann-classic'
}

function openingIdForVariation(variationId: string): string {
  return findVariationSummary(variationId)?.opening.id ?? 'caro-kann'
}

export function DrillSetup({
  onStart,
  onWatch,
  onCancel,
  initial,
}: DrillSetupProps) {
  const openings = listOpenings()
  const [variationId, setVariationId] = useState(
    initial?.variationId ?? defaultVariationId(),
  )
  const [color, setColor] = useState<Side>(
    initial?.color ?? DRILL_DEFAULTS.color,
  )
  const [targetDepthPly, setTargetDepthPly] = useState(
    initial?.targetDepthPly ?? DRILL_DEFAULTS.targetDepthPly,
  )
  const [opponentMode, setOpponentMode] = useState<OpponentMode>(
    initial?.opponentMode ?? DRILL_DEFAULTS.opponentMode,
  )

  const selectedMeta = findVariationSummary(variationId)
  const maxPly = selectedMeta?.variation.maxPly ?? 12
  const maxUserMoves = maxUserMovesForSide(maxPly, color)
  const openingName = selectedMeta?.opening.name ?? 'Opening'
  const variationName = selectedMeta?.variation.name ?? variationId

  function setColorAndClamp(next: Side) {
    setColor(next)
    const nextMax = maxUserMovesForSide(maxPly, next)
    setTargetDepthPly((current) => Math.min(Math.max(1, current), nextMax || 1))
  }

  function buildConfig(): DrillConfig {
    return {
      openingId: openingIdForVariation(variationId),
      variationId,
      color,
      targetDepthPly: Math.min(Math.max(1, targetDepthPly), maxUserMoves || 1),
      opponentMode,
    }
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    onStart(buildConfig())
  }

  function handleWatch() {
    onWatch?.(buildConfig())
  }

  return (
    <form className="drill-setup" onSubmit={handleSubmit}>
      <header className="drill-setup-header">
        <h2>Start drill</h2>
        <p className="drill-setup-lead">
          Choose a line, then tune color, depth, and how the opponent replies.
        </p>
      </header>

      <section className="drill-setup-section" aria-labelledby="drill-line-label">
        <div className="drill-setup-section-head">
          <h3 id="drill-line-label">Line</h3>
          <p className="drill-setup-section-note">Opening and variation to train</p>
        </div>
        <label className="drill-field">
          <span className="visually-hidden">Opening / variation</span>
          <select
            value={variationId}
            onChange={(e) => {
              const nextId = e.target.value
              setVariationId(nextId)
              const nextMaxPly =
                findVariationSummary(nextId)?.variation.maxPly ?? 12
              const nextMax = maxUserMovesForSide(nextMaxPly, color)
              setTargetDepthPly((current) =>
                Math.min(Math.max(1, current), nextMax || 1),
              )
            }}
          >
            {openings.map((opening) => (
              <optgroup key={opening.id} label={opening.name}>
                {opening.variations.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.name}
                    {v.maxPly != null
                      ? ` (≤${maxUserMovesForSide(v.maxPly, 'white')}W / ${maxUserMovesForSide(v.maxPly, 'black')}B moves)`
                      : ''}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </label>
        <p className="drill-setup-selection" aria-live="polite">
          <span className="drill-setup-selection-opening">{openingName}</span>
          <span className="drill-setup-selection-sep" aria-hidden="true">
            /
          </span>
          <span className="drill-setup-selection-variation">{variationName}</span>
        </p>
      </section>

      <section className="drill-setup-section" aria-labelledby="drill-side-label">
        <div className="drill-setup-section-head">
          <h3 id="drill-side-label">Your side</h3>
          <p className="drill-setup-section-note">Pieces you will play</p>
        </div>
        <div
          className="drill-segment"
          role="radiogroup"
          aria-labelledby="drill-side-label"
        >
          <label
            className={
              color === 'white'
                ? 'drill-segment__option is-selected'
                : 'drill-segment__option'
            }
          >
            <input
              type="radio"
              name="color"
              checked={color === 'white'}
              onChange={() => setColorAndClamp('white')}
            />
            White
          </label>
          <label
            className={
              color === 'black'
                ? 'drill-segment__option is-selected'
                : 'drill-segment__option'
            }
          >
            <input
              type="radio"
              name="color"
              checked={color === 'black'}
              onChange={() => setColorAndClamp('black')}
            />
            Black
          </label>
        </div>
      </section>

      <section className="drill-setup-section" aria-labelledby="drill-depth-label">
        <div className="drill-setup-section-head">
          <h3 id="drill-depth-label">Depth</h3>
          <p className="drill-setup-section-note">
            How many of your moves to reach (opponent replies do not count)
          </p>
        </div>
        <label className="drill-field drill-field--depth">
          <span className="visually-hidden">Depth in your moves</span>
          <div className="drill-depth-row">
            <input
              type="number"
              min={1}
              max={maxUserMoves || 1}
              value={targetDepthPly}
              onChange={(e) => setTargetDepthPly(Number(e.target.value) || 1)}
              aria-describedby="drill-depth-hint"
            />
            <span className="drill-depth-unit">your moves</span>
          </div>
        </label>
        <p className="drill-setup-hint" id="drill-depth-hint">
          This line supports up to {maxUserMoves || 1}{' '}
          {color === 'white' ? 'White' : 'Black'} move
          {maxUserMoves === 1 ? '' : 's'}.
        </p>
      </section>

      <section className="drill-setup-section" aria-labelledby="drill-opp-label">
        <div className="drill-setup-section-head">
          <h3 id="drill-opp-label">Opponent</h3>
          <p className="drill-setup-section-note">How replies are played</p>
        </div>
        <div
          className="drill-segment"
          role="radiogroup"
          aria-labelledby="drill-opp-label"
        >
          <label
            className={
              opponentMode === 'auto'
                ? 'drill-segment__option is-selected'
                : 'drill-segment__option'
            }
          >
            <input
              type="radio"
              name="opponentMode"
              checked={opponentMode === 'auto'}
              onChange={() => setOpponentMode('auto')}
            />
            Auto (book)
          </label>
          <label
            className={
              opponentMode === 'manual'
                ? 'drill-segment__option is-selected'
                : 'drill-segment__option'
            }
          >
            <input
              type="radio"
              name="opponentMode"
              checked={opponentMode === 'manual'}
              onChange={() => setOpponentMode('manual')}
            />
            Manual
          </label>
        </div>
      </section>

      <div className="drill-setup-actions">
        <button type="submit" className="btn btn-primary">
          Begin
        </button>
        {onWatch ? (
          <button type="button" className="btn" onClick={handleWatch}>
            Watch
          </button>
        ) : null}
        <button type="button" className="btn" onClick={onCancel}>
          Cancel
        </button>
      </div>
    </form>
  )
}
