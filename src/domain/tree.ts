import type { LineNode, Side } from './types'

/**
 * Walk a path of node ids starting at `root`.
 * Path is absolute from the variation root (first id must match `root.id`).
 * Returns the node at the end of the path, or `null` if any id is missing.
 */
export function getNodeByPath(root: LineNode, path: string[]): LineNode | null {
  if (path.length === 0) return null
  if (path[0] !== root.id) return null

  let current: LineNode = root
  for (let i = 1; i < path.length; i++) {
    const nextId = path[i]
    const next = current.children.find((child) => child.id === nextId)
    if (!next) return null
    current = next
  }
  return current
}

/** Children of a node (book continuations / branches). */
export function listChildren(node: LineNode): LineNode[] {
  return node.children
}

/**
 * Node reached after `path` (empty path = before root → synthetic start).
 * Empty path returns `null` (start position has no LineNode).
 */
export function getNodeAfterPath(root: LineNode, path: string[]): LineNode | null {
  if (path.length === 0) return null
  return getNodeByPath(root, path)
}

/** Book replies available after the given path (root children when path is empty). */
export function listChildrenAfterPath(root: LineNode, path: string[]): LineNode[] {
  if (path.length === 0) return [root]
  const node = getNodeByPath(root, path)
  return node ? node.children : []
}

/** Odd plies are White; even plies are Black. */
export function sideToMoveAtPly(ply: number): Side {
  return ply % 2 === 1 ? 'white' : 'black'
}

export function isPlyForColor(ply: number, color: Side): boolean {
  return sideToMoveAtPly(ply) === color
}

/**
 * Expected SAN for `color` at the next ply after `path`.
 * Uses the first book child when several branches exist (mainline default).
 * Returns `null` when there is no next move, or the next ply is not for `color`.
 */
export function getExpectedSanForColor(
  root: LineNode,
  path: string[],
  color: Side,
): string | null {
  const candidates = listChildrenAfterPath(root, path)
  if (candidates.length === 0) return null

  const next = candidates[0]
  if (!isPlyForColor(next.ply, color)) return null
  return next.san
}

/**
 * Next book node after `path` for the side to move (first child / mainline).
 * Empty path → variation root.
 */
export function getNextMainlineNode(root: LineNode, path: string[]): LineNode | null {
  const candidates = listChildrenAfterPath(root, path)
  return candidates[0] ?? null
}

/** Collect every node in the tree (pre-order). */
export function flattenNodes(root: LineNode): LineNode[] {
  const out: LineNode[] = [root]
  for (const child of root.children) {
    out.push(...flattenNodes(child))
  }
  return out
}

/**
 * Absolute path of node ids from `root` to `nodeId` (inclusive).
 * Returns `null` when the id is not in the tree.
 */
export function findPathToNode(
  root: LineNode,
  nodeId: string,
): string[] | null {
  if (root.id === nodeId) return [root.id]
  for (const child of root.children) {
    const sub = findPathToNode(child, nodeId)
    if (sub) return [root.id, ...sub]
  }
  return null
}

/** Build a lineKey for SRS cards (variation + path of node ids). */
export function lineKeyForPath(variationId: string, path: string[]): string {
  return `${variationId}:${path.join('/')}`
}
