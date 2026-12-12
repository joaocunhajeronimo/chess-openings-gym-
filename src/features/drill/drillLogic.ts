import { Chess } from 'chess.js'

import {
  START_FEN,
  getNextMainlineNode,
  isPlyForColor,
  lineKeyForPath,
  listChildrenAfterPath,
  type DrillSession,
  type LineNode,
  type Side,
} from '../../domain'
import type { ApplyMoveResult, DrillConfig, DrillPrompt } from './types'

export function createDrillSession(config: DrillConfig): DrillSession {
  return {
    id: crypto.randomUUID(),
    openingId: config.openingId,
    variationId: config.variationId,
    color: config.color,
    targetDepthPly: config.targetDepthPly,
    opponentMode: config.opponentMode,
    path: [],
    status: 'active',
    startedAt: Date.now(),
  }
}

/** FEN after the played path (start position when path is empty). */
export function fenAfterPath(root: LineNode, path: string[]): string {
  if (path.length === 0) return START_FEN
  if (path[0] !== root.id) return START_FEN
  let node: LineNode = root
  for (let i = 1; i < path.length; i++) {
    const next = node.children.find((c) => c.id === path[i])
    if (!next) return node.fenAfter ?? START_FEN
    node = next
  }
  return node.fenAfter ?? START_FEN
}

/** Deepest half-move (ply) reached along `path` (for mastery / tree metrics). */
export function depthReached(root: LineNode, path: string[]): number {
  if (path.length === 0) return 0
  let node: LineNode = root
  if (path[0] !== root.id) return 0
  for (let i = 1; i < path.length; i++) {
    const next = node.children.find((c) => c.id === path[i])
    if (!next) return node.ply
    node = next
  }
  return node.ply
}

/**
 * Max trainee moves available in a line of `maxPly` half-moves for `color`.
 * White: plies 1,3,5… → ceil(maxPly/2). Black: 2,4,6… → floor(maxPly/2).
 */
export function maxUserMovesForSide(maxPly: number, color: Side): number {
  if (maxPly <= 0) return 0
  return color === 'white' ? Math.ceil(maxPly / 2) : Math.floor(maxPly / 2)
}

/** Count moves played by `color` along the path (opponent replies excluded). */
export function userMovesReached(
  root: LineNode,
  path: string[],
  color: Side,
): number {
  if (path.length === 0) return 0
  if (path[0] !== root.id) return 0
  let count = 0
  let node: LineNode = root
  if (isPlyForColor(node.ply, color)) count += 1
  for (let i = 1; i < path.length; i++) {
    const next = node.children.find((c) => c.id === path[i])
    if (!next) break
    node = next
    if (isPlyForColor(node.ply, color)) count += 1
  }
  return count
}

/** True when the trainee has played at least `targetUserMoves` of their moves. */
export function hasReachedTargetDepth(
  root: LineNode,
  path: string[],
  targetUserMoves: number,
  color: Side,
): boolean {
  return userMovesReached(root, path, color) >= targetUserMoves
}

/** Next book candidates after the current path. */
export function nextBookMoves(root: LineNode, path: string[]): LineNode[] {
  return listChildrenAfterPath(root, path)
}

/**
 * Whose turn is next in the book (based on next node ply).
 * Returns null when there is no continuation.
 */
export function nextSideToMove(root: LineNode, path: string[]): Side | null {
  const next = getNextMainlineNode(root, path)
  if (!next) return null
  return isPlyForColor(next.ply, 'white') ? 'white' : 'black'
}

export function isUserTurn(
  root: LineNode,
  path: string[],
  color: Side,
): boolean {
  const side = nextSideToMove(root, path)
  return side === color
}

export function isOpponentTurn(
  root: LineNode,
  path: string[],
  color: Side,
): boolean {
  const side = nextSideToMove(root, path)
  return side !== null && side !== color
}

