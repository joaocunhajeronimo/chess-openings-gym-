/**
 * Lightweight assert script for domain loaders / tree helpers.
 * Run: npm run test:domain
 */
import assert from 'node:assert/strict'

import {
  DRILL_DEFAULTS,
  START_FEN,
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
} from '../src/domain/index.ts'

const catalog = loadCatalog()
assert.equal(catalog.schemaVersion, 1)
assert.equal(listOpenings().length, 2)

const caro = loadVariationById('caro-kann-classic')
assert.equal(caro.opening.id, 'caro-kann')
assert.equal(caro.variation.id, 'caro-kann-classic')
assert.equal(caro.variation.root.san, 'e4')
assert.equal(caro.variation.root.ply, 1)

const italian = loadVariationById('italian-game-main')
assert.equal(italian.variation.root.id, 'it-e4')
assert.equal(flattenNodes(italian.variation.root).length, 6)

const pathToNc3 = ['ck-e4', 'ck-c6', 'ck-d4', 'ck-d5', 'ck-Nc3']
const nc3 = getNodeByPath(caro.variation.root, pathToNc3)
assert.ok(nc3)
assert.equal(nc3.san, 'Nc3')
assert.equal(listChildren(nc3).length, 2)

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

console.log('domain asserts OK')
