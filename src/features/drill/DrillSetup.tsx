import { type FormEvent } from 'react'

import { findVariationSummary, listOpenings, type Side } from '../../domain'
import { maxUserMovesForSide } from './drillLogic'
import type { DrillConfig } from './types'

export type DrillSetupProps = {
  /** Current draft config (controlled from the main screen). */
  value: DrillConfig
  onChange: (next: DrillConfig) => void
  onStart: (config: DrillConfig) => void
  /** Optional: watch/auto-play the selected line before drilling. */
  onWatch?: (config: DrillConfig) => void
  /** Board orientation (independent of playing color). */
  orientation: Side
  onFlip: () => void
  /**
   * When true, session-changing controls are disabled.
   * Flip remains available.
   */
  locked?: boolean
  /** Called when the user tries to edit a locked control. */
  onLockedAttempt?: (reason: string) => void
  /** Panel open/collapsed while drilling or watching. */
  collapsed?: boolean
  onToggleCollapsed?: () => void
  /** Hide Begin/Watch when a session is already running. */
  hideStartActions?: boolean
  /** Optional stop control while a session is active. */
  onStopSession?: () => void
  stopLabel?: string
}

function openingIdForVariation(variationId: string): string {
  return findVariationSummary(variationId)?.opening.id ?? 'caro-kann'
}

const LOCK_HINT =
  'Stop the session to change opening, side, depth, or opponent.'

