/**
 * Lightweight asserts for drill session logic.
 * Run: npx tsx scripts/assert-drill.ts
 */
import assert from 'node:assert/strict'

import { loadVariationById } from '../src/domain/index.ts'
import {
  applyAutoOpponentMove,
  applyBoardMove,
  createDrillSession,
  depthReached,
  fenAfterPath,
  hasReachedTargetDepth,
  isOpponentTurn,
  isUserTurn,
  nextSideToMove,
  promptForSession,
} from '../src/features/drill/drillLogic.ts'

const caro = loadVariationById('caro-kann-classic')
const root = caro.variation.root

const whiteSession = createDrillSession({
  openingId: 'caro-kann',
  variationId: 'caro-kann-classic',
  color: 'white',
  targetDepthPly: 3,
  opponentMode: 'auto',
})

assert.equal(whiteSession.status, 'active')
assert.equal(isUserTurn(root, [], 'white'), true)
assert.equal(nextSideToMove(root, []), 'white')
assert.equal(promptForSession(root, whiteSession).kind, 'your-move')

// White plays e2e4
const e4 = applyBoardMove(root, whiteSession, 'e2', 'e4')
assert.equal(e4.ok, true)
if (!e4.ok) throw new Error('expected e4 ok')
assert.deepEqual(e4.session.path, ['ck-e4'])
assert.equal(depthReached(root, e4.session.path), 1)

// Auto opponent should play c6
assert.equal(isOpponentTurn(root, e4.session.path, 'white'), true)
const afterC6 = applyAutoOpponentMove(root, e4.session)
assert.ok(afterC6)
assert.deepEqual(afterC6.path, ['ck-e4', 'ck-c6'])

// Wrong move fails
const wrong = applyBoardMove(root, afterC6, 'a2', 'a3')
assert.equal(wrong.ok, false)
if (wrong.ok) throw new Error('expected fail')
assert.equal(wrong.reason, 'wrong-book')
assert.equal(wrong.expectedSan, 'd4')
assert.equal(wrong.session.status, 'failed')

// Reach depth 3 as White: e4 c6 d4
let s = createDrillSession({
  openingId: 'caro-kann',
  variationId: 'caro-kann-classic',
  color: 'white',
  targetDepthPly: 3,
  opponentMode: 'auto',
})
s = (applyBoardMove(root, s, 'e2', 'e4') as { ok: true; session: typeof s }).session
s = applyAutoOpponentMove(root, s)!
const d4 = applyBoardMove(root, s, 'd2', 'd4')
assert.equal(d4.ok, true)
if (!d4.ok) throw new Error('expected d4 ok')
assert.equal(d4.passed, true)
assert.equal(d4.session.status, 'passed')
assert.equal(hasReachedTargetDepth(root, d4.session.path, 3), true)
assert.ok(fenAfterPath(root, d4.session.path).includes('3PP'))

// Black drill: auto plays e4 first
const black = createDrillSession({
  openingId: 'caro-kann',
  variationId: 'caro-kann-classic',
  color: 'black',
  targetDepthPly: 2,
  opponentMode: 'auto',
})
assert.equal(promptForSession(root, black).kind, 'opponent-auto')
const afterE4 = applyAutoOpponentMove(root, black)!
assert.equal(promptForSession(root, afterE4).kind, 'your-move')
const c6 = applyBoardMove(root, afterE4, 'c7', 'c6')
assert.equal(c6.ok, true)
if (!c6.ok) throw new Error('expected c6 ok')
assert.equal(c6.passed, true)

// Manual opponent: user must play e4 for Black drill
const manual = createDrillSession({
  openingId: 'caro-kann',
  variationId: 'caro-kann-classic',
  color: 'black',
  targetDepthPly: 2,
  opponentMode: 'manual',
})
assert.equal(promptForSession(root, manual).kind, 'opponent-manual')
assert.equal(applyAutoOpponentMove(root, manual), null)
const manualE4 = applyBoardMove(root, manual, 'e2', 'e4')
assert.equal(manualE4.ok, true)

console.log('drill asserts OK')
