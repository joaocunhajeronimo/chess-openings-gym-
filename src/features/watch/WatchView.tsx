import { useEffect } from 'react'

import type { Side } from '../../domain'
import { DrillBoard } from '../drill/DrillBoard'
import { useWatchPlayback } from './useWatchPlayback'
import type { WatchConfig } from './watchLogic'

type WatchViewProps = {
  config: WatchConfig
  /** Board orientation (may differ from playing color after flip). */
  orientation: Side
  onExit: () => void
  /** Jump into a drill with the same line settings. */
  onDrill?: () => void
  /** True while playback is mid-session (playing or paused with progress). */
  onActiveChange?: (active: boolean) => void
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

export function WatchView({
  config,
  orientation,
  onExit,
  onDrill,
  onActiveChange,
}: WatchViewProps) {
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
  const sessionInProgress =
    status === 'playing' || (status === 'paused' && userMovesDone > 0)

  useEffect(() => {
    onActiveChange?.(sessionInProgress)
  }, [sessionInProgress, onActiveChange])

  return (
    <section className="watch-view">
      <header className="watch-view-header">
        <h2>{title}</h2>
        <p>
          Watch · {config.color === 'white' ? 'White' : 'Black'} side ·{' '}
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
          orientation={orientation}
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
          End watch
        </button>
      </div>
    </section>
  )
}
