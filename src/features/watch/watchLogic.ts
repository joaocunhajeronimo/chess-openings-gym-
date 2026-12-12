import {
  getNextMainlineNode,
  type LineNode,
  type Side,
} from '../../domain'
import {
  fenAfterPath,
  hasReachedTargetDepth,
  userMovesReached,
} from '../drill/drillLogic'

/** Default delay between auto-played book moves (readable pace). */
export const WATCH_MOVE_MS = 800

export type WatchConfig = {
  openingId: string
  variationId: string
  color: Side
  /**
   * How many trainee moves (selected side) to play through.
   * Use a large value (or the line max) for the full mainline.
   */
  targetDepthPly: number
}

export type WatchPlaybackStatus = 'idle' | 'playing' | 'paused' | 'finished'

/**
 * Absolute mainline path from the start position through at most
 * `targetUserMoves` moves by `color` (opponent replies included in the path
 * but not counted toward depth). Stops early if the tree ends.
 */
export function mainlinePathToDepth(
  root: LineNode,
  targetUserMoves: number,
  color: Side,
): string[] {
  if (targetUserMoves <= 0) return []

  const path: string[] = []
  while (!hasReachedTargetDepth(root, path, targetUserMoves, color)) {
    const next = getNextMainlineNode(root, path)
    if (!next) break
    path.push(next.id)
  }
  return path
}

/** FEN for the current watch cursor along a planned path. */
export function fenAtWatchStep(
  root: LineNode,
  plannedPath: string[],
  stepIndex: number,
): string {
  const clipped = plannedPath.slice(0, Math.max(0, stepIndex))
  return fenAfterPath(root, clipped)
}

/** Trainee moves shown so far at this step (for progress UI). */
export function watchUserMovesAtStep(
  root: LineNode,
  plannedPath: string[],
  stepIndex: number,
  color: Side,
): number {
  const clipped = plannedPath.slice(0, Math.max(0, stepIndex))
  return userMovesReached(root, clipped, color)
}

/** SAN of the move that advances from `stepIndex - 1` → `stepIndex`, if any. */
export function watchMoveSanAtStep(
  root: LineNode,
  plannedPath: string[],
  stepIndex: number,
): string | null {
  if (stepIndex <= 0 || stepIndex > plannedPath.length) return null
  const path = plannedPath.slice(0, stepIndex)
  let node: LineNode = root
  if (path[0] !== root.id) return null
  for (let i = 1; i < path.length; i++) {
    const next = node.children.find((c) => c.id === path[i])
    if (!next) return null
    node = next
  }
  return node.san
}
