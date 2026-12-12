/**
 * Helpers for highlighting the current drill path on a variation tree.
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
