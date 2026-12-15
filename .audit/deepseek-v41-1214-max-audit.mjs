// Independent audit; native actions only, no injected spin credit or rule replacements.
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
export const reference = {
  I: [
    [[0, 1], [1, 1], [2, 1], [3, 1]], [[2, 0], [2, 1], [2, 2], [2, 3]],
    [[0, 2], [1, 2], [2, 2], [3, 2]], [[1, 0], [1, 1], [1, 2], [1, 3]],
  ],
  J: [
    [[0, 0], [0, 1], [1, 1], [2, 1]], [[1, 0], [2, 0], [1, 1], [1, 2]],
    [[0, 1], [1, 1], [2, 1], [2, 2]], [[1, 0], [1, 1], [0, 2], [1, 2]],
  ],
  L: [
    [[2, 0], [0, 1], [1, 1], [2, 1]], [[1, 0], [1, 1], [1, 2], [2, 2]],
    [[0, 1], [1, 1], [2, 1], [0, 2]], [[0, 0], [1, 0], [1, 1], [1, 2]],
  ],
  O: Array.from({ length: 4 }, () => [[1, 0], [2, 0], [1, 1], [2, 1]]),
  S: [
    [[1, 0], [2, 0], [0, 1], [1, 1]], [[1, 0], [1, 1], [2, 1], [2, 2]],
    [[1, 1], [2, 1], [0, 2], [1, 2]], [[0, 0], [0, 1], [1, 1], [1, 2]],
  ],
  T: [
    [[1, 0], [0, 1], [1, 1], [2, 1]], [[1, 0], [1, 1], [2, 1], [1, 2]],
    [[0, 1], [1, 1], [2, 1], [1, 2]], [[1, 0], [0, 1], [1, 1], [1, 2]],
  ],
  Z: [
    [[0, 0], [1, 0], [1, 1], [2, 1]], [[2, 0], [1, 1], [2, 1], [1, 2]],
    [[0, 1], [1, 1], [1, 2], [2, 2]], [[1, 0], [0, 1], [1, 1], [0, 2]],
  ],
};

// Independent published SRS offsets: positive Y points up; normalize the run below.
export const normalKicks = {
  '0>1': [[0, 0], [-1, 0], [-1, 1], [0, -2], [-1, -2]],
  '1>0': [[0, 0], [1, 0], [1, -1], [0, 2], [1, 2]],
  '1>2': [[0, 0], [1, 0], [1, -1], [0, 2], [1, 2]],
  '2>1': [[0, 0], [-1, 0], [-1, 1], [0, -2], [-1, -2]],
  '2>3': [[0, 0], [1, 0], [1, 1], [0, -2], [1, -2]],
  '3>2': [[0, 0], [-1, 0], [-1, -1], [0, 2], [-1, 2]],
  '3>0': [[0, 0], [-1, 0], [-1, -1], [0, 2], [-1, 2]],
  '0>3': [[0, 0], [1, 0], [1, 1], [0, -2], [1, -2]],
};
export const iKicks = {
  '0>1': [[0, 0], [-2, 0], [1, 0], [-2, -1], [1, 2]],
  '1>0': [[0, 0], [2, 0], [-1, 0], [2, 1], [-1, -2]],
  '1>2': [[0, 0], [-1, 0], [2, 0], [-1, 2], [2, -1]],
  '2>1': [[0, 0], [1, 0], [-2, 0], [1, -2], [-2, 1]],
  '2>3': [[0, 0], [2, 0], [-1, 0], [2, 1], [-1, -2]],
  '3>2': [[0, 0], [-2, 0], [1, 0], [-2, -1], [1, 2]],
  '3>0': [[0, 0], [1, 0], [-2, 0], [1, -2], [-2, 1]],
  '0>3': [[0, 0], [-1, 0], [2, 0], [-1, 2], [2, -1]],
};

