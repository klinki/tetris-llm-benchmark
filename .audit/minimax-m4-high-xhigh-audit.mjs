// Independent M4 fixtures; derived from the calibrated M3.1 audit.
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


export function createAdapter(m, mode) {
 const high=mode==='high',hidden=20;
 const seeded=seed=>()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32);
 const make=(seed=42)=>{const g=high?new m.game.Game(seeded(seed)):new m.game.Tetris(seeded(seed));
  if(!high)for(const k of ['score','lines','level'])Object.defineProperty(g,k,{get:()=>g.scorer[k],set:v=>g.scorer[k]=v,configurable:true});return g;};
 const native=g=>high?g.current:g.piece;
 const active=g=>{const p=native(g);return p?{type:p.type,rotation:p.rotation,x:p.x-(high&&p.type==='O'?1:0),y:p.y-20}:null;};
 const local=(t,r)=>high?m.pieces.SHAPES[t][r].map(({x,y})=>[x+(t==='O'?1:0),y]):m.pieces.cellsOf(t,r);
 const cells=p=>local(p.type,p.rotation).map(([x,y])=>[p.x+x,p.y+y]);
 const get=(g,x,y)=>x<0||x>9||y< -20||y>=20?null:high?g.board.get(x,y+20):g.board.at(x,y+20);
 const put=(g,x,y)=>{if(x<0||x>9||y< -20||y>=20)throw Error('bad stack');if(high)g.board.set(x,y+20,1);else g.board.lock([[x,y+20]],'I');};
 const clear=g=>g.board.reset(),count=g=>high?g.board.occupiedCount():g.board.rows.flat().filter(Boolean).length;
 const fits=(g,p)=>cells(p).every(([x,y])=>x>=0&&x<10&&y<20&&!get(g,x,y));
 const place=(g,t,r,x,y)=>{const p={type:t,rotation:r,x:x+(high&&t==='O'?1:0),y:y+20};if(high)g.current=p;else g.piece=p;
  Object.assign(g,{fallTimer:0,lockTimer:0,lockResets:0,lowestY:y+20,lastMoveWasRotation:false,lastMoveWasTurn:false,lastKickIndex:0});if(!fits(g,active(g)))throw Error('colliding setup');};
 const step=(g,ms)=>g.update(ms),advance=(g,ms)=>{while(ms>1e-8){const dt=Math.min(16,ms);step(g,dt);ms-=dt;}};
 const settle=g=>{if(g.status==='clearing')g.update(250);};
 const queue=g=>high?new Proxy([], {get:(_,p)=>g.bag.peek(5)[p],set:(_,p,v)=>{g.bag.peek(5);g.bag.queue[Number(p)]=v;return true;}}):g.queue;
 const capture=(g,from,to)=>high?m.pieces.kickOffsets(native(g).type,from,to).map(({x,y})=>[x,y||0]):m.pieces.kicksFor(native(g).type,from,(to-from+4)%4===1);
 return {mode,hidden,make,active,local,cells,get,put,count,fits,place,move:(g,d)=>d<0?g.moveLeft():g.moveRight(),rotate:(g,d)=>d===1?g.rotateClockwise():g.rotateCounterClockwise(),hard:g=>{g.hardDrop();settle(g);},clear,settle,step,advance,ghost:g=>(high?g.ghostY():g.ghost().y)-20,hold:g=>g.holdPiece(),held:g=>g.hold,queue,soft:(g,on)=>{if(high)g.softDropping=on;else g.setSoftDrop(on);},over:g=>g.status==='over',restart:g=>g.restart(),spawn:(g,t)=>high?g.place(t):g.spawn(t),capture,
  compact:g=>{if(high){const rows=g.board.fullRows();g.board.clearRows(rows);return rows.length;}return g.board.clearFullRows();}};
}
export function runProbes(a,oracle){
 const {mode,hidden,make,active,local,cells,get,put,count,fits,place,move,rotate,hard,clear,settle,step,advance,ghost,hold,held,queue,soft,over,restart,spawn,capture}=a;
 const {reference,normalKicks,iKicks}=oracle,e={mode},key=cs=>cs.map(c=>c.join(',')).sort().join(' '),eq=(v,w,msg)=>{if(JSON.stringify(v)!==JSON.stringify(w))throw Error(msg+': '+JSON.stringify({v,w}));},types=Object.keys(reference);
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
 {const g=make();for(const y of [16,18])for(let x=0;x<10;x++)put(g,x,y);put(g,2,15);const n=a.compact(g);eq([n,Boolean(get(g,2,17))],[2,true],'compaction');e.compaction='pass';}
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
 const s=e.scores={};for(let n=1;n<=4;n++){const g=make();well(g,n);hard(g);eq(g.lines,n,'normal lines');s['normal'+n]=g.score;const p=make();pcWell(p,n);hard(p);eq(count(p),0,'pc empty');s['pc'+n]=p.score;}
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
 if(mode==='max'){const g=make();place(g,'T',0,3,5);g.togglePause();hard(g);e.pauseCells=count(g);}
 if(mode==='low'){const g=make();put(g,0,0);place(g,'O',0,-1,-2);queue(g)[0]='I';hard(g);e.lowHidden={over:over(g),count:count(g)};}
 if(hidden>=2){const g=make();place(g,'S',1,-1,-2);put(g,2,-2);put(g,0,0);rotate(g,-1);e.ceilingS=active(g);}
 e.hidden=[];if(hidden)for(const partial of [false,true]){const g=make();put(g,0,partial?1:0);place(g,'O',0,-1,partial?-1:-2);queue(g)[0]='I';hard(g);settle(g);e.hidden.push({partial,over:over(g),cells:count(g)});}
 {const g=make();for(let y=-2;y<=2;y++)for(const x of [3,4,5,6])put(g,x,y);spawn(g,'T');e.blocked=over(g);const before=JSON.stringify([active(g),count(g),g.score,held(g)]);move(g,1);rotate(g,1);hold(g);hard(g);advance(g,1000);e.terminal=JSON.stringify([active(g),count(g),g.score,held(g)])===before;restart(g);e.reset=[over(g),count(g),g.score,g.lines,g.level,held(g)];}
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
 for(const prefix of ['normal','paused']){const g=make();place(g,'O',0,3,0);advance(g,800);if(prefix==='paused')g.togglePause();soft(g,true);if(prefix==='paused')g.togglePause();step(g,1);e[prefix+'Soft']={pose:active(g),score:g.score,expectedRows:0};}
 {const g=make();place(g,'O',0,-1,12);put(g,0,14);put(g,1,14);for(let i=0;i<15;i++)move(g,i%2?-1:1);move(g,1);let time=0,land=null;while(count(g)===2&&time<7000){step(g,1);time++;if(active(g).y===18&&land===null)land=time;}e.retainedLowerClock={land,lock:time,expectedDelay:500};}
 {const g=make();for(let y=17;y<20;y++)for(let x=0;x<10;x++)if(![[4,17],[4,18],[5,18],[4,19]].some(c=>c[0]===x&&c[1]===y))put(g,x,y);put(g,4,15);place(g,'T',0,4,15);const rotated=rotate(g,1),pose=active(g),kick=g.lastKickIndex;hard(g);e.fullTriple={rotated,pose,kick,lines:g.lines,score:g.score};}
 e.retainedUpward={};
 {const g=make();place(g,'L',1,2,15);for(const [x,y] of [[5,16],[6,17],[4,18]])put(g,x,y);step(g,1);for(let i=0;i<13;i++)move(g,i%2?-1:1);advance(g,490);const before={pose:active(g),lock:g.lockTimer,resets:g.lockResets};rotate(g,-1);const lifted={pose:active(g),lock:g.lockTimer,resets:g.lockResets,kick:g.lastKickIndex};let elapsed=0,land=null,landing=null;while(count(g)===3&&elapsed<2000){step(g,1);elapsed++;if(land===null&&active(g).y===14){land=elapsed;landing={pose:active(g),lock:g.lockTimer,resets:g.lockResets,count:count(g)};}}e.retainedUpward={before,lifted,land,landing,lock:elapsed,count:count(g)};}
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
export function assertRecorded(e,x,mode) {
 assert.deepEqual(e.states,[]);assert.deepEqual(e.kicks,[]);assert.equal(e.rotations.total,576);assert.equal(e.rotations.mismatches,0);
 assert.equal(e.bags,100);assert.equal(e.hold,'pass');assert.equal(e.compaction,'pass');
 assert.deepEqual(e.grounded,[0,4]);assert.deepEqual(e.resetClock,[0,4]);
 assert.deepEqual(e.reset,[false,0,0,0,1,null]);assert.equal(e.blocked,true);assert.equal(e.terminal,true);
 assert.equal(e.failedClock,4);assert.deepEqual(e.holdClock,[0,1]);assert.equal(e.airResets,0);
 assert.deepEqual(e.hidden,[{partial:false,over:true,cells:5},{partial:true,over:false,cells:5}]);
 assert.deepEqual(e.restartBags,[7,7,7]);assert.equal(x.restartOpening.distinct,7);
 assert.deepEqual(e.gravity,Array.from({length:20},(_,i)=>Math.ceil(1000*(.8-i*.007)**i)));assert.deepEqual(e.refresh,[9,9]);
 assert.deepEqual(e.scores,{"normal1":100,"pc1":900,"normal2":300,"pc2":1500,"normal3":500,"pc3":2300,"normal4":800,"pc4":2800,"consecutive":2050,"b2b":2000,"break":2150,"level2Combo":300,"crossing":[100,10,2],"b2bPc":5200,"hard-mini-zero":100,"hard-mini-single":200,"hard-full-zero":400,"hard-full-single":800,"timed-mini-zero":100,"timed-mini-single":200,"timed-full-zero":400,"timed-full-single":800,"hardDownExtra":128,"softDownExtra":0,"twoCorners":0,"fifthPose":{"type":"T","rotation":2,"x":4,"y":15},"fifthScore":400,"failedActions":400,"pcCrossing":[900,2],"hardDouble":1200,"timedDouble":1200,"secondMini":350,"noRotation":0});
 assert.equal(e.scores.hardDownExtra,128); // Expected conformance is 28; reproduces the stale mini bonus.
 for(const field of ['noClearCombo','tetrisNoClear','spinNoClear'])assert.equal(x[field].delta,0);
 for(const field of ['normalSoft','pausedSoft'])assert.equal(x[field].score,16); // Expected 0 fresh-cadence rows.
 assert.equal(x.fullTriple.score,1600);for(const f of x.miniFacings)assert.deepEqual([f.rotated,f.score],[true,100]);
 assert.deepEqual(x.fifteenth,[{resets:14,after1:0,after499:0,after500:4},{resets:15,after1:mode==='high'?0:4,after499:mode==='high'?0:4,after500:4}]);
 assert.deepEqual([x.retainedUpward.before.lock,x.retainedUpward.before.resets,x.retainedUpward.lifted.lock,x.retainedUpward.lifted.kick],[490,13,490,3]);
 assert.equal(x.retainedUpward.landing.lock,mode==='high'?1:490);
 assert.equal(x.retainedUpward.lock-x.retainedUpward.land,mode==='high'?499:10);
 assert.equal(x.retainedLowerClock.lock-x.retainedLowerClock.land,mode==='high'?499:500);
 assert.equal(e.contactLock,mode==='high'?1490:1500);
 assert.deepEqual(e.cap,mode==='high'?[0,4]:[4,4]);assert.equal(e.sixteenthEarly,mode==='high'?0:4);
 assert.equal(e.softEntry.score,16);
 for(const partition of x.contactPartitions)assert.equal(partition.lockAt,mode==='high'?1490:1500);
}
export async function loadModules(root){const load=f=>import(pathToFileURL(resolve(root,'dist',f+'.js')));return {game:await load('game'),pieces:await load('tetrominoes')};}
if(process.argv[1]&&resolve(process.argv[1])===resolve(new URL(import.meta.url).pathname)) {
 const mode=process.argv[3],a=createAdapter(await loadModules(process.argv[2]),mode);
 const e=runProbes(a,{reference,normalKicks,iKicks}),extras=runExtras(a);assertRecorded(e,extras,mode);console.log(JSON.stringify({engine:e,extras}));
}
