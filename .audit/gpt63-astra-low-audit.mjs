// Independent fixtures for the preserved custom-polyomino engine.
import {reference, normalKicks, iKicks} from './opus55-efforts-audit.mjs';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
export {reference, normalKicks, iKicks};

export function adapter(m) {
  const W=m.width,H=m.height,types=m.shapes.map((_,i)=>i);
  const make=(seed=42)=>new m.Game(()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32));
  // Independent geometric rotation for native pieces, not a substitute T/I/O.
  const local=(id,r=0)=>{let cells=m.shapes[id].map(c=>c.slice());for(let i=0;i<r;i++){const h=1+Math.max(...cells.map(c=>c[1]));cells=cells.map(([x,y])=>[h-1-y,x]);}return cells;};
  const pose=g=>({id:g.id,x:g.x,y:g.y,cells:g.cells.map(c=>c.slice())});
  const fits=(g,x=g.x,y=g.y,cells=g.cells)=>cells.every(([dx,dy])=>x+dx>=0&&x+dx<W&&y+dy>=0&&y+dy<H&&g.board[y+dy][x+dx]===-1);
  const clear=g=>g.board.forEach(row=>row.fill(-1));
  const put=(g,x,y,id=6)=>g.board[y][x]=id;
  const count=g=>g.board.flat().filter(c=>c>=0).length;
  const place=(g,id=0,r=0,x=4,y=4)=>{Object.assign(g,{id,cells:local(id,r),x,y,fall:0,grounded:0,resets:0});if(!fits(g))throw Error('Illegal native pose');};
  const advance=(g,ms,dt=10,soft=false)=>{while(ms>1e-8){const d=Math.min(dt,ms);g.tick(d,soft);ms-=d;}};
  return {W,H,types,make,local,pose,fits,clear,put,count,place,advance};
}

