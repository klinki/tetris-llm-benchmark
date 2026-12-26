// Independent native adapters. Rules are never replaced; O's local empty row is normalized.
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {readFile} from 'node:fs/promises';
import {reference,normalKicks,iKicks} from './deepseek-v41-1214-low-high-audit.mjs';
export {reference,normalKicks,iKicks};
export function adapter(m,mode){
 const mini=mode==='minimal',high=true,H=24,V=4,types=['I','J','L','O','S','T','Z'];
 const local=(t,r=0)=>(mini?m.cellsOf(t,r,0,0):m.getCells(t,r)).map(([x,y])=>[x,y-(t==='O'?1:0)]);
 const wrap=(raw)=>{
  let softFlag=false;
  const legal=()=>{const p=raw.active;if(p&&!(mini?raw.over:raw.gameOver)&&(mini?raw.collides(p.type,p.rot,p.x,p.y):raw.collides(p.type,p.x,p.y,p.rotation)))throw Error('Fixture active cells overlap stack');};
  const map={gameOver:mini?'over':'gameOver',held:mini?'hold':'holdPiece',lockTimer:mini?'lockTimer':'lockTimerMs',lockResets:'lockResets',gravityTimer:mini?'dropAcc':'fallAccumulatorMs',lastMoveWasRotation:mini?'tspin':'lastMoveWasRotation',backToBack:mini?'b2b':'backToBack'};
  return new Proxy(raw,{get(g,k){
   if(k==='raw')return g;
   if(k==='active'){const q=g.active;return q?new Proxy(q,{get(p,k){if(k==='rotation')return p[mini?'rot':'rotation'];if(k==='y')return p.y+(p.type==='O'?1:0);return p[k];},set(p,k,v){if(k==='rotation')p[mini?'rot':'rotation']=v;else p[k]=k==='y'?v-(p.type==='O'?1:0):v;return true;},ownKeys(p){return ['type','rotation','x','y'];},getOwnPropertyDescriptor(){return{enumerable:true,configurable:true};}}):null;}
   if(k==='setSoftDrop')return on=>{softFlag=on;if(mini)g.softDrop=on;};
   if(k==='softDropping')return mini?g.softDrop:softFlag;
   if(k==='update')return dt=>{legal();return mini?g.update(dt):g.update(dt,{softDrop:softFlag});};
   if(k==='softDrop')return()=>{legal();return mini?g.stepDown():g.update(m.getGravityIntervalMs(g.level)/20,{softDrop:true});};
   if(k==='holdPiece')return()=>g[mini?'holdPiece':'hold']();
   if(k==='ghostY')return()=>g[mini?'ghostY':'getGhostY']()+(g.active?.type==='O'?1:0);
   if(k==='restart'||k==='reset')return()=>{softFlag=false;g[mini?'restart':'reset']();};
   if(['rotate','move','hardDrop'].includes(k))return(...args)=>{legal();return g[k](...args);};
   k=map[k]||k;return typeof g[k]==='function'?g[k].bind(g):g[k];
  },set(g,k,v){if(k==='active'){g.active=v?{type:v.type,[mini?'rot':'rotation']:v.rotation,x:v.x,y:v.y-(v.type==='O'?1:0)}:v;return true;}g[map[k]||k]=v;return true;}});
 };
 const make=(seed=42)=>wrap(new m.Game(()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32)));
 const pose=g=>g.active?({...g.active}):null,cells=(g,q=pose(g))=>q?local(q.type,q.rotation).map(([x,y])=>[x+q.x,y+q.y]):[];
 const put=(g,x,y,t='J')=>{if(y>=0)g.board[y][x]=t;},clear=g=>g.board.forEach(r=>r.fill(null)),count=g=>g.board.flat().filter(Boolean).length;
 const fits=(g,q=pose(g))=>q&&cells(g,q).every(([x,y])=>x>=0&&x<10&&y<H&&(y<0||!g.board[y][x]));
 const place=(g,type='T',rotation=0,x=3,y=4)=>{g.active={type,rotation,x,y};g.gravityTimer=0;g.lockTimer=0;g.lockResets=0;g.lastMoveWasRotation=false;g.setSoftDrop(false);if(!fits(g))throw Error('Illegal native pose '+JSON.stringify(pose(g)));};
 const fresh=(...args)=>{const g=make();clear(g);place(g,...args);return g;};
 const advance=(g,ms,step=10)=>{while(ms>1e-8){const dt=Math.min(step,ms);g.update(dt);ms-=dt;}};
 const hold=g=>g.holdPiece(),held=g=>g.held,queue=g=>g.queue,ghost=g=>g.ghostY();
 const soft=(g,on)=>g.setSoftDrop(on),nextI=g=>{queue(g)[0]='I';},interval=g=>mini?m.gravityForLevel(g.level)*1000:m.getGravityIntervalMs(g.level);
 const snap=g=>({pose:pose(g),score:g.score,lines:g.lines,level:g.level,held:held(g),canHold:g.canHold,over:g.gameOver,count:count(g),lockTimer:g.lockTimer,lockResets:g.lockResets});
 return{high,H,V,types,wrap,make,local,pose,cells,put,clear,count,fits,place,fresh,advance,hold,held,queue,ghost,soft,nextI,interval,snap};
}