export function DrillSetup({
  value,
  onChange,
  onStart,
  onWatch,
  orientation,
  onFlip,
  locked = false,
  onLockedAttempt,
  collapsed = false,
  onToggleCollapsed,
  hideStartActions = false,
  onStopSession,
  stopLabel = 'Stop session',
}: DrillSetupProps) {
  const openings = listOpenings()
  const variationId = value.variationId
  const color = value.color
  const targetDepthPly = value.targetDepthPly
  const opponentMode = value.opponentMode

  const selectedMeta = findVariationSummary(variationId)
  const maxPly = selectedMeta?.variation.maxPly ?? 12
  const maxUserMoves = maxUserMovesForSide(maxPly, color)
  const openingName = selectedMeta?.opening.name ?? 'Opening'
  const variationName = selectedMeta?.variation.name ?? variationId
  const clampedDepth = Math.min(Math.max(1, targetDepthPly), maxUserMoves || 1)

  function patch(partial: Partial<DrillConfig>) {
    if (locked) {
      onLockedAttempt?.(LOCK_HINT)
      return
    }
    const nextVariationId = partial.variationId ?? variationId
    const nextColor = partial.color ?? color
    const nextMeta = findVariationSummary(nextVariationId)
    const nextMaxPly = nextMeta?.variation.maxPly ?? 12
    const nextMax = maxUserMovesForSide(nextMaxPly, nextColor)
    const rawDepth = partial.targetDepthPly ?? targetDepthPly
    onChange({
      openingId: openingIdForVariation(nextVariationId),
      variationId: nextVariationId,
      color: nextColor,
      targetDepthPly: Math.min(Math.max(1, rawDepth), nextMax || 1),
      opponentMode: partial.opponentMode ?? opponentMode,
    })
  }

  function guardLocked(): boolean {
    if (!locked) return false
    onLockedAttempt?.(LOCK_HINT)
    return true
  }

  function setDepth(next: number) {
    if (guardLocked()) return
    patch({ targetDepthPly: next })
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (locked) {
      onLockedAttempt?.(LOCK_HINT)
      return
    }
    onStart({
      ...value,
      targetDepthPly: clampedDepth,
    })
  }

  function handleWatch() {
    if (locked) {
      onLockedAttempt?.(LOCK_HINT)
      return
    }
    onWatch?.({
      ...value,
      targetDepthPly: clampedDepth,
    })
  }

  const summaryLine = `${openingName} / ${variationName} · ${
    color === 'white' ? 'White' : 'Black'
  } · ${clampedDepth} moves · ${
    orientation === 'white' ? 'White' : 'Black'
  } view`

  return (
    <form
      className={`drill-setup${collapsed ? ' drill-setup--collapsed' : ''}${
        locked ? ' drill-setup--locked' : ''
      }`}
      onSubmit={handleSubmit}
    >
      <header className="drill-setup-header">
        <div className="drill-setup-header-row">
          <h2>Session setup</h2>
          {onToggleCollapsed ? (
            <button
              type="button"
              className="drill-setup-collapse"
              aria-expanded={!collapsed}
              onClick={onToggleCollapsed}
            >
              {collapsed ? 'Expand' : 'Collapse'}
            </button>
          ) : null}
        </div>
        {collapsed ? (
          <p className="drill-setup-collapsed-summary">{summaryLine}</p>
        ) : (
          <p className="drill-setup-lead">
            {locked
              ? 'Session in progress — setup is locked. Flip the board anytime.'
              : 'Opening, side, depth, and board flip stay on this screen.'}
          </p>
        )}
      </header>

      {!collapsed ? (
        <>
          {locked ? (
            <p className="drill-setup-lock-banner" role="status">
              Settings locked during the session. Flip still works.
            </p>
          ) : null}

          <section
            className="drill-setup-section"
            aria-labelledby="drill-line-label"
          >
            <div className="drill-setup-section-head">
              <h3 id="drill-line-label">Line</h3>
              <p className="drill-setup-section-note">
                Opening and variation to train
              </p>
            </div>
            <div
              className={`drill-field drill-lock-target${locked ? ' is-locked' : ''}`}
              onClick={() => {
                if (locked) onLockedAttempt?.(LOCK_HINT)
              }}
            >
              <label>
                <span className="visually-hidden">Opening / variation</span>
                <select
                  value={variationId}
                  disabled={locked}
                  aria-disabled={locked}
                  onChange={(e) => {
                    if (guardLocked()) return
                    patch({ variationId: e.target.value })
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
            </div>
            <p className="drill-setup-selection" aria-live="polite">
              <span className="drill-setup-selection-opening">
                {openingName}
              </span>
              <span className="drill-setup-selection-sep" aria-hidden="true">
                /
              </span>
              <span className="drill-setup-selection-variation">
                {variationName}
              </span>
            </p>
          </section>

          <section
            className="drill-setup-section"
            aria-labelledby="drill-side-label"
          >
            <div className="drill-setup-section-head">
              <h3 id="drill-side-label">Your side</h3>
              <p className="drill-setup-section-note">Pieces you will play</p>
            </div>
            <div
              className={`drill-segment${locked ? ' is-locked' : ''}`}
              role="radiogroup"
              aria-labelledby="drill-side-label"
              aria-disabled={locked}
              onClickCapture={(e) => {
                if (!locked) return
                e.preventDefault()
                e.stopPropagation()
                onLockedAttempt?.(LOCK_HINT)
              }}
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
                  disabled={locked}
                  onChange={() => patch({ color: 'white' })}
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
                  disabled={locked}
                  onChange={() => patch({ color: 'black' })}
                />
                Black
              </label>
            </div>
          </section>

          <section
            className="drill-setup-section"
            aria-labelledby="drill-depth-label"
          >
            <div className="drill-setup-section-head">
              <h3 id="drill-depth-label">Depth</h3>
              <p className="drill-setup-section-note">
                How many of your moves to reach (opponent replies do not count)
              </p>
            </div>
            <div className="drill-field drill-field--depth">
              <span className="visually-hidden" id="drill-depth-value-label">
                Depth in your moves
              </span>
              <div
                className={`drill-stepper drill-lock-target${locked ? ' is-locked' : ''}`}
                role="group"
                aria-labelledby="drill-depth-value-label"
                aria-describedby="drill-depth-hint"
                onClick={() => {
                  if (locked) onLockedAttempt?.(LOCK_HINT)
                }}
              >
                <button
                  type="button"
                  className="drill-stepper__btn"
                  aria-label="Decrease depth"
                  disabled={locked || clampedDepth <= 1}
                  onClick={() => {
                    if (guardLocked()) return
                    setDepth(clampedDepth - 1)
                  }}
                >
                  −
                </button>
                <input
                  className="drill-stepper__value"
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  value={clampedDepth}
                  disabled={locked}
                  aria-valuemin={1}
                  aria-valuemax={maxUserMoves || 1}
                  aria-valuenow={clampedDepth}
                  aria-label="Depth in your moves"
                  onChange={(e) => {
                    if (guardLocked()) return
                    const digits = e.target.value.replace(/\D/g, '')
                    if (digits === '') {
                      setDepth(1)
                      return
                    }
                    setDepth(Number(digits))
                  }}
                />
                <button
                  type="button"
                  className="drill-stepper__btn"
                  aria-label="Increase depth"
                  disabled={locked || clampedDepth >= (maxUserMoves || 1)}
                  onClick={() => {
                    if (guardLocked()) return
                    setDepth(clampedDepth + 1)
                  }}
                >
                  +
                </button>
                <span className="drill-depth-unit">your moves</span>
              </div>
            </div>
            <p className="drill-setup-hint" id="drill-depth-hint">
              This line supports up to {maxUserMoves || 1}{' '}
              {color === 'white' ? 'White' : 'Black'} move
              {maxUserMoves === 1 ? '' : 's'}.
            </p>
          </section>

          <section
            className="drill-setup-section"
            aria-labelledby="drill-opp-label"
          >
            <div className="drill-setup-section-head">
              <h3 id="drill-opp-label">Opponent</h3>
              <p className="drill-setup-section-note">How replies are played</p>
            </div>
            <div
              className={`drill-segment${locked ? ' is-locked' : ''}`}
              role="radiogroup"
              aria-labelledby="drill-opp-label"
              aria-disabled={locked}
              onClickCapture={(e) => {
                if (!locked) return
                e.preventDefault()
                e.stopPropagation()
                onLockedAttempt?.(LOCK_HINT)
              }}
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
                  disabled={locked}
                  onChange={() => patch({ opponentMode: 'auto' })}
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
                  disabled={locked}
                  onChange={() => patch({ opponentMode: 'manual' })}
                />
                Manual
              </label>
            </div>
          </section>

          <section
            className="drill-setup-section"
            aria-labelledby="drill-flip-label"
          >
            <div className="drill-setup-section-head">
              <h3 id="drill-flip-label">Board</h3>
              <p className="drill-setup-section-note">
                Flip orientation without changing your side or the position
              </p>
            </div>
            <div className="drill-flip-row">
              <button
                type="button"
                className="btn drill-flip-btn"
                onClick={onFlip}
                aria-pressed={orientation !== color}
              >
                Flip board
              </button>
              <span className="drill-flip-status">
                {orientation === 'white' ? 'White' : 'Black'} at bottom
              </span>
            </div>
          </section>

          <div className="drill-setup-actions">
            {!hideStartActions ? (
              <>
                <button type="submit" className="btn btn-primary">
                  Begin drill
                </button>
                {onWatch ? (
                  <button type="button" className="btn" onClick={handleWatch}>
                    Watch
                  </button>
                ) : null}
              </>
            ) : null}
            {onStopSession ? (
              <button type="button" className="btn" onClick={onStopSession}>
                {stopLabel}
              </button>
            ) : null}
          </div>
        </>
      ) : (
        <div className="drill-setup-collapsed-actions">
          <button
            type="button"
            className="btn drill-flip-btn"
            onClick={onFlip}
            aria-pressed={orientation !== color}
          >
            Flip board
          </button>
          {onStopSession ? (
            <button type="button" className="btn" onClick={onStopSession}>
              {stopLabel}
            </button>
          ) : null}
        </div>
      )}
    </form>
  )
}

export type { Side }