export function promptForSession(
  root: LineNode,
  session: DrillSession,
): DrillPrompt {
  if (session.status === 'passed') return { kind: 'complete' }
  if (session.status === 'failed') return { kind: 'failed' }
  if (
    hasReachedTargetDepth(
      root,
      session.path,
      session.targetDepthPly,
      session.color,
    )
  ) {
    return { kind: 'complete' }
  }
  if (nextBookMoves(root, session.path).length === 0) {
    return { kind: 'complete' }
  }
  if (isUserTurn(root, session.path, session.color)) {
    return { kind: 'your-move' }
  }
  return session.opponentMode === 'auto'
    ? { kind: 'opponent-auto' }
    : { kind: 'opponent-manual' }
}

function finish(
  session: DrillSession,
  status: 'passed' | 'failed',
): DrillSession {
  return {
    ...session,
    status,
    finishedAt: Date.now(),
  }
}

function appendNode(session: DrillSession, node: LineNode): DrillSession {
  return {
    ...session,
    path: [...session.path, node.id],
  }
}

/**
 * Apply a book node already known to be a valid continuation.
 * Marks passed when trainee-move depth is reached (or tree ends early).
 */
export function applyBookNode(
  root: LineNode,
  session: DrillSession,
  node: LineNode,
): DrillSession {
  if (session.status !== 'active') return session
  const next = appendNode(session, node)
  const depthMet = hasReachedTargetDepth(
    root,
    next.path,
    session.targetDepthPly,
    session.color,
  )
  if (depthMet || nextBookMoves(root, next.path).length === 0) {
    // Depth met on a trainee move, or tree exhausted before target.
    return finish(next, 'passed')
  }
  return next
}

/** Auto-play the mainline opponent reply. Returns null if not applicable. */
export function applyAutoOpponentMove(
  root: LineNode,
  session: DrillSession,
): DrillSession | null {
  if (session.status !== 'active') return null
  if (session.opponentMode !== 'auto') return null
  if (!isOpponentTurn(root, session.path, session.color)) return null
  const next = getNextMainlineNode(root, session.path)
  if (!next) return null
  return applyBookNode(root, session, next)
}

/**
 * Resolve a board drag (from/to) against the book.
 * Wrong book move fails the session; illegal chess move returns without failing.
 */
export function applyBoardMove(
  root: LineNode,
  session: DrillSession,
  from: string,
  to: string,
  promotion: string = 'q',
): ApplyMoveResult {
  if (session.status !== 'active') {
    return { ok: false, reason: 'not-active', session }
  }

  const candidates = nextBookMoves(root, session.path)
  if (candidates.length === 0) {
    return { ok: false, reason: 'no-target', session }
  }

  if (from === to) {
    return { ok: false, reason: 'illegal', session }
  }

  const fen = fenAfterPath(root, session.path)
  const chess = new Chess(fen)
  // chess.js v1 throws on illegal moves instead of returning null.
  let move
  try {
    move = chess.move({
      from,
      to,
      promotion: promotion as 'q' | 'r' | 'b' | 'n',
    })
  } catch {
    return { ok: false, reason: 'illegal', session }
  }
  if (!move) {
    return { ok: false, reason: 'illegal', session }
  }

  const attemptedSan = move.san
  const match = candidates.find((c) => c.san === attemptedSan)
  if (!match) {
    const expectedSan = candidates[0].san
    const failed = finish(session, 'failed')
    return {
      ok: false,
      reason: 'wrong-book',
      attemptedSan,
      expectedSan,
      session: failed,
    }
  }

  const next = applyBookNode(root, session, match)
  return {
    ok: true,
    session: next,
    passed: next.status === 'passed',
  }
}

export function reviewLineKey(session: DrillSession): string {
  return lineKeyForPath(session.variationId, session.path)
}

/** SAN of the expected mainline continuation, if any. */
export function expectedMainlineSan(
  root: LineNode,
  path: string[],
): string | null {
  return getNextMainlineNode(root, path)?.san ?? null
}

/** Pieces the user may drag for the current prompt. */
export function draggableColor(
  root: LineNode,
  session: DrillSession,
): Side | null {
  if (session.status !== 'active') return null
  const side = nextSideToMove(root, session.path)
  if (!side) return null
  if (side === session.color) return session.color
  if (session.opponentMode === 'manual') return side
  return null
}
