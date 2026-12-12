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
  maxUserMovesForSide,
  nextSideToMove,
  promptForSession,
  userMovesReached,
} from '../src/features/drill/drillLogic.ts'

const caro = loadVariationById('caro-kann-classic')
const root = caro.variation.root

assert.equal(maxUserMovesForSide(11, 'white'), 6)
assert.equal(maxUserMovesForSide(11, 'black'), 5)
assert.equal(maxUserMovesForSide(6, 'white'), 3)
assert.equal(maxUserMovesForSide(6, 'black'), 3)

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
assert.equal(userMovesReached(root, e4.session.path, 'white'), 1)
assert.equal(e4.passed, false)

// Auto opponent should play c6 — does not count toward White depth
assert.equal(isOpponentTurn(root, e4.session.path, 'white'), true)
const afterC6 = applyAutoOpponentMove(root, e4.session)
assert.ok(afterC6)
assert.deepEqual(afterC6.path, ['ck-e4', 'ck-c6'])
assert.equal(userMovesReached(root, afterC6.path, 'white'), 1)
assert.equal(afterC6.status, 'active')

// Illegal chess moves must not throw (chess.js v1 throws) or fail the session
const sameSquare = applyBoardMove(root, afterC6, 'e2', 'e2')
assert.equal(sameSquare.ok, false)
assert.equal(sameSquare.reason, 'illegal')
assert.equal(sameSquare.session.status, 'active')

const illegal = applyBoardMove(root, afterC6, 'e2', 'a3')
assert.equal(illegal.ok, false)
assert.equal(illegal.reason, 'illegal')
assert.equal(illegal.session.status, 'active')

// Wrong book move (legal chess) fails the session
const wrong = applyBoardMove(root, afterC6, 'a2', 'a3')
assert.equal(wrong.ok, false)
if (wrong.ok) throw new Error('expected fail')
assert.equal(wrong.reason, 'wrong-book')
assert.equal(wrong.expectedSan, 'd4')
assert.equal(wrong.session.status, 'failed')

// Depth 3 as White = three White moves: e4, d4, Nc3 (Black replies ignored)
let s = createDrillSession({
  openingId: 'caro-kann',
  variationId: 'caro-kann-classic',
  color: 'white',
  targetDepthPly: 3,
  opponentMode: 'auto',
})
s = (applyBoardMove(root, s, 'e2', 'e4') as { ok: true; session: typeof s })
  .session
s = applyAutoOpponentMove(root, s)!
const d4 = applyBoardMove(root, s, 'd2', 'd4')
assert.equal(d4.ok, true)
if (!d4.ok) throw new Error('expected d4 ok')
assert.equal(d4.passed, false)
assert.equal(userMovesReached(root, d4.session.path, 'white'), 2)
assert.equal(
  hasReachedTargetDepth(root, d4.session.path, 3, 'white'),
  false,
)

s = applyAutoOpponentMove(root, d4.session)!
assert.equal(s.status, 'active')
assert.equal(userMovesReached(root, s.path, 'white'), 2)

const nc3 = applyBoardMove(root, s, 'b1', 'c3')
assert.equal(nc3.ok, true)
if (!nc3.ok) throw new Error('expected Nc3 ok')
assert.equal(nc3.passed, true)
assert.equal(nc3.session.status, 'passed')
assert.equal(userMovesReached(root, nc3.session.path, 'white'), 3)
assert.equal(
  hasReachedTargetDepth(root, nc3.session.path, 3, 'white'),
  true,
)
assert.ok(fenAfterPath(root, nc3.session.path).includes('2N'))

// Black drill depth 2 = two Black moves (c6 then d5), not ply==2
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
assert.equal(c6.passed, false)
assert.equal(userMovesReached(root, c6.session.path, 'black'), 1)

let blackS = applyAutoOpponentMove(root, c6.session)!
assert.equal(blackS.status, 'active')
const d5 = applyBoardMove(root, blackS, 'd7', 'd5')
assert.equal(d5.ok, true)
if (!d5.ok) throw new Error('expected d5 ok')
assert.equal(d5.passed, true)
assert.equal(userMovesReached(root, d5.session.path, 'black'), 2)

// Manual opponent: user must play e4 for Black drill (does not count for Black)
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
if (!manualE4.ok) throw new Error('expected manual e4')
assert.equal(manualE4.passed, false)
assert.equal(userMovesReached(root, manualE4.session.path, 'black'), 0)

console.log('drill asserts OK')
