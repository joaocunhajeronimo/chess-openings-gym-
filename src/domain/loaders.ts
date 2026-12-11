import catalogJson from '../data/openings/index.json' with { type: 'json' }
import caroKannClassicJson from '../data/openings/caro-kann-classic.json' with { type: 'json' }
import italianGameJson from '../data/openings/italian-game.json' with { type: 'json' }
import sicilianNajdorfJson from '../data/openings/sicilian-najdorf.json' with { type: 'json' }
import frenchWinawerJson from '../data/openings/french-winawer.json' with { type: 'json' }
import ruyLopezMainJson from '../data/openings/ruy-lopez-main.json' with { type: 'json' }
import queensGambitDeclinedJson from '../data/openings/queens-gambit-declined.json' with { type: 'json' }
import kingsIndianClassicalJson from '../data/openings/kings-indian-classical.json' with { type: 'json' }
import londonSystemJson from '../data/openings/london-system.json' with { type: 'json' }
import scotchGameJson from '../data/openings/scotch-game.json' with { type: 'json' }

import type {
  OpeningCatalog,
  OpeningSummary,
  VariationDocument,
  VariationSummary,
} from './types'

const catalog = catalogJson as OpeningCatalog

const variationByFile: Record<string, VariationDocument> = {
  'caro-kann-classic.json': caroKannClassicJson as VariationDocument,
  'italian-game.json': italianGameJson as VariationDocument,
  'sicilian-najdorf.json': sicilianNajdorfJson as VariationDocument,
  'french-winawer.json': frenchWinawerJson as VariationDocument,
  'ruy-lopez-main.json': ruyLopezMainJson as VariationDocument,
  'queens-gambit-declined.json': queensGambitDeclinedJson as VariationDocument,
  'kings-indian-classical.json': kingsIndianClassicalJson as VariationDocument,
  'london-system.json': londonSystemJson as VariationDocument,
  'scotch-game.json': scotchGameJson as VariationDocument,
}

/** Load the curated openings catalog (`index.json`). */
export function loadCatalog(): OpeningCatalog {
  return catalog
}

/** List all openings in the catalog. */
export function listOpenings(): OpeningSummary[] {
  return loadCatalog().openings
}

/** Find an opening summary by id. */
export function getOpeningSummary(openingId: string): OpeningSummary | undefined {
  return listOpenings().find((o) => o.id === openingId)
}

/** Find a variation summary (and its parent opening) by variation id. */
export function findVariationSummary(
  variationId: string,
): { opening: OpeningSummary; variation: VariationSummary } | undefined {
  for (const opening of listOpenings()) {
    const variation = opening.variations.find((v) => v.id === variationId)
    if (variation) return { opening, variation }
  }
  return undefined
}

/** Load a variation document by seed filename (as listed in the catalog). */
export function loadVariationByFile(file: string): VariationDocument {
  const doc = variationByFile[file]
  if (!doc) {
    throw new Error(`Unknown variation seed file: ${file}`)
  }
  return doc
}

/** Load a variation document by variation id (via catalog lookup). */
export function loadVariationById(variationId: string): VariationDocument {
  const found = findVariationSummary(variationId)
  if (!found) {
    throw new Error(`Unknown variation id: ${variationId}`)
  }
  return loadVariationByFile(found.variation.file)
}

/** Load every variation document referenced by the catalog. */
export function loadAllVariations(): VariationDocument[] {
  const docs: VariationDocument[] = []
  for (const opening of listOpenings()) {
    for (const variation of opening.variations) {
      docs.push(loadVariationByFile(variation.file))
    }
  }
  return docs
}
