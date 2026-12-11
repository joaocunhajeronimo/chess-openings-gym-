import type { MasteryCard, ReviewResult } from './types'

/** SM-2 defaults (SuperMemo-2 style). */
export const SM2 = {
  initialEase: 2.5,
  minEase: 1.3,
  /** Quality used for a successful review. */
  passQuality: 4,
  /** Quality used for a failed review. */
  failQuality: 1,
  /** First successful interval (days). */
  firstIntervalDays: 1,
  /** Second successful interval (days). */
  secondIntervalDays: 6,
} as const

const MS_PER_DAY = 24 * 60 * 60 * 1000

export function daysToMs(days: number): number {
  return Math.round(days * MS_PER_DAY)
}

/** Clamp ease factor to SM-2 minimum. */
export function clampEase(ease: number): number {
  return Math.max(SM2.minEase, ease)
}

/**
 * SM-2 ease update from review quality (0–5).
 * EF' = EF + (0.1 − (5 − q) * (0.08 + (5 − q) * 0.02))
 */
export function nextEaseFactor(easeFactor: number, quality: number): number {
  const q = Math.max(0, Math.min(5, quality))
  const delta = 0.1 - (5 - q) * (0.08 + (5 - q) * 0.02)
  return clampEase(easeFactor + delta)
}

/**
 * Next interval in days after a successful review.
 * reps before this pass: 0 → 1d, 1 → 6d, else round(prev * EF).
 */
export function nextPassIntervalDays(
  previousIntervalDays: number,
  easeFactor: number,
  repetitionsBeforePass: number,
): number {
  if (repetitionsBeforePass <= 0) return SM2.firstIntervalDays
  if (repetitionsBeforePass === 1) return SM2.secondIntervalDays
  return Math.max(1, Math.round(previousIntervalDays * easeFactor))
}

/** Create a new card due immediately (never reviewed). */
export function createMasteryCard(
  lineKey: string,
  now: number = Date.now(),
  extras?: Partial<Pick<MasteryCard, 'depthReached' | 'branchesSeen' | 'id'>>,
): MasteryCard {
  return {
    id: extras?.id ?? lineKey,
    lineKey,
    easeFactor: SM2.initialEase,
    intervalDays: 0,
    repetitions: 0,
    dueAt: now,
    depthReached: extras?.depthReached ?? 0,
    branchesSeen: extras?.branchesSeen ?? 0,
  }
}

export type ScheduleApplyOptions = {
  now?: number
  depthReached?: number
  branchesSeen?: number
}

function withMasteryExtras(
  card: MasteryCard,
  options?: ScheduleApplyOptions,
): Pick<MasteryCard, 'depthReached' | 'branchesSeen'> {
  return {
    depthReached: Math.max(card.depthReached, options?.depthReached ?? 0),
    branchesSeen: Math.max(card.branchesSeen, options?.branchesSeen ?? 0),
  }
}

/**
 * Apply a successful review (SM-2 quality ≈ 4).
 * Increases interval and repetitions; nudges ease upward.
 */
export function applyPass(
  card: MasteryCard,
  options?: ScheduleApplyOptions,
): MasteryCard {
  const now = options?.now ?? Date.now()
  const quality = SM2.passQuality
  const easeFactor = nextEaseFactor(card.easeFactor, quality)
  const intervalDays = nextPassIntervalDays(
    card.intervalDays,
    easeFactor,
    card.repetitions,
  )
  const repetitions = card.repetitions + 1

  return {
    ...card,
    ...withMasteryExtras(card, options),
    easeFactor,
    intervalDays,
    repetitions,
    dueAt: now + daysToMs(intervalDays),
    lastReviewedAt: now,
    lastResult: 'pass' satisfies ReviewResult,
  }
}

/**
 * Apply a failed review: reset repetitions, set interval to 1 day,
 * reduce ease (SM-2 quality ≈ 1), due soon.
 */
export function applyFail(
  card: MasteryCard,
  options?: ScheduleApplyOptions,
): MasteryCard {
  const now = options?.now ?? Date.now()
  const quality = SM2.failQuality
  const easeFactor = nextEaseFactor(card.easeFactor, quality)
  const intervalDays = SM2.firstIntervalDays

  return {
    ...card,
    ...withMasteryExtras(card, options),
    easeFactor,
    intervalDays,
    repetitions: 0,
    dueAt: now + daysToMs(intervalDays),
    lastReviewedAt: now,
    lastResult: 'fail' satisfies ReviewResult,
  }
}

/** Whether the card is due at `now` (inclusive). */
export function isDue(card: Pick<MasteryCard, 'dueAt'>, now: number = Date.now()): boolean {
  return card.dueAt <= now
}
