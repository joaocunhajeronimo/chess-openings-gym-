/**
 * Helpers for highlighting the current drill path and branch structure
 * on a variation tree.
 */

/** Ids that appear on the drilled path (for CSS / aria). */
export function pathIdSet(path: string[]): ReadonlySet<string> {
  return new Set(path)
}

/**
 * Resolve which node is "current".
 * Prefers `currentNodeId` when set; otherwise the last id in `path`.
 */
export function resolveCurrentNodeId(
  path: string[],
  currentNodeId?: string,
): string | undefined {
  if (currentNodeId) return currentNodeId
  if (path.length === 0) return undefined
  return path[path.length - 1]
}

export function isOnPath(nodeId: string, pathIds: ReadonlySet<string>): boolean {
  return pathIds.has(nodeId)
}

export function isCurrentNode(
  nodeId: string,
  currentNodeId: string | undefined,
): boolean {
  return currentNodeId !== undefined && nodeId === currentNodeId
}

/** True when the node has more than one book continuation. */
export function isBranchPoint(childCount: number): boolean {
  return childCount > 1
}

/**
 * A sibling alternative: parent is on the focused path (or path empty at root),
 * this node is not on the path, and the parent has multiple children.
 */
export function isPathAlternative(
  nodeId: string,
  parentOnPath: boolean,
  parentChildCount: number,
  pathIds: ReadonlySet<string>,
): boolean {
  if (pathIds.size === 0) return false
  if (!parentOnPath) return false
  if (parentChildCount < 2) return false
  return !pathIds.has(nodeId)
}

/**
 * Off-path node that is not a direct path alternative (deeper side line).
 * Used to dim / collapse deep branches while keeping sibling choices visible.
 */
export function isDeepOffPath(
  onPath: boolean,
  isAlternative: boolean,
): boolean {
  return !onPath && !isAlternative
}