export function probes(m,oracle) {
  const a=adapter(m),{W,H,types,make,local,pose,fits,clear,put,count,place,advance}=a;
  const eq=(actual,expected,name)=>{if(JSON.stringify(actual)!==JSON.stringify(expected))throw Error(name+': '+JSON.stringify({actual,expected}));};
  const e={field:{actual:[W,H],expected:[10,20],hiddenRows:0},srs:{states:[],kickLists:[],actualRotations:0}};
  // Ordinal comparisons are diagnostic only: there is no canonical identity mapping.
  const labels=['I','J','L','O','S','T','Z'];
  for(const id of types)for(let r=0;r<4;r++)e.srs.states.push({id,r,cells:local(id,r),actualCount:local(id,r).length,expectedCount:4,canonicalIdentityAvailable:false});
  for(const id of types.filter(i=>i!==3))for(const tr of Object.keys(oracle.normalKicks)){
    const [r,to]=tr.split('>').map(Number),g=make();place(g,id,r,4,5);const actual=[];
    // Sacrificial object: reject candidates only to observe order. Real rotations below use untouched collision.
    g.fits=(x,y)=>{actual.push([x-g.x,y-g.y]);return false;};g.rotate((to-r+4)%4===1);
    e.srs.kickLists.push({id,ordinalLabel:labels[id],transition:tr,actual,expected:(id===0?oracle.iKicks:oracle.normalKicks)[tr].map(([x,y])=>[x,-y||0])});
  }
  let seed=1234;const rng=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32);
  for(const id of types)for(let r=0;r<4;r++)for(const cw of [false,true])for(let n=0;n<12;n++){
    const g=make(),cells=local(id,r),maxX=Math.max(...cells.map(c=>c[0])),maxY=Math.max(...cells.map(c=>c[1]));
    const x=[0,4,W-1-maxX][n%3],y=[0,7,H-1-maxY,14][Math.floor(n/3)];place(g,id,r,x,y);
    const active=new Set(cells.map(([xx,yy])=>[xx+x,yy+y].join(',')));
    for(let yy=Math.max(0,y-2);yy<=Math.min(H-1,y+4);yy++)for(let xx=0;xx<W;xx++)if(!active.has(`${xx},${yy}`)&&rng()<.23)put(g,xx,yy);
    g.rotate(cw);eq(fits(g),true,'native rotation remains collision free');e.srs.actualRotations++;
  }
  e.srs.stateCountMismatches=e.srs.states.filter(s=>s.actualCount!==s.expectedCount).length;
  e.srs.kickListMismatches=e.srs.kickLists.filter(s=>JSON.stringify(s.actual)!==JSON.stringify(s.expected)).length;
  e.bags=0;for(let s=1;s<=10;s++){const g=make(s);for(let b=0;b<10;b++){const bag=[];for(let i=0;i<7;i++){bag.push(g.id);clear(g);g.drop();eq(g.over,false,'bag topout');}eq(bag.sort(),types.slice().sort(),'live bag');e.bags++;}}
  {const g=make(),first=g.id,next=g.queue[0];g.rotate(true);g.swap();eq([g.hold,g.id,g.usedHold],[first,next,true],'hold');const p=pose(g);g.swap();eq(pose(g),p,'double hold');clear(g);g.drop();g.swap();eq([g.id,g.cells,g.usedHold],[first,m.shapes[first],true],'retrieval resets orientation');e.hold={restriction:'pass',retrieval:'pass',nextPreviewCount:g.queue.slice(0,5).length};}
  e.drops=[];for(const id of types){const g=make();place(g,id,0,4,4);put(g,4,H-4);let y=g.y;while(fits(g,g.x,y+1))y++;eq(g.landing,y,'independent obstructed ghost');const travel=y-g.y;g.drop();eq(g.score,2*travel,'hard points');eq(count(g),m.shapes[id].length+1,'native weld');e.drops.push({id,ghost:y,travel,points:g.score,welded:m.shapes[id].length});}
  {const g=make();place(g);g.tick(44,true);eq(g.y,4,'soft before45');g.tick(1,true);eq([g.y,g.score],[5,1],'soft point');e.soft={interval:45,points:1};}
  e.softEntry=[];for(const prior of [0,800]){const g=make();place(g);advance(g,prior);g.tick(1,true);e.softEntry.push({prior,after1:{y:g.y,points:g.score,fall:g.fall}});}
  const grounded=g=>place(g,0,0,4,H-1);
  const lockAfter=(g,initial=count(g),limit=1000)=>{let t=0;while(count(g)===initial&&t<limit){g.tick(1);t++;}return t;};
  e.clocks={};
  {const g=make();grounded(g);advance(g,499);eq(count(g),0,'499');g.tick(1);eq(count(g),3,'500');e.clocks.boundary='499/500 pass';}
  {const g=make();grounded(g);advance(g,490);g.move(1);e.clocks.reset=lockAfter(g);eq(e.clocks.reset,500,'ordinary reset');}
  {const g=make();place(g,0,0,0,H-1);advance(g,490);for(let i=0;i<4;i++)eq(g.move(-1),false,'failed wall');e.clocks.failedWall=lockAfter(g);eq(e.clocks.failedWall,10,'failed wall preserves clock');}
  {const g=make();grounded(g);advance(g,100);for(let i=0;i<15;i++)eq(g.move(i%2?-1:1),true,'reset shift');e.clocks.cap={after15:count(g),resets:g.resets};advance(g,499);e.clocks.cap.after499=count(g);g.move(1);g.tick(1);e.clocks.cap.after16Plus1=count(g);eq([e.clocks.cap.after15,e.clocks.cap.after499,e.clocks.cap.after16Plus1],[0,0,3],'full fifteenth grant');}
  e.clocks.contact=[];for(const dt of [1,10,100,1000/60,1000/144]){const g=make();place(g,0,0,4,H-2);let t=0;while(!count(g)&&t<1800){g.tick(dt);t+=dt;}e.clocks.contact.push({dt,actual:Math.round(t*1e6)/1e6,expected:Math.ceil((900+500)/dt-1e-8)*dt});}
  e.clocks.ledges=[];for(const exhausted of [false,true]){
    const g=make();place(g,0,0,0,12);put(g,0,13);put(g,1,13);if(exhausted)for(let i=0;i<15;i++)g.move(i%2?-1:1);
    advance(g,490);g.move(1);g.move(1);const departure={pose:pose(g),grounded:g.grounded,resets:g.resets};let t=0,land=null;
    while(count(g)===2&&t<10000){g.tick(1);t++;if(land===null&&g.y===H-1)land=t;}
    e.clocks.ledges.push({exhausted,departure,land,lock:t,expectedLock:land+500,stored:count(g)});
  }
  {const g=make();place(g,0,0,0,12);put(g,0,13);put(g,1,13);for(let i=0;i<15;i++)g.move(i%2?-1:1);g.move(1);g.move(1);let t=0;while(g.y<H-1&&t++<10000)g.tick(1);advance(g,400);const resets=g.resets;g.move(1);advance(g,100);e.clocks.newLowest={resets,stored:count(g),expectedStored:2};}
  {const g=make();place(g,0,0,0,12);put(g,0,13);put(g,1,13);for(let i=0;i<15;i++)g.move(i%2?-1:1);advance(g,400);g.move(1);advance(g,50);g.move(-1);e.clocks.sameHeightReturn={before:count(g),remaining:lockAfter(g),expectedRemaining:100};}
  {const g=make();place(g);advance(g,800);g.swap();const start=g.y;advance(g,899);const before=g.y;g.tick(1);e.clocks.holdReplacement={start,before,at900:g.y};eq([start,before,g.y],[0,0,1],'fresh hold phase');}
  const clearWith=(g,n,pc)=>{
    clear(g);if(n===4)return false;const id=[null,0,1,2][n],cells=local(id,0),y=H-n;place(g,id,0,4,y);
    const occupied=new Set(cells.map(([xx,yy])=>[xx+4,yy+y].join(',')));
    for(let yy=H-n;yy<H;yy++)for(let x=0;x<W;x++)if(!occupied.has(`${x},${yy}`))put(g,x,yy);
    if(!pc)put(g,0,5);g.drop();return true;
  };
  e.scoring={normal:[],perfectClear:[],spins:{available:false,reason:'No four-cell T or canonical SRS states; no spin history/detector. HD-SPIN-1 travel and zero-distance controls are inexpressible.'},backToBack:{available:false,reason:'No four-row piece, spin detector or B2B state.'}};
  for(let n=1;n<=4;n++)for(const pc of [false,true]){const g=make(),supported=clearWith(g,n,pc);e.scoring[pc?'perfectClear':'normal'].push(supported?{n,actual:g.score,expected:(pc?[0,900,1500,2300]:[0,100,300,500])[n],rows:g.lines,prisms:g.prisms,stored:count(g)}:{n,available:false,reason:'No native orientation spans four rows'});}
  {const g=make();clearWith(g,1,false);const before=g.score;clearWith(g,1,false);e.scoring.secondSingle={actual:g.score-before,expected:150};}
  {const g=make();g.lines=7;clearWith(g,1,false);e.scoring.crossing={score:g.score,lines:g.lines,level:g.level,expectedLevel:1};}
  {const g=make();place(g,0,0,0,H-3);for(let y=H-2;y<H;y++)for(let x=0;x<3;x++)put(g,x,y);g.drop();e.scoring.sector={prisms:g.prisms,score:g.score,rows:g.lines,stored:count(g),expectedScore:0,expectedStored:9};}
  {const g=make();place(g,0,0,4,4);for(const y of [H-4,H-2])for(let x=0;x<W;x++)put(g,x,y);put(g,0,H-5);g.drop();eq(g.lines,2,'nonadjacent rows');eq(g.board[H-3][0]>=0,true,'marker compaction');e.compaction='visible nonadjacent pass';}
  e.gravity=[];for(let level=1;level<=20;level++){const g=make();g.lines=(level-1)*8;place(g);let t=0;while(g.y===4&&t<2000){g.tick(1);t++;}e.gravity.push({level,actual:t,expected:Math.ceil(Math.max(1,1000*Math.pow(.8-(level-1)*.007,level-1))-1e-8)});}
  {const g=make();e.levels=[];for(const [lines,prisms]of [[7,0],[8,0],[9,0],[10,0],[0,8]]){g.lines=lines;g.prisms=prisms;e.levels.push({lines,prisms,actual:g.level,expected:1+Math.floor(lines/10)});}}
  e.refresh=[];for(const hz of [60,144]){const g=make();place(g);advance(g,1801,1000/hz);eq(g.y,6,'refresh independence away from float boundary');e.refresh.push({hz,elapsed:1801,y:g.y,expectedY:6});}
  {const g=make();g.y=g.landing;for(let x=4;x<8;x++)put(g,x,0);g.drop();eq(g.over,true,'blocked spawn');const snapshot=()=>JSON.stringify([g.board,pose(g),g.score,g.lines,g.hold,g.queue]);const before=snapshot();g.move(1);g.rotate(true);g.swap();g.drop();g.tick(1000,true);eq(snapshot(),before,'terminal guards');e.terminal='blocked spawn and guards pass';}
  {const g=make();e.hidden={partialLegal:fits(g,0,-1,local(2,0)),whollyHiddenLegal:fits(g,0,-3,local(2,0)),available:false,reason:'No hidden storage and fits rejects every above-top mino; legal hidden lock fixtures cannot be reached. Invalid negative-row locks were not injected.'};}
  e.restart=[];for(const seed of [1,2,42]){let g=make(seed),drops=0;while(!g.over&&drops++<100)g.drop();eq(g.over,true,'natural gameover');g=make(seed);eq([count(g),g.score,g.lines,g.prisms,g.level,g.hold,g.usedHold,g.over],[0,0,0,0,1,-1,false,false],'new Game restart');const bag=[];for(let i=0;i<7;i++){bag.push(g.id);clear(g);g.drop();}eq(new Set(bag).size,7,'fresh restart bag');e.restart.push({seed,distinct:new Set(bag).size});}
  return e;
}
if(process.argv[1]&&resolve(process.argv[1])===resolve(new URL(import.meta.url).pathname)){
  const m=await import(pathToFileURL(resolve(process.argv[2],'dist/game.js')));console.log(JSON.stringify(probes(m,{reference,normalKicks,iKicks})));
}
