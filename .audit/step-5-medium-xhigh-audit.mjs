// Independent audit oracle reused from prior reviews; delivered rules are unmodified.
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {reference,normalKicks,iKicks} from './deepseek-v41-1214-low-high-audit.mjs';
export {reference,normalKicks,iKicks};
export function adapter(m,mode,reference){
 const isMedium=mode==='medium',high=true,H=20,V=0,types=['I','J','L','O','S','T','Z'];
 const active=g=>g.active?new Proxy(g.active,{get(p,k){return k==='x'?p.x-(p.type==='O'?1:0):p[k];},set(p,k,v){p[k]=k==='x'?v+(p.type==='O'?1:0):v;return true;},ownKeys(){return ['type','rotation','x','y'];},getOwnPropertyDescriptor(){return{enumerable:true,configurable:true};}}):null;
 const wrap=raw=>new Proxy(raw,{get(g,k){
  if(k==='raw')return g;if(k==='active')return active(g);if(k==='held')return g.hold;if(k==='queue')return isMedium?g.queue:g.next;
  if(k==='isGrounded')return()=>g.active&&(isMedium?g.resting():g.collides(g.active.type,g.active.rotation,g.active.x,g.active.y+1));if(k==='gameOver')return g.status==='over';if(k==='canHold')return isMedium?null:g.canHold;
  if(k==='restart'||k==='reset')return()=>isMedium?g.restart():g.start();
  if(k==='update')return dt=>g.tick(dt);
  if(k==='lockTimer')return isMedium?g.lockTimer:g.lockElapsed;
  return typeof g[k]==='function'?g[k].bind(g):g[k];
 },set(g,k,v){g[k]=v;return true;}});
 const make=(seed=42)=>{const rng=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32);const g=isMedium?new m.Game(seed):new m.TetrisGame(rng);if(!isMedium)g.start();g.level=1;return wrap(g);};
 const local=(t,r=0)=>reference[t][r].map(c=>[...c]);
 const pose=g=>g.active?({...g.active}):null,cells=(g,q=pose(g))=>q?local(q.type,q.rotation).map(([x,y])=>[x+q.x,y+q.y]):[];
 const put=(g,x,y,t='J')=>{if(y>=0&&y<H&&x>=0&&x<10)g.board[y][x]=t;},clear=g=>g.board.forEach(r=>r.fill(null)),count=g=>g.board.flat().filter(Boolean).length;
 const fits=(g,q=pose(g))=>q&&cells(g,q).every(([x,y])=>x>=0&&x<10&&y<H&&(y<0||!g.board[y][x]));
 const place=(g,type='T',rotation=0,x=3,y=4)=>{g.raw.active={type,rotation,x:x+(type==='O'?1:0),y};Object.assign(g.raw,{dropTimer:0,gravityElapsed:0,lockTimer:0,lockElapsed:0,lockResets:0,lastAction:null,lastKickIndex:0});if(!fits(g))throw Error('Illegal pose '+JSON.stringify(pose(g)));};
 const fresh=(...args)=>{const g=make();clear(g);place(g,...args);return g;};
 const advance=(g,ms,step=10)=>{while(ms>1e-8){const dt=Math.min(step,ms);g.update(dt);ms-=dt;}};
 const hold=g=>g.holdPiece(),held=g=>g.held,queue=g=>g.queue,ghost=g=>isMedium?g.raw.ghost()?.y:g.raw.ghostY();
 const soft=(g,on)=>{},nextI=g=>{queue(g)[0]='I';},interval=g=>isMedium?Math.max(1000/60,1000*(.8-(g.level-1)*.007)**(g.level-1)):m.gravityForLevel(g.level);
 const snap=g=>({pose:pose(g),score:g.score,lines:g.lines,level:g.level,held:held(g),canHold:g.canHold,over:g.gameOver,count:count(g),lockTimer:g.lockTimer,lockResets:g.lockResets});
 return{high,H,V,types,wrap,make,local,pose,cells,put,clear,count,fits,place,fresh,advance,hold,held,queue,ghost,soft,nextI,interval,snap};
}
export function normalize(m,mode){
 const shapes=mode==='medium'?m.SHAPES:Object.fromEntries(Object.entries(m.PIECES).map(([t,d])=>[t,d.rotations]));
 m.pieceCells=p=>shapes[p.type][p.rotation].flatMap((row,y)=>row.flatMap((v,x)=>v?[[p.x+x,p.y+y]]:[]));
 m.wallKicks=(t,cw,r)=>{const to=(r+(cw?1:3))%4;return mode==='medium'?m.kicks(t,r,to).map(p=>[p.x,p.y]):m.kicksFor(t,r,to);};return m;
}
export function probes(m,mode,oracle,adapterFactory=adapter){
 const a=adapterFactory(m,mode,oracle.reference),{high,H,V,types,make,local,pose,cells,put,clear,count,fits,place,fresh,advance,hold,held,queue,ghost,soft,nextI,interval,snap}=a;
 const checks=[],check=(name,actual,expected)=>{checks.push({name,actual,expected,pass:JSON.stringify(actual)===JSON.stringify(expected)});};
 const key=cs=>cs.map(c=>c.join(',')).sort().join(';'),out={checks,srs:{states:0,kickLists:0,actualRotations:0}};
 for(const t of types)for(let r=0;r<4;r++){check('state '+t+r,key(m.pieceCells({type:t,rotation:r,x:t==='O'?1:0,y:0})),key(oracle.reference[t][r]));out.srs.states++;}

 for(const t of types.filter(t=>t!=='O'))for(const tr of Object.keys(oracle.normalKicks)){
  const [f,to]=tr.split('>').map(Number),actual=m.wallKicks(t,(to-f+4)%4===1,f).map(([x,y])=>[x,-y||0]);
  check('kick '+t+tr,actual,(t==='I'?oracle.iKicks:oracle.normalKicks)[tr]);out.srs.kickLists++;
 }
 let seed=1234;const rng=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32),selected=new Set();let mismatch=0;out.srs.divergences=[];
 for(const t of types)for(let r=0;r<4;r++)for(const turn of[-1,1])for(let n=0;n<12;n++){
  const cs=local(t,r),xs=cs.map(c=>c[0]),ys=cs.map(c=>c[1]),x=[-Math.min(...xs),3,9-Math.max(...xs)][n%3],y=[V-Math.min(...ys),V+7,H-1-Math.max(...ys),H-6][Math.floor(n/3)];
  const g=fresh(t,r,x,y),original=pose(g),occupied=new Set(cells(g).map(c=>c.join(',')));
  for(let yy=Math.max(0,y-3);yy<=Math.min(H-1,y+4);yy++)for(let xx=0;xx<10;xx++)if(!occupied.has(`${xx},${yy}`)&&rng()<.23)put(g,xx,yy);
  let expected=original,kick=null;const offsets=t==='O'?[[0,0]]:(t==='I'?oracle.iKicks:oracle.normalKicks)[`${r}>${(r+turn+4)%4}`].map(([x,y])=>[x,-y||0]);
  for(const[i,[dx,dy]]of offsets.entries()){const q={type:t,rotation:(r+turn+4)%4,x:x+dx,y:y+dy};if(fits(g,q)){expected=q;kick=i;break;}}
  g.rotate(turn);const observed=pose(g);if(t==='O'){observed.rotation=original.rotation;expected={...expected,rotation:original.rotation};}if(!fits(g)||JSON.stringify(observed)!==JSON.stringify(expected)){mismatch++;out.srs.divergences.push({t,r,turn,n,original,stack:g.board.flatMap((row,y)=>row.flatMap((c,x)=>c?[[x,y]]:[])),actual:pose(g),expected});}if(kick!==null)selected.add(kick);out.srs.actualRotations++;
 }
 check('first fitting rotations using native geometry',mismatch,0);out.srs.selectedKickIndices=[...selected].sort();out.srs.divergentRotations=mismatch;
 {const g=fresh('O',0,3,H-6),before=cells(g);g.rotate(1);out.oRotation={before,after:cells(g),pose:pose(g)};check('O rotation in place',key(cells(g)),key(before));}
 out.spawns=[];{const g=make();for(let i=0;i<7;i++){const cs=cells(g);out.spawns.push({pose:pose(g),cells:cs});check('spawn centered '+i,Math.min(...cs.map(c=>c[0])),Math.floor((10-(Math.max(...cs.map(c=>c[0]))-Math.min(...cs.map(c=>c[0]))+1))/2));clear(g);g.hardDrop();}}
 let bags=0;for(let s=1;s<=10;s++){const g=make(s);for(let b=0;b<10;b++){const found=[];for(let i=0;i<7;i++){found.push(g.active.type);clear(g);g.hardDrop();}if(new Set(found).size===7&&!g.gameOver)bags++;}}check('100 live bags',bags,100);
 {const g=make(),first=g.active.type,next=queue(g)[0];g.rotate(1);hold(g);check('first hold',[held(g),g.active.type,g.canHold],[first,next,false]);const before=snap(g);hold(g);check('hold restriction',snap(g),before);clear(g);g.hardDrop();const q=[...queue(g)];hold(g);check('retrieve',[g.active.type,g.active.rotation,g.canHold,queue(g)],[first,0,false,q]);}
 out.drops=[];for(const t of types){const g=fresh(t);put(g,4,H-4);let y=g.active.y;while(fits(g,{...pose(g),y:y+1}))y++;check('ghost '+t,ghost(g),y);const distance=y-g.active.y,expected=cells(g,{...pose(g),y});g.hardDrop();check('hard points '+t,g.score,2*distance);check('hard weld '+t,expected.every(([x,y])=>g.board[y][x]===t),true);out.drops.push({t,distance,points:g.score});}
 out.softEntry=[];for(const prior of[0,800]){const g=fresh('O',0,3,V);advance(g,prior);const y=g.active.y;soft(g,true);g.update(1);out.softEntry.push({prior,rows:g.active.y-y,points:g.score});check('soft entry prior '+prior,[g.active.y-y,g.score],[0,0]);}
 const grounded=()=>fresh('O',0,3,H-2),lockAfter=(g,initial=count(g),limit=3000)=>{let t=0;while(count(g)===initial&&!g.gameOver&&t<limit){g.update(1);t++;}return t;};
 out.clocks={};
 {const g=grounded();advance(g,499);check('499ms',count(g),0);g.update(1);check('500ms',count(g),4);}
 {const g=grounded();advance(g,490);g.move(1,0);check('successful reset delay',lockAfter(g),500);}
 {const g=fresh('I',1,-2,H-4);advance(g,490);check('failed wall',g.move(-1,0),false);check('failed wall retained delay',lockAfter(g),10);}
 {const g=grounded();for(let i=0;i<15;i++){advance(g,10);g.move(i%2?-1:1,0);}out.clocks.cap={after15:snap(g),remaining:lockAfter(g)};check('final fifteenth interval',out.clocks.cap.remaining,500);}
 out.clocks.contact=[];for(const dt of[1,10,100,1000/60,1000/144]){const g=fresh('O',0,3,H-3);let elapsed=0,contact;while(!count(g)&&elapsed<1900){g.update(dt);elapsed+=dt;if(contact===undefined&&g.active.y===H-2)contact=elapsed;}out.clocks.contact.push({dt,contact,lockAt:Math.round(elapsed*1e6)/1e6,expectedAtLeast:1500});}check('no early landing-frame lock',out.clocks.contact.every(c=>c.lockAt-c.contact>=499.999),true);
 // The advanced-spin probes below remain canonical SRS controls.
 // An additional native successful down-kick isolates allowance renewal from the bad tables.
 {const g=fresh('T',0,4,H-7);for(let y=H-5;y<H-2;y++)for(let x=0;x<10;x++)if(![[4,H-5],[4,H-4],[5,H-4],[4,H-3]].some(p=>p[0]===x&&p[1]===y))put(g,x,y);put(g,4,H-7);put(g,4,H-2);for(let i=0;i<12;i++){advance(g,10);g.move(i%2?-1:1,0);}const before=snap(g);g.rotate(1);out.clocks.lowerKick={before,after:snap(g),kick:g.lastKickIndex};check('canonical lower kick pose',pose(g),{type:'T',rotation:1,x:3,y:H-5});check('lower kick renews reset allowance',g.lockResets,0);const moves=[];for(let i=0;i<14;i++){const ok=g.rotate(i%2?1:-1);g.update(1);moves.push({ok,state:snap(g)});}advance(g,489,1);const before15=snap(g);const ok=g.rotate(-1);const after15=snap(g);advance(g,20,1);out.clocks.lowerKick.continuation={moves,before15,ok,after15,after20:snap(g)};check('fifteenth action after lower kick renews delay',count(g),28);}
 {const g=fresh('T',0,3,H-2);const before=snap(g);g.rotate(1);out.srs.floorT={before,after:snap(g)};check('canonical T floor kick',pose(g),{type:'T',rotation:1,x:2,y:H-3});}
 {const g=fresh('I',0,3,H-2);const before=snap(g);g.rotate(1);out.srs.floorI={before,after:snap(g)};check('canonical I floor kick',pose(g),{type:'I',rotation:1,x:4,y:H-4});}
 {const g=fresh('O',0,high?-1:0,H-8);put(g,1,H-6);g.update(1);for(let i=0;i<15;i++)g.move(i%2?-1:1,0);advance(g,490);g.move(1,0);let elapsed=0;while(g.active.y<H-2&&elapsed<7000&&!g.gameOver){g.update(1);elapsed++;}out.clocks.lowerDescent={after:snap(g),elapsed};check('new lowest descent restores budget',g.lockResets,0);const initial=count(g);advance(g,400);g.move(-1);advance(g,100);out.clocks.lowerDescent.afterMove=snap(g);check('lower floor movement gets renewed delay',count(g),initial);}
 {const g=fresh();advance(g,800);hold(g);const y=g.active.y;advance(g,999);check('hold fresh clock 999',g.active.y,y);g.update(1);check('hold fresh clock 1000',g.active.y,y+1);}
 const clearWith=(g,n,perfect=false)=>{clear(g);const type=n===1||n===4?'I':n===2?'O':'T',r=n===1||n===2?0:1,x=3,y=n===1||n===2?H-2:H-n,q={type,rotation:r,x,y},holes=new Set(cells(g,q).map(c=>c.join(',')));for(let yy=H-n;yy<H;yy++)for(let xx=0;xx<10;xx++)if(!holes.has(`${xx},${yy}`))put(g,xx,yy);if(!perfect)put(g,0,H-11);place(g,type,r,x,y);g.hardDrop();};
 out.scoring={normal:[],perfect:[],perfectCells:[],spins:[]};for(let n=1;n<=4;n++){const g=make();clearWith(g,n);check('normal '+n,[g.score,g.lines],[[0,100,300,500,800][n],n]);out.scoring.normal.push(g.score);const pc=make();clearWith(pc,n,true);check('PC '+n,pc.score,[0,900,1500,2300,2800][n]);out.scoring.perfect.push(pc.score);out.scoring.perfectCells.push(count(pc));check('PC board empty '+n,count(pc),0);}
 const pocket=(g,full,line)=>{clear(g);put(g,5,H-3);put(g,3,H-1);put(g,full?3:5,full?H-3:H-1);if(line)for(const x of[0,1,2,6,7,8,9])put(g,x,H-2);place(g,'T',3,3,H-3);g.rotate(1);};
 for(const full of[false,true])for(const line of[false,true])for(const timed of[false,true]){const g=make();pocket(g,full,line);if(timed)advance(g,500);else g.hardDrop();const expected=full?(line?800:400):(line?200:100);check(`spin full=${full} line=${line} timed=${timed}`,g.score,expected);out.scoring.spins.push({full,line,timed,actual:g.score,expected});}
 {const g=fresh('T',0,0,H-17);for(const[x,y]of[[0,H-3],[0,H-1],[2,H-1]])put(g,x,y);g.rotate(1);g.hardDrop();out.scoring.travel=g.score;check('HD-SPIN-1',g.score,28);}

 {const g=fresh('T',0,0,H-17);for(const[x,y]of[[0,H-3],[0,H-1],[2,H-1]])put(g,x,y);g.rotate(1);for(let i=0;i<14;i++){g.softDrop();}g.hardDrop();out.scoring.manualSoft=g.score;check('manual soft cancels rotation',g.score,14);}
 {const g=fresh('T',0,3,H-3);for(let x=0;x<10;x++){if(x!==4)put(g,x,H-1);if(x<3||x>5)put(g,x,H-2);}put(g,3,H-3);g.rotate(1);g.rotate(1);g.hardDrop();check('full spin double',[g.score,g.lines],[1200,2]);}
 {const g=fresh('T',0,4,H-5),holes=new Set(local('T',1).map(([x,y])=>`${x+3},${y+H-3}`));for(let y=H-3;y<H;y++)for(let x=0;x<10;x++)if(!holes.has(`${x},${y}`))put(g,x,y);put(g,4,H-5);g.rotate(1);g.hardDrop();check('fifth kick full spin triple',[g.score,g.lines],[1600,3]);}
 {const g=make();g.lines=10;g.level=2;clearWith(g,1);const before=g.score;clearWith(g,1);check('level two combo delta',g.score-before,300);}
 {const g=make();clearWith(g,1);pocket(g,true,false);g.hardDrop();const before=g.score;clearWith(g,1);check('no clear spin breaks combo',g.score-before,100);}
 {const g=fresh('T',0,3,H-3);for(const[x,y]of[[3,H-3],[5,H-3],[3,H-1]])put(g,x,y);g.hardDrop();check('no rotation no spin',g.score,0);}
 {const g=fresh('T',0,3,H-2);for(let y=Math.max(0,V-1);y<=V+1;y++)for(let x=2;x<9;x++)put(g,x,y);hold(g);check('blocked hold spawn',g.gameOver,true);}
 {const g=fresh('T',0,3,V+4);for(const y of[H-4,H-2])for(let x=0;x<10;x++)put(g,x,y);put(g,0,H-5);g.hardDrop();check('nonadjacent row compaction',[g.lines,g.board[H-3][0]],[2,'J']);}
 {const g=fresh('T',1,3,H-3);for(const[x,y]of[[4,H-5],[6,H-5],[6,H-3],[3,H-2],[6,H-2],[3,H-4]])put(g,x,y);g.rotate(1);g.hardDrop();check('fifth kick promotion',g.score,400);}
 {const g=make();clearWith(g,4);clearWith(g,4);check('B2B combo',g.score,2050);}
 {const g=make();clearWith(g,4);clear(g);place(g,'T',0,0,H-2);g.hardDrop();clearWith(g,4,true);out.scoring.b2bPC=g.score;check('B2B PC',g.score,5200);}
 {const g=make();clearWith(g,4);clearWith(g,1);clearWith(g,4);check('B2B break',g.score,1850);}
 {const g=make();pocket(g,false,true);g.hardDrop();const first=g.score;pocket(g,false,true);g.hardDrop();out.scoring.miniB2B=g.score-first;check('mini B2B',g.score-first,350);}
 {const g=make();pocket(g,true,false);g.move(-1,0);soft(g,true);g.update(1);g.hardDrop();check('failed actions retain spin',g.score,400);}
 for(let r=0;r<4;r++)for(const full of[false,true]){const g=fresh('T',(r+3)%4,3,H-5),fronts=[[0,1],[1,2],[2,3],[0,3]][r],corners=[[3,H-5],[5,H-5],[5,H-3],[3,H-3]],missing=full?[0,1,2,3].find(i=>!fronts.includes(i)):fronts[0];for(let i=0;i<4;i++)if(i!==missing)put(g,...corners[i]);g.rotate(1);advance(g,500);check(`facing ${r} full=${full}`,g.score,full?400:100);}
 for(const start of[8,9,18,19]){const g=make();g.lines=start;g.level=1+Math.floor(start/10);clearWith(g,1);check('old level '+start,[g.score,g.level],[100*(1+Math.floor(start/10)),1+Math.floor((start+1)/10)]);}
 out.gravity=[];for(let level=1;level<=20;level++){
  const formula=1000*(.8-(level-1)*.007)**(level-1),g=fresh('O',0,3,0);g.lines=(level-1)*10;g.level=level;const period=interval(g),trace=[];
  for(const ms of[formula*.999,formula*.002]){advance(g,ms,Math.min(100,formula*.5));trace.push({ms,rows:g.active.y});}
  check('formula period '+level,Math.abs(period-formula)<Math.max(.000001,formula*.001),true);
  check('actual first fall '+level,trace.map(t=>t.rows),[0,1]);
  const multi=fresh('O',0,3,0);multi.lines=(level-1)*10;multi.level=level;advance(multi,Math.min(1000,formula*5.01),Math.min(100,formula*.5));const expectedRows=Math.min(5,Math.floor((Math.min(1000,formula*5.01)+1e-8)/formula));
  check('multi-row gravity '+level,multi.active.y,expectedRows);
  out.gravity.push({level,formula,actualPeriod:period,trace,multiRows:multi.active.y,expectedMultiRows:expectedRows});
 }
 {const g=fresh('T',1,6,V-1);put(g,7,V+2);put(g,8,V+2);nextI(g);const before=snap(g);g.hardDrop();out.hiddenPartial={before,after:snap(g)};check('partial hidden lock retains cells',count(g),6);check('partial hidden lock continues',g.gameOver,false);}
 {const g=fresh('T',0,0,V-2);put(g,2,V);put(g,3,V+1);put(g,4,V+1);g.rotate(1);g.rotate(-1);g.move(-1,0);g.move(-1,0);nextI(g);const before=snap(g);g.hardDrop();out.hiddenWhole={before,after:snap(g)};check('whole hidden lock-out',g.gameOver,true);}
 {const g=fresh('T',0,3,H-2);for(let y=Math.max(0,V-1);y<=V+1;y++)for(let x=2;x<9;x++)put(g,x,y);g.hardDrop();check('blocked spawn',g.gameOver,true);const before=snap(g);g.move(1,0);g.rotate(1);hold(g);g.hardDrop();g.update(1000);check('terminal guards',snap(g),before);g.reset();check('restart',[g.score,g.lines,g.level,held(g),g.canHold,g.gameOver,count(g)],[0,0,1,null,true,false,0]);}
 // Restart must discard any partial old bag, regardless of the natural top-out point.
 out.restartBags=[];for(const seed of[1,2,42]){const g=make(seed);let drops=0;while(!g.gameOver&&drops<100){g.hardDrop();drops++;}check('natural top-out '+seed,g.gameOver,true);g.restart();const found=[];for(let i=0;i<7;i++){found.push(g.active.type);clear(g);g.hardDrop();}out.restartBags.push({seed,drops,found});check('fresh restart bag '+seed,new Set(found).size,7);}
 {const g=grounded();for(let i=0;i<15;i++)g.move(i%2?-1:1,0);advance(g,490);g.move(-1,0);check('sixteenth reset refused',[Math.round(g.lockTimer),g.lockResets],[490,15]);check('sixteenth remaining',lockAfter(g),10);}
 {const g=fresh('O',0,high?-1:0,H-8);put(g,0,H-6);put(g,1,H-6);for(let i=0;i<15;i++)g.move(i%2?-1:1,0);advance(g,400);g.move(1,0);advance(g,50);g.move(-1,0);out.clocks.sameHeight={after:snap(g),remaining:lockAfter(g)};check('same-height return retains exhausted clock',out.clocks.sameHeight.remaining,100);}
 {const g=make();g.holdPiece();clear(g);g.hardDrop();clear(g);for(let x=0;x<10;x++)put(g,x,0);g.holdPiece();check('blocked retrieved hold spawn',g.gameOver,true);}
 if(high){const g=fresh('I',0,3,H-2);const before=snap(g);g.rotate(-1);out.srs.floorICCw={before,after:snap(g)};check('canonical I floor CCW kick',pose(g),{type:'I',rotation:3,x:2,y:H-4});}


 // Independently force every candidate in all 48 ordered non-O kick lists.
 out.srs.forced=[];out.srs.unconstructedCandidates=[];
 for(const t of types.filter(t=>t!=='O'))for(let r=0;r<4;r++)for(const turn of[-1,1])for(let target=0;target<5;target++){
  const to=(r+turn+4)%4,offsets=(t==='I'?oracle.iKicks:oracle.normalKicks)[`${r}>${to}`];let fixture=null;
  search:for(const[x,y]of[V+5,0,-1,-2,H-4,H-3,H-2].flatMap(y=>Array.from({length:13},(_,i)=>[i-3,y]))){
   const g=make(),origin={type:t,rotation:r,x,y};clear(g);if(!fits(g,origin))continue;
   const poses=offsets.map(([dx,dy])=>({type:t,rotation:to,x:x+dx,y:y-dy})),q=poses[target];if(!fits(g,q))continue;
   const safe=new Set([...cells(g,origin),...cells(g,q)].map(c=>c.join(','))),stack=[];
   for(let j=0;j<target;j++)if(fits(g,poses[j])){const block=cells(g,poses[j]).find(([xx,yy])=>yy>=0&&!safe.has(`${xx},${yy}`));if(!block)continue search;put(g,...block);stack.push(block);}
   if(!fits(g,q))continue;place(g,t,r,x,y);g.rotate(turn);fixture={type:t,from:r,to,index:target,origin,stack,actual:pose(g),expected:q};break search;
  }
  if(fixture){check(`forced candidate ${t} ${r}>${to} #${target}`,fixture.actual,fixture.expected);out.srs.forced.push(fixture);}else out.srs.unconstructedCandidates.push({type:t,from:r,to,index:target,limitation:'No isolated legal static-stack fixture found; table still checked, not counted as an actual forced rotation'});
 }
 {const g=fresh('T',0,3,7),cs=new Set(cells(g).map(c=>c.join(',')));for(let y=4;y<12;y++)for(let x=0;x<10;x++)if(!cs.has(`${x},${y}`))put(g,x,y);const before=pose(g);check('trapped rotation fails',g.rotate(1),false);check('trapped rotation unchanged',pose(g),before);}
 {const g=grounded();soft(g,true);advance(g,499,1);check('blocked soft no points',[g.score,count(g)],[0,0]);g.update(1);check('blocked soft locks after delay',count(g),4);}
 {const g=make();clearWith(g,4);clear(g);place(g,'T',0,0,H-2);g.hardDrop();clearWith(g,4);check('no clear keeps B2B',g.score,2000);}
 {const g=fresh('L',1,2,H-7);for(const[x,y]of[[5,H-6],[6,H-5],[4,H-4]])put(g,x,y);g.update(1);for(let i=0;i<15;i++)g.move(i%2?-1:1);advance(g,490);const before=snap(g);g.rotate(-1);const kicked=snap(g);g.update(1);const airborne=snap(g);let elapsed=1;while(!g.isGrounded()&&elapsed<2000){g.update(1);elapsed++;}const contact=snap(g);out.clocks.upwardReturn={before,kicked,airborne,contact,elapsed,remaining:lockAfter(g)};check('upward kick legal airborne pose',kicked.pose,{type:'L',rotation:0,x:3,y:H-9});check('above-low fall retains exhausted budget',contact.lockResets,15);check('above-low recontact retained time',out.clocks.upwardReturn.remaining,10);}
 {const g=make();clearWith(g,4);clearWith(g,4,true);check('consecutive B2B perfect clear',g.score,5250);}
 {const g=make();clearWith(g,4);pocket(g,true,false);g.hardDrop();clearWith(g,4);check('zero-line full spin keeps B2B',g.score,2400);}

 out.exactSpawns=[];for(const t of types){const g=make();queue(g)[0]=t;g.holdPiece();const actual=pose(g),expected={type:t,rotation:0,x:3,y:-1};out.exactSpawns.push({actual,expected});check('canonical full spawn '+t,actual,expected);}
 {const g=fresh('O',0,3,H-3);advance(g,990,10);g.update(16);const at1006=snap(g);advance(g,483,1);const at1489=snap(g);g.update(1);out.clocks.preciseContact={at1006,at1489,at1490:snap(g)};check('contact witness still active at 1490ms',count(g),0);}
 out.travelClears=[];for(const manual of[false,true]){const g=fresh('T',0,0,3);put(g,0,17);for(let x=0;x<10;x++)if(x!==1)put(g,x,19);g.rotate(1);const before=snap(g);if(manual)for(let i=0;i<14;i++)g.softDrop();g.hardDrop();const expected=manual?114:128;out.travelClears.push({manual,before,after:snap(g),expected});check(manual?'soft travel cancels spin on single':'HD-SPIN-1 on single',g.score,expected);}
 out.extra={};
 {const g=fresh('O',0,3,0);for(let i=0;i<20;i++){g.update(100);g.move(i%2?-1:1);}out.extra.lateralGravity=snap(g);check('horizontal input preserves gravity',g.active.y,2);}
 {const g=fresh('O',0,3,0);g.update(800);g.softDrop();g.update(1);out.extra.softEntry=snap(g);check('soft entry no old-time burst',[g.active.y,g.score],[1,1]);}
 {const g=fresh('L',0,3,17);for(const[x,y]of[[3,17],[3,19],[5,19]])put(g,x,y);const before=snap(g);g.rotate(-1);const expectedDrop=2*(ghost(g)-g.active.y);g.hardDrop();out.extra.nonTSpin={before,after:snap(g)};check('non T zero-line drop points',g.score,expectedDrop);}

 // Isolate lock routes and fifth-test promotion from hard-drop history.
 out.lockRoutes=[];
 for(const full of [false,true])for(const line of [false,true])for(const route of ['direct','timed','hard','failed-soft-timed']){
  const g=make();pocket(g,full,line);const rotated=snap(g);
  if(route==='direct')g.raw.lockPiece();else if(route==='hard')g.hardDrop();else{if(route==='failed-soft-timed')g.softDrop();advance(g,500,1);}
  const expected=full?(line?800:400):(line?200:100);
  out.lockRoutes.push({full,line,route,rotated,after:snap(g),expected});
  check(`lock route ${full} ${line} ${route}`,g.score,expected);
 }
 {const g=fresh('T',1,3,H-3);for(const[x,y]of[[4,H-5],[6,H-5],[6,H-3],[3,H-2],[6,H-2],[3,H-4]])put(g,x,y);const before=snap(g);g.rotate(1);const rotated=snap(g);advance(g,500,1);out.fifthTimed={before,rotated,after:snap(g),expected:400};check('fifth kick timed promotion',g.score,400);}
 out.timedBigSpins=[];
 for(const n of [2,3]){
  const g=n===2?fresh('T',0,3,H-3):fresh('T',0,4,H-5);
  if(n===2){for(let x=0;x<10;x++){if(x!==4)put(g,x,H-1);if(x<3||x>5)put(g,x,H-2);}put(g,3,H-3);g.rotate(1);g.rotate(1);}
  else{const holes=new Set(local('T',1).map(([x,y])=>`${x+3},${y+H-3}`));for(let y=H-3;y<H;y++)for(let x=0;x<10;x++)if(!holes.has(`${x},${y}`))put(g,x,y);put(g,4,H-5);g.rotate(1);}
  const rotated=snap(g);advance(g,500,1);out.timedBigSpins.push({n,rotated,after:snap(g)});check('timed full spin '+n,[g.score,g.lines],[n===2?1200:1600,n]);
 }
 // Reach a partial lock from the delivered I spawn with only legal input.
 {const g=make();queue(g)[0]='I';g.holdPiece();clear(g);for(const[x,y]of[[2,1],[0,1],[3,1]])put(g,x,y);for(let n=0;n<3;n++)g.move(-1);g.rotate(1);queue(g)[0]='O';const before=snap(g);g.hardDrop();out.reachablePartial={before,after:snap(g),expected:{over:false,count:7}};check('reachable I partial pose',before.pose,{type:'I',rotation:1,x:1,y:-3});check('reachable partial lock continues',g.gameOver,false);check('reachable partial preserves four minos',count(g),7);}
 {const g=fresh('O',0,3,0);for(let i=0;i<15;i++)g.move(i%2?-1:1);const airborne=snap(g);while(!g.isGrounded())g.softDrop();advance(g,490,1);const grounded=snap(g);g.move(-1);out.airborneAllowance={airborne,grounded,afterMove:snap(g),remaining:lockAfter(g)};check('airborne actions preserve landing reset allowance',out.airborneAllowance.remaining,500);}
 out.failures=checks.filter(c=>!c.pass).map(c=>c.name);return out;
}

