import type { LineNode } from '../../domain'

/** Chess-style single-ply label, e.g. `1. e4` or `1... c6`. */
export function formatMoveLabel(node: LineNode): string {
  const moveNumber = Math.ceil(node.ply / 2)
  if (node.ply % 2 === 1) {
    return `${moveNumber}. ${node.san}`
  }
  return `${moveNumber}... ${node.san}`
}

/** Move number for a ply (`1` for ply 1–2, `2` for ply 3–4, …). */
export function moveNumberForPly(ply: number): number {
  return Math.ceil(ply / 2)
}

/** True when this ply is White's half-move. */
export function isWhitePly(ply: number): boolean {
  return ply % 2 === 1
}

/**
 * Move-pair label for a White node plus optional Black reply,
 * e.g. `1. e4 e5` or `1. e4` when Black is missing.
 */
export function formatMovePair(white: LineNode, black?: LineNode | null): string {
  const n = moveNumberForPly(white.ply)
  if (black) return `${n}. ${white.san} ${black.san}`
  return `${n}. ${white.san}`
}

/**
 * Summarize a path as move pairs: `1. e4 c6  2. d4 d5`.
 */
export function formatPathAsPairs(root: LineNode, path: string[]): string {
  if (path.length === 0) return 'No line selected'
  if (path[0] !== root.id) return 'No line selected'

  const nodes: LineNode[] = [root]
  let cursor: LineNode = root
  for (let i = 1; i < path.length; i++) {
    const next = cursor.children.find((c) => c.id === path[i])
    if (!next) break
    nodes.push(next)
    cursor = next
  }

  const parts: string[] = []
  let i = 0
  while (i < nodes.length) {
    const node = nodes[i]
    if (isWhitePly(node.ply)) {
      const black =
        nodes[i + 1] && !isWhitePly(nodes[i + 1].ply) ? nodes[i + 1] : null
      parts.push(formatMovePair(node, black))
      i += black ? 2 : 1
    } else {
      parts.push(formatMoveLabel(node))
      i += 1
    }
  }
  return parts.join('  ')
}
