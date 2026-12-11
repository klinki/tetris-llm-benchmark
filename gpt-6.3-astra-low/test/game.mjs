import test from 'node:test'
import assert from 'node:assert/strict'
import {Game, width, height} from '../dist/game.js'

const fresh = () => new Game(() => 0)

test('each bag contains all seven shapes', () => {
  const g = fresh()
  assert.equal(new Set([g.id,...g.queue]).size,7)
  g.drop()
  g.drop()
  assert.equal(new Set(g.queue.slice(-7)).size,7)
})
test('hold is limited to once per placement', () => {
  const g = fresh()
  g.swap()
  g.swap()
  assert.equal(g.hold,0)
  assert.equal(g.id,1)
  g.drop()
  g.swap()
  assert.equal(g.id,0)
  assert.equal(g.hold,2)
})
test('wall kick keeps a rotated bar in bounds', () => {
  const g = fresh()
  g.rotate(true)
  while (g.move(1)) {}
  g.rotate(false)
  assert.equal(g.x,width-3)
  assert.equal(g.move(1),false)
})
test('soft drop and lock delay', () => {
  const g = fresh()
  g.tick(45,true)
  assert.equal(g.score,1)
  g.tick(19*900+499)
  assert.equal(g.id,0)
  g.tick(1)
  assert.equal(g.id,1)
})
test('hard drop lands on the ghost and awards an overlap bonus', () => {
  const g = fresh()
  g.move(-1)
  g.board[height-1].fill(1)
  g.board[height-2].fill(1,3,6)
  // Complete the top of a sector over two filled rows.
  g.board[height-1][0] = -1
  g.board[height-3].fill(1)
  g.board[height-3].fill(-1,3,6)
  assert.equal(g.landing,height-3)
  g.drop()
  assert.equal(g.lines,1)
  assert.equal(g.prisms,1)
  assert.equal(g.score,350+2*(height-3))
  assert.equal(g.board.at(-1)[3],-1)
})
test('blocked spawn ends play', () => {
  const g = fresh()
  g.y = g.landing
  g.board[0][5] = 2
  g.drop()
  assert.ok(g.over)
  const score = g.score
  g.drop()
  assert.equal(g.score,score)
})
