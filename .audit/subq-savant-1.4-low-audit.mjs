// Independent SubQ fixtures; canonical oracle retained from calibrated M4 audits.
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
export const reference = {
  I: [[[0,1],[1,1],[2,1],[3,1]], [[2,0],[2,1],[2,2],[2,3]], [[0,2],[1,2],[2,2],[3,2]], [[1,0],[1,1],[1,2],[1,3]]],
  J: [[[0,0],[0,1],[1,1],[2,1]], [[1,0],[2,0],[1,1],[1,2]], [[0,1],[1,1],[2,1],[2,2]], [[1,0],[1,1],[0,2],[1,2]]],
  L: [[[2,0],[0,1],[1,1],[2,1]], [[1,0],[1,1],[1,2],[2,2]], [[0,1],[1,1],[2,1],[0,2]], [[0,0],[1,0],[1,1],[1,2]]],
  O: Array.from({ length: 4 }, () => [[1,0],[2,0],[1,1],[2,1]]),
  S: [[[1,0],[2,0],[0,1],[1,1]], [[1,0],[1,1],[2,1],[2,2]], [[1,1],[2,1],[0,2],[1,2]], [[0,0],[0,1],[1,1],[1,2]]],
  T: [[[1,0],[0,1],[1,1],[2,1]], [[1,0],[1,1],[2,1],[1,2]], [[0,1],[1,1],[2,1],[1,2]], [[1,0],[0,1],[1,1],[1,2]]],
  Z: [[[0,0],[1,0],[1,1],[2,1]], [[2,0],[1,1],[2,1],[1,2]], [[0,1],[1,1],[1,2],[2,2]], [[1,0],[0,1],[1,1],[0,2]]],
};
// Independent published SRS offsets with positive Y upward; negated below.
export const normalKicks = {
  '0>1': [[0,0],[-1,0],[-1,1],[0,-2],[-1,-2]], '1>0': [[0,0],[1,0],[1,-1],[0,2],[1,2]],
  '1>2': [[0,0],[1,0],[1,-1],[0,2],[1,2]], '2>1': [[0,0],[-1,0],[-1,1],[0,-2],[-1,-2]],
  '2>3': [[0,0],[1,0],[1,1],[0,-2],[1,-2]], '3>2': [[0,0],[-1,0],[-1,-1],[0,2],[-1,2]],
  '3>0': [[0,0],[-1,0],[-1,-1],[0,2],[-1,2]], '0>3': [[0,0],[1,0],[1,1],[0,-2],[1,-2]],
};
export const iKicks = {
  '0>1': [[0,0],[-2,0],[1,0],[-2,-1],[1,2]], '1>0': [[0,0],[2,0],[-1,0],[2,1],[-1,-2]],
  '1>2': [[0,0],[-1,0],[2,0],[-1,2],[2,-1]], '2>1': [[0,0],[1,0],[-2,0],[1,-2],[-2,1]],
  '2>3': [[0,0],[2,0],[-1,0],[2,1],[-1,-2]], '3>2': [[0,0],[-2,0],[1,0],[-2,-1],[1,2]],
  '3>0': [[0,0],[1,0],[-2,0],[1,-2],[-2,1]], '0>3': [[0,0],[-1,0],[2,0],[-1,2],[2,-1]],
};


