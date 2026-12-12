import { useEffect, useState } from 'react'

import type { MasterySummary, Side } from '../../domain'
import { VariationGraph } from '../graph'
import { MasteryMeters } from '../mastery'
import { DrillBoard } from './DrillBoard'
import { userMovesReached } from './drillLogic'
import { useDrillSession } from './useDrillSession'
import type { DrillConfig, DrillReviewEvent } from './types'

type DrillViewProps = {
  config: DrillConfig
  /** Board orientation (may differ from playing color after flip). */
  orientation: Side
  onExit: () => void
  onReview?: (event: DrillReviewEvent) => void
  /** Optional mastery snapshot shown after a finished session. */
  masterySummary?: MasterySummary | null
  /** Report whether the drill session is still active (locks setup). */
  onActiveChange?: (active: boolean) => void
  /** When true, hide the variation tree toggle chrome (parent shows it). */
  defaultShowGraph?: boolean
}

function promptLabel(
  prompt: ReturnType<typeof useDrillSession>['prompt'],
): string {
  switch (prompt.kind) {
    case 'your-move':
      return 'Your move'
    case 'opponent-auto':
      return 'Opponent playing…'
    case 'opponent-manual':
      return "Play opponent's move"
    case 'complete':
      return 'Line complete'
    case 'failed':
      return 'Incorrect move'
  }
}

export function DrillView({
  config,
  orientation,
  onExit,
  onReview,
  masterySummary,
  onActiveChange,
  defaultShowGraph = true,
}: DrillViewProps) {
  const {
    document,
    session,
    fen,
    prompt,
    feedback,
    canDragColor,
    attemptMove,
    jumpToNode,
    reset,
  } = useDrillSession({ config, onReview })

  const [showGraph, setShowGraph] = useState(defaultShowGraph)
  const finished = session.status !== 'active'
  const movesDone = userMovesReached(
    document.variation.root,
    session.path,
    config.color,
  )

  useEffect(() => {
    onActiveChange?.(session.status === 'active')
  }, [session.status, onActiveChange])

  return (
    <section className={`drill-view${showGraph ? ' drill-view--with-graph' : ''}`}>
      <header className="drill-view-header">
        <h2>
          {document.opening.name.includes(document.variation.name) ||
          document.variation.name.includes(document.opening.name)
            ? document.variation.name
            : `${document.opening.name}, ${document.variation.name}`}
        </h2>
        <p>
          Drill · {config.color === 'white' ? 'White' : 'Black'} ·{' '}
          {config.targetDepthPly} your moves · {config.opponentMode}
        </p>
      </header>

      <p className="drill-prompt" data-kind={prompt.kind}>
        {promptLabel(prompt)}
        {!finished ? (
          <span className="drill-progress">
            {' '}
            · move {movesDone}/{config.targetDepthPly}
          </span>
        ) : null}
      </p>

      <div className="drill-main">
        <div className="drill-main-board">
          <DrillBoard
            fen={fen}
            orientation={orientation}
            canDragColor={finished ? null : canDragColor}
            onMove={attemptMove}
            disabled={finished}
          />

          {feedback.kind === 'failed' ? (
            <div className="drill-feedback drill-feedback-fail" role="status">
              <p>
                You played <strong>{feedback.attemptedSan}</strong>. Correct was{' '}
                <strong>{feedback.expectedSan}</strong>.
              </p>
            </div>
          ) : null}

          {feedback.kind === 'passed' ? (
            <div className="drill-feedback drill-feedback-pass" role="status">
              <p>
                Passed — played {config.targetDepthPly} of your moves.
              </p>
            </div>
          ) : null}
        </div>

        {showGraph ? (
          <aside className="drill-graph-panel" aria-label="Variation graph">
            <VariationGraph
              variation={document.variation}
              path={session.path}
              title="Variation tree"
              showDrillHint
              onSelectNode={(nodeId) => {
                jumpToNode(nodeId)
                setShowGraph(true)
              }}
            />
          </aside>
        ) : null}
      </div>

      {finished && masterySummary && masterySummary.cardCount > 0 ? (
        <div className="drill-session-mastery">
          <MasteryMeters summary={masterySummary} title="Mastery" />
        </div>
      ) : null}

      <div className="drill-view-actions">
        <button
          type="button"
          className="btn"
          aria-pressed={showGraph}
          onClick={() => setShowGraph((v) => !v)}
        >
          {showGraph ? 'Hide tree' : 'Variation tree'}
        </button>
        {finished ? (
          <>
            <button type="button" className="btn btn-primary" onClick={reset}>
              Retry
            </button>
            <button type="button" className="btn" onClick={onExit}>
              End session
            </button>
          </>
        ) : (
          <button type="button" className="btn" onClick={onExit}>
            End drill
          </button>
        )}
      </div>
    </section>
  )
}
