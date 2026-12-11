/**
 * Lightweight assert script for domain loaders / tree helpers.
 * Run: npm run test:domain
 */
import assert from 'node:assert/strict'

import {
  DRILL_DEFAULTS,
  START_FEN,
  applyFail,
  applyPass,
  countTreeStats,
  createMasteryCard,
  findPathToNode,
  flattenNodes,
  getExpectedSanForColor,
  getNextMainlineNode,
  getNodeByPath,
  isPlyForColor,
  lineKeyForPath,
  listChildren,
  listChildrenAfterPath,
  listOpenings,
  loadCatalog,
  loadVariationById,
  sideToMoveAtPly,
  summarizeMastery,
} from '../src/domain/index.ts'

const catalog = loadCatalog()
assert.equal(catalog.schemaVersion, 1)
assert.equal(listOpenings().length, 9)

const caro = loadVariationById('caro-kann-classic')
assert.equal(caro.opening.id, 'caro-kann')
assert.equal(caro.variation.id, 'caro-kann-classic')
assert.equal(caro.variation.root.san, 'e4')
assert.equal(caro.variation.root.ply, 1)

const italian = loadVariationById('italian-game-main')
assert.equal(italian.variation.root.id, 'it-e4')
assert.equal(flattenNodes(italian.variation.root).length, 6)

const najdorf = loadVariationById('sicilian-najdorf')
assert.equal(najdorf.opening.id, 'sicilian')
assert.equal(najdorf.variation.root.san, 'e4')

const french = loadVariationById('french-winawer')
assert.equal(listChildren(getNodeByPath(french.variation.root, ['fr-e4', 'fr-e6', 'fr-d4', 'fr-d5'])!).length, 2)

const london = loadVariationById('london-system-main')
assert.equal(london.variation.root.san, 'd4')

const pathToNc3 = ['ck-e4', 'ck-c6', 'ck-d4', 'ck-d5', 'ck-Nc3']
const nc3 = getNodeByPath(caro.variation.root, pathToNc3)
assert.ok(nc3)
assert.equal(nc3.san, 'Nc3')
assert.equal(listChildren(nc3).length, 2)

assert.deepEqual(findPathToNode(caro.variation.root, 'ck-Nc3'), pathToNc3)
assert.deepEqual(findPathToNode(caro.variation.root, 'ck-Nf6'), [
  ...pathToNc3,
  'ck-Nf6',
])
assert.equal(findPathToNode(caro.variation.root, 'missing-id'), null)

assert.deepEqual(
  listChildrenAfterPath(caro.variation.root, []).map((n) => n.id),
  ['ck-e4'],
)

assert.equal(sideToMoveAtPly(1), 'white')
assert.equal(sideToMoveAtPly(2), 'black')
assert.equal(isPlyForColor(1, 'white'), true)
assert.equal(isPlyForColor(2, 'white'), false)

assert.equal(getExpectedSanForColor(caro.variation.root, [], 'white'), 'e4')
assert.equal(getExpectedSanForColor(caro.variation.root, [], 'black'), null)
assert.equal(
  getExpectedSanForColor(caro.variation.root, ['ck-e4'], 'black'),
  'c6',
)
assert.equal(
  getExpectedSanForColor(caro.variation.root, ['ck-e4'], 'white'),
  null,
)

const afterNc3Main = getNextMainlineNode(caro.variation.root, pathToNc3)
assert.ok(afterNc3Main)
assert.equal(afterNc3Main.san, 'dxe4')

assert.equal(
  lineKeyForPath('caro-kann-classic', pathToNc3),
  'caro-kann-classic:ck-e4/ck-c6/ck-d4/ck-d5/ck-Nc3',
)
assert.equal(DRILL_DEFAULTS.color, 'white')
assert.equal(DRILL_DEFAULTS.targetDepthPly, 6)
assert.ok(START_FEN.includes('rnbqkbnr'))

assert.equal(getNodeByPath(caro.variation.root, ['nope']), null)

// --- SM-2 schedule + mastery summary ---
const now = 1_700_000_000_000
const key = lineKeyForPath('caro-kann-classic', pathToNc3)
let card = createMasteryCard(key, now)
assert.equal(card.repetitions, 0)
assert.equal(card.dueAt, now)

card = applyPass(card, { now, depthReached: 5 })
assert.equal(card.repetitions, 1)
assert.equal(card.intervalDays, 1)
assert.equal(card.lastResult, 'pass')
assert.equal(card.depthReached, 5)
assert.ok(card.dueAt > now)

card = applyPass(card, { now: now + 86_400_000, depthReached: 7 })
assert.equal(card.repetitions, 2)
assert.equal(card.intervalDays, 6)
assert.equal(card.depthReached, 7)

const afterFail = applyFail(card, { now: now + 2 * 86_400_000 })
assert.equal(afterFail.repetitions, 0)
assert.equal(afterFail.intervalDays, 1)
assert.equal(afterFail.lastResult, 'fail')
assert.ok(afterFail.easeFactor < card.easeFactor)

const stats = countTreeStats(caro.variation.root)
assert.ok(stats.nodeCount > 5)
assert.ok(stats.maxPly >= 7)
assert.ok(stats.branchPoints >= 1)

const summary = summarizeMastery([afterFail], {
  maxPly: stats.maxPly,
  wideTotal: stats.nodeCount,
  now: afterFail.dueAt,
})
assert.equal(summary.deepPly, 7)
assert.ok(summary.deep > 0)
assert.equal(summary.wideCount, 1)
assert.equal(summary.dueCount, 1)

console.log('domain asserts OK')