export function createAdapter(m) {
 const mode='low-audit',hidden=0;
 const seeded=seed=>()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32);
 const active=g=>g.active?{type:g.active.type,rotation:g.active.rotation,x:g.active.x-(g.active.type==='O'?1:0),y:g.active.y}:null;
 const local=(t,r)=>m.pieces.ROTATIONS[t][r].flatMap((row,y)=>row.flatMap((v,x)=>v?[[x+(t==='O'?1:0),y]]:[]));
 const cells=p=>local(p.type,p.rotation).map(([x,y])=>[x+p.x,y+p.y]);
 const get=(g,x,y)=>g.board.grid[y]?.[x]??null;
 const fits=(g,p)=>cells(p).every(([x,y])=>x>=0&&x<10&&y<20&&!get(g,x,y));
 const put=(g,x,y)=>{if(x<0||x>=10||y<0||y>=20)throw Error('bad stack '+[x,y]);g.board.grid[y][x]='I'};
 const count=g=>g.board.grid.flat().filter(Boolean).length;
 const make=(seed=42)=>new m.game.Game({random:seeded(seed)});
 const place=(g,t,r,x,y)=>{
  g.active={type:t,rotation:r,matrix:m.pieces.ROTATIONS[t][r],x:x+(t==='O'?1:0),y};
  Object.assign(g,{gravityAccumulator:0,lockTimer:0,lockResets:0,lastAction:'spawn'});
  if(!fits(g,active(g)))throw Error('colliding setup '+JSON.stringify(active(g)));
 };
 const step=(g,ms)=>g.update(ms);
 const advance=(g,ms)=>{while(ms>1e-8){const dt=Math.min(16,ms);step(g,dt);ms-=dt}};
 return {mode,hidden,make,active,local,cells,get,put,count,fits,place,move:(g,d)=>d<0?g.moveLeft():g.moveRight(),rotate:(g,d)=>g.rotate(d),hard:g=>g.hardDrop(),clear:g=>g.board.reset(),settle(){},step,advance,ghost:g=>g.ghostY(),hold:g=>g.hold(),held:g=>g.holdType,queue:g=>g.nextQueue,soft:(g,on)=>g.setSoftDrop(on),over:g=>g.gameOver,restart:g=>g.reset(),spawn:(g,t)=>g.spawn(t),capture:(g,from,to)=>m.pieces.kicks(g.active.type,from,to).map(([x,y])=>[x,-y||0]),compact:g=>g.board.clearLines().length};
}
export function runProbes(a,oracle){
 const {mode,hidden,make,active,local,cells,get,put,count,fits,place,move,rotate,hard,clear,settle,step,advance,ghost,hold,held,queue,soft,over,restart,spawn,capture}=a;
 const {reference,normalKicks,iKicks}=oracle,e={mode,conformanceMismatches:[]},key=cs=>cs.map(c=>c.join(',')).sort().join(' '),eq=(v,w,msg)=>{if(JSON.stringify(v)!==JSON.stringify(w))e.conformanceMismatches.push({probe:msg,actual:v,expected:w});},types=Object.keys(reference);
 e.states=[];for(const t of types)for(let r=0;r<4;r++)if(key(local(t,r))!==key(reference[t][r]))e.states.push(t+r);
 e.kicks=[];for(const t of types.filter(t=>t!=='O'))for(const tr of Object.keys(normalKicks)){const[from,to]=tr.split('>').map(Number),g=make();place(g,t,from,3,8);const got=capture(g,from,to),want=(t==='I'?iKicks:normalKicks)[tr].map(([x,y])=>[x,-y||0]);if(JSON.stringify(got)!==JSON.stringify(want))e.kicks.push({t,tr,got,want});}
 let seed=0x5532;const rng=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32);const canon=p=>reference[p.type][p.rotation].map(([x,y])=>[x+p.x,y+p.y]);
 const legal=(g,p)=>canon(p).every(([x,y])=>x>=0&&x<10&&y<20&&!get(g,x,y));
 e.rotations={total:0,mismatches:0,examples:[]};for(const t of types.filter(t=>t!=='O'))for(let r=0;r<4;r++)for(const d of [-1,1])for(let sample=0;sample<12;sample++){
  const g=make(),cs=[...reference[t][r],...local(t,r)],x=[-Math.min(...cs.map(c=>c[0])),3,9-Math.max(...cs.map(c=>c[0]))][sample%3],y=[Math.max(-2,-hidden),8,19-Math.max(...cs.map(c=>c[1]))][Math.floor(sample/3)%3];place(g,t,r,x,y);
  const before=active(g),occupied=new Set([...cells(before),...canon(before)].map(c=>c.join(','))),stack=[];for(let yy=Math.max(-hidden,y-2);yy<=Math.min(19,y+4);yy++)for(let xx=0;xx<10;xx++)if(!occupied.has(`${xx},${yy}`)&&rng()<.28){put(g,xx,yy);stack.push([xx,yy]);}
  const to=(r+d+4)%4,offsets=(t==='I'?iKicks:normalKicks)[`${r}>${to}`].map(([dx,dy])=>[dx,-dy]),i=offsets.findIndex(([dx,dy])=>legal(g,{...before,rotation:to,x:x+dx,y:y+dy})),want=i<0?before:{...before,rotation:to,x:x+offsets[i][0],y:y+offsets[i][1]};rotate(g,d);const got=active(g);e.rotations.total++;if(JSON.stringify(got)!==JSON.stringify(want)){e.rotations.mismatches++;if(e.rotations.examples.length<6)e.rotations.examples.push({before,d,stack,got,want});}}
 e.bags=0;for(let s=1;s<=10;s++){const g=make(s);for(let b=0;b<10;b++){const bag=[];for(let i=0;i<7;i++){bag.push(active(g).type);clear(g);hard(g);settle(g);}eq(bag.sort(),types.slice().sort(),'bag');e.bags++;}}
 {const g=make(),first=active(g).type;rotate(g,1);hold(g);eq(held(g),first,'held');const second=active(g);hold(g);eq(active(g),second,'hold restriction');clear(g);hard(g);settle(g);hold(g);eq([active(g).type,active(g).rotation],[first,0],'hold retrieval');e.hold='pass';}
 e.ghosts=[];for(const t of types){const g=make();place(g,t,0,3,0);put(g,4,16);const p=active(g);let y=p.y;while(fits(g,{...p,y:y+1}))y++;eq(ghost(g),y,'ghost');hard(g);eq(g.score,2*(y-p.y),'drop');eq(count(g),5,'four welded');for(const[x,yy]of cells({...p,y}))if(!get(g,x,yy))throw Error('missing welded cell');e.ghosts.push([t,y]);}
 {const g=make();for(const y of [16,18])for(let x=0;x<10;x++)put(g,x,y);put(g,2,15);const n=a.compact(g);e.compaction={reported:n,cells:count(g),markerAt17:Boolean(get(g,2,17)),fullRows:g.board.grid.flatMap((r,i)=>r.every(Boolean)?[i-hidden]:[])};}
 const clock=(g,max=8000)=>{let t=0,land=null;while(count(g)<5&&t<max){step(g,1);t++;if(land===null&&active(g)?.y===18)land=t;}return{land,lock:t,count:count(g)};};
 {const g=make();place(g,'O',0,3,18);advance(g,499);const at499=count(g);step(g,1);e.grounded=[at499,count(g)];}
 {const g=make();place(g,'O',0,3,18);advance(g,490);move(g,1);advance(g,499);const at499=count(g);step(g,1);e.resetClock=[at499,count(g)];}
 {const g=make();place(g,'O',0,3,18);for(let i=0;i<15;i++){advance(g,10);move(g,i%2?-1:1);}advance(g,499);const before=count(g);move(g,-1);step(g,1);e.cap=[before,count(g)];}
 {const g=make();place(g,'O',0,-1,18);advance(g,490);for(let i=0;i<5;i++){move(g,-1);step(g,2);}e.failedClock=count(g);}
 {const g=make();place(g,'O',0,3,17);advance(g,990);step(g,16);let t=1006;while(count(g)===0&&t<2000){step(g,1);t++;}e.contactLock=t;}
 for(const exhausted of [false,true]){const g=make();place(g,'O',0,-1,12);put(g,0,14);if(exhausted)for(let i=0;i<15;i++){step(g,1);move(g,i%2?-1:1);}advance(g,490);move(g,1);advance(g,20);const airborne=count(g);const c=clock(g);e[exhausted?'exhaustedLedge':'ledge']={airborne,...c};}
 {const g=make();place(g,'O',0,3,18);for(let i=0;i<15;i++)move(g,i%2?-1:1);advance(g,100);move(g,-1);step(g,1);e.sixteenthEarly=count(g);}
 {const g=make();place(g,'T',0,3,5);for(let i=0;i<15;i++)move(g,i%2?-1:1);e.airResets=g.lockResets;}
 e.gravity=[];for(let level=1;level<=20;level++){const g=make();g.level=level;g.lines=(level-1)*10;place(g,'O',0,3,0);let t=0;while(active(g)?.y===0&&t<2000){step(g,1);t++;}e.gravity.push(t);}
 e.refresh=[];for(const hz of [60,144]){const g=make();g.level=10;place(g,'O',0,3,0);let t=0;while(t<600-1e-8){const dt=Math.min(1000/hz,600-t);step(g,dt);t+=dt;}e.refresh.push(active(g).y);}
 {const g=make();place(g,'O',0,3,0);advance(g,800);soft(g,true);step(g,1);e.softEntry={y:active(g).y,score:g.score};soft(g,false);advance(g,999);e.softRelease=active(g).y;}
 {const g=make();place(g,'O',0,3,0);advance(g,800);hold(g);const y=active(g).y;advance(g,999);e.holdClock=[active(g).y-y];step(g,1);e.holdClock.push(active(g).y-y);}
 const well=(g,n,pc=false)=>{clear(g);for(let y=20-n;y<20;y++)for(let x=0;x<10;x++)if(x!==4)put(g,x,y);if(!pc)put(g,0,10);place(g,'I',1,2,16);};
 const pcWell=(g,n)=>{clear(g);const p=n===1?{type:'I',rotation:0,x:3,y:18}:n===2?{type:'O',rotation:0,x:3,y:18}:n===3?{type:'T',rotation:1,x:3,y:17}:{type:'I',rotation:1,x:2,y:16};const occupied=new Set(cells(p).map(c=>c.join(',')));for(let y=20-n;y<20;y++)for(let x=0;x<10;x++)if(!occupied.has(`${x},${y}`))put(g,x,y);place(g,p.type,p.rotation,p.x,p.y);};
 const s=e.scores={};for(let n=1;n<=4;n++){const g=make();well(g,n);hard(g);eq(g.lines,n,'normal lines');s['normal'+n]=g.score;const p=make();pcWell(p,n);hard(p);s['pc'+n]=p.score;s['pc'+n+'Cells']=count(p);}
 const filler=g=>{clear(g);settle(g);place(g,'O',0,7,18);hard(g);settle(g);};
 {const g=make();well(g,4);hard(g);settle(g);well(g,4);hard(g);s.consecutive=g.score;}
 {const g=make();well(g,4);hard(g);filler(g);well(g,4);hard(g);s.b2b=g.score;settle(g);well(g,1);hard(g);s.break=g.score;}
 {const g=make();g.level=2;g.lines=10;well(g,1);hard(g);settle(g);const b=g.score;well(g,1);hard(g);s.level2Combo=g.score-b;}
 {const g=make();g.lines=9;well(g,1);hard(g);s.crossing=[g.score,g.lines,g.level];}
 {const g=make();well(g,4);hard(g);filler(g);well(g,4,true);hard(g);s.b2bPc=g.score;}
 for(const timed of [false,true])for(const full of [false,true])for(const line of [false,true]){const g=make();for(const[x,y]of [[5,17],[3,19],full?[3,17]:[5,19]])put(g,x,y);if(line)for(const x of [0,1,2,6,7,8,9])put(g,x,18);place(g,'T',3,3,17);eq(rotate(g,1),true,'real spin rotation');eq(ghost(g),17,'zero travel');if(timed)advance(g,500);else hard(g);s[`${timed?'timed':'hard'}-${full?'full':'mini'}-${line?'single':'zero'}`]=g.score;}
 for(const method of ['hard','soft']){const g=make();for(const[x,y]of [[0,17],[0,19],[2,19]])put(g,x,y);place(g,'T',0,0,3);eq(rotate(g,1),true,'travel rotation');eq(ghost(g),17,'14 rows');if(method==='soft'){if(mode==='low'||mode==='medium')for(let i=0;i<14;i++)g.softDrop();else{soft(g,true);while(active(g).y<17)step(g,1);soft(g,false);}}const before=g.score;hard(g);s[method+'DownExtra']=g.score-before;}
 {const g=make();for(const[x,y]of [[3,18],[5,18],[4,19]])put(g,x,y);place(g,'T',1,3,16);rotate(g,1);advance(g,500);s.twoCorners=g.score;}
 {const g=make();for(const[x,y]of [[4,15],[6,15],[6,17],[3,18],[6,18],[3,16]])put(g,x,y);place(g,'T',1,3,17);rotate(g,1);s.fifthPose=active(g);hard(g);s.fifthScore=g.score;}
 {const g=make();for(const[x,y]of [[5,17],[3,19],[3,17]])put(g,x,y);place(g,'T',3,3,17);rotate(g,1);move(g,-1);hard(g);s.failedActions=g.score;}

 {const g=make();g.lines=9;pcWell(g,1);hard(g);s.pcCrossing=[g.score,g.level];}
 for(const timed of [false,true]){const g=make();for(let x=0;x<10;x++){if(x!==4)put(g,x,19);if(x<3||x>5)put(g,x,18);}put(g,3,17);place(g,'T',0,3,17);rotate(g,1);rotate(g,1);if(timed)advance(g,500);else hard(g);s[timed?'timedDouble':'hardDouble']=g.score;}
 {const g=make();const mini=()=>{clear(g);settle(g);for(const[x,y]of [[5,17],[3,19],[5,19]])put(g,x,y);for(const x of [0,1,2,6,7,8,9])put(g,x,18);place(g,'T',3,3,17);rotate(g,1);};mini();hard(g);const before=g.score;mini();hard(g);s.secondMini=g.score-before;}
 {const g=make();for(const[x,y]of [[3,17],[5,17],[3,19]])put(g,x,y);place(g,'T',0,3,17);hard(g);s.noRotation=g.score;}

 if(mode==='low'){const g=make();put(g,0,0);place(g,'O',0,-1,-2);queue(g)[0]='I';hard(g);e.lowHidden={over:over(g),count:count(g)};}
 if(hidden>=2){const g=make();place(g,'S',1,-1,-2);put(g,2,-2);put(g,0,0);rotate(g,-1);e.ceilingS=active(g);}
 e.hidden=[];if(hidden)for(const partial of [false,true]){const g=make();put(g,0,partial?1:0);place(g,'O',0,-1,partial?-1:-2);queue(g)[0]='I';hard(g);settle(g);e.hidden.push({partial,over:over(g),cells:count(g)});}
 {const g=make();for(let y=-hidden;y<=2;y++)for(const x of [3,4,5,6])put(g,x,y);spawn(g,'T');e.blocked=over(g);const before=JSON.stringify([active(g),count(g),g.score,held(g)]);move(g,1);rotate(g,1);hold(g);hard(g);advance(g,1000);e.terminal=JSON.stringify([active(g),count(g),g.score,held(g)])===before;restart(g);e.reset=[over(g),count(g),g.score,g.lines,g.level,held(g)];}
 e.restartBags=[];for(const seed of [1,2,42]){const g=make(seed);let n=0;while(!over(g)&&n++<100){hard(g);settle(g);}restart(g);const bag=[];for(let i=0;i<7;i++){bag.push(active(g).type);clear(g);hard(g);settle(g);}e.restartBags.push(new Set(bag).size);}
 return e;
}

