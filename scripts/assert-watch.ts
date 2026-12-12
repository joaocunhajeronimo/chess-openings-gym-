/**
 * Lightweight asserts for watch / auto-play mainline logic.
 * Run: npm run test:watch
 */
import assert from 'node:assert/strict'

import { loadVariationById } from '../src/domain/index.ts'
import {
  fenAtWatchStep,
  mainlinePathToDepth,
  watchMoveSanAtStep,
  watchUserMovesAtStep,
} from '../src/features/watch/watchLogic.ts'
import { START_FEN } from '../src/domain/index.ts'

const caro = loadVariationById('caro-kann-classic')
const root = caro.variation.root

// Depth 3 as White → e4, c6, d4, d5, Nc3 (3 White moves)
const path3 = mainlinePathToDepth(root, 3, 'white')
assert.deepEqual(path3, ['ck-e4', 'ck-c6', 'ck-d4', 'ck-d5', 'ck-Nc3'])
assert.equal(watchUserMovesAtStep(root, path3, path3.length, 'white'), 3)
assert.equal(watchMoveSanAtStep(root, path3, 1), 'e4')
assert.equal(watchMoveSanAtStep(root, path3, 5), 'Nc3')
assert.equal(fenAtWatchStep(root, path3, 0), START_FEN)
assert.notEqual(fenAtWatchStep(root, path3, path3.length), START_FEN)

// Depth 1 as Black → e4 then c6
const pathB1 = mainlinePathToDepth(root, 1, 'black')
assert.deepEqual(pathB1, ['ck-e4', 'ck-c6'])
assert.equal(watchUserMovesAtStep(root, pathB1, pathB1.length, 'black'), 1)

// Full-ish line: large depth caps at tree end (mainline, first children)
const full = mainlinePathToDepth(root, 99, 'white')
assert.ok(full.length >= path3.length)
assert.equal(full[0], 'ck-e4')
// Mainline Classical continues through Bf5… not the Nf6 branch
assert.ok(full.includes('ck-Bf5'))
assert.ok(!full.includes('ck-Nf6'))

const italian = loadVariationById('italian-game-main')
const itPath = mainlinePathToDepth(italian.variation.root, 3, 'white')
assert.equal(itPath.length, 5) // e4 e5 Nf3 Nc6 Bc4
assert.equal(watchMoveSanAtStep(italian.variation.root, itPath, 5), 'Bc4')

console.log('watch asserts OK')
