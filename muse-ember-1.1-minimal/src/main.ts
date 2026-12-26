import {Game,ROWS,COLS,BUFFER,COLORS,cellsOf,PieceType,rotateMatrix} from './logic.js';
const $=(id:string)=>document.getElementById(id)!;
const canvas=$('board') as HTMLCanvasElement; const ctx=canvas.getContext('2d')!;
const CS=30; canvas.width=COLS*CS; canvas.height=ROWS*CS;
function drawCell(x:number,y:number,type:PieceType,ghost=false){
  const px=x*CS, py=(y-BUFFER)*CS; if(py+CS<0||py>=canvas.height) return;
  ctx.fillStyle=COLORS[type]; ctx.globalAlpha=ghost?0.25:1;
  if(ghost){ ctx.strokeStyle=COLORS[type]; ctx.lineWidth=2; ctx.strokeRect(px+2,py+2,CS-4,CS-4); }
  else { ctx.fillRect(px+1,py+1,CS-2,CS-2); ctx.fillStyle='rgba(255,255,255,.25)'; ctx.fillRect(px+1,py+1,CS-2,6); ctx.fillStyle=COLORS[type]; }
  ctx.globalAlpha=1;
}
function drawMini(c:HTMLCanvasElement,type:PieceType|null,dim=false){
  const g=c.getContext('2d')!; g.clearRect(0,0,c.width,c.height); if(!type) return;
  const m=rotateMatrix(type,0); g.globalAlpha=dim?0.3:1; g.fillStyle=COLORS[type];
  // bounds
  let minx=99,maxx=-1,miny=99,maxy=-1; cellsOf(type,0,0,0).forEach(([x,y])=>{minx=Math.min(minx,x);maxx=Math.max(maxx,x);miny=Math.min(miny,y);maxy=Math.max(maxy,y)});
  const s=18, ox=(c.width-(maxx-minx+1)*s)/2, oy=(c.height-(maxy-miny+1)*s)/2;
  for(let y=miny;y<=maxy;y++)for(let x=minx;x<=maxx;x++) if(m[y][x]) g.fillRect(ox+(x-minx)*s+1,oy+(y-miny)*s+1,s-2,s-2);
  g.globalAlpha=1;
}
const game=new Game();
let last=performance.now(), keys=new Set<string>();
const DAS=140, ARR=35; let dasDir=0, dasTime=0, arrTime=0;
function restart(){ const g=new Game(); Object.assign(game,g); $('over')!.style.display='none'; }
function updateUI(){
  $('score')!.textContent=String(game.score); $('lines')!.textContent=String(game.lines); $('level')!.textContent=String(game.level);
  $('combo')!.textContent=game.combo>=0?`Combo ${game.combo}`:''; $('clear')!.textContent=game.lastClear;
  drawMini($('hold') as HTMLCanvasElement, game.hold, !game.canHold);
  const nxt=game.next; const ids=['next0','next1','next2','next3','next4'];
  ids.forEach((id,i)=>drawMini($(id) as HTMLCanvasElement,nxt[i]??null));
}
function render(){
  ctx.fillStyle='#111'; ctx.fillRect(0,0,canvas.width,canvas.height);
  ctx.strokeStyle='#222'; for(let x=0;x<=COLS;x++){ctx.beginPath();ctx.moveTo(x*CS,0);ctx.lineTo(x*CS,canvas.height);ctx.stroke()} for(let y=0;y<=ROWS;y++){ctx.beginPath();ctx.moveTo(0,y*CS);ctx.lineTo(canvas.width,y*CS);ctx.stroke()}
  for(let y=0;y<game.board.length;y++)for(let x=0;x<COLS;x++){const t=game.board[y][x]; if(t) drawCell(x,y,t);}
  if(game.active && !game.over){
    const gy=game.ghostY(); cellsOf(game.active.type,game.active.rot,game.active.x,gy).forEach(([x,y])=>drawCell(x,y,game.active!.type,true));
    cellsOf(game.active.type,game.active.rot,game.active.x,game.active.y).forEach(([x,y])=>drawCell(x,y,game.active!.type));
  }
  updateUI();
}
function frame(now:number){
  const dt=Math.min(100,now-last); last=now;
  if(!game.over){
    // DAS/ARR horizontal
    const dir=(keys.has('ArrowLeft')?-1:0)+(keys.has('ArrowRight')?1:0);
    if(dir!==0){
      if(dir!==dasDir){ dasDir=dir; dasTime=0; arrTime=0; }
      else { dasTime+=dt; if(dasTime>=DAS){ arrTime+=dt; while(arrTime>=ARR){arrTime-=ARR; game.move(dir);} } }
    } else dasDir=0;
    game.softDrop=keys.has('ArrowDown');
    game.update(dt);
  } else $('over')!.style.display='flex';
  render(); requestAnimationFrame(frame);
}
addEventListener('keydown',e=>{
  if(['ArrowLeft','ArrowRight','ArrowDown','ArrowUp','Space'].includes(e.code)) e.preventDefault();
  if(e.repeat && ['Space','KeyC','KeyX','KeyZ','ArrowUp'].includes(e.code)) return;
  keys.add(e.code);
  if(game.over){ if(e.code==='KeyR') restart(); return; }
  switch(e.code){
    case 'ArrowLeft': game.move(-1); break;
    case 'ArrowRight': game.move(1); break;
    case 'ArrowDown': game.stepDown(); break;
    case 'ArrowUp': case 'KeyX': game.rotate(1); break;
    case 'KeyZ': case 'ControlLeft': case 'ControlRight': game.rotate(-1); break;
    case 'Space': game.hardDrop(); break;
    case 'KeyC': game.holdPiece(); break;
    case 'KeyR': if(game.over) restart(); break;
    case 'KeyP': case 'Escape': togglePause(); break;
  }
});
addEventListener('keyup',e=>keys.delete(e.code));
let paused=false;
function togglePause(){ paused=!paused; $('pause')!.style.display=paused?'flex':'none'; if(!paused) last=performance.now(); }
($('restartBtn') as HTMLButtonElement).onclick=()=>restart();
requestAnimationFrame(frame);
