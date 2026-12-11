/**
 * Mastery + SM-2 spaced repetition for opening segments/plies.
 *
 * Public API used by drill / home shell:
 * - recordPass / recordFail
 * - getDueCount
 * - getMasterySummary
 */
export {
  getCardByLineKey,
  getDueCount,
  getMasterySummary,
  listDueCards,
  listMasteryCards,
  recordFail,
  recordPass,
  type RecordReviewOptions,
} from './store'

export { MasteryMeters } from './MasteryMeters'
export { DueReviewsStub } from './DueReviewsStub'

export type { MasterySummary } from '../../domain'

import './mastery.css'
