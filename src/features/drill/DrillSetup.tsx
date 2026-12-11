import { useState, type FormEvent } from 'react'

import {
  DRILL_DEFAULTS,
  findVariationSummary,
  listOpenings,
  type OpponentMode,
  type Side,
} from '../../domain'
import type { DrillConfig } from './types'

type DrillSetupProps = {
  onStart: (config: DrillConfig) => void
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

export function DrillSetup({ onStart, onCancel, initial }: DrillSetupProps) {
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

  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    onStart({
      openingId: openingIdForVariation(variationId),
      variationId,
      color,
      targetDepthPly: Math.min(Math.max(1, targetDepthPly), maxPly),
      opponentMode,
    })
  }

  return (
    <form className="drill-setup" onSubmit={handleSubmit}>
      <h2>Start drill</h2>
      <p className="drill-setup-lead">
        Pick a line, your color, depth, and how opponent moves are played.
      </p>

      <label className="drill-field">
        <span>Opening / variation</span>
        <select
          value={variationId}
          onChange={(e) => setVariationId(e.target.value)}
        >
          {openings.map((opening) => (
            <optgroup key={opening.id} label={opening.name}>
              {opening.variations.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.name}
                  {v.maxPly != null ? ` (≤${v.maxPly} plies)` : ''}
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
            onChange={() => setColor('white')}
          />
          White
        </label>
        <label className="drill-radio">
          <input
            type="radio"
            name="color"
            checked={color === 'black'}
            onChange={() => setColor('black')}
          />
          Black
        </label>
      </fieldset>

      <label className="drill-field">
        <span>Depth (plies)</span>
        <input
          type="number"
          min={1}
          max={maxPly}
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
        <button type="button" className="btn" onClick={onCancel}>
          Cancel
        </button>
      </div>
    </form>
  )
}
