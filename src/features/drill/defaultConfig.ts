import {
  DRILL_DEFAULTS,
  findVariationSummary,
  listOpenings,
} from '../../domain'
import { maxUserMovesForSide } from './drillLogic'
import type { DrillConfig } from './types'

function openingIdForVariation(variationId: string): string {
  return findVariationSummary(variationId)?.opening.id ?? 'caro-kann'
}

/** Build a default drill config from catalog defaults. */
export function defaultDrillConfig(
  initial?: Partial<DrillConfig>,
): DrillConfig {
  const openings = listOpenings()
  const first = openings[0]?.variations[0]
  const variationId = initial?.variationId ?? first?.id ?? 'caro-kann-classic'
  const color = initial?.color ?? DRILL_DEFAULTS.color
  const opponentMode = initial?.opponentMode ?? DRILL_DEFAULTS.opponentMode
  const maxPly = findVariationSummary(variationId)?.variation.maxPly ?? 12
  const maxUser = maxUserMovesForSide(maxPly, color)
  const depth = Math.min(
    Math.max(1, initial?.targetDepthPly ?? DRILL_DEFAULTS.targetDepthPly),
    maxUser || 1,
  )
  return {
    openingId: initial?.openingId ?? openingIdForVariation(variationId),
    variationId,
    color,
    targetDepthPly: depth,
    opponentMode,
  }
}
