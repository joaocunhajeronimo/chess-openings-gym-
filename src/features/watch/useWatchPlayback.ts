import { useEffect, useRef, useState } from 'react'

import { loadVariationById, type LineNode, type VariationDocument } from '../../domain'
import {
  fenAtWatchStep,
  mainlinePathToDepth,
  watchMoveSanAtStep,
  watchUserMovesAtStep,
  WATCH_MOVE_MS,
  type WatchConfig,
  type WatchPlaybackStatus,
} from './watchLogic'

export type UseWatchPlaybackResult = {
  document: VariationDocument
  root: LineNode
  fen: string
  status: WatchPlaybackStatus
  /** How many book plies have been played (0 = start position). */
  stepIndex: number
  plannedPath: string[]
  lastSan: string | null
  userMovesDone: number
  play: () => void
  pause: () => void
  stop: () => void
  /** Restart from the beginning and play. */
  replay: () => void
}

/**
 * Auto-plays the book mainline at a readable pace for the selected depth.
 * Independent of the drill session — no SRS / pass-fail side effects.
 *
 * Remount (via React `key`) when config changes so playback starts fresh.
 */
export function useWatchPlayback(config: WatchConfig): UseWatchPlaybackResult {
  const document = loadVariationById(config.variationId)
  const root = document.variation.root

  const plannedPath = mainlinePathToDepth(
    root,
    config.targetDepthPly,
    config.color,
  )

  const [stepIndex, setStepIndex] = useState(0)
  const [status, setStatus] = useState<WatchPlaybackStatus>(() =>
    plannedPath.length === 0 ? 'finished' : 'playing',
  )
  const statusRef = useRef(status)

  useEffect(() => {
    statusRef.current = status
  }, [status])

  // Derive finished when the cursor reaches the end while still "playing".
  const effectiveStatus: WatchPlaybackStatus =
    status === 'playing' &&
    plannedPath.length > 0 &&
    stepIndex >= plannedPath.length
      ? 'finished'
      : status

  // Advance one ply while playing.
  useEffect(() => {
    if (status !== 'playing') return
    if (stepIndex >= plannedPath.length) return

    const timer = window.setTimeout(() => {
      if (statusRef.current !== 'playing') return
      setStepIndex((n) => Math.min(n + 1, plannedPath.length))
    }, WATCH_MOVE_MS)

    return () => window.clearTimeout(timer)
  }, [status, stepIndex, plannedPath.length])

  const fen = fenAtWatchStep(root, plannedPath, stepIndex)
  const lastSan = watchMoveSanAtStep(root, plannedPath, stepIndex)
  const userMovesDone = watchUserMovesAtStep(
    root,
    plannedPath,
    stepIndex,
    config.color,
  )

  function play() {
    if (plannedPath.length === 0) {
      setStatus('finished')
      return
    }
    if (stepIndex >= plannedPath.length) {
      setStepIndex(0)
    }
    setStatus('playing')
  }

  function pause() {
    if (effectiveStatus === 'playing') setStatus('paused')
  }

  function stop() {
    setStepIndex(0)
    setStatus('idle')
  }

  function replay() {
    setStepIndex(0)
    setStatus(plannedPath.length === 0 ? 'finished' : 'playing')
  }

  return {
    document,
    root,
    fen,
    status: effectiveStatus,
    stepIndex,
    plannedPath,
    lastSan,
    userMovesDone,
    play,
    pause,
    stop,
    replay,
  }
}