export function probes(m,mode,oracle,adapterFactory=adapter){
 const a=adapterFactory(m,mode),{high,H,V,types,make,local,pose,cells,put,clear,count,fits,place,fresh,advance,hold,held,queue,ghost,soft,nextI,interval,snap}=a;
 const checks=[],check=(name,actual,expected)=>{checks.push({name,actual,expected,pass:JSON.stringify(actual)===JSON.stringify(expected)});};
 const key=cs=>cs.map(c=>c.join(',')).sort().join(';'),out={checks,srs:{states:0,kickLists:0,actualRotations:0},fixtureErrors:[]};
 for(const t of types)for(let r=0;r<4;r++){check('state '+t+r,key(local(t,r).map(([x,y])=>[x+(!high&&t==='O'?1:0),y])),key(oracle.reference[t][r]));out.srs.states++;}

 for(const t of types.filter(t=>t!=='O'))for(const tr of Object.keys(oracle.normalKicks)){
  const [f,to]=tr.split('>').map(Number),actual=(m.kicksFor(t,f,to)).map(([x,y])=>[x,y||0]);
  check('kick '+t+tr,actual,(t==='I'?oracle.iKicks:oracle.normalKicks)[tr]);out.srs.kickLists++;
 }
 let seed=1234;const rng=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32),selected=new Set();let mismatch=0;out.srs.divergences=[];
 for(const t of types)for(let r=0;r<4;r++)for(const turn of[-1,1])for(let n=0;n<12;n++){
  const cs=local(t,r),xs=cs.map(c=>c[0]),ys=cs.map(c=>c[1]),x=[-Math.min(...xs),3,9-Math.max(...xs)][n%3],y=[V-Math.min(...ys),V+7,H-1-Math.max(...ys),H-6][Math.floor(n/3)];
  const g=fresh(t,r,x,y),original=pose(g),occupied=new Set(cells(g).map(c=>c.join(',')));
  for(let yy=Math.max(0,y-3);yy<=Math.min(H-1,y+4);yy++)for(let xx=0;xx<10;xx++)if(!occupied.has(`${xx},${yy}`)&&rng()<.23)put(g,xx,yy);
  let expected=original,kick=null;const offsets=t==='O'?[[0,0]]:(t==='I'?oracle.iKicks:oracle.normalKicks)[`${r}>${(r+turn+4)%4}`].map(([x,y])=>[x,-y||0]);
  for(const[i,[dx,dy]]of offsets.entries()){const q={type:t,rotation:(r+turn+4)%4,x:x+dx,y:y+dy};if(fits(g,q)){expected=q;kick=i;break;}}
  g.rotate(turn);if(t==='O'&&mode==='minimal')expected.rotation=r;if(!fits(g)||JSON.stringify(pose(g))!==JSON.stringify(expected)){mismatch++;out.srs.divergences.push({t,r,turn,n,original,stack:g.board.flatMap((row,y)=>row.flatMap((c,x)=>c?[[x,y]]:[])),actual:pose(g),expected});}if(kick!==null)selected.add(kick);out.srs.actualRotations++;
 }
 check('first fitting rotations using native geometry',mismatch,0);out.srs.selectedKickIndices=[...selected].sort();out.srs.divergentRotations=mismatch;
 try{ {const g=fresh('O',0,3,H-6),before=cells(g);g.rotate(1);out.oRotation={before,after:cells(g),pose:pose(g)};check('O rotation in place',key(cells(g)),key(before));}}catch(error){out.fixtureErrors.push({group:21,error:error.message});}
 out.spawns=[];{const g=make();for(let i=0;i<7;i++){const cs=cells(g);out.spawns.push({pose:pose(g),cells:cs});check('spawn centered '+i,Math.min(...cs.map(c=>c[0])),Math.floor((10-(Math.max(...cs.map(c=>c[0]))-Math.min(...cs.map(c=>c[0]))+1))/2));clear(g);g.hardDrop();}}
 let bags=0;for(let s=1;s<=10;s++){const g=make(s);for(let b=0;b<10;b++){const found=[];for(let i=0;i<7;i++){found.push(g.active.type);clear(g);g.hardDrop();}if(new Set(found).size===7&&!g.gameOver)bags++;}}check('100 live bags',bags,100);
 try{ {const g=make(),first=g.active.type,next=queue(g)[0];g.rotate(1);hold(g);check('first hold',[held(g),g.active.type,g.canHold],[first,next,false]);const before=snap(g);hold(g);check('hold restriction',snap(g),before);clear(g);g.hardDrop();const q=[...queue(g)];hold(g);check('retrieve',[g.active.type,g.active.rotation,g.canHold,queue(g)],[first,0,false,q]);}}catch(error){out.fixtureErrors.push({group:24,error:error.message});}
 out.drops=[];for(const t of types){const g=fresh(t);put(g,4,H-4);let y=g.active.y;while(fits(g,{...pose(g),y:y+1}))y++;check('ghost '+t,ghost(g),y);const distance=y-g.active.y,expected=cells(g,{...pose(g),y});g.hardDrop();check('hard points '+t,g.score,2*distance);check('hard weld '+t,expected.every(([x,y])=>g.board[y][x]===t),true);out.drops.push({t,distance,points:g.score});}
 out.softEntry=[];for(const prior of[0,800]){const g=fresh('O',0,3,V);advance(g,prior);const y=g.active.y;soft(g,true);g.update(1);out.softEntry.push({prior,rows:g.active.y-y,points:g.score});check('soft entry prior '+prior,[g.active.y-y,g.score],[0,0]);}
 const grounded=()=>fresh('O',0,3,H-2),lockAfter=(g,initial=count(g),limit=3000)=>{let t=0;while(count(g)===initial&&!g.gameOver&&t<limit){g.update(1);t++;}return t;};
 out.clocks={};
 try{ {const g=grounded();advance(g,499);check('499ms',count(g),0);g.update(1);check('500ms',count(g),4);}}catch(error){out.fixtureErrors.push({group:29,error:error.message});}
 try{ {const g=grounded();advance(g,490);g.move(1,0);check('successful reset delay',lockAfter(g),500);}}catch(error){out.fixtureErrors.push({group:30,error:error.message});}
 try{ {const g=fresh('I',1,-2,H-4);advance(g,490);check('failed wall',g.move(-1,0),false);check('failed wall retained delay',lockAfter(g),10);}}catch(error){out.fixtureErrors.push({group:31,error:error.message});}
 try{ {const g=grounded();for(let i=0;i<15;i++){advance(g,10);g.move(i%2?-1:1,0);}out.clocks.cap={after15:snap(g),remaining:lockAfter(g)};check('final fifteenth interval',out.clocks.cap.remaining,500);}}catch(error){out.fixtureErrors.push({group:32,error:error.message});}
 out.clocks.contact=[];for(const dt of[1,10,100,1000/60,1000/144]){const g=fresh('O',0,3,H-3);let elapsed=0,contact;while(!count(g)&&elapsed<1900){g.update(dt);elapsed+=dt;if(contact===undefined&&g.active.y===H-2)contact=elapsed;}out.clocks.contact.push({dt,contact,lockAt:Math.round(elapsed*1e6)/1e6,expectedAtLeast:1500});}check('no early landing-frame lock',out.clocks.contact.every(c=>c.lockAt-c.contact>=499.999),true);
 // The advanced-spin probes below remain canonical SRS controls.
 // A legal successful down-kick isolates allowance renewal.
 try{ {const g=fresh('T',0,4,H-7);for(let y=H-5;y<H-2;y++)for(let x=0;x<10;x++)if(![[4,H-5],[4,H-4],[5,H-4],[4,H-3]].some(p=>p[0]===x&&p[1]===y))put(g,x,y);put(g,4,H-7);put(g,4,H-2);for(let i=0;i<12;i++){advance(g,10);g.move(i%2?-1:1,0);}const before=snap(g);g.rotate(1);out.clocks.lowerKick={before,after:snap(g),kick:g.lastKickIndex};check('canonical lower kick pose',pose(g),{type:'T',rotation:1,x:3,y:H-5});check('lower kick renews reset allowance',g.lockResets,0);}}catch(error){out.fixtureErrors.push({group:36,error:error.message});}
 try{ {const g=fresh('T',0,3,H-2);const before=snap(g);g.rotate(1);out.srs.floorT={before,after:snap(g)};check('canonical T floor kick',pose(g),{type:'T',rotation:1,x:2,y:H-3});}}catch(error){out.fixtureErrors.push({group:37,error:error.message});}
 try{ {const g=fresh('I',0,3,H-2);const before=snap(g);g.rotate(1);out.srs.floorI={before,after:snap(g)};check('canonical I floor kick',pose(g),{type:'I',rotation:1,x:4,y:H-4});}}catch(error){out.fixtureErrors.push({group:38,error:error.message});}
 try{ {const g=fresh('O',0,high?-1:0,H-8);put(g,1,H-6);g.update(1);for(let i=0;i<15;i++)g.move(i%2?-1:1,0);advance(g,490);g.move(1,0);let elapsed=0;while(g.active.y<H-2&&elapsed<7000&&!g.gameOver){g.update(1);elapsed++;}out.clocks.lowerDescent={after:snap(g),elapsed};check('new lowest descent restores budget',g.lockResets,0);}}catch(error){out.fixtureErrors.push({group:39,error:error.message});}
 try{ {const g=fresh();advance(g,800);hold(g);const y=g.active.y;advance(g,999);check('hold fresh clock 999',g.active.y,y);g.update(1);check('hold fresh clock 1000',g.active.y,y+1);}}catch(error){out.fixtureErrors.push({group:40,error:error.message});}
 const clearWith=(g,n,perfect=false)=>{clear(g);const type=n===1||n===4?'I':n===2?'O':'T',r=n===1||n===2?0:1,x=3,y=n===1||n===2?H-2:H-n,q={type,rotation:r,x,y},holes=new Set(cells(g,q).map(c=>c.join(',')));for(let yy=H-n;yy<H;yy++)for(let xx=0;xx<10;xx++)if(!holes.has(`${xx},${yy}`))put(g,xx,yy);if(!perfect)put(g,0,H-11);place(g,type,r,x,y);g.hardDrop();};
 out.scoring={normal:[],perfect:[],perfectCells:[],spins:[]};for(let n=1;n<=4;n++){const g=make();clearWith(g,n);check('normal '+n,[g.score,g.lines],[[0,100,300,500,800][n],n]);out.scoring.normal.push(g.score);const pc=make();clearWith(pc,n,true);check('PC '+n,pc.score,[0,900,1500,2300,2800][n]);out.scoring.perfect.push(pc.score);out.scoring.perfectCells.push(count(pc));check('PC board empty '+n,count(pc),0);}
 const pocket=(g,full,line)=>{clear(g);put(g,5,H-3);put(g,3,H-1);put(g,full?3:5,full?H-3:H-1);if(line)for(const x of[0,1,2,6,7,8,9])put(g,x,H-2);place(g,'T',3,3,H-3);g.rotate(1);};
 try{ for(const full of[false,true])for(const line of[false,true])for(const timed of[false,true]){const g=make();pocket(g,full,line);if(timed)advance(g,500);else g.hardDrop();const expected=full?(line?800:400):(line?200:100);check(`spin full=${full} line=${line} timed=${timed}`,g.score,expected);out.scoring.spins.push({full,line,timed,actual:g.score,expected});}}catch(error){out.fixtureErrors.push({group:'canonical pocket grid',error:error.message});}
 try{ {const g=fresh('T',0,0,H-17);for(const[x,y]of[[0,H-3],[0,H-1],[2,H-1]])put(g,x,y);g.rotate(1);g.hardDrop();out.scoring.travel=g.score;check('HD-SPIN-1',g.score,28);}}catch(error){out.fixtureErrors.push({group:45,error:error.message});}

 try{ {const g=fresh('T',0,0,H-17);for(const[x,y]of[[0,H-3],[0,H-1],[2,H-1]])put(g,x,y);g.rotate(1);for(let i=0;i<14;i++){g.softDrop();}g.hardDrop();out.scoring.manualSoft=g.score;check('manual soft cancels rotation',g.score,14);}}catch(error){out.fixtureErrors.push({group:47,error:error.message});}
 try{ {const g=fresh('T',0,3,H-3);for(let x=0;x<10;x++){if(x!==4)put(g,x,H-1);if(x<3||x>5)put(g,x,H-2);}put(g,3,H-3);g.rotate(1);g.rotate(1);g.hardDrop();check('full spin double',[g.score,g.lines],[1200,2]);}}catch(error){out.fixtureErrors.push({group:48,error:error.message});}
 try{ {const g=fresh('T',0,4,H-5),holes=new Set(local('T',1).map(([x,y])=>`${x+3},${y+H-3}`));for(let y=H-3;y<H;y++)for(let x=0;x<10;x++)if(!holes.has(`${x},${y}`))put(g,x,y);put(g,4,H-5);g.rotate(1);g.hardDrop();check('fifth kick full spin triple',[g.score,g.lines],[1600,3]);}}catch(error){out.fixtureErrors.push({group:49,error:error.message});}
 try{ {const g=make();g.lines=10;g.level=2;clearWith(g,1);const before=g.score;clearWith(g,1);check('level two combo delta',g.score-before,300);}}catch(error){out.fixtureErrors.push({group:50,error:error.message});}
 try{ {const g=make();clearWith(g,1);pocket(g,true,false);g.hardDrop();const before=g.score;clearWith(g,1);check('no clear spin breaks combo',g.score-before,100);}}catch(error){out.fixtureErrors.push({group:51,error:error.message});}
 try{ {const g=fresh('T',0,3,H-3);for(const[x,y]of[[3,H-3],[5,H-3],[3,H-1]])put(g,x,y);g.hardDrop();check('no rotation no spin',g.score,0);}}catch(error){out.fixtureErrors.push({group:52,error:error.message});}
 try{ {const g=fresh('T',0,3,H-2);for(let y=Math.max(0,V-1);y<=V+1;y++)for(let x=2;x<9;x++)put(g,x,y);hold(g);check('blocked hold spawn',g.gameOver,true);}}catch(error){out.fixtureErrors.push({group:53,error:error.message});}
 try{ {const g=fresh('T',0,3,V+4);for(const y of[H-4,H-2])for(let x=0;x<10;x++)put(g,x,y);put(g,0,H-5);g.hardDrop();check('nonadjacent row compaction',[g.lines,g.board[H-3][0]],[2,'J']);}}catch(error){out.fixtureErrors.push({group:54,error:error.message});}
 try{ {const g=fresh('T',1,3,H-3);for(const[x,y]of[[4,H-5],[6,H-5],[6,H-3],[3,H-2],[6,H-2],[3,H-4]])put(g,x,y);g.rotate(1);g.hardDrop();check('fifth kick promotion',g.score,400);}}catch(error){out.fixtureErrors.push({group:55,error:error.message});}
 try{ {const g=make();clearWith(g,4);clearWith(g,4);check('B2B combo',g.score,2050);}}catch(error){out.fixtureErrors.push({group:56,error:error.message});}
 try{ {const g=make();clearWith(g,4);clear(g);place(g,'T',0,0,H-2);g.hardDrop();clearWith(g,4,true);out.scoring.b2bPC=g.score;check('B2B PC',g.score,5200);}}catch(error){out.fixtureErrors.push({group:57,error:error.message});}
 try{ {const g=make();clearWith(g,4);clearWith(g,1);clearWith(g,4);check('B2B break',g.score,1850);}}catch(error){out.fixtureErrors.push({group:58,error:error.message});}
 try{ {const g=make();pocket(g,false,true);g.hardDrop();const first=g.score;pocket(g,false,true);g.hardDrop();out.scoring.miniB2B=g.score-first;check('mini B2B',g.score-first,350);}}catch(error){out.fixtureErrors.push({group:59,error:error.message});}
 try{ {const g=make();pocket(g,true,false);g.move(-1,0);soft(g,true);g.update(1);g.hardDrop();check('failed actions retain spin',g.score,400);}}catch(error){out.fixtureErrors.push({group:60,error:error.message});}
 try{ for(let r=0;r<4;r++)for(const full of[false,true]){const g=fresh('T',(r+3)%4,3,H-5),fronts=[[0,1],[1,2],[2,3],[0,3]][r],corners=[[3,H-5],[5,H-5],[5,H-3],[3,H-3]],missing=full?[0,1,2,3].find(i=>!fronts.includes(i)):fronts[0];for(let i=0;i<4;i++)if(i!==missing)put(g,...corners[i]);g.rotate(1);advance(g,500);check(`facing ${r} full=${full}`,g.score,full?400:100);}}catch(error){out.fixtureErrors.push({group:61,error:error.message});}
 try{ for(const start of[8,9,18,19]){const g=make();g.lines=start;g.level=1+Math.floor(start/10);clearWith(g,1);check('old level '+start,[g.score,g.level],[100*(1+Math.floor(start/10)),1+Math.floor((start+1)/10)]);}}catch(error){out.fixtureErrors.push({group:62,error:error.message});}
 out.gravity=[];for(let level=1;level<=20;level++){const g=fresh();g.lines=(level-1)*10;g.level=level;const y=g.active.y;let t=0;while(g.active.y===y&&t<2000){g.update(1);t++;}out.gravity.push({level,interval:interval(g),actualFirstRow:t,formula:1000*(.8-(level-1)*.007)**(level-1)});check('gravity boundary '+level,t,Math.ceil(interval(g)-1e-8));}
 try{ {const g=fresh('T',1,6,V-1);put(g,7,V+2);put(g,8,V+2);nextI(g);const before=snap(g);g.hardDrop();out.hiddenPartial={before,after:snap(g)};check('partial hidden lock retains cells',count(g),6);check('partial hidden lock continues',g.gameOver,false);}}catch(error){out.fixtureErrors.push({group:64,error:error.message});}
 try{ {const g=fresh('T',0,0,V-2);put(g,2,V);put(g,3,V+1);put(g,4,V+1);g.rotate(1);g.rotate(-1);g.move(-1,0);g.move(-1,0);nextI(g);const before=snap(g);g.hardDrop();out.hiddenWhole={before,after:snap(g)};check('whole hidden lock-out',g.gameOver,true);}}catch(error){out.fixtureErrors.push({group:65,error:error.message});}
 try{ {const g=fresh('T',0,3,H-2);for(let y=Math.max(0,V-1);y<=V+1;y++)for(let x=2;x<9;x++)put(g,x,y);g.hardDrop();check('blocked spawn',g.gameOver,true);const before=snap(g);g.move(1,0);g.rotate(1);hold(g);g.hardDrop();g.update(1000);check('terminal guards',snap(g),before);g.reset();check('restart',[g.score,g.lines,g.level,held(g),g.canHold,g.gameOver,count(g)],[0,0,1,null,true,false,0]);}}catch(error){out.fixtureErrors.push({group:66,error:error.message});}
 // Restart must discard any partial old bag, regardless of the natural top-out point.
 out.restartBags=[];for(const seed of[1,2,42]){const g=make(seed);let drops=0;while(!g.gameOver&&drops<100){g.hardDrop();drops++;}check('natural top-out '+seed,g.gameOver,true);g.restart();const found=[];for(let i=0;i<7;i++){found.push(g.active.type);clear(g);g.hardDrop();}out.restartBags.push({seed,drops,found});check('fresh restart bag '+seed,new Set(found).size,7);}
 try{ {const g=grounded();for(let i=0;i<15;i++)g.move(i%2?-1:1,0);advance(g,490);g.move(-1,0);check('sixteenth reset refused',[Math.round(g.lockTimer),g.lockResets],[490,15]);check('sixteenth remaining',lockAfter(g),10);}}catch(error){out.fixtureErrors.push({group:69,error:error.message});}
 try{ {const g=fresh('O',0,high?-1:0,H-8);put(g,0,H-6);put(g,1,H-6);for(let i=0;i<15;i++)g.move(i%2?-1:1,0);advance(g,400);g.move(1,0);advance(g,50);g.move(-1,0);out.clocks.sameHeight={after:snap(g),remaining:lockAfter(g)};check('same-height return retains exhausted clock',out.clocks.sameHeight.remaining,100);}}catch(error){out.fixtureErrors.push({group:70,error:error.message});}
 try{ {const g=make();g.holdPiece();clear(g);g.hardDrop();clear(g);for(let x=0;x<10;x++)put(g,x,mode==='mimo'?2:2);g.holdPiece();check('blocked retrieved hold spawn',g.gameOver,true);}}catch(error){out.fixtureErrors.push({group:71,error:error.message});}
 if(high){const g=fresh('I',0,3,H-2);const before=snap(g);g.rotate(-1);out.srs.floorICCw={before,after:snap(g)};check('canonical I floor CCW kick',pose(g),{type:'I',rotation:3,x:2,y:H-4});}
 if(mode==='mimo'){const g=fresh('I',0,5,1);for(const[x,y]of[[5,3],[7,3],[8,3]])put(g,x,y);const initial=pose(g);g.rotate(1);queue(g)[0]='O';const before=snap(g);g.hardDrop();out.hiddenAbove={initial,stack:[[5,3],[7,3],[8,3]],before,after:snap(g)};check('negative partial lock continues',g.gameOver,false);check('negative partial lock retains all cells',count(g),7);}
 if(!high){const g=fresh('I',0,3,0);for(const[x,y]of[[3,3],[5,3],[6,3]])put(g,x,y);advance(g,1000);const before=snap(g);const rotated=g.rotate(1);out.upperCeiling={stack:[[5,3],[7,3],[8,3]],before,rotated,after:snap(g),canonicalExpected:{type:'I',rotation:1,x:4,y:-1}};check('canonical above-buffer upward I kick',pose(g),out.upperCeiling.canonicalExpected);}


 // Independently force every candidate in all 48 ordered non-O kick lists.
 out.srs.forced=[];out.srs.unconstructedCandidates=[];
 for(const t of types.filter(t=>t!=='O'))for(let r=0;r<4;r++)for(const turn of[-1,1])for(let target=0;target<5;target++){
  const to=(r+turn+4)%4,offsets=(t==='I'?oracle.iKicks:oracle.normalKicks)[`${r}>${to}`];let fixture=null;
  search:for(const[x,y]of[7,0,-1,-2,18,19,20].flatMap(y=>Array.from({length:13},(_,i)=>[i-3,y]))){
   const g=make(),origin={type:t,rotation:r,x,y};clear(g);if(!fits(g,origin))continue;
   const poses=offsets.map(([dx,dy])=>({type:t,rotation:to,x:x+dx,y:y-dy})),q=poses[target];if(!fits(g,q))continue;
   const safe=new Set([...cells(g,origin),...cells(g,q)].map(c=>c.join(','))),stack=[];
   for(let j=0;j<target;j++)if(fits(g,poses[j])){const block=cells(g,poses[j]).find(([xx,yy])=>yy>=0&&!safe.has(`${xx},${yy}`));if(!block)continue search;put(g,...block);stack.push(block);}
   if(!fits(g,q))continue;place(g,t,r,x,y);g.rotate(turn);fixture={type:t,from:r,to,index:target,origin,stack,actual:pose(g),expected:q};break search;
  }
  if(fixture){check(`forced candidate ${t} ${r}>${to} #${target}`,fixture.actual,fixture.expected);out.srs.forced.push(fixture);}else out.srs.unconstructedCandidates.push({type:t,from:r,to,index:target,limitation:'No isolated legal static-stack fixture found; table still checked, not counted as an actual forced rotation'});
 }
 try{ {const g=fresh('T',0,3,7),cs=new Set(cells(g).map(c=>c.join(',')));for(let y=4;y<12;y++)for(let x=0;x<10;x++)if(!cs.has(`${x},${y}`))put(g,x,y);const before=pose(g);check('trapped rotation fails',g.rotate(1),false);check('trapped rotation unchanged',pose(g),before);}}catch(error){out.fixtureErrors.push({group:90,error:error.message});}
 try{ {const g=grounded();soft(g,true);advance(g,499,1);check('blocked soft no points',[g.score,count(g)],[0,0]);g.update(1);check('blocked soft locks after delay',count(g),4);}}catch(error){out.fixtureErrors.push({group:91,error:error.message});}
 try{ {const g=make();clearWith(g,4);clear(g);place(g,'T',0,0,H-2);g.hardDrop();clearWith(g,4);check('no clear keeps B2B',g.score,2000);}}catch(error){out.fixtureErrors.push({group:92,error:error.message});}
 // Timed-lock controls distinguish classification from Space's history clearing.
 try{ {const g=fresh('T',1,3,H-3);for(const[x,y]of[[4,H-5],[6,H-5],[6,H-3],[3,H-2],[6,H-2],[3,H-4]])put(g,x,y);g.rotate(1);advance(g,500);check('fifth kick promotion timed',g.score,400);}}catch(error){out.fixtureErrors.push({group:94,error:error.message});}
 try{ {const g=make();const p=(full,line)=>{clear(g);put(g,5,H-3);put(g,3,H-1);put(g,full?3:5,full?H-3:H-1);if(line)for(const x of[0,1,2,6,7,8,9])put(g,x,H-2);place(g,'T',3,3,H-3);g.rotate(1);advance(g,500);};p(false,true);const before=g.score;p(false,true);check('mini B2B timed',g.score-before,350);}}catch(error){out.fixtureErrors.push({group:95,error:error.message});}
 try{ {const g=make();pocket(g,true,false);advance(g,500);clearWith(g,4);check('zero-line spin does not start B2B',g.score,1200);}}catch(error){out.fixtureErrors.push({group:96,error:error.message});}
 // Upward kick and fall that remain above the previous low must not renew cap/time.
 try{ {const g=fresh('L',1,2,H-7);for(const[x,y]of[[5,H-6],[6,H-5],[4,H-4]])put(g,x,y);g.update(1);for(let i=0;i<15;i++)g.move(i%2?-1:1);advance(g,490);const before=snap(g);g.rotate(-1);const kicked=snap(g);g.update(1);const airborne=snap(g);let elapsed=1;while(!g.isGrounded()&&elapsed<2000){g.update(1);elapsed++;}const contact=snap(g);out.clocks.upwardReturn={before,kicked,airborne,contact,elapsed,remaining:lockAfter(g)};check('upward kick legal airborne pose',kicked.pose,{type:'L',rotation:0,x:3,y:H-9});check('above-low fall retains exhausted budget',contact.lockResets,15);check('above-low recontact retained time',out.clocks.upwardReturn.remaining,10);}}catch(error){out.fixtureErrors.push({group:98,error:error.message});}
 out.failures=checks.filter(c=>!c.pass).map(c=>c.name);return out;
}
export function extra(m,mode){
 const a=adapter(m,mode),{fresh,make,put,place,clear,count,pose,cells,advance,snap,queue}=a,out={};
 // This is a separate native control; canonical corpus cannot repair minimal's 4x4 pivots.
 out.blockedSpawns=[];
 for(const heldSpawn of[false,true]){
  const p=fresh('I',0,3,22);queue(p)[0]='T';
  for(const[x,y]of[[3,3],[4,3],[5,3],[3,4],[4,4],[5,4]])put(p,x,y);
  if(heldSpawn){p.raw[mode==='minimal'?'hold':'holdPiece']='T';a.hold(p);}else p.hardDrop();
  out.blockedSpawns.push({heldSpawn,after:snap(p),expectedGameOver:true});
 }
 const term=fresh('I',0,3,22);for(let y=0;y<8;y++)for(let x=2;x<9;x++)put(term,x,y);term.hardDrop();const terminal=snap(term);term.move(1);term.rotate(1);a.hold(term);term.hardDrop();term.update(1000);out.terminal={before:terminal,after:snap(term)};term.reset();out.restart=snap(term);
 const tetris=(p,pc=false)=>{clear(p);for(let y=20;y<24;y++)for(let x=0;x<10;x++)if(x!==5)put(p,x,y);if(!pc)put(p,0,10);place(p,'I',1,3,20);p.hardDrop();};
 const chain=make();tetris(chain);clear(chain);place(chain,'I',0,0,22);chain.hardDrop();tetris(chain);out.noClearB2B=snap(chain);
 const pcChain=make();tetris(pcChain);clear(pcChain);place(pcChain,'I',0,0,22);pcChain.hardDrop();tetris(pcChain,true);out.chainedPC=snap(pcChain);
 const g=fresh('O',0,3,21);g.update(1000);out.contactOneLargeFrame=snap(g);
 const ledge=fresh('O',0,-1,16);put(ledge,0,18);put(ledge,1,18);for(let i=0;i<15;i++)ledge.move(i%2?-1:1);advance(ledge,400);ledge.move(1);out.ledgeAfterMove=snap(ledge);advance(ledge,50);ledge.move(-1);out.ledgeAfterReturn=snap(ledge);
 const ng=fresh('I',0,5,1);for(const[x,y]of[[5,3],[7,3],[8,3]])put(ng,x,y);ng.rotate(1);queue(ng)[0]='O';out.aboveBufferBefore=snap(ng);ng.hardDrop();out.aboveBufferAfter=snap(ng);
 if(mode==='minimal'){
  // Legal native T r1 -> r0 CCW reaches a downward-pointing T at (3,21).
  out.nativeSpins=[];
  for(const full of[false,true])for(const line of[false,true])for(const timed of[false,true]){
   const p=fresh('T',1,2,21),stack=full?[[5,21],[5,23],[3,23]]:[[3,21],[5,21],[3,23]];
   for(const[x,y]of stack)put(p,x,y);
   if(line)for(const x of[0,1,2,6,7,8,9])put(p,x,22);
   if(!a.fits(p))throw Error('Native spin origin overlaps stack');
   const before=snap(p),rotated=p.rotate(-1),after=snap(p);
   if(timed)advance(p,500);else p.hardDrop();
   out.nativeSpins.push({full,line,timed,stack,before,rotated,after,final:snap(p),expected:full?(line?800:400):(line?200:100)});
  }
  const h=fresh('T',0,0,0);put(h,1,3);queue(h)[0]='I';const before=snap(h);h.hardDrop();out.hiddenNative={before,after:snap(h)};
  // At least one successful legal down-kick to a deeper physical bottom, with the cap used.
  let seed=812;const rng=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32);
  search:for(let i=0;i<10000;i++){
   const p=fresh('T',i%4,3,15),safe=new Set(cells(p).map(c=>c.join(',')));
   for(let y=13;y<22;y++)for(let x=1;x<8;x++)if(!safe.has(`${x},${y}`)&&rng()<.22)put(p,x,y);
   if(!p.isGrounded())continue;
   let ok=true;for(let j=0;j<12;j++){if(!p.move(j%2?-1:1)){ok=false;break;}}
   if(!ok||p.lockResets!==12)continue;
   const bottom=Math.max(...cells(p).map(c=>c[1])),before=snap(p),stack=p.board.flatMap((r,y)=>r.flatMap((c,x)=>c?[[x,y]]:[]));
   if(p.rotate(1)&&Math.max(...cells(p).map(c=>c[1]))>bottom){out.nativeDownKick={before,stack,after:snap(p)};break search;}
  }
 }
 return out;
}
export async function load(root,mode){
 const m={};
 if(mode==='minimal'){
  const source=await readFile(resolve(root,'dist/logic.js'),'utf8');
  Object.assign(m,await import('data:text/javascript;base64,'+Buffer.from(source+'\nexport function kicksFor(t,f,to){return (t===\'I\'?IK:JLSTZ)[`${f}>${to}`].map(([x,y])=>[x,-y||0]);}').toString('base64')));
 }else{for(const f of['game','pieces','randomizer'])Object.assign(m,await import(pathToFileURL(resolve(root,'dist/'+f+'.js'))));m.kicksFor=(t,f,to)=>m.getWallKicks(t,f,to).map(([x,y])=>[x,-y||0]);}
 return m;
}
if(process.argv[1]&&resolve(process.argv[1])===resolve(new URL(import.meta.url).pathname)){
 const m=await load(process.argv[2],process.argv[3]),mode=process.argv[3];console.log(JSON.stringify({...probes(m,mode,{reference,normalKicks,iKicks}),extra:extra(m,mode)}));
}