export function runAudit(m,mode){
 const out=probes(normalize(m,mode),mode,{reference,normalKicks,iKicks});
 const a=adapter(m,mode,reference),g=mode==='medium'?new m.Game(42):new m.TetrisGame(()=>.37);if(mode!=='medium')g.start();
 out.fixturePolicy='Common rule fixtures set level 1 explicitly; natural records below retain delivered start. Canonical O x is delivered x minus 1. No spin history or kick success injected.';
 out.natural={start:a.snap(a.wrap(g))};
 let ms=0,y=g.active.y;while(g.active.y===y&&ms<2000){g.tick(1);ms++;}out.natural.firstRowMs=ms;
 a.clear(a.wrap(g));for(let x=0;x<10;x++)if(x!==4)g.board[19][x]='J';g.board[0][0]='J';g.active={type:'I',rotation:1,x:2,y:16};g.hardDrop();out.natural.firstClear=a.snap(a.wrap(g));
 const pre=a.fresh('O',0,3,0);for(let i=0;i<15;i++)pre.move(i%2?-1:1);out.airborneBudget={beforeLanding:a.snap(pre)};a.advance(pre,18000,10);out.airborneBudget.after=a.snap(pre);
 const h=a.fresh('O',0,3,0);h.move(1);const before=a.snap(h);h.holdPiece();const once=a.snap(h);h.holdPiece();out.naturalHold={before,once,twice:a.snap(h)};
 out.allChecks=out.checks.length;return out;
}
if(typeof process!=='undefined'&&process.argv[1]&&resolve(process.argv[1])===resolve(new URL(import.meta.url).pathname)){
 const m={};for(const f of ['game','pieces'])Object.assign(m,await import(pathToFileURL(resolve(process.argv[2],'dist/'+f+'.js'))));
 console.log(JSON.stringify(runAudit(m,process.argv[3])));
}
