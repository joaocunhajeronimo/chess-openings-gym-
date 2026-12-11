import { DrillBoard } from './DrillBoard'
import { useDrillSession } from './useDrillSession'
import type { DrillConfig, DrillReviewEvent } from './types'

type DrillViewProps = {
  config: DrillConfig
  onExit: () => void
  onReview?: (event: DrillReviewEvent) => void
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

export function DrillView({ config, onExit, onReview }: DrillViewProps) {
  const {
    document,
    session,
    fen,
    prompt,
    feedback,
    boardOrientation,
    canDragColor,
    attemptMove,
    reset,
  } = useDrillSession({ config, onReview })

  const finished = session.status !== 'active'
  const ply = session.path.length

  return (
    <section className="drill-view">
      <header className="drill-view-header">
        <h2>{document.variation.name}</h2>
        <p>
          {config.color === 'white' ? 'White' : 'Black'} · depth{' '}
          {config.targetDepthPly} · {config.opponentMode}
        </p>
      </header>

      <p className="drill-prompt" data-kind={prompt.kind}>
        {promptLabel(prompt)}
        {!finished ? (
          <span className="drill-progress">
            {' '}
            · ply {ply}/{config.targetDepthPly}
          </span>
        ) : null}
      </p>

      <DrillBoard
        fen={fen}
        orientation={boardOrientation}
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
          <p>Passed — reached depth {config.targetDepthPly}.</p>
        </div>
      ) : null}

      <div className="drill-view-actions">
        {finished ? (
          <>
            <button type="button" className="btn btn-primary" onClick={reset}>
              Retry
            </button>
            <button type="button" className="btn" onClick={onExit}>
              Change setup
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
