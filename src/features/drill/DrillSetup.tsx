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
      <h2>Start drill</h2>
      <p className="drill-setup-lead">
        Pick a line, your color, how many of your moves to drill, and opponent
        mode.
      </p>

      <label className="drill-field">
        <span>Opening / variation</span>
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

      <fieldset className="drill-fieldset">
        <legend>Your color</legend>
        <label className="drill-radio">
          <input
            type="radio"
            name="color"
            checked={color === 'white'}
            onChange={() => setColorAndClamp('white')}
          />
          White
        </label>
        <label className="drill-radio">
          <input
            type="radio"
            name="color"
            checked={color === 'black'}
            onChange={() => setColorAndClamp('black')}
          />
          Black
        </label>
      </fieldset>

      <label className="drill-field">
        <span>Depth (your moves)</span>
        <input
          type="number"
          min={1}
          max={maxUserMoves || 1}
          value={targetDepthPly}
          onChange={(e) => setTargetDepthPly(Number(e.target.value) || 1)}
        />
      </label>

      <fieldset className="drill-fieldset">
        <legend>Opponent moves</legend>
        <label className="drill-radio">
          <input
            type="radio"
            name="opponentMode"
            checked={opponentMode === 'auto'}
            onChange={() => setOpponentMode('auto')}
          />
          Auto (book)
        </label>
        <label className="drill-radio">
          <input
            type="radio"
            name="opponentMode"
            checked={opponentMode === 'manual'}
            onChange={() => setOpponentMode('manual')}
          />
          Manual
        </label>
      </fieldset>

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
