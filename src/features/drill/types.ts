import type {
  DrillSession,
  OpponentMode,
  Side,
} from '../../domain'

/** User-facing drill configuration (before / for a session). */
export type DrillConfig = {
  openingId: string
  variationId: string
  color: Side
  /**
   * How many moves the trainee must play (their side only).
   * Opponent replies do not count toward this depth.
   */
  targetDepthPly: number
  opponentMode: OpponentMode
}

export type DrillPrompt =
  | { kind: 'your-move' }
  | { kind: 'opponent-auto' }
  | { kind: 'opponent-manual' }
  | { kind: 'complete' }
  | { kind: 'failed' }

export type DrillFeedback =
  | { kind: 'none' }
  | { kind: 'wrong'; attemptedSan: string; expectedSan: string }
  | { kind: 'passed' }
  | { kind: 'failed'; attemptedSan: string; expectedSan: string }

/**
 * Event emitted when a drill ends (pass or fail) so mastery/SRS can hook in.
 * Failures also fire for wrong moves; passes fire when target depth is reached.
 */
export type DrillReviewEvent = {
  result: 'pass' | 'fail'
  session: DrillSession
  lineKey: string
  depthReached: number
  attemptedSan?: string
  expectedSan?: string
}

export type ApplyMoveResult =
  | { ok: true; session: DrillSession; passed: boolean }
  | {
      ok: false
      reason: 'illegal' | 'wrong-book' | 'not-active' | 'no-target'
      expectedSan?: string
      attemptedSan?: string
      session: DrillSession
    }
