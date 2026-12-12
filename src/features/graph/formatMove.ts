import type { LineNode } from '../../domain'

/** Chess-style move label, e.g. `1. e4` or `1... c6`. */
export function formatMoveLabel(node: LineNode): string {
  const moveNumber = Math.ceil(node.ply / 2)
  if (node.ply % 2 === 1) {
    return `${moveNumber}. ${node.san}`
  }
  return `${moveNumber}... ${node.san}`
}
