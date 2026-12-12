import { DrillBoard } from '../drill/DrillBoard'
import { useWatchPlayback } from './useWatchPlayback'
import type { WatchConfig } from './watchLogic'

type WatchViewProps = {
  config: WatchConfig
  onExit: () => void
  /** Jump into a drill with the same line settings. */
  onDrill?: () => void
}

function statusLabel(
  status: ReturnType<typeof useWatchPlayback>['status'],
  lastSan: string | null,
): string {
  switch (status) {
    case 'idle':
      return 'Ready to watch'
    case 'playing':
      return lastSan ? `Playing ${lastSan}` : 'Playing…'
    case 'paused':
      return lastSan ? `Paused after ${lastSan}` : 'Paused'
    case 'finished':
      return 'Line finished'
  }
}

export function WatchView({ config, onExit, onDrill }: WatchViewProps) {
  const {
    document,
    fen,
    status,
    lastSan,
    userMovesDone,
    plannedPath,
    play,
    pause,
    stop,
    replay,
  } = useWatchPlayback(config)

  const openingName = document.opening.name
  const variationName = document.variation.name
  const title =
    variationName.includes(openingName) || openingName.includes(variationName)
      ? variationName
      : `${openingName}, ${variationName}`

  const canPause = status === 'playing'
  const canPlay = status === 'idle' || status === 'paused'
  const canReplay = status === 'finished' || status === 'paused'

  return (
    <section className="watch-view">
      <header className="watch-view-header">
        <h2>{title}</h2>
        <p>
          Watch · {config.color === 'white' ? 'White' : 'Black'} orientation ·{' '}
          {config.targetDepthPly} your moves
        </p>
      </header>

      <p className="watch-prompt" data-status={status}>
        {statusLabel(status, lastSan)}
        {plannedPath.length > 0 ? (
          <span className="watch-progress">
            {' '}
            · move {userMovesDone}/{config.targetDepthPly}
          </span>
        ) : null}
      </p>

      <div className="watch-board-wrap">
        <DrillBoard
          fen={fen}
          orientation={config.color}
          canDragColor={null}
          onMove={() => false}
          disabled
        />
      </div>

      <div className="watch-view-actions" role="group" aria-label="Playback">
        {canPlay ? (
          <button type="button" className="btn btn-primary" onClick={play}>
            {status === 'paused' ? 'Resume' : 'Play'}
          </button>
        ) : null}
        {canPause ? (
          <button type="button" className="btn btn-primary" onClick={pause}>
            Pause
          </button>
        ) : null}
        {canReplay && status === 'finished' ? (
          <button type="button" className="btn btn-primary" onClick={replay}>
            Replay
          </button>
        ) : null}
        <button
          type="button"
          className="btn"
          onClick={stop}
          disabled={status === 'idle' && userMovesDone === 0}
        >
          Stop
        </button>
        {onDrill ? (
          <button type="button" className="btn" onClick={onDrill}>
            Drill this line
          </button>
        ) : null}
        <button type="button" className="btn" onClick={onExit}>
          Back
        </button>
      </div>
    </section>
  )
}
