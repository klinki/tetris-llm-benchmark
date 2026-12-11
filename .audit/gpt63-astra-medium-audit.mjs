// Native-piece fixtures; no canonical shape or application rule is substituted.
import {reference, normalKicks, iKicks} from './opus55-efforts-audit.mjs';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
export {reference, normalKicks, iKicks};

export function adapter(m) {
  const W=m.width,H=m.height,types=m.shapes.map((_,i)=>i);
  const make=(seed=42)=>{Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32);return new m.Game();};
  const local=(id,r=0)=>m.shapes[id].map(([x,y])=>{for(let i=0;i<r;i++)[x,y]=[-y,x];return[x,y];});
  const pose=g=>({...g.active});
  const fits=(g,p=g.active)=>local(p.kind,p.angle).every(([dx,dy])=>{const x=p.x+dx,y=p.y+dy;return x>=0&&x<W&&y>=0&&y<H&&!g.board[y][x];});
  const clear=g=>g.board.forEach(row=>row.fill(0));
  const put=(g,x,y,id=7)=>g.board[y][x]=id;
  const count=g=>g.board.flat().filter(Boolean).length;
  const place=(g,kind=2,angle=0,x=5,y=4)=>{Object.assign(g,{active:{kind,angle,x,y},fall:0,lock:0,resets:0});if(!fits(g))throw Error('Illegal native pose');};
  const advance=(g,ms,dt=10,soft=false)=>{while(ms>1e-8){const d=Math.min(dt,ms);g.tick(d,soft);ms-=d;}};
  return {W,H,types,make,local,pose,fits,clear,put,count,place,advance};
}