export function runExtras(a) {
 const e={}, {make,place,put,clear,hard,rotate,active,count,advance,step,soft,move}=a;
 const well=(g,n)=>{clear(g);for(let y=20-n;y<20;y++)for(let x=0;x<10;x++)if(x!==4)put(g,x,y);put(g,0,10);place(g,'I',1,2,16);};
 {const g=make();well(g,1);hard(g);const before=g.score;clear(g);place(g,'O',0,7,18);hard(g);e.noClearCombo={before,after:g.score,delta:g.score-before,expected:0};}
 {const g=make();well(g,4);hard(g);const before=g.score;clear(g);place(g,'O',0,7,18);hard(g);e.tetrisNoClear={delta:g.score-before,expected:0};}
 // A real spin single must also end its combo without awarding a no-clear bonus.
 const spinSingle=g=>{clear(g);for(const [x,y] of [[5,17],[3,19],[3,17]])put(g,x,y);for(const x of [0,1,2,6,7,8,9])put(g,x,18);place(g,'T',3,3,17);rotate(g,1);hard(g);};
 {const g=make();spinSingle(g);const before=g.score;clear(g);place(g,'O',0,7,18);hard(g);e.spinNoClear={delta:g.score-before,expected:0};}
 for(const prefix of ['normal']){const g=make();place(g,'O',0,3,0);advance(g,800);if(prefix==='paused')g.togglePause();soft(g,true);if(prefix==='paused')g.togglePause();step(g,1);e[prefix+'Soft']={pose:active(g),score:g.score,expectedRows:0};}
 {const g=make();place(g,'O',0,-1,12);put(g,0,14);put(g,1,14);for(let i=0;i<15;i++)move(g,i%2?-1:1);move(g,1);let time=0,land=null;while(count(g)===2&&time<7000){step(g,1);time++;if(active(g).y===18&&land===null)land=time;}e.retainedLowerClock={land,lock:time,expectedDelay:500};}
 {const g=make();for(let y=17;y<20;y++)for(let x=0;x<10;x++)if(![[4,17],[4,18],[5,18],[4,19]].some(c=>c[0]===x&&c[1]===y))put(g,x,y);put(g,4,15);place(g,'T',0,4,15);const rotated=rotate(g,1),pose=active(g),kick=g.lastKickIndex??null;hard(g);e.fullTriple={rotated,pose,kick,lines:g.lines,score:g.score};}
 e.retainedUpward={};
 {const g=make();place(g,'L',1,2,15);for(const [x,y] of [[5,16],[6,17],[4,18]])put(g,x,y);step(g,1);for(let i=0;i<13;i++)move(g,i%2?-1:1);advance(g,490);const before={pose:active(g),lock:g.lockTimer,resets:g.lockResets};rotate(g,-1);const lifted={pose:active(g),lock:g.lockTimer,resets:g.lockResets,kick:g.lastKickIndex??null};let elapsed=0,land=null,landing=null;while(count(g)===3&&elapsed<2000){step(g,1);elapsed++;if(land===null&&active(g).y===14){land=elapsed;landing={pose:active(g),lock:g.lockTimer,resets:g.lockResets,count:count(g)};}}e.retainedUpward={before,lifted,land,landing,lock:elapsed,count:count(g)};}
 e.fifteenth=[];
 for(const resets of [14,15]){const g=make();place(g,'O',0,3,18);for(let i=0;i<resets;i++)move(g,i%2?-1:1);step(g,1);const after1=count(g);advance(g,498);const after499=count(g);step(g,1);e.fifteenth.push({resets,after1,after499,after500:count(g)});}
 e.miniFacings=[];
 for(let r=0;r<4;r++){const g=make(),turn=([x,y])=>{for(let i=0;i<r;i++)[x,y]=[2-y,x];return[x+3,y+14];};for(const c of [[2,0],[0,2],[2,2]]){const[x,y]=turn(c);put(g,x,y);}put(g,4,17);place(g,'T',(r+3)%4,3,14);const rotated=rotate(g,1);hard(g);e.miniFacings.push({r,rotated,score:g.score});}
 // Independent spot checks added by the final reviewer. Record the exact
 // opening sequence and landing-frame charge rather than only aggregate counts.
 e.contactPartitions=[];
 for(const landingFrameMs of [16,100]){const g=make();place(g,'O',0,3,17);advance(g,990);step(g,landingFrameMs);const landingLock=g.lockTimer;let time=990+landingFrameMs;while(count(g)===0&&time<1600){step(g,1);time++;}e.contactPartitions.push({landingFrameMs,landingLock,lockAt:time,earliestExpected:1500});}
 {const g=make(42);let drops=0;while(!a.over(g)&&drops++<100)hard(g);a.restart(g);const opening=[];for(let i=0;i<7;i++){opening.push(active(g).type);clear(g);hard(g);}e.restartOpening={drops,opening,distinct:new Set(opening).size,expectedDistinct:7};}
 return e;
}
export function runFocused(a) {
 const e={}, {make,clear,put,place,active,move,rotate,hard,advance,step,count}=a;
 e.clears=[];
 for(const rows of [[18,19],[16,18],[16,17,18,19]]) {
  const g=make();for(const y of rows)for(let x=0;x<10;x++)put(g,x,y);
  put(g,2,rows[0]-1);put(g,7,rows[0]+1);
  const before=g.board.grid.map(r=>r.slice()),expected=before.filter(r=>!r.every(Boolean));
  while(expected.length<20)expected.unshift(Array(10).fill(null));
  const reported=a.compact(g);e.clears.push({rows,reported,count:count(g),expectedCount:expected.flat().filter(Boolean).length,gridMatches:JSON.stringify(g.board.grid)===JSON.stringify(expected),fullRows:g.board.grid.flatMap((r,i)=>r.every(Boolean)?[i]:[])});
 }
 e.fifthTimed={};
 {const g=make();for(const[x,y]of [[4,15],[6,15],[6,17],[3,18],[6,18],[3,16]])put(g,x,y);place(g,'T',1,3,17);const turned=rotate(g,1),pose=active(g);advance(g,500);e.fifthTimed={turned,pose,score:g.score,expected:400};}
 // Wall-side I transition witnesses, including both incorrect high lists.
 e.iWitness=[];
 for(const [r,d,x,y,stack]of [[0,-1,0,17,[]],[3,1,-1,8,[[4,9]]],[0,-1,3,17,[]]]) {
  const g=make();for(const[x,y]of stack)put(g,x,y);place(g,'I',r,x,y);const before=active(g),turned=rotate(g,d);e.iWitness.push({before,d,stack,turned,after:active(g)});
 }
 // Check cap retention on return to the same support after leaving it.
 {const g=make();put(g,0,14);put(g,1,14);place(g,'O',0,-1,12);for(let i=0;i<15;i++)move(g,i%2?-1:1);advance(g,400);const before={pose:active(g),lock:g.lockTimer,resets:g.lockResets};move(g,1);step(g,1);move(g,-1);const afterReturn={pose:active(g),lock:g.lockTimer,resets:g.lockResets};advance(g,100);e.returnLedge={before,afterReturn,cellsAfter100:count(g),expectedCells:6};}
 e.timedMiniFacings=[];
 for(let r=0;r<4;r++){
  const g=make(),turn=([x,y])=>{for(let i=0;i<r;i++)[x,y]=[2-y,x];return[x+3,y+14];};
  for(const c of [[2,0],[0,2],[2,2]]){const[x,y]=turn(c);put(g,x,y);}put(g,4,17);place(g,'T',(r+3)%4,3,14);const turned=rotate(g,1);advance(g,500);e.timedMiniFacings.push({r,turned,score:g.score});
 }
 {const g=make();for(let y=17;y<20;y++)for(let x=0;x<10;x++)if(![[4,17],[4,18],[5,18],[4,19]].some(c=>c[0]===x&&c[1]===y))put(g,x,y);put(g,4,15);place(g,'T',0,4,15);rotate(g,1);advance(g,500);e.timedTriple=g.score;}
 {const g=make();for(const[x,y]of [[5,17],[3,19],[3,17]])put(g,x,y);place(g,'T',3,3,17);rotate(g,1);const moved=move(g,-1);advance(g,500);e.failedActionTimed={moved,score:g.score};}
 e.partialAboveBuffer={};
 {const g=make();for(const[x,y]of [[2,1],[0,1],[3,1]])put(g,x,y);place(g,'I',0,0,-1);a.queue(g)[0]='O';const before=active(g),turned=rotate(g,1),pose=active(g),ghost=a.ghost(g);hard(g);e.partialAboveBuffer={before,turned,pose,ghost,over:a.over(g),cells:count(g),expectedCells:7};}
 return e;
}
export function runBoundary(a){
 const e={}, {make,put,place,rotate,active,hard,count,queue,over,clear,advance}=a;
 e.hidden=[];
 for(const partial of [false,true]){const g=make();put(g,0,partial?1:0);place(g,'O',0,-1,partial?-1:-2);queue(g)[0]='I';hard(g);e.hidden.push({partial,over:over(g),cells:count(g),expectedCells:partial?5:1});}
 // A real SRS kick lifts an initially visible I partly above the field.
 {const g=make();for(const[x,y]of [[2,1],[0,1],[3,1]])put(g,x,y);place(g,'I',0,0,-1);queue(g)[0]='O';const before=active(g),turned=rotate(g,1),pose=active(g),ghost=a.ghost(g);hard(g);e.partial={before,turned,pose,ghost,over:over(g),cells:count(g),expectedCells:7};}
 // Starts at the actual spawn, then uses legal public moves and a real fifth kick.
 {const g=make();for(const[x,y]of [[2,2],[0,2],[3,2]])put(g,x,y);a.spawn(g,'I');queue(g)[0]='O';const spawned=active(g);const moves=[a.move(g,-1),a.move(g,-1),a.move(g,-1)];const before=active(g),turned=rotate(g,1),pose=active(g),ghost=a.ghost(g);hard(g);e.reachablePartial={spawned,moves,before,turned,pose,ghost,over:over(g),cells:count(g),expectedCells:7};}
 const single=g=>{clear(g);for(let x=0;x<10;x++)if(x!==4)put(g,x,19);put(g,0,10);place(g,'I',1,2,16);hard(g)};
 const tetris=g=>{clear(g);for(let y=16;y<20;y++)for(let x=0;x<10;x++)if(x!==4)put(g,x,y);put(g,0,10);place(g,'I',1,2,16);hard(g)};
 const zero=g=>{clear(g);for(const[x,y]of [[5,17],[3,19],[3,17]])put(g,x,y);place(g,'T',3,3,17);rotate(g,1);advance(g,500)};
 {const g=make();single(g);const before=g.score;zero(g);const mid={score:g.score,combo:g.combo,b2b:g.backToBack};single(g);e.zeroCombo={before,mid,final:g.score,lastDelta:g.score-mid.score,expectedLastDelta:100};}
 {const g=make();zero(g);const mid={score:g.score,combo:g.combo,b2b:g.backToBack};tetris(g);e.zeroStartsB2B={mid,final:g.score,lastDelta:g.score-mid.score,expectedLastDelta:800};}
 {const g=make();tetris(g);zero(g);e.zeroReceivesB2B={score:g.score,expected:1200};}
 return e;
}
export function assertRecorded(r){
 const {engine:e,extras:x,focused:f,boundary:b}=r;
 assert.deepEqual(e.states,[]);assert.deepEqual(e.kicks,[]);assert.equal(e.rotations.total,576);assert.equal(e.rotations.mismatches,0);assert.deepEqual(e.conformanceMismatches,[]);assert.equal(e.bags,100);assert.equal(e.hold,'pass');
 assert.deepEqual(e.grounded,[0,4]);assert.deepEqual(e.resetClock,[0,4]);assert.deepEqual(e.cap,[0,4]);assert.equal(e.failedClock,4);assert.equal(e.sixteenthEarly,0);assert.equal(e.airResets,0);
 assert.equal(e.blocked,true);assert.equal(e.terminal,true);assert.deepEqual(e.reset,[false,0,0,0,1,null]);assert.deepEqual(e.holdClock,[0,1]);
 assert.equal(e.scores.hardDownExtra,28);assert.equal(e.scores['hard-mini-zero'],0);assert.equal(e.scores['hard-full-zero'],0);assert.equal(e.scores['timed-mini-zero'],400);assert.equal(e.scores['timed-full-zero'],400);
 assert.equal(e.softEntry.score,16);assert.equal(e.compaction.cells,1);for(const c of f.clears)assert(c.gridMatches);
 for(let n=1;n<=4;n++){assert.equal(e.scores['normal'+n],[0,100,300,500,800][n]);assert.equal(e.scores['pc'+n],[0,100,300,500,800][n]);}
 assert.equal(f.fifthTimed.score,400);assert.equal(f.timedTriple,1600);for(const m of f.timedMiniFacings)assert.equal(m.score,400);
 assert.equal(b.partial.cells,4);assert.equal(b.partial.over,false);assert.equal(b.reachablePartial.cells,5);assert.equal(b.reachablePartial.over,false);
 assert.equal(e.contactLock,1506);assert.deepEqual(x.contactPartitions.map(c=>c.lockAt),[1506,1590]);
 assert.deepEqual(e.refresh,[9,9]);assert.deepEqual(e.restartBags,[6,5,6]);assert.deepEqual(x.restartOpening.opening,['I','O','J','Z','Z','T','L']);
 assert.deepEqual([x.retainedUpward.before.lock,x.retainedUpward.lifted.lock,x.retainedUpward.land,x.retainedUpward.lock],[490,0,1000,1500]);assert.equal(f.returnLedge.cellsAfter100,2);
 assert.equal(b.zeroCombo.lastDelta,200);assert.equal(b.zeroStartsB2B.lastDelta,1250);assert.equal(b.zeroReceivesB2B.score,1450);
 assert.deepEqual(b.hidden.map(h=>[h.over,h.cells]),[[true,1],[false,3]]);
 for(const k of ['noClearCombo','tetrisNoClear','spinNoClear'])assert.equal(x[k].delta,0);
}
export async function loadModules(root){const load=f=>import(pathToFileURL(resolve(root,'dist',f+'.js')));return {game:await load('game'),pieces:await load('pieces')};}
export function runAll(a){return{engine:runProbes(a,{reference,normalKicks,iKicks}),extras:runExtras(a),focused:runFocused(a),boundary:runBoundary(a)}}
if(process.argv[1]&&resolve(process.argv[1])===resolve(new URL(import.meta.url).pathname)){
 const r=runAll(createAdapter(await loadModules(process.argv[2])));
 if(!process.argv.includes('--observe'))assertRecorded(r);
 console.log(JSON.stringify(r));
}
