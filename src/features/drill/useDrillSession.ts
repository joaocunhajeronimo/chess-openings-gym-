import { useEffect, useRef, useState } from 'react'

import {
  findPathToNode,
  loadVariationById,
  type DrillSession,
  type LineNode,
  type Side,
  type VariationDocument,
} from '../../domain'
import {
  applyAutoOpponentMove,
  applyBoardMove,
  createDrillSession,
  depthReached,
  draggableColor,
  expectedMainlineSan,
  fenAfterPath,
  promptForSession,
  reviewLineKey,
} from './drillLogic'
import type {
  DrillConfig,
  DrillFeedback,
  DrillPrompt,
  DrillReviewEvent,
} from './types'

export type UseDrillSessionOptions = {
  config: DrillConfig
  /** Called once when the session ends in pass or fail (SRS / mastery hook). */
  onReview?: (event: DrillReviewEvent) => void
}

export type UseDrillSessionResult = {
  document: VariationDocument
  root: LineNode
  session: DrillSession
  fen: string
  prompt: DrillPrompt
  feedback: DrillFeedback
  /** Defaults to playing color; prefer an App-level flip override for display. */
  boardOrientation: Side
  canDragColor: Side | null
  attemptMove: (from: string, to: string) => boolean
  /** Jump the active session to a book node (drill-from-node). */
  jumpToNode: (nodeId: string) => boolean
  reset: () => void
}

function emitReview(
  onReview: ((event: DrillReviewEvent) => void) | undefined,
  emittedRef: { current: string | null },
  root: LineNode,
  session: DrillSession,
  extras?: { attemptedSan?: string; expectedSan?: string },
) {
  if (!onReview) return
  if (session.status !== 'passed' && session.status !== 'failed') return
  if (emittedRef.current === session.id) return
  emittedRef.current = session.id
  onReview({
    result: session.status === 'passed' ? 'pass' : 'fail',
    session,
    lineKey: reviewLineKey(session),
    depthReached: depthReached(root, session.path),
    attemptedSan: extras?.attemptedSan,
    expectedSan: extras?.expectedSan,
  })
}

/**
 * Drill session state machine: board FEN, prompts, auto opponent replies,
 * and a single `onReview` emission for SRS when the session finishes.
 *
 * Remount (or call `reset`) when starting a new config so session state is fresh.
 */
export function useDrillSession({
  config,
  onReview,
}: UseDrillSessionOptions): UseDrillSessionResult {
  const document = loadVariationById(config.variationId)
  const root = document.variation.root

  const [session, setSession] = useState<DrillSession>(() =>
    createDrillSession(config),
  )
  const [feedback, setFeedback] = useState<DrillFeedback>({ kind: 'none' })
  const emittedRef = useRef<string | null>(null)
  const onReviewRef = useRef(onReview)

  useEffect(() => {
    onReviewRef.current = onReview
  }, [onReview])

  const fen = fenAfterPath(root, session.path)
  const prompt = promptForSession(root, session)
  const canDragColor = draggableColor(root, session)

  // Auto opponent replies (book mainline).
  useEffect(() => {
    if (session.status !== 'active') return
    if (session.opponentMode !== 'auto') return
    if (prompt.kind !== 'opponent-auto') return

    const timer = window.setTimeout(() => {
      const next = applyAutoOpponentMove(root, session)
      if (!next) return
      setSession(next)
      if (next.status === 'passed') {
        setFeedback({ kind: 'passed' })
        emitReview(onReviewRef.current, emittedRef, root, next)
      }
    }, 280)

    return () => window.clearTimeout(timer)
  }, [session, prompt.kind, root])

  function attemptMove(from: string, to: string): boolean {
    const result = applyBoardMove(root, session, from, to)
    if (!result.ok) {
      if (result.reason === 'wrong-book') {
        setSession(result.session)
        setFeedback({
          kind: 'failed',
          attemptedSan: result.attemptedSan ?? '?',
          expectedSan:
            result.expectedSan ??
            expectedMainlineSan(root, session.path) ??
            '?',
        })
        emitReview(onReviewRef.current, emittedRef, root, result.session, {
          attemptedSan: result.attemptedSan,
          expectedSan: result.expectedSan,
        })
      }
      return false
    }

    setSession(result.session)
    if (result.passed) {
      setFeedback({ kind: 'passed' })
      emitReview(onReviewRef.current, emittedRef, root, result.session)
    } else {
      setFeedback({ kind: 'none' })
    }
    return true
  }

  function jumpToNode(nodeId: string): boolean {
    const path = findPathToNode(root, nodeId)
    if (!path) return false
    emittedRef.current = null
    setFeedback({ kind: 'none' })
    setSession({
      ...createDrillSession(config),
      path,
    })
    return true
  }

  function reset() {
    emittedRef.current = null
    setFeedback({ kind: 'none' })
    setSession(createDrillSession(config))
  }

  return {
    document,
    root,
    session,
    fen,
    prompt,
    feedback,
    boardOrientation: config.color,
    canDragColor,
    attemptMove,
    jumpToNode,
    reset,
  }
}