export function probes(m,oracle) {
  const a=adapter(m),{W,H,types,make,local,pose,fits,clear,put,count,place,advance}=a;
  const eq=(actual,expected,name)=>{if(JSON.stringify(actual)!==JSON.stringify(expected))throw Error(name+': '+JSON.stringify({actual,expected}));};
  const e={field:{actual:[W,H],expected:[10,20],hiddenRows:0},srs:{states:[],kickLists:[],actualRotations:0}};
  const labels=['I','J','L','O','S','T','Z'];
  for(const id of types)for(let r=0;r<4;r++){
    const g=make();place(g,id,r);eq(m.cells(g.active),local(id,r).map(([x,y])=>[x+5,y+4]),'native cell transform');
    e.srs.states.push({id,r,cells:local(id,r),actualCount:local(id,r).length,expectedCount:4,canonicalIdentityAvailable:false});
  }
  for(const id of types.filter(i=>i!==3))for(const tr of Object.keys(oracle.normalKicks)){
    const [r,to]=tr.split('>').map(Number),g=make();place(g,id,r,5,5);const actual=[];
    // Sacrificial collision rejection only captures the ordered native kick candidates.
    g.fits=p=>{actual.push([p.x-g.active.x,p.y-g.active.y]);return false;};g.rotate((to-r+4)%4===1?1:-1);
    e.srs.kickLists.push({id,ordinalLabel:labels[id],transition:tr,actual,expected:(id===0?oracle.iKicks:oracle.normalKicks)[tr].map(([x,y])=>[x,-y||0])});
  }
  let seed=1234;const rng=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32);
  for(const id of types)for(let r=0;r<4;r++)for(const d of [-1,1])for(let n=0;n<12;n++){
    const g=make(),points=local(id,r),xs=points.map(c=>c[0]),ys=points.map(c=>c[1]);
    const x=[-Math.min(...xs),5,W-1-Math.max(...xs)][n%3],y=[-Math.min(...ys),7,H-1-Math.max(...ys),14][Math.floor(n/3)];place(g,id,r,x,y);
    const active=new Set(m.cells(g.active).map(c=>c.join(',')));
    for(let yy=Math.max(0,y-3);yy<=Math.min(H-1,y+4);yy++)for(let xx=0;xx<W;xx++)if(!active.has(`${xx},${yy}`)&&rng()<.23)put(g,xx,yy);
    g.rotate(d);eq(fits(g),true,'native rotation remains collision free');e.srs.actualRotations++;
  }
  e.srs.stateCountMismatches=e.srs.states.filter(s=>s.actualCount!==s.expectedCount).length;
  e.srs.kickListMismatches=e.srs.kickLists.filter(s=>JSON.stringify(s.actual)!==JSON.stringify(s.expected)).length;
  e.bags=0;for(let s=1;s<=10;s++){const g=make(s);for(let b=0;b<10;b++){const bag=[];for(let i=0;i<7;i++){bag.push(g.active.kind);clear(g);g.drop();eq(g.over,false,'bag topout');}eq(bag.sort(),types.slice().sort(),'live bag');e.bags++;}}
  {const g=make(),first=g.active.kind,next=g.queue[0];g.rotate(1);g.hold();eq([g.held,g.active.kind,g.usedHold],[first,next,true],'hold');const p=pose(g);g.hold();eq(pose(g),p,'double hold');clear(g);g.drop();const queue=[...g.queue];g.hold();eq([g.active.kind,g.active.angle,g.usedHold],[first,0,true],'retrieval resets orientation');eq(g.queue,queue,'retrieval queue stable');e.hold={restriction:'pass',retrieval:'pass',nextPreviewCount:g.queue.slice(0,5).length};}
  e.drops=[];for(const id of types){const g=make();place(g,id,0,5,4);put(g,5,H-4);let y=g.active.y;while(fits(g,{...g.active,y:y+1}))y++;eq(g.ghost().y,y,'independent obstructed ghost');const travel=y-g.active.y;g.drop();eq(g.score,2*travel,'hard points');eq(count(g),m.shapes[id].length+1,'native weld');e.drops.push({id,ghost:y,travel,points:g.score,welded:m.shapes[id].length});}
  {const g=make();place(g);g.tick(34,true);eq(g.active.y,4,'soft before35');g.tick(1,true);eq([g.active.y,g.score],[5,1],'soft point');e.soft={interval:35,points:1};}
  e.softEntry=[];for(const prior of [0,800]){const g=make();place(g);advance(g,prior);g.tick(1,true);e.softEntry.push({prior,after1:{y:g.active.y,points:g.score,fall:g.fall}});}
  const grounded=g=>place(g,2,0,5,H-1);
  const lockAfter=(g,initial=count(g),limit=1000)=>{let t=0;while(count(g)===initial&&t<limit){g.tick(1);t++;}return t;};
  e.clocks={};
  {const g=make();grounded(g);advance(g,499);eq(count(g),0,'499');g.tick(1);eq(count(g),3,'500');e.clocks.boundary='499/500 pass';}
  {const g=make();grounded(g);advance(g,490);g.move(1);e.clocks.reset=lockAfter(g);eq(e.clocks.reset,500,'ordinary reset');}
  {const g=make();place(g,2,0,1,H-1);advance(g,490);for(let i=0;i<4;i++)eq(g.move(-1),false,'failed wall');e.clocks.failedWall=lockAfter(g);eq(e.clocks.failedWall,10,'failed wall preserves clock');}
  {const g=make();grounded(g);advance(g,100);for(let i=0;i<15;i++)eq(g.move(i%2?-1:1),true,'reset shift');e.clocks.cap={after15:count(g),resets:g.resets};advance(g,499);e.clocks.cap.after499=count(g);g.move(1);g.tick(1);e.clocks.cap.after16Plus1=count(g);eq([e.clocks.cap.after15,e.clocks.cap.after499,e.clocks.cap.after16Plus1],[0,0,3],'full fifteenth grant');}
  e.clocks.contact=[];for(const dt of [1,10,100,1000/60,1000/144]){const g=make();place(g,2,0,5,H-2);let t=0;while(!count(g)&&t<1800){g.tick(dt);t+=dt;}e.clocks.contact.push({dt,actual:Math.round(t*1e6)/1e6,expected:Math.ceil((900+500)/dt-1e-8)*dt});}
  e.clocks.ledges=[];for(const exhausted of [false,true]){
    const g=make();place(g,2,0,1,12);put(g,0,13);put(g,1,13);if(exhausted)for(let i=0;i<15;i++)g.move(i%2?-1:1);
    advance(g,490);g.move(1);g.move(1);const departure={pose:pose(g),grounded:g.grounded,resets:g.resets};let t=0,land=null;
    while(count(g)===2&&t<10000){g.tick(1);t++;if(land===null&&g.active.y===H-1)land=t;}
    e.clocks.ledges.push({exhausted,departure,land,lock:t,expectedLock:land+500,stored:count(g)});
  }
  {const g=make();place(g,2,0,1,12);put(g,0,13);put(g,1,13);for(let i=0;i<15;i++)g.move(i%2?-1:1);g.move(1);g.move(1);let t=0;while(g.active.y<H-1&&t++<10000)g.tick(1);advance(g,400);const resets=g.resets;g.move(1);advance(g,100);e.clocks.newLowest={resets,stored:count(g),expectedStored:2};}
  {const g=make();place(g,2,0,1,12);put(g,0,13);put(g,1,13);for(let i=0;i<15;i++)g.move(i%2?-1:1);advance(g,400);g.move(1);advance(g,50);g.move(-1);e.clocks.sameHeightReturn={before:count(g),remaining:lockAfter(g),expectedRemaining:100};}
  {const g=make();place(g);advance(g,800);g.hold();const start=g.active.y;advance(g,899);const before=g.active.y;g.tick(1);e.clocks.holdReplacement={start,before,at900:g.active.y};eq([before,g.active.y],[start,start+1],'fresh hold phase');}
  const clearWith=(g,n,pc)=>{
    clear(g);if(n===4)return false;const id=[null,2,1,0][n],y=H-n+Math.max(0,-Math.min(...local(id).map(c=>c[1])));place(g,id,0,5,y);
    const occupied=new Set(m.cells(g.active).map(c=>c.join(',')));
    for(let yy=H-n;yy<H;yy++)for(let x=0;x<W;x++)if(!occupied.has(`${x},${yy}`))put(g,x,yy);
    if(!pc)put(g,0,5);g.drop();return true;
  };
  e.scoring={normal:[],perfectClear:[],spins:{available:false,reason:'No four-cell T or canonical SRS states; no spin history/detector. HD-SPIN-1 travel and zero-distance controls are inexpressible.'},backToBack:{available:false,reason:'No four-row piece, spin detector or B2B state.'}};
  for(let n=1;n<=4;n++)for(const pc of [false,true]){const g=make(),supported=clearWith(g,n,pc);e.scoring[pc?'perfectClear':'normal'].push(supported?{n,actual:g.score,expected:(pc?[0,900,1500,2300]:[0,100,300,500])[n],rows:g.lines,stored:count(g)}:{n,available:false,reason:'No native orientation spans four rows'});}
  {const g=make();clearWith(g,1,false);const before=g.score;clearWith(g,1,false);e.scoring.secondSingle={actual:g.score-before,expected:150};}
  {const g=make();g.lines=9;clearWith(g,1,false);e.scoring.crossing={score:g.score,lines:g.lines,level:g.level,expectedScore:100,expectedLevel:2};}
  {const g=make();place(g,2,0,5,H-1);g.board[H-1].fill(1);g.board[H-1][0]=g.board[H-1][1]=-1;for(let x=4;x<=6;x++)put(g,x,H-1,0);put(g,0,5);g.drop();e.scoring.prism={score:g.score,bonus:g.bonus,rows:g.lines,expectedScore:100};eq(g.score,600,'prism substitution');}
  {const g=make();place(g,2,0,5,4);for(const y of [H-4,H-2])for(let x=0;x<W;x++)put(g,x,y);put(g,0,H-5);g.drop();eq(g.lines,2,'nonadjacent rows');eq(!!g.board[H-3][0],true,'marker compaction');e.compaction='visible nonadjacent pass';}
  e.gravity=[];for(let level=1;level<=20;level++){const g=make();g.lines=(level-1)*10;place(g);let t=0;while(g.active.y===4&&t<2000){g.tick(1);t++;}e.gravity.push({level,actual:t,expected:Math.ceil(Math.max(1,1000*Math.pow(.8-(level-1)*.007,level-1))-1e-8)});}
  {const g=make();e.levels=[];for(const lines of [7,8,9,10,19,20]){g.lines=lines;e.levels.push({lines,actual:g.level,expected:1+Math.floor(lines/10)});}}
  e.refresh=[];for(const hz of [60,144]){const g=make();place(g);advance(g,1801,1000/hz);eq(g.active.y,6,'refresh independence');e.refresh.push({hz,elapsed:1801,y:g.active.y,expectedY:6});}
  {const g=make();g.active=g.ghost();for(let x=3;x<8;x++)put(g,x,0);g.drop();eq(g.over,true,'blocked spawn');const snapshot=()=>JSON.stringify([g.board,pose(g),g.score,g.lines,g.held,g.queue]);const before=snapshot();g.move(1);g.rotate(1);g.hold();g.drop();g.tick(1000,true);eq(snapshot(),before,'terminal guards');e.terminal='blocked spawn and guards pass';}
  {const g=make();e.hidden={partialLegal:fits(g,{kind:0,angle:0,x:5,y:0}),whollyHiddenLegal:fits(g,{kind:0,angle:0,x:5,y:-3}),available:false,reason:'No hidden storage and fits rejects every above-top mino; legal hidden lock fixtures cannot be reached. Invalid negative-row locks were not injected.'};}
  e.restart=[];for(const seed of [1,2,42]){let g=make(seed),drops=0;while(!g.over&&drops++<100)g.drop();eq(g.over,true,'natural gameover');g=make(seed);eq([count(g),g.score,g.lines,g.level,g.held,g.usedHold,g.over],[0,0,0,1,null,false,false],'new Game restart');const bag=[];for(let i=0;i<7;i++){bag.push(g.active.kind);clear(g);g.drop();}eq(new Set(bag).size,7,'fresh restart bag');e.restart.push({seed,distinct:new Set(bag).size});}
  return e;
}
if(process.argv[1]&&resolve(process.argv[1])===resolve(new URL(import.meta.url).pathname)){
  const m=await import(pathToFileURL(resolve(process.argv[2],'dist/game.js')));console.log(JSON.stringify(probes(m,{reference,normalKicks,iKicks})));
}
