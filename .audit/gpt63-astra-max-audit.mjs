// Independent native-engine probes. No delivered rules or spin credit are replaced.
import {reference, normalKicks, iKicks} from './opus55-efforts-audit.mjs';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
export {reference,normalKicks,iKicks};

export function adapter(m,mode){
  const high=false,W=m.WIDTH,H=m.HEIGHT,types=m.KINDS;
  const make=(seed=42)=>new m.Game(()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32));
  const local=(k,r=0)=>m.cells(k,r);
  const pose=g=>({kind:g.active.kind,r:g.active.turn,x:g.active.x,y:g.active.y});
  const native=p=>({kind:p.kind,turn:p.r,x:p.x,y:p.y});
  const fits=(g,p=pose(g))=>local(p.kind,p.r).every(([dx,dy])=>{const x=p.x+dx,y=p.y+dy;return x>=0&&x<W&&y>=-m.HIDDEN&&y<H&&!g.board[y+m.HIDDEN][x];});
  const clear=g=>g.board.forEach(row=>row.fill(null));
  const put=(g,x,y,star=false)=>g.board[y+m.HIDDEN][x]={kind:'J',star};
  const count=g=>g.board.flat().filter(Boolean).length,over=g=>g.over;
  const place=(g,kind='O',r=0,x=3,y=4)=>{g.active=native({kind,r,x,y});Object.assign(g,{fallTime:0,lockTime:0,resets:0,lastKick:null});if(!fits(g))throw Error('Illegal pose '+JSON.stringify(pose(g)));};
  const fresh=(kind='O',r=0,x=3,y=4)=>{const g=make();clear(g);place(g,kind,r,x,y);return g;};
  const move=(g,d)=>g.move(d),rotate=(g,d)=>g.rotate(d),drop=g=>g.hardDrop(),soft=g=>g.softDrop(),hold=g=>g.hold(),tick=(g,ms,soft=false)=>g.tick(ms,soft);
  const advance=(g,ms,dt=10,soft=false)=>{while(ms>1e-8){const d=Math.min(dt,ms);tick(g,d,soft);ms-=d;}};
  const queue=g=>g.queue,cells=g=>{const p=pose(g);return local(p.kind,p.r).map(([x,y])=>[x+p.x,y+p.y]);};
  return{high,W,H,types,make,local,pose,native,fits,clear,put,count,over,place,fresh,move,rotate,drop,soft,hold,tick,advance,queue,cells,gravity:m.gravityMs};
}

