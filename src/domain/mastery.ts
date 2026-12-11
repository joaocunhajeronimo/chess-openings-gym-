import type { LineNode, MasteryCard } from './types'
import { flattenNodes } from './tree'

/** Deep vs wide mastery snapshot (0–1 ratios + raw counts). */
export type MasterySummary = {
  /** Max ply reached across cards. */
  deepPly: number
  /** Catalog / variation max ply used as denominator (0 if unknown). */
  maxPly: number
  /** deepPly / maxPly clamped to [0, 1]. */
  deep: number
  /** Distinct segment cards with at least one review or branchesSeen. */
  wideCount: number
  /** Expected branch segments / nodes in scope. */
  wideTotal: number
  /** wideCount / wideTotal clamped to [0, 1]. */
  wide: number
  cardCount: number
  dueCount: number
}

function clamp01(n: number): number {
  if (Number.isNaN(n) || !Number.isFinite(n)) return 0
  return Math.max(0, Math.min(1, n))
}

/** Count nodes that have sibling alternatives (branch points) plus all nodes. */
export function countTreeStats(root: LineNode): {
  nodeCount: number
  maxPly: number
  branchPoints: number
} {
  const nodes = flattenNodes(root)
  let branchPoints = 0
  for (const node of nodes) {
    if (node.children.length > 1) branchPoints += 1
  }
  const maxPly = nodes.reduce((max, n) => Math.max(max, n.ply), 0)
  return { nodeCount: nodes.length, maxPly, branchPoints }
}

/**
 * Summarize deep vs wide mastery from persisted cards.
 * - Deep: max `depthReached` vs `maxPly` (from cards or override).
 * - Wide: cards that have been touched vs `wideTotal` (node count override or card-derived).
 */
export function summarizeMastery(
  cards: MasteryCard[],
  options?: {
    maxPly?: number
    wideTotal?: number
    now?: number
  },
): MasterySummary {
  const now = options?.now ?? Date.now()
  const deepPly = cards.reduce((max, c) => Math.max(max, c.depthReached), 0)
  const maxPly =
    options?.maxPly ??
    cards.reduce((max, c) => Math.max(max, c.depthReached), 0)
  const wideCount = cards.filter(
    (c) =>
      c.lastReviewedAt != null ||
      c.branchesSeen > 0 ||
      c.depthReached > 0 ||
      c.repetitions > 0,
  ).length
  const wideTotal = options?.wideTotal ?? Math.max(wideCount, cards.length, 1)
  const dueCount = cards.filter((c) => c.dueAt <= now).length

  return {
    deepPly,
    maxPly,
    deep: maxPly > 0 ? clamp01(deepPly / maxPly) : 0,
    wideCount,
    wideTotal,
    wide: wideTotal > 0 ? clamp01(wideCount / wideTotal) : 0,
    cardCount: cards.length,
    dueCount,
  }
}

/** Filter cards belonging to a variation (`lineKey` prefix `variationId:`). */
export function cardsForVariation(
  cards: MasteryCard[],
  variationId: string,
): MasteryCard[] {
  const prefix = `${variationId}:`
  return cards.filter((c) => c.lineKey.startsWith(prefix))
}
