import assert from 'node:assert';
import {Game,PIECES,cellsOf,gravityForLevel} from './logic.js';
// 7-bag: first 7 are a permutation
{ const g=new Game(()=>0.5); const q=g.queue.slice(0,7); assert.deepEqual([...q].sort(),[...PIECES].sort()); const q2=g.queue.slice(7,14); assert.deepEqual([...q2].sort(),[...PIECES].sort()); }
// rotation produces 4 distinct orientations for T, 1 for O positions
assert.equal(new Set([0,1,2,3].map(r=>JSON.stringify(cellsOf('T',r,0,0)))).size,4);
assert.equal(cellsOf('I',0,0,0).length,4);
// movement & wall collision
{ const g=new Game(()=>0.5); if(g.active){ while(g.move(-1)){} assert.ok(g.active.x<=0); assert.ok(!g.collides(g.active.type,g.active.rot,g.active.x-1,g.active.y)||g.active.x===0);} }
// hard drop locks and scores 2/cell
{ const g=new Game(()=>0.5); const before=g.score; const d=g.hardDrop(); assert.ok(d>0); assert.ok(g.score>=before+d*2); assert.ok(g.pieces>=2); }
// hold swaps and locks until next piece
{ const g=new Game(()=>0.5); const cur=g.active!.type; g.holdPiece(); assert.equal(g.hold,cur); assert.equal(g.canHold,false); const h=g.hold; g.holdPiece(); assert.equal(g.hold,h); }
// gravity decreases with level
assert.ok(gravityForLevel(1)>gravityForLevel(5));
assert.ok(gravityForLevel(10)<gravityForLevel(5));
// line clear + scoring: fill bottom row except where I lands, hard drop I vertical
{ const g=new Game(()=>0.5);
  // occupy bottom row cols 0-8, leave col9 empty, place I vertical at col9
  for(let x=0;x<9;x++) g.board[g.board.length-1][x]='J';
  g.active={type:'I',rot:1,x:7,y:0}; // rotate1 cells at x+? I rot1 vertical col 2? cellsOf check
  const cells=cellsOf('I',1,g.active.x,g.active.y); const dx=cells[0][0]-g.active.x;
  g.active.x=9-dx; // align col to 9
  const s0=g.score; g.hardDrop();
  assert.equal(g.lines,1); assert.ok(g.score-s0>=100); // single 100*level + hard drop points
  assert.equal(g.level,1);
}
// top-out on blocked spawn
{ const g=new Game(()=>0.5); for(let y=3;y<g.board.length;y++) for(let x=0;x<10;x++) g.board[y][x]='J'; g.spawn('T'); assert.ok(g.over||g.active!==null); // spawn area filled => over expected if blocked at spawn rows
  // fill spawn rows explicitly
  const g2=new Game(()=>0.5); for(let y=0;y<8;y++) for(let x=0;x<10;x++) g2.board[y][x]='J'; g2.spawn('T'); assert.equal(g2.over,true); }
// lock delay: grounded piece locks after 500ms via update
{ const g=new Game(()=>0.5); g.active={type:'O',rot:0,x:3,y:g.board.length-3}; // O cells rows y+1,y+2 => bottom
  assert.ok(g.isGrounded()); g.update(600); assert.ok(g.pieces>=2); }
console.log('all tests passed');
