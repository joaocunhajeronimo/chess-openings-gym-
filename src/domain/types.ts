/** Domain types for openings, drills, and SRS schedule state. */

export type Side = 'white' | 'black'

export type OpponentMode = 'auto' | 'manual'

export type DrillSessionStatus = 'active' | 'passed' | 'failed'

export type ReviewResult = 'pass' | 'fail'

/** Standard chess start position (parent of every variation root). */
export const START_FEN =
  'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1'

/**
 * MVP drill defaults (from project decisions).
 * `targetDepthPly` is trainee moves (your side only), not total half-moves.
 */
export const DRILL_DEFAULTS = {
  color: 'white' as Side,
  /** Number of moves the trainee must play (opponent replies do not count). */
  targetDepthPly: 6,
  opponentMode: 'auto' as OpponentMode,
} as const

export type Opening = {
  id: string
  name: string
  eco?: string
  description?: string
}

export type LineNode = {
  id: string
  san: string
  uci?: string
  fenAfter?: string
  /** Half-move index from start (`1` = White’s first move). */
  ply: number
  children: LineNode[]
  parentId?: string
}

export type Variation = {
  id: string
  openingId: string
  name: string
  description?: string
  root: LineNode
}

/** Catalog entry for one variation (points at a seed file). */
export type VariationSummary = {
  id: string
  name: string
  file: string
  maxPly?: number
  nodeCount?: number
  branchPoints?: number
}

/** Catalog entry for one opening. */
export type OpeningSummary = {
  id: string
  name: string
  eco?: string
  variations: VariationSummary[]
}

export type OpeningCatalog = {
  schemaVersion: number
  description: string
  openings: OpeningSummary[]
}

/** Full variation seed document (opening denormalized + tree). */
export type VariationDocument = {
  schemaVersion: number
  licensing: string
  opening: Opening
  variation: Variation
}

export type DrillSession = {
  id: string
  openingId: string
  variationId: string
  color: Side
  /** Trainee-move target (opponent replies do not count). */
  targetDepthPly: number
  opponentMode: OpponentMode
  /** Node ids played so far (from root toward leaves). */
  path: string[]
  status: DrillSessionStatus
  startedAt: number
  finishedAt?: number
}

/**
 * SRS card keyed to a line segment (variation + node path).
 * SM-2-style fields; deep vs wide mastery consume depthReached / branchesSeen.
 */
export type MasteryCard = {
  id: string
  /** e.g. `${variationId}:${nodeIdPathJoined}` */
  lineKey: string
  easeFactor: number
  intervalDays: number
  repetitions: number
  dueAt: number
  lastReviewedAt?: number
  lastResult?: ReviewResult
  depthReached: number
  branchesSeen: number
}

/** Alias used in the plan domain sketch. */
export type ScheduleState = MasteryCard
