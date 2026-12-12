/**
 * Validate every curated opening SAN/UCI/FEN with chess.js.
 * Run: npm run test:openings
 */
import assert from 'node:assert/strict'
import { Chess } from 'chess.js'

import {
  START_FEN,
  countTreeStats,
  findVariationSummary,
  flattenNodes,
  listOpenings,
  loadAllVariations,
  loadCatalog,
  loadVariationByFile,
  loadVariationById,
} from '../src/domain/index.ts'
import type { LineNode } from '../src/domain/types.ts'

function validateTree(root: LineNode, label: string): void {
  const walk = (node: LineNode, fenBefore: string, expectedPly: number) => {
    assert.equal(
      node.ply,
      expectedPly,
      `${label}: ply mismatch at ${node.id}`,
    )
    const chess = new Chess(fenBefore)
    const move = chess.move(node.san)
    assert.ok(move, `${label}: illegal SAN "${node.san}" at ${node.id} from ${fenBefore}`)
    if (node.uci) {
      const expectedUci = `${move.from}${move.to}${move.promotion ?? ''}`
      assert.equal(node.uci, expectedUci, `${label}: uci mismatch at ${node.id}`)
    }
    if (node.fenAfter) {
      assert.equal(node.fenAfter, chess.fen(), `${label}: fenAfter mismatch at ${node.id}`)
    }
    const ids = new Set<string>()
    for (const child of node.children) {
      assert.ok(!ids.has(child.id), `${label}: duplicate child id ${child.id}`)
      ids.add(child.id)
      walk(child, chess.fen(), expectedPly + 1)
    }
  }
  walk(root, START_FEN, 1)
}

const catalog = loadCatalog()
assert.equal(catalog.schemaVersion, 1)
assert.equal(listOpenings().length, 9)

// ECO-aware short labels (not informal "Classic" nicknames)
const caro = findVariationSummary('caro-kann-classic')
assert.ok(caro)
assert.equal(caro.opening.name, 'Caro–Kann Defence')
assert.equal(caro.variation.name, 'Classical Variation')
assert.equal(
  loadVariationById('caro-kann-classic').variation.name,
  'Classical Variation',
)
assert.equal(
  loadVariationById('italian-game-main').variation.name,
  'Giuoco Piano',
)

const docs = loadAllVariations()
assert.equal(docs.length, 9)

const seenVariationIds = new Set<string>()
const seenFiles = new Set<string>()

for (const opening of listOpenings()) {
  assert.ok(opening.id, 'opening id required')
  assert.ok(opening.name, 'opening name required')
  assert.ok(opening.variations.length >= 1, `${opening.id}: need ≥1 variation`)

  for (const variation of opening.variations) {
    assert.ok(!seenVariationIds.has(variation.id), `duplicate variation id ${variation.id}`)
    seenVariationIds.add(variation.id)
    assert.ok(!seenFiles.has(variation.file), `duplicate file ${variation.file}`)
    seenFiles.add(variation.file)

    const doc = loadVariationByFile(variation.file)
    assert.equal(doc.opening.id, opening.id)
    assert.equal(doc.variation.id, variation.id)
    assert.equal(doc.variation.openingId, opening.id)
    assert.ok(doc.licensing.includes('Original curated'))

    validateTree(doc.variation.root, variation.id)

    const stats = countTreeStats(doc.variation.root)
    assert.equal(flattenNodes(doc.variation.root).length, stats.nodeCount)
    if (variation.maxPly != null) assert.equal(variation.maxPly, stats.maxPly)
    if (variation.nodeCount != null) assert.equal(variation.nodeCount, stats.nodeCount)
    if (variation.branchPoints != null) {
      assert.equal(variation.branchPoints, stats.branchPoints)
    }
  }
}

console.log(`openings asserts OK (${docs.length} variations, all SAN legal)`)