export function adapter(m,mode){
  const high=false,W=10,H=20,types=m.PIECE_TYPES;
  const make=(seed=42)=>{const rng=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32);return new m.TetrisEngine({rng});};
  const local=(k,r=0)=>m.SHAPES[k][r].map(c=>[...c]);
  const pose=g=>g.active?{...g.active}:null;
  const fits=(g,p=g.active)=>p&&local(p.type,p.rotation).every(([dx,dy])=>{const x=p.x+dx,y=p.y+dy;return x>=0&&x<W&&y<H&&(y<0||!g.board[y][x]);});
  const clear=g=>g.board.forEach(row=>row.fill(null)),put=(g,x,y)=>g.board[y][x]='J',count=g=>g.board.flat().filter(Boolean).length,over=g=>g.gameOver;
  const place=(g,type='O',rotation=0,x=3,y=4)=>{g.active={type,rotation,x,y};Object.assign(g,{gravityTimer:0,lockTimer:0,lockResets:0,lastActionWasRotation:false,lastKickIndex:-1,softDropping:false});if(!fits(g))throw Error('Illegal pose '+JSON.stringify(pose(g)));};
  const fresh=(...args)=>{const g=make();clear(g);place(g,...args);return g;};
  const move=(g,d)=>d===1?g.moveRight():g.moveLeft(),rotate=(g,d)=>d===1?g.rotateCW():g.rotateCCW(),drop=g=>{const distance=g.getGhostY()-g.active.y;g.hardDrop();return distance;},soft=g=>{const y=g.active.y;g.setSoftDrop(true);g.setSoftDrop(false);return g.active.y!==y;},hold=g=>g.hold(),tick=(g,ms,soft=false)=>{if(soft)g.setSoftDrop(true);g.update(ms);};
  const advance=(g,ms,dt=10,soft=false)=>{while(ms>1e-8){const d=Math.min(dt,ms);tick(g,d,soft);ms-=d;}};
  const queue=g=>g.queue,ghost=g=>g.getGhostY(),cells=g=>local(g.active.type,g.active.rotation).map(([x,y])=>[x+g.active.x,y+g.active.y]);
  const restart=g=>g.restart();
  return{high,W,H,types,make,local,pose,fits,clear,put,count,over,place,fresh,move,rotate,drop,soft,hold,tick,advance,queue,ghost,cells,restart};
}
export function probes(m,mode,oracle,adapterFactory=adapter){
  const a=adapterFactory(m,mode),{high,W,H,types,make,local,pose,fits,clear,put,count,over,place,fresh,move,rotate,drop,soft,hold,tick,advance,queue,ghost,cells,restart}=a;
  const eq=(actual,expected,name)=>{if(JSON.stringify(actual)!==JSON.stringify(expected))throw Error(name+': '+JSON.stringify({actual,expected}));};
  const key=p=>p.map(c=>c.join(',')).sort().join(';');
  const e={field:{visible:[10,20],storedRows:H,hiddenRows:high?1:0},srs:{states:0,kickLists:0,actualRotations:0,outcomes:[]}};
  for(const type of types)for(let r=0;r<4;r++){eq(key(local(type,r).map(([x,y])=>[x+(!high&&type==='O'?1:0),y])),key(oracle.reference[type][r]),'state '+type+r);e.srs.states++;}
  eq(new Set(Object.values(m.COLORS??m.PIECE_COLORS)).size,7,'colors');
  for(const type of types.filter(k=>k!=='O'))for(const tr of Object.keys(oracle.normalKicks)){
    const [from,to]=tr.split('>').map(Number),native=m.getWallKicks(type,from,to).map(([x,y])=>[x,-y||0]);
    eq(native,(type==='I'?oracle.iKicks:oracle.normalKicks)[tr],'kick '+type+tr);e.srs.kickLists++;
  }
  let seed=1234;const rng=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32),selected=new Set();
  for(const type of types)for(let r=0;r<4;r++)for(const turn of [-1,1])for(let n=0;n<12;n++){
    const points=local(type,r),xs=points.map(c=>c[0]),ys=points.map(c=>c[1]);
    const x=[-Math.min(...xs),3,W-1-Math.max(...xs)][n%3],y=[-Math.min(...ys),7,H-1-Math.max(...ys),H-6][Math.floor(n/3)];
    const g=fresh(type,r,x,y),original=pose(g),active=new Set(cells(g).map(c=>c.join(',')));
    for(let yy=Math.max(0,y-3);yy<=Math.min(H-1,y+4);yy++)for(let xx=0;xx<W;xx++)if(!active.has(`${xx},${yy}`)&&rng()<.23)put(g,xx,yy);
    let expected=original,kick=null;
    const offsets=type==='O'?[[0,0]]:(type==='I'?oracle.iKicks:oracle.normalKicks)[`${r}>${(r+turn+4)%4}`].map(([x,y])=>[x,-y||0]);
    for(const[i,[dx,dy]]of offsets.entries()){const p={type,rotation:(r+turn+4)%4,x:x+dx,y:y+dy};if(fits(g,p)){expected=p;kick=i;break;}}
    rotate(g,turn);eq(fits(g),true,'rotation safe');eq(pose(g),expected,'first fitting');if(kick!==null)selected.add(kick);e.srs.actualRotations++;e.srs.outcomes.push({type,r,turn,n,before:original,after:pose(g),kick});
  }
  e.srs.selectedKickIndices=[...selected].sort();
  e.bags=0;for(let s=1;s<=10;s++){const g=make(s);for(let b=0;b<10;b++){const bag=[];for(let i=0;i<7;i++){bag.push(pose(g).type);clear(g);drop(g);eq(over(g),false,'bag gameover');}eq(bag.sort(),types.slice().sort(),'live bag');e.bags++;}}
  {const g=make(),first=pose(g).type,next=queue(g)[0];rotate(g,1);hold(g);eq([g.heldPiece,pose(g).type,g.canHold],[first,next,false],'hold');const p=pose(g);hold(g);eq(pose(g),p,'double hold');clear(g);drop(g);const q=[...queue(g)];hold(g);eq([pose(g).type,pose(g).rotation,g.canHold],[first,0,false],'retrieval');eq(queue(g),q,'hold queue');e.hold='restriction/retrieval/orientation/queue pass';}
  e.drops=[];for(const type of types){const g=fresh(type);put(g,4,H-4);let y=pose(g).y;while(fits(g,{...pose(g),y:y+1}))y++;eq(ghost(g),y,'ghost');const travel=y-pose(g).y;drop(g);eq(g.score,2*travel,'hard points');eq(count(g),5,'hard cells');e.drops.push({type,landing:y,travel,points:g.score});}
  {const g=fresh();soft(g);eq([pose(g).y,g.score],[5,1],'soft');}
  e.softEntry=[];for(const prior of[0,800]){const g=fresh();advance(g,prior);g.setSoftDrop(true);const immediate={y:pose(g).y,points:g.score};tick(g,1);e.softEntry.push({prior,immediate,y:pose(g).y,points:g.score,expectedY:5,expectedPoints:1});eq([pose(g).y,g.score],[5,1],'soft entry');}
  const bottom=H-2,grounded=()=>fresh('O',0,3,bottom);
  const lockAfter=(g,initial=count(g),limit=2000)=>{let t=0;while(count(g)===initial&&!over(g)&&t<limit){tick(g,1);t++;}return t;};
  e.clocks={};
  {const g=grounded();advance(g,499);eq(count(g),0,'499');tick(g,1);eq(count(g),4,'500');e.clocks.boundary='499/500 pass';}
  {const g=grounded();advance(g,490);move(g,1);e.clocks.reset=lockAfter(g);eq(e.clocks.reset,500,'reset');}
  {const g=fresh('O',0,high?-1:0,bottom);advance(g,490);eq(move(g,-1),false,'failed wall');e.clocks.failed=lockAfter(g);eq(e.clocks.failed,10,'failed clock');}
  {const g=grounded();for(let i=0;i<15;i++)eq(move(g,i%2?-1:1),true,'15 shifts');advance(g,499);const resets=g.lockResets;move(g,1);tick(g,1);eq(count(g),4,'cap15');e.clocks.cap={resets,stored:count(g)};}
  e.clocks.contact=[];for(const dt of[1,10,100,1000/60,1000/144]){const g=fresh('O',0,3,bottom-1);let t=0;while(!count(g)&&t<1800){tick(g,dt);t+=dt;}e.clocks.contact.push({dt,actual:Math.round(t*1e6)/1e6,expected:Math.round(Math.ceil(1500/dt-1e-8)*dt*1e6)/1e6});}
  const ledge=()=>{const g=fresh('O',0,high?-1:0,12);put(g,0,14);put(g,1,14);return g;};
  e.clocks.ledges=[];for(const exhausted of[false,true]){const g=ledge();if(exhausted)for(let i=0;i<15;i++)move(g,i%2?-1:1);advance(g,490);move(g,1);move(g,1);const departure={pose:pose(g),resets:g.lockResets,lockTime:g.lockTimer};let t=0,land=null;while(count(g)===2&&t<10000){tick(g,1);t++;if(land===null&&pose(g).y===bottom)land=t;}e.clocks.ledges.push({exhausted,departure,land,lock:t,expectedLock:land+500,stored:count(g)});}
  {const g=ledge();for(let i=0;i<15;i++)move(g,i%2?-1:1);advance(g,400);move(g,1);advance(g,50);move(g,-1);e.clocks.sameHeightReturn={remaining:lockAfter(g),expectedRemaining:100};}
  // Recent Neon xhigh calibration: real fourth kick returns above the old lowest origin.
  {const g=fresh('L',1,2,H-5);for(const[x,y]of[[5,H-4],[6,H-3],[4,H-2]])put(g,x,y);tick(g,1);for(let i=0;i<15;i++)eq(move(g,i%2?-1:1),true,'retained15');advance(g,490);eq(rotate(g,-1),true,'retained real fourth kick');const airborne={pose:pose(g),resets:g.lockResets,lockTime:g.lockTimer,kick:g.lastKickIndex};let descentMs=0;while(pose(g).y===airborne.pose.y&&descentMs<2000){tick(g,1);descentMs++;}const landed={pose:pose(g),resets:g.lockResets,lockTime:g.lockTimer};e.clocks.liftReturn={airborne,descentMs,landed,remaining:lockAfter(g),expectedRemaining:10};}
  {const g=fresh();advance(g,800);hold(g);const start=pose(g).y;advance(g,999);const before=pose(g).y;tick(g,1);eq([before,pose(g).y],[start,start+1],'hold fresh gravity');e.clocks.holdReplacement='fresh1000ms pass';}
  const clearWith=(g,n,pc)=>{clear(g);const[type,r]=[null,['I',0],['O',0],['T',1],['I',1]][n];const y=H-1-Math.max(...local(type,r).map(c=>c[1]));place(g,type,r,3,y);const occ=new Set(cells(g).map(c=>c.join(',')));for(let yy=H-n;yy<H;yy++)for(let x=0;x<W;x++)if(!occ.has(`${x},${yy}`))put(g,x,yy);if(!pc)put(g,0,4);drop(g);};
  const spinPocket=(g,full,line)=>{clear(g);place(g,'T',3,3,H-3);for(const[x,y]of[[5,H-3],[3,H-1],full?[3,H-3]:[5,H-1]])put(g,x,y);if(line)for(const x of[0,1,2,6,7,8,9])put(g,x,H-2);eq(rotate(g,1),true,'real spin rotate');eq(pose(g),{type:'T',rotation:0,x:3,y:H-3},'spin pose');eq(ghost(g),H-3,'spin zero ghost');};
  e.scoring={normal:[],perfectClear:[],spins:{}};
  for(let n=1;n<=4;n++)for(const pc of[false,true]){const g=make();clearWith(g,n,pc);e.scoring[pc?'perfectClear':'normal'].push({n,actual:g.score,expected:(pc?[0,900,1500,2300,2800]:[0,100,300,500,800])[n],rows:g.lines,stored:count(g)});}
  for(const timed of[false,true])for(const full of[false,true])for(const line of[false,true]){const g=make();spinPocket(g,full,line);if(timed)advance(g,500);else drop(g);e.scoring.spins[`${timed?'timed':'hard'}-${full?'full':'mini'}-${line?'single':'zero'}`]={actual:g.score,expected:full?(line?800:400):(line?200:100)};}
  for(const method of['hard','soft']){const g=fresh('T',0,0,3);for(const[x,y]of[[0,H-3],[0,H-1],[2,H-1]])put(g,x,y);rotate(g,1);eq(ghost(g),H-3,'travel ghost');if(method==='soft')for(let i=0;i<H-6;i++)soft(g);const travel=ghost(g)-pose(g).y;drop(g);e.scoring.spins[method+'Travel']={travel,actual:g.score,expected:(H-6)*(method==='hard'?2:1)};}
  {const g=fresh('T',0,0,3);for(const[x,y]of[[0,H-3],[0,H-1],[2,H-1]])put(g,x,y);for(let x=0;x<W;x++)if(x!==1&&x!==2)put(g,x,H-2);rotate(g,1);const travel=ghost(g)-pose(g).y;drop(g);e.scoring.spins.hardTravelSingle={travel,actual:g.score,expected:100+2*travel};}
  {const g=make();spinPocket(g,true,false);eq(soft(g),false,'failed soft');eq(move(g,-1),false,'failed move');drop(g);e.scoring.spins.failedActions={actual:g.score,expected:400};}
  {const g=fresh('T',0,3,H-3);for(const[x,y]of[[3,H-3],[5,H-3],[3,H-1]])put(g,x,y);drop(g);e.scoring.spins.noRotation={actual:g.score,expected:0};}
  for(const fifth of[false,true]){const g=fresh('T',1,3,H-3);for(const[x,y]of(fifth?[[4,15],[6,15],[6,17],[3,18],[6,18],[3,16]]:[[3,15],[3,17],[5,17],[3,18],[6,19]]))put(g,x,y+H-20);rotate(g,fifth?1:-1);const p=pose(g),kick=g.lastKickIndex;drop(g);e.scoring.spins[fifth?'fifthKick':'fourthKick']={pose:p,kick,actual:g.score,expected:fifth?400:100};}
  {const g=fresh('T',0,3,H-3);for(let x=0;x<W;x++){if(x!==4)put(g,x,H-1);if(x<3||x>5)put(g,x,H-2);}put(g,3,H-3);rotate(g,1);rotate(g,1);drop(g);e.scoring.spins.double={actual:g.score,expected:1200,rows:g.lines};}
  {const g=fresh('T',0,4,H-5);const target=new Set(local('T',1).map(([x,y])=>`${x+3},${y+H-3}`));for(let y=H-3;y<H;y++)for(let x=0;x<W;x++)if(!target.has(`${x},${y}`))put(g,x,y);put(g,4,H-5);eq(fits(g),true,'triple source legal');eq(rotate(g,1),true,'triple real rotate');eq(pose(g),{type:'T',rotation:1,x:3,y:H-3},'triple fifth');const kick=g.lastKickIndex;drop(g);e.scoring.spins.triple={actual:g.score,expected:1600,rows:g.lines,kick};}
  for(const full of[false,true]){const g=make();clearWith(g,4,false);spinPocket(g,full,true);const before=g.score;drop(g);e.scoring[full?'b2bFull':'b2bMini']={actual:g.score-before,expected:(full?1200:300)+50,backToBack:g.backToBack};}
  e.scoring.facings=[];for(let r=0;r<4;r++)for(const full of[false,true]){const g=fresh('T',(r+3)%4,3,H-5),fronts=[[0,1],[1,2],[2,3],[0,3]][r],corners=[[3,H-5],[5,H-5],[5,H-3],[3,H-3]],missing=full?[0,1,2,3].find(i=>!fronts.includes(i)):fronts[0];for(let i=0;i<4;i++)if(i!==missing)put(g,...corners[i]);eq(fits(g),true,'facing source legal');eq(rotate(g,1),true,'facing rotate');eq(pose(g).rotation,r,'facing angle');advance(g,500);e.scoring.facings.push({r,full,actual:g.score,expected:full?400:100});}
  {const g=make();clearWith(g,4,false);clearWith(g,4,false);e.scoring.b2bCombo={actual:g.score,expected:2050};}
  {const g=make();clearWith(g,4,false);clear(g);place(g,'O',0,3,0);const travel=drop(g);clearWith(g,4,true);e.scoring.b2bPC={actual:g.score-2*travel,expected:5200,dropPointsRemoved:2*travel};}
  {const g=make();clearWith(g,4,false);clearWith(g,1,false);clearWith(g,4,false);e.scoring.b2bBreak={actual:g.score,expected:1850};}
  {const g=make();g.lines=10;g.level=2;clearWith(g,1,false);const before=g.score;clearWith(g,1,false);e.scoring.level2Combo={actual:g.score-before,expected:300};}
  {const g=make();clearWith(g,1,false);spinPocket(g,true,false);advance(g,500);const before=g.score;clearWith(g,1,false);e.scoring.zeroSpinCombo={spinDelta:before-100,afterSingle:g.score-before,expected:[400,100]};}
  {const g=fresh('T',0,3,0);put(g,7,2);put(g,8,2);for(let i=0;i<4;i++)eq(move(g,1),true,'partial right');eq(rotate(g,1),true,'partial kick');eq(pose(g),{type:'T',rotation:1,x:6,y:-1},'partial pose');queue(g)[0]='I';const before=count(g);eq(ghost(g),-1,'partial distance');const p=pose(g);drop(g);e.hiddenPartial={pose:p,before,after:count(g),over:over(g),expectedOver:false,expectedStored:6,incomingFits:fits(g,{type:'I',rotation:0,x:3,y:0})};}
  // High's row0 is hidden: an O at y=-1 straddles the allocated top but is entirely invisible.
  for(const y of[-2,high?-1:-2]){const g=fresh('O',0,high?6:7,y);put(g,7,y+2);queue(g)[0]='I';drop(g);e['hiddenWhole'+y]={over:over(g),stored:count(g),expectedOver:true,incomingFits:fits(g,{type:'I',rotation:0,x:3,y:0})};}
  // Distinguish the hard-drop flag loss from the underlying timed classifier.
  e.scoring.timedAdvanced={};
  for(const fifth of[false,true]){const g=fresh('T',1,3,H-3);for(const[x,y]of(fifth?[[4,15],[6,15],[6,17],[3,18],[6,18],[3,16]]:[[3,15],[3,17],[5,17],[3,18],[6,19]]))put(g,x,y);eq(rotate(g,fifth?1:-1),true,'timed advanced rotate');eq(ghost(g),pose(g).y,'timed advanced grounded');const kick=g.lastKickIndex;advance(g,500);e.scoring.timedAdvanced[fifth?'fifthKick':'fourthKick']={kick,actual:g.score,expected:fifth?400:100};}
  {const g=fresh('T',0,3,H-3);for(let x=0;x<W;x++){if(x!==4)put(g,x,H-1);if(x<3||x>5)put(g,x,H-2);}put(g,3,H-3);rotate(g,1);rotate(g,1);eq(ghost(g),pose(g).y,'timed double grounded');advance(g,500);e.scoring.timedAdvanced.double={actual:g.score,expected:1200,rows:g.lines};}
  {const g=fresh('T',0,4,H-5),target=new Set(local('T',1).map(([x,y])=>`${x+3},${y+H-3}`));for(let y=H-3;y<H;y++)for(let x=0;x<W;x++)if(!target.has(`${x},${y}`))put(g,x,y);put(g,4,H-5);eq(rotate(g,1),true,'timed triple rotate');eq(ghost(g),pose(g).y,'timed triple grounded');const kick=g.lastKickIndex;advance(g,500);e.scoring.timedAdvanced.triple={actual:g.score,expected:1600,rows:g.lines,kick};}
  for(const full of[false,true]){const g=make();clearWith(g,4,false);spinPocket(g,full,true);const before=g.score;advance(g,500);e.scoring.timedAdvanced[full?'b2bFull':'b2bMini']={actual:g.score-before,expected:(full?1200:300)+50,backToBack:g.backToBack};}
  {const g=fresh('O',0,2,12);put(g,0,14);put(g,1,14);advance(g,800);move(g,-1);g.setSoftDrop(true);move(g,1);tick(g,1);e.blockedSoftEntry={pose:pose(g),score:g.score,expectedY:12,expectedScore:0};eq([pose(g).y,g.score],[12,0],'blocked soft entry');}
  e.gravity=[];for(let level=1;level<=20;level++){const g=fresh();g.lines=(level-1)*10;g.level=level;let t=0;while(pose(g).y===4&&t<2000){tick(g,1);t++;}e.gravity.push({level,actual:t,helper:m.gravityIntervalMs(level),expected:Math.ceil(1000*(.8-(level-1)*.007)**(level-1)-1e-8)});}
  e.crossings=[];for(const lines of[8,9,18,19]){const g=make();g.lines=lines;g.level=1+Math.floor(lines/10);clearWith(g,1,false);e.crossings.push({before:lines,level:g.level,lines:g.lines,score:g.score,expectedScore:100*(1+Math.floor(lines/10))});}
  {const g=fresh();for(const y of[H-4,H-2])for(let x=0;x<W;x++)put(g,x,y);put(g,0,H-5);drop(g);eq(g.lines,2,'nonadjacent lines');eq(!!g.board[H-3][0],true,'compaction');e.compaction='nonadjacent pass';}
  {const g=fresh();g.heldPiece='T';for(let x=2;x<9;x++)put(g,x,0);hold(g);eq(over(g),true,'blocked hold');e.blockedHold='pass';}
  {const g=fresh();g.active.y=ghost(g);for(const y of[0,1])for(let x=2;x<9;x++)put(g,x,y);drop(g);eq(over(g),true,'blocked spawn');const snap=()=>JSON.stringify([g.board,pose(g),g.score,g.lines,g.heldPiece,queue(g)]),before=snap();move(g,1);rotate(g,1);hold(g);drop(g);tick(g,1000,true);eq(snap(),before,'terminal');e.terminal='blocked spawn and guards pass';restart(g);eq([g.score,g.lines,g.level,g.heldPiece,g.canHold,over(g),count(g)],[0,0,1,null,true,false,0],'restart');e.restart='state/board cleared';const bag=[];for(let i=0;i<7;i++){bag.push(pose(g).type);clear(g);drop(g);}eq(new Set(bag).size,7,'restart bag');e.restartBag=7;}
  return e;
}
if(process.argv[1]&&resolve(process.argv[1])===resolve(new URL(import.meta.url).pathname)){
  const m=await import(pathToFileURL(resolve(process.argv[2],'dist/game/index.js')));console.log(JSON.stringify(probes(m,'max',{reference,normalKicks,iKicks})));
}