export function probes(m,mode,oracle,adapterFactory=adapter){
  const a=adapterFactory(m,mode),{high,W,H,types,make,local,pose,native,fits,clear,put,count,over,place,fresh,move,rotate,drop,soft,hold,tick,advance,queue,cells,gravity}=a;
  const eq=(actual,expected,name)=>{if(JSON.stringify(actual)!==JSON.stringify(expected))throw Error(name+': '+JSON.stringify({actual,expected}));};
  const key=p=>p.map(c=>c.join(',')).sort().join(';');
  const e={field:{actual:[W,H],expected:[10,20],hiddenRows:m.HIDDEN},initial:{},srs:{states:[],kickLists:[],outcomes:[],actualRotations:0}};
  {const g=make();e.initial={occupied:count(g),starBlocks:g.board.flat().filter(b=>b?.star).length,pose:pose(g)};}
  for(const kind of types)for(let r=0;r<4;r++){
    const actual=local(kind,r),expected=high?null:oracle.reference[kind][r];
    if(!high)eq(key(actual),key(expected),'canonical '+kind+r);
    e.srs.states.push({kind,r,cells:actual,count:actual.length,canonical:high?false:true});
  }
  for(const kind of types.filter(k=>high||k!=='O'))for(const tr of Object.keys(oracle.normalKicks)){
    const[from,to]=tr.split('>').map(Number),g=fresh(kind,from,3,7),actual=[];
    // Rejection-only seam enumerates candidates; no such seam is used in real outcomes.
    g.fits=p=>{actual.push([p.x-3,p.y-7]);return false;};rotate(g,(to-from+4)%4===1?1:-1);
    const expected=high?null:(kind==='I'?oracle.iKicks:oracle.normalKicks)[tr].map(([x,y])=>[x,-y||0]);
    if(!high)eq(actual,expected,'ordered kicks '+kind+tr);
    e.srs.kickLists.push({kind,tr,actual,expected});
  }
  let seed=1234;const rng=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32);
  const selected=new Set();
  for(const kind of types)for(let r=0;r<4;r++)for(const turn of [-1,1])for(let n=0;n<12;n++){
    const points=local(kind,r),xs=points.map(c=>c[0]),ys=points.map(c=>c[1]);
    const x=[-Math.min(...xs),3,W-1-Math.max(...xs)][n%3],y=[-Math.min(...ys),7,H-1-Math.max(...ys),H-6][Math.floor(n/3)];
    const g=fresh(kind,r,x,y),original=pose(g),active=new Set(cells(g).map(c=>c.join(',')));
    for(let yy=Math.max(0,y-3);yy<=Math.min(H-1,y+4);yy++)for(let xx=0;xx<W;xx++)if(!active.has(`${xx},${yy}`)&&rng()<.23)put(g,xx,yy);
    let expected=original,kick=null;
    if(!high){
      const offsets=kind==='O'?[[0,0]]:(kind==='I'?oracle.iKicks:oracle.normalKicks)[`${r}>${(r+turn+4)%4}`].map(([x,y])=>[x,-y||0]);
      for(const[i,[dx,dy]]of offsets.entries()){
        const p={kind,r:(r+turn+4)%4,x:x+dx,y:y+dy};if(fits(g,p)){expected=p;kick=i;break;}
      }
    }
    rotate(g,turn);eq(fits(g),true,'real collision-free rotation');if(!high){eq(pose(g),expected,'real SRS first fitting');if(kick!==null)selected.add(kick);}
    e.srs.actualRotations++;e.srs.outcomes.push({kind,r,turn,n,before:original,after:pose(g),expected:high?null:expected,kick});
  }
  e.srs.selectedKickIndices=[...selected].sort();
  e.bags=0;for(let s=1;s<=10;s++){const g=make(s);for(let b=0;b<10;b++){const bag=[];for(let i=0;i<7;i++){bag.push(pose(g).kind);clear(g);drop(g);eq(over(g),false,'bag gameover');}eq(bag.sort(),types.slice().sort(),'live bags');e.bags++;}}
  {const g=make(),first=pose(g).kind,next=queue(g)[0];rotate(g,1);hold(g);eq([g.held,pose(g).kind,g.canHold],[first,next,false],'first hold');const p=pose(g);hold(g);eq(pose(g),p,'double hold');clear(g);drop(g);const q=[...queue(g)];hold(g);eq([pose(g).kind,pose(g).r,g.canHold],[first,0,false],'hold retrieval');eq(queue(g),q,'hold queue');e.hold='restriction, retrieval, orientation and queue pass';}
  e.drops=[];for(const kind of types){const g=fresh(kind);put(g,4,H-4);let y=pose(g).y;while(fits(g,{...pose(g),y:y+1}))y++;eq(g.landingY(),y,'obstructed ghost');const travel=y-pose(g).y;drop(g);eq(g.score.total,2*travel,'hard points');eq(count(g),local(kind).length+1,'hard cells');e.drops.push({kind,landing:y,travel,points:g.score.total,welded:local(kind).length});}
  {const g=fresh();soft(g);eq([pose(g).y,g.score.total],[5,1],'soft row');e.soft='manual row and point pass';}
  e.softEntry=[];if(!high)for(const prior of[0,800]){const g=fresh();advance(g,prior);tick(g,1,true);e.softEntry.push({prior,y:pose(g).y,points:g.score.total});}
  // Reach the ledge laterally after accumulating ordinary fall time; blocked
  // Down must start a fresh soft interval even though no entry row can move.
  {const g=fresh('O',0,1,12);put(g,0,14);put(g,1,14);advance(g,800);move(g,-1);const blocked=soft(g),before={pose:pose(g),fallTime:g.fallTime,score:g.score.total};move(g,1);tick(g,1,true);e.blockedSoftEntry={blocked,before,after:{pose:pose(g),fallTime:g.fallTime,score:g.score.total},expected:{y:12,score:0}};}
  const base=high?'shuttle':'O',bottom=H-(high?1:2),grounded=()=>fresh(base,0,3,bottom);
  const lockAfter=(g,initial=count(g),limit=1000)=>{let t=0;while(count(g)===initial&&!over(g)&&t<limit){tick(g,1);t++;}return t;};
  e.clocks={};
  {const g=grounded();advance(g,499);eq(count(g),0,'499');tick(g,1);eq(count(g),high?3:4,'500');e.clocks.boundary='499/500 pass';}
  {const g=grounded();advance(g,490);move(g,1);e.clocks.reset=lockAfter(g);eq(e.clocks.reset,500,'ordinary reset');}
  {const g=fresh(base,0,high?0:-1,bottom);advance(g,490);eq(move(g,-1),false,'failed wall');e.clocks.failed=lockAfter(g);eq(e.clocks.failed,10,'failed wall clock');}
  {const g=grounded();advance(g,100);for(let i=0;i<15;i++)eq(move(g,i%2?-1:1),true,'15 shifts');const cap={after15:count(g),resets:g.resets};advance(g,499);cap.after499=count(g);move(g,1);tick(g,1);cap.after16Plus1=count(g);eq([cap.after15,cap.after499,cap.after16Plus1],[0,0,high?3:4],'cap grants15');e.clocks.cap=cap;}
  e.clocks.contact=[];for(const dt of[1,10,100,1000/60,1000/144]){const g=fresh(base,0,3,bottom-1);let t=0;while(!count(g)&&t<1800){tick(g,dt);t+=dt;}e.clocks.contact.push({dt,actual:Math.round(t*1e6)/1e6,expected:Math.round(Math.ceil(1500/dt-1e-8)*dt*1e6)/1e6});}
  const ledge=()=>{const g=fresh(base,0,high?0:-1,12);put(g,0,high?13:14);put(g,1,high?13:14);return g;};
  e.clocks.ledges=[];for(const exhausted of[false,true]){const g=ledge();if(exhausted)for(let i=0;i<15;i++)move(g,i%2?-1:1);advance(g,490);move(g,1);move(g,1);const departure={pose:pose(g),resets:g.resets,lockTime:g.lockTime};let t=0,land=null;while(count(g)===2&&t<10000){tick(g,1);t++;if(land===null&&pose(g).y===bottom)land=t;}e.clocks.ledges.push({exhausted,departure,land,lock:t,expectedLock:land+500,stored:count(g)});}
  {const g=ledge();for(let i=0;i<15;i++)move(g,i%2?-1:1);move(g,1);move(g,1);let t=0;while(pose(g).y<bottom&&t++<10000)tick(g,1);advance(g,400);const resets=g.resets;move(g,1);advance(g,100);e.clocks.newLowest={resets,stored:count(g),expectedStored:2};}
  {const g=ledge();for(let i=0;i<15;i++)move(g,i%2?-1:1);advance(g,400);move(g,1);advance(g,50);move(g,-1);e.clocks.sameHeightReturn={remaining:lockAfter(g),expectedRemaining:100};}
  {const g=fresh();advance(g,800);hold(g);const start=pose(g).y;advance(g,999);const before=pose(g).y;tick(g,1);eq([before,pose(g).y],[start,start+1],'hold fresh gravity');e.clocks.holdReplacement='fresh1000ms pass';}
  const clearWith=(g,n,pc,star=false)=>{
    clear(g);if(high&&n===4)return false;
    const[kind,r]=high?([null,['shuttle',0],['kite',0],['shuttle',1]][n]):([null,['I',0],['O',0],['T',1],['I',1]][n]);
    const bottomY=Math.max(...local(kind,r).map(c=>c[1])),y=H-1-bottomY;place(g,kind,r,3,y);
    const occupied=new Set(cells(g).map(c=>c.join(',')));
    for(let yy=H-n;yy<H;yy++)for(let x=0;x<W;x++)if(!occupied.has(`${x},${yy}`))put(g,x,yy,star&&x===0&&yy===H-1);
    if(!pc)put(g,0,4);drop(g);return true;
  };
  e.scoring={normal:[],perfectClear:[]};for(let n=1;n<=4;n++)for(const pc of[false,true]){const g=make(),available=clearWith(g,n,pc);e.scoring[pc?'perfectClear':'normal'].push(available?{n,actual:g.score.total,expected:(pc?[0,900,1500,2300,2800]:[0,100,300,500,800])[n],rows:g.score.lines,stored:count(g)}:{n,available:false});}
  {const g=make();clearWith(g,1,false);const before=g.score.total;clearWith(g,1,false);e.scoring.secondSingle={actual:g.score.total-before,expected:150};}
  {const g=make();g.score.lines=high?7:9;clearWith(g,1,false);e.scoring.crossing={score:g.score.total,level:g.score.level,lines:g.score.lines,expectedScore:100,expectedLevel:high?1:2};}
  {const g=make();clearWith(g,1,false,true);e.scoring.starSingle={score:g.score.total,expected:100,stars:high?null:g.stars};if(!high){clearWith(g,1,false,true);const before=g.score.total;clearWith(g,1,false,true);e.scoring.thirdStar={delta:g.score.total-before,expected:200,stored:count(g),stars:g.stars,topRows:g.board.slice(m.HIDDEN,m.HIDDEN+5).flat().filter(Boolean).length,round:g.round,markerRetained:!!g.board[m.HIDDEN+5][0],expectedStored:1};}}
  if(!high){const g=make();clearWith(g,1,false,true);clearWith(g,1,false,true);clear(g);place(g,'I',0,3,H-2);for(let x=0;x<W;x++)if(x<3||x>6)put(g,x,H-1,x===0);put(g,0,0);const incomingOpen=fits(g,{kind:queue(g)[0],r:0,x:3,y:0});drop(g);e.scoring.skyTopMarker={incomingOpenBefore:incomingOpen,over:over(g),expectedOver:false,stars:g.stars,round:g.round,markerRetained:!!g.board[m.HIDDEN+1][0],expectedMarkerRetained:true};}
  if(high)e.scoring.spins={available:false,reason:'No canonical SRS engine; kite is a native T but there is no spin history, detector, B2B or perfect-clear code. Ordinary custom scoring tested without inventing rule bodies.'};
  else{
    const spinPocket=(g,full,line)=>{clear(g);place(g,'T',3,3,H-3);for(const[x,y]of [[5,H-3],[3,H-1],full?[3,H-3]:[5,H-1]])put(g,x,y);if(line)for(const x of[0,1,2,6,7,8,9])put(g,x,H-2);eq(rotate(g,1),true,'real spin rotate');eq(pose(g),{kind:'T',r:0,x:3,y:H-3},'spin pose');eq(g.landingY(),H-3,'spin zero ghost');};
    e.scoring.spins={};for(const timed of[false,true])for(const full of[false,true])for(const line of[false,true]){const g=make();spinPocket(g,full,line);if(timed)advance(g,500);else drop(g);e.scoring.spins[`${timed?'timed':'hard'}-${full?'full':'mini'}-${line?'single':'zero'}`]={actual:g.score.total,expected:full?(line?800:400):(line?200:100)};}
    e.scoring.facings=[];for(let r=0;r<4;r++)for(const full of[false,true]){const g=fresh('T',(r+3)%4,3,H-5),fronts=[[0,1],[1,2],[2,3],[0,3]][r],corners=[[3,H-5],[5,H-5],[5,H-3],[3,H-3]],missing=full?[0,1,2,3].find(i=>!fronts.includes(i)):fronts[0];for(let i=0;i<4;i++)if(i!==missing)put(g,...corners[i]);eq(rotate(g,1),true,'facing rotate');eq(pose(g).r,r,'facing angle');advance(g,500);e.scoring.facings.push({r,full,actual:g.score.total,expected:full?400:100});}
    for(const method of['hard','soft']){const g=fresh('T',0,0,3);for(const[x,y]of[[0,H-3],[0,H-1],[2,H-1]])put(g,x,y);rotate(g,1);eq(g.landingY(),H-3,'travel ghost');if(method==='soft')for(let i=0;i<H-6;i++)soft(g);drop(g);e.scoring.spins[method+'Travel']={actual:g.score.total,expected:(H-6)*(method==='hard'?2:1)};}
    {const g=make();spinPocket(g,true,false);eq(soft(g),false,'failed soft');eq(move(g,-1),false,'failed move');drop(g);e.scoring.spins.failedActions={actual:g.score.total,expected:400};}
    {const g=fresh('T',0,3,H-3);for(const[x,y]of[[3,H-3],[5,H-3],[3,H-1]])put(g,x,y);drop(g);e.scoring.spins.noRotation={actual:g.score.total,expected:0};}
    for(const fifth of[false,true]){const g=fresh('T',1,3,H-3);for(const[x,y]of(fifth?[[4,15],[6,15],[6,17],[3,18],[6,18],[3,16]]:[[3,15],[3,17],[5,17],[3,18],[6,19]]))put(g,x,y+H-20);rotate(g,fifth?1:-1);const p=pose(g),kick=g.lastKick;drop(g);e.scoring.spins[fifth?'fifthKick':'fourthKick']={pose:p,kick,actual:g.score.total,expected:fifth?400:100};}
    {const g=fresh('T',0,3,H-3);for(let x=0;x<W;x++){if(x!==4)put(g,x,H-1);if(x<3||x>5)put(g,x,H-2);}put(g,3,H-3);rotate(g,1);rotate(g,1);drop(g);e.scoring.spins.double={actual:g.score.total,expected:1200,rows:g.score.lines};}
    {const g=make();clearWith(g,4,false);clearWith(g,4,false);e.scoring.b2bCombo={actual:g.score.total,expected:2050};}
    {const g=make();clearWith(g,4,false);clear(g);place(g,'O',0,3,0);drop(g);clearWith(g,4,true);e.scoring.b2bPC={actual:g.score.total-36,expected:5200,dropPointsRemoved:36};}
    {const g=make();clearWith(g,4,false);clearWith(g,1,false);clearWith(g,4,false);e.scoring.b2bBreak={actual:g.score.total,expected:1850};}
    {const g=make();g.score.lines=10;clearWith(g,1,false);const before=g.score.total;clearWith(g,1,false);e.scoring.level2Combo={actual:g.score.total-before,expected:300};}
    {const g=make();clearWith(g,1,false);spinPocket(g,true,false);advance(g,500);const spinScore=g.score.total;clearWith(g,1,false);e.scoring.zeroSpinCombo={spinDelta:spinScore-100,afterSingle:g.score.total-spinScore,expected:[400,100]};}
    {const g=fresh('T',0,3,0);put(g,7,2);put(g,8,2);for(let i=0;i<4;i++)eq(move(g,1),true,'partial right');eq(rotate(g,1),true,'partial real kick');eq(pose(g),{kind:'T',r:1,x:6,y:-1},'partial third kick');queue(g)[0]='I';const before=count(g);eq(g.landingY(),-1,'partial zero distance');const p=pose(g);drop(g);e.hiddenPartial={pose:p,before,after:count(g),over:over(g),expectedOver:false,expectedStored:6,incomingFits:fits(g,{kind:'I',r:0,x:3,y:0})};}
    {const g=fresh('O',0,3,-2);put(g,4,0);drop(g);e.hiddenWhole={over:over(g),expected:true};}
  }
  {const g=fresh();for(const y of[H-4,H-2])for(let x=0;x<W;x++)put(g,x,y);put(g,0,H-5);drop(g);eq(g.score.lines,2,'two nonadjacent lines');eq(!!g.board[m.HIDDEN+H-3][0],true,'marker compaction');e.compaction='visible nonadjacent pass';}
  e.gravity=[];for(let level=1;level<=20;level++){const g=fresh();g.score.lines=(level-1)*(high?8:10);let t=0;while(pose(g).y===4&&t<2000){tick(g,1);t++;}e.gravity.push({level,actual:t,helper:gravity(level),expected:Math.ceil(1000*(.8-(Math.min(level,15)-1)*.007)**(Math.min(level,15)-1)-1e-8)});}
  e.levels=[];{const g=make();for(const lines of[7,8,9,10,19,20]){g.score.lines=lines;e.levels.push({lines,actual:g.score.level,expected:1+Math.floor(lines/10)});}}
  e.refresh=[];for(const hz of[60,144]){const g=fresh();advance(g,2001,1000/hz);eq(pose(g).y,6,'refresh');e.refresh.push({hz,y:pose(g).y,expected:6});}
  {const g=fresh();g.held=high?'crown':'T';for(let x=2;x<9;x++)put(g,x,0);hold(g);eq(over(g),true,'blocked hold spawn');e.blockedHold='pass';}
  {const g=fresh();g.active.y=g.landingY();for(let x=2;x<9;x++)put(g,x,0);drop(g);eq(over(g),true,'blocked spawn');const snapshot=()=>JSON.stringify([g.board,pose(g),g.score.total,g.score.lines,g.held,queue(g)]),before=snapshot();move(g,1);rotate(g,1);hold(g);drop(g);tick(g,1000,true);eq(snapshot(),before,'terminal guards');e.terminal='blocked spawn and terminal guards pass';}
  if(high)e.hidden={negativePlacementsLegal:false,buffer:0,reason:'fits rejects above-top cells; ceiling/hidden play is part of the replaced geometry/SRS feature, not a second scoring deduction'};
  e.restart=[];for(const seed of[1,2,42]){let g=make(seed),drops=0;while(!over(g)&&drops++<100)drop(g);eq(over(g),true,'natural over');g=make(seed);eq([g.score.total,g.score.lines,g.held,g.canHold,over(g)],[0,0,null,true,false],'new Game restart');const bag=[];for(let i=0;i<7;i++){bag.push(pose(g).kind);clear(g);drop(g);}eq(new Set(bag).size,7,'restart bag');e.restart.push({seed,distinct:new Set(bag).size,initialLandscape:true});}
  return e;
}
if(process.argv[1]&&resolve(process.argv[1])===resolve(new URL(import.meta.url).pathname)){
  const mode='max',root=process.argv[2],m={};for(const file of ['game','pieces','score','sky'])Object.assign(m,await import(pathToFileURL(resolve(root,'dist/'+file+'.js'))));
  console.log(JSON.stringify(probes(m,mode,{reference,normalKicks,iKicks})));
}
