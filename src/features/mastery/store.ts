import { db } from '../../db'
import {
  applyFail,
  applyPass,
  cardsForVariation,
  countTreeStats,
  createMasteryCard,
  findVariationSummary,
  loadVariationById,
  summarizeMastery,
  type MasteryCard,
  type MasterySummary,
} from '../../domain'

export type RecordReviewOptions = {
  now?: number
  /** Max ply reached on this attempt (feeds deep mastery). */
  depthReached?: number
  /** Branches covered on this attempt (feeds wide mastery). */
  branchesSeen?: number
}

async function getOrCreateCard(
  lineKey: string,
  options?: RecordReviewOptions,
): Promise<MasteryCard> {
  const existing = await db.masteryCards.where('lineKey').equals(lineKey).first()
  if (existing) return existing
  return createMasteryCard(lineKey, options?.now ?? Date.now(), {
    depthReached: options?.depthReached ?? 0,
    branchesSeen: options?.branchesSeen ?? 0,
  })
}

async function putCard(card: MasteryCard): Promise<MasteryCard> {
  await db.masteryCards.put(card)
  return card
}

/** Record a successful segment/ply review; lengthens SM-2 interval. */
export async function recordPass(
  lineKey: string,
  options?: RecordReviewOptions,
): Promise<MasteryCard> {
  const current = await getOrCreateCard(lineKey, options)
  return putCard(applyPass(current, options))
}

/** Record a failed segment/ply review; resets/reduces SM-2 interval. */
export async function recordFail(
  lineKey: string,
  options?: RecordReviewOptions,
): Promise<MasteryCard> {
  const current = await getOrCreateCard(lineKey, options)
  return putCard(applyFail(current, options))
}

/** Count cards due at or before `now`. */
export async function getDueCount(now: number = Date.now()): Promise<number> {
  return db.masteryCards.where('dueAt').belowOrEqual(now).count()
}

/** List due cards ordered by dueAt ascending. */
export async function listDueCards(
  now: number = Date.now(),
  limit?: number,
): Promise<MasteryCard[]> {
  const cards = await db.masteryCards.where('dueAt').belowOrEqual(now).sortBy('dueAt')
  return limit != null ? cards.slice(0, limit) : cards
}

/** Load every mastery card (optional variation filter via lineKey prefix). */
export async function listMasteryCards(
  variationId?: string,
): Promise<MasteryCard[]> {
  const all = await db.masteryCards.toArray()
  return variationId ? cardsForVariation(all, variationId) : all
}

/**
 * Deep vs wide mastery meters for all cards or one variation.
 * When `variationId` is set, maxPly / wideTotal come from seed tree stats.
 */
export async function getMasterySummary(
  variationId?: string,
  now: number = Date.now(),
): Promise<MasterySummary> {
  const cards = await listMasteryCards(variationId)

  if (variationId) {
    const found = findVariationSummary(variationId)
    let maxPly = found?.variation.maxPly
    let wideTotal = found?.variation.nodeCount
    try {
      const doc = loadVariationById(variationId)
      const stats = countTreeStats(doc.variation.root)
      maxPly = stats.maxPly
      wideTotal = stats.nodeCount
    } catch {
      // Catalog-only fallback when seed cannot load.
    }
    return summarizeMastery(cards, { maxPly, wideTotal, now })
  }

  return summarizeMastery(cards, { now })
}

/** Fetch a single card by lineKey, or `undefined`. */
export async function getCardByLineKey(
  lineKey: string,
): Promise<MasteryCard | undefined> {
  return db.masteryCards.where('lineKey').equals(lineKey).first()
}
