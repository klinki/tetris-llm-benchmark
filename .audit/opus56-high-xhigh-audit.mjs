// Adapters normalize access and report whether real void actions changed the pose.
// Game rule bodies, collision results, spin eligibility and scoring remain intact.
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {reference, normalKicks, iKicks} from './deepseek-v41-1214-low-high-audit.mjs';
export {reference, normalKicks, iKicks};
export function adapter(m,mode){
  const high=mode==='high',types=[...m.PIECE_TYPES];
  const size=type=>type==='I'?4:type==='O'?2:3;
  const make=(seed=42)=>new m.Game(()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32));
  const normalize=q=>high?{...q}:{...q,y:40-size(q.type)-q.y};
  // This reflection is its own inverse; O uses its delivered cropped 2×2 box.
  const native=q=>normalize(q);
  const p=g=>normalize(high?g.active:g.piece),pose=g=>({...p(g)});
  const local=(type,r=0)=>(high?m.shapeOf(type,r):m.shapeCells(type,r)).map(([x,y])=>[x,high?y:size(type)-1-y]);
  const cells=(g,q=p(g))=>local(q.type,q.rotation).map(([x,y])=>[x+q.x,y+q.y]);
  const get=(g,x,y)=>g.board.rows[high?y:39-y][x],put=(g,x,y,type='J')=>{g.board.rows[high?y:39-y][x]=type;};
  const clear=g=>g.board.rows.forEach(row=>row.fill(null));
  const count=g=>g.board.rows.flat().filter(Boolean).length;
  const fits=(g,q=p(g))=>cells(g,q).every(([x,y])=>x>=0&&x<10&&y>=0&&y<40&&!get(g,x,y));
  const soft=(g,on)=>{if(high)g.setSoftDrop(on);else g.softDropping=on;};
  const landed=(g,on)=>{if(!high)g.hasLanded=on;};
  const place=(g,type='O',rotation=0,x=3,y=24)=>{
    g[high?'active':'piece']=native({type,rotation,x,y});
    Object.assign(g,{fallProgress:0,lockTimer:0,lockResets:0,lastKick:null,softDropping:false});
    g[high?'lowestRow':'lowestY']=high?y:native({type,rotation,x,y}).y;
    landed(g,!fits(g,{...p(g),y:y+1}));
    if(!fits(g))throw Error('Illegal pose '+JSON.stringify(pose(g)));
  };
  const fresh=(...args)=>{const g=make();clear(g);place(g,...args);return g;};
  const advance=(g,ms,step=10)=>{while(ms>1e-8){const dt=Math.min(step,ms);g.update(dt);ms-=dt;}};
  const score=g=>high?g.score:g.scoreboard.score,lines=g=>high?g.lines:g.scoreboard.lines,setLines=(g,n)=>{if(high)g.lines=n;else g.scoreboard.lines=n;};
  const queue=g=>high?g.next:g.queue.peek(5),nextI=g=>{queue(g);(high?g.bag.queue:g.queue.pieces)[0]='I';};
  const over=g=>g.phase===(high?'over':'gameOver'),ghost=g=>normalize(high?g.ghost:g.ghost());
  const interval=g=>(high?m.gravityInterval:m.gravityMs)(high?g.level:g.scoreboard.level);
  const action=(g,name,value)=>{const before=JSON.stringify(pose(g));g[name](value);return JSON.stringify(pose(g))!==before;};
  const move=(g,dx)=>action(g,'move',dx),rotate=(g,dir)=>action(g,'rotate',dir);
  const restart=g=>{if(high)return make();g.restart();return g;};
  const kicks=(type,from,to)=>(high?m.kicksFor:m.kickTests)(type,from,(to-from+4)%4===1?1:-1).map(([x,y])=>[x,high?y:-y||0]);
  const snapshot=g=>({pose:pose(g),score:score(g),lines:lines(g),level:high?g.level:g.scoreboard.level,held:g.held,canHold:g.canHold,over:over(g),count:count(g),lockTimer:g.lockTimer,lockResets:g.lockResets});
  return{high,rotate,types,make,p,pose,local,cells,get,put,clear,count,fits,place,fresh,advance,score,lines,setLines,queue,nextI,over,ghost,interval,move,soft,restart,landed,kicks,snapshot};
}
export function probes(m,mode,oracle,adapterFactory=adapter) {
  const a=adapterFactory(m,mode),{high,rotate,types,make,p,pose,local,cells,get,put,clear,count,fits,place,fresh,advance,score,lines,setLines,queue,nextI,over,ghost,interval,move,soft,restart,landed,kicks,snapshot}=a;
  const eq=(actual,expected,name)=>{if(JSON.stringify(actual)!==JSON.stringify(expected))throw Error(name+': '+JSON.stringify({actual,expected}));};
  const key=coords=>coords.map(c=>c.join(',')).sort().join(';');
  const e={field:{visible:[10,20],storedRows:40,hiddenRows:20},srs:{states:0,kickLists:0,actualRotations:0,selectedKickIndices:[]}};
  for(const type of types)for(let r=0;r<4;r++){
    eq(key(local(type,r).map(([x,y])=>[x+(type==='O'?1:0),y])),key(oracle.reference[type][r]),'state '+type+r);e.srs.states++;
  }
  for(const type of types.filter(k=>k!=='O'))for(const tr of Object.keys(oracle.normalKicks)){
    const [from,to]=tr.split('>').map(Number);
    eq(kicks(type,from,to).map(([x,y])=>[x,-y||0]),(type==='I'?oracle.iKicks:oracle.normalKicks)[tr],'kick '+type+tr);e.srs.kickLists++;
  }
  let seed=1234;const rng=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32),selected=new Set();
  for(const type of types)for(let r=0;r<4;r++)for(const turn of [-1,1])for(let n=0;n<12;n++){
    const points=local(type,r),xs=points.map(c=>c[0]),ys=points.map(c=>c[1]);
    const x=[-Math.min(...xs),3,9-Math.max(...xs)][n%3],y=[20-Math.min(...ys),27,39-Math.max(...ys),34][Math.floor(n/3)];
    const g=fresh(type,r,x,y),original=pose(g),active=new Set(cells(g).map(c=>c.join(',')));
    for(let yy=Math.max(0,y-3);yy<=Math.min(39,y+4);yy++)for(let xx=0;xx<10;xx++)if(!active.has(`${xx},${yy}`)&&rng()<.23)put(g,xx,yy);
    let expected=original,kick=null;
    {
      const offsets=type==='O'?[[0,0]]:(type==='I'?oracle.iKicks:oracle.normalKicks)[`${r}>${(r+turn+4)%4}`].map(([x,y])=>[x,-y||0]);
      for(const[i,[dx,dy]]of offsets.entries()){const q={type,rotation:(r+turn+4)%4,x:x+dx,y:y+dy};if(fits(g,q)){expected=q;kick=i;break;}}
    }
    rotate(g,turn);eq(fits(g),true,'rotation safe');eq(pose(g),expected,'first fitting');if(kick!==null)selected.add(kick);e.srs.actualRotations++;
  }
  e.srs.selectedKickIndices=[...selected].sort();
  e.spawns=[];{const g=make();for(let i=0;i<7;i++){const cs=cells(g),xs=cs.map(c=>c[0]),ys=cs.map(c=>c[1]);const span=Math.max(...xs)-Math.min(...xs)+1;eq(Math.min(...xs),Math.floor((10-span)/2),'centered spawn');eq(Math.max(...ys),20,'immediate visible entry');if(!e.spawns.some(q=>q.type===p(g).type))e.spawns.push({type:p(g).type,pose:pose(g),cells:cs});clear(g);g.hardDrop();}}eq(e.spawns.length,7,'all spawn types sampled');
  e.bags=0;for(let s=1;s<=10;s++){const g=make(s);for(let b=0;b<10;b++){const bag=[];for(let i=0;i<7;i++){bag.push(p(g).type);clear(g);g.hardDrop();eq(over(g),false,'bag gameover');}eq(bag.sort(),types.slice().sort(),'live bag');e.bags++;}}
  {const g=make(),first=p(g).type,next=queue(g)[0];rotate(g,1);g.hold();eq([g.held,p(g).type,g.canHold],[first,next,false],'hold');const before=pose(g);g.hold();eq(pose(g),before,'restricted hold');clear(g);g.hardDrop();const q=[...queue(g)];g.hold();eq([p(g).type,p(g).rotation,g.canHold],[first,0,false],'retrieval');eq(queue(g),q,'retrieval queue');e.hold='first/restricted/retrieval/orientation/queue pass';}
  e.drops=[];for(const type of types){const g=fresh(type);put(g,4,36);let y=p(g).y;while(fits(g,{...p(g),y:y+1}))y++;eq(ghost(g).y,y,'independent ghost');const travel=y-p(g).y,expected=cells(g,{...p(g),y});g.hardDrop();eq(score(g),2*travel,'hard points');for(const[x,yy]of expected)eq(get(g,x,yy),type,'hard cells');e.drops.push({type,landing:y,travel,points:score(g)});}
  e.softEntry=[];for(const prior of[0,800]){const g=fresh();advance(g,prior);const before=p(g).y;soft(g,true);g.update(1);eq([p(g).y-before,score(g)],[high?1:0,high?1:0],'soft entry');e.softEntry.push({prior,rows:p(g).y-before,points:score(g),expectedRows:high?1:0});}
  {const g=fresh();soft(g,true);g.update(0);advance(g,150);eq([p(g).y,score(g)],[high?28:27,high?4:3],'soft rate');e.soft='20x rate and exact points pass';}
  const grounded=()=>fresh('O',0,3,38);
  const lockAfter=(g,initial=count(g),limit=3000)=>{let t=0;while(count(g)===initial&&!over(g)&&t<limit){g.update(1);t++;}return t;};
  e.clocks={};
  {const g=grounded();advance(g,499);eq(count(g),0,'499');g.update(1);eq(count(g),4,'500');e.clocks.boundary='499/500 pass';}
  {const g=grounded();advance(g,490);move(g,1);eq(lockAfter(g),500,'reset');e.clocks.reset=500;}
  {const g=fresh('O',0,0,38);advance(g,490);eq(move(g,-1),false,'failed wall');eq(lockAfter(g),10,'failed clock');e.clocks.failed=10;}
  {const g=grounded();for(let i=0;i<15;i++){advance(g,10);move(g,i%2?-1:1);}e.clocks.cap={after15:snapshot(g)};g.update(1);e.clocks.cap.after1=snapshot(g);e.clocks.cap.expectedCountAfter1=0;eq(count(g),4,'known early fifteenth cap');}
  e.clocks.contact=[];for(const dt of[1,10,100,1000/60,1000/144]){const g=fresh('O',0,3,37);let t=0,contact;while(!count(g)&&t<1900){g.update(dt);t+=dt;if(contact===undefined&&p(g).y===38)contact=t;}e.clocks.contact.push({dt,contact,lockAt:Math.round(t*1e6)/1e6,expectedAtLeast:1500});if(t<1500-1e-6)throw Error('Early contact lock');}
  {const g=fresh('O',0,0,32);put(g,0,34);place(g,'O',0,0,32);advance(g,490);move(g,1);eq(p(g).y,32,'ledge starts');g.update(20);eq(count(g),1,'no airborne weld');let t=20;while(p(g).y<38&&t<7000){g.update(1);t++;}const landed=snapshot(g);eq(lockAfter(g),500,'new lower row grants delay');e.clocks.lower={landed,delay:500};}
  // Clock setup is necessary here: the separately reproduced early-cap defect
  // prevents naturally waiting 490 ms after the fifteenth reset.
  {const g=fresh('L',1,3,35);for(const[x,y]of[[5,36],[6,37],[4,38]])put(g,x,y);Object.assign(g,{lockTimer:490,lockResets:15});landed(g,true);eq(rotate(g,-1),true,'lifted rotate');eq(pose(g),{type:'L',rotation:0,x:3,y:33},'fourth kick lifts');const airborne=snapshot(g);advance(g,999);eq([p(g).y,g.lockTimer,g.lockResets],[33,high?0:490,high?16:15],'retained airborne clock / cap manifestation');const beforeContact=snapshot(g);g.update(1);eq(count(g),3,'airborne recontact defers lock to next update');const after=snapshot(g);g.update(1);eq(count(g),7,'same cap condition on recontact');e.clocks.lift={airborne,beforeContact,after,afterRecontact:snapshot(g),elapsed:1000,expectedTimer:490,expectedCount:3,expectedCountAfterRecontact:3};}
  {const g=fresh('O',0,0,32);put(g,0,34);place(g,'O',0,0,32);g.update(1);for(let i=0;i<14;i++)eq(move(g,i%2?-1:1),true,'ledge14');advance(g,490);eq(move(g,1),true,'ledge15');const airborne=snapshot(g);let t=0;while(p(g).y<38&&t<7000){g.update(1);t++;}eq([g.lockTimer,g.lockResets],[0,0],'new lowest restores exhausted budget');eq(lockAfter(g),500,'new lowest full delay');e.clocks.exhaustedLower={airborne,landingAfter:t,fullDelay:500};}
  {const g=grounded();advance(g,490);const start=pose(g);move(g,1);move(g,-1);eq(pose(g),start,'same-height return');eq(lockAfter(g),500,'same-height reset delay');e.clocks.sameHeight='successful actions reset; pose return does not restore budget';}

  {const g=fresh();advance(g,800);g.hold();const before=p(g).y;advance(g,999);eq(p(g).y,before,'hold fresh clock');g.update(1);eq(p(g).y,before+1,'hold 1000');e.clocks.hold='fresh gravity pass';}
  const clearWith=(g,n,perfect=false)=>{
    clear(g);const type=n===1||n===4?'I':n===2?'O':'T',r=n===1||n===2?0:1;
    const x=3,y=n===1?38:n===2?38:40-n,q={type,rotation:r,x,y};
    const holes=new Set(cells(g,q).map(c=>c.join(',')));
    for(let yy=40-n;yy<40;yy++)for(let xx=0;xx<10;xx++)if(!holes.has(`${xx},${yy}`))put(g,xx,yy);
    if(!perfect)put(g,0,29);
    place(g,type,r,x,y);g.hardDrop();
  };
  // Downward kicks reach a new row without using the gravity descent helper.
  {const g=fresh('T',0,4,35);const holes=new Set(local('T',1).map(([x,y])=>`${x+3},${y+37}`));
    for(let y=37;y<40;y++)for(let x=0;x<10;x++)if(!holes.has(`${x},${y}`))put(g,x,y);put(g,4,35);place(g,'T',0,4,35);
    for(let i=0;i<12;i++){advance(g,10);eq(move(g,i%2?-1:1),true,'pre-kick shift');}
    const before=snapshot(g);eq(rotate(g,1),true,'lower kick');const after=snapshot(g),observations=[];eq([p(g).rotation,p(g).x,p(g).y],[1,3,37],'downward fifth kick');eq(g.lockResets,high?1:13,'observed lower-kick budget');
    for(let i=0;i<3;i++){const success=rotate(g,i%2?1:-1);g.update(1);observations.push({success,state:snapshot(g)});}
    eq([score(g),lines(g),count(g)],high?[0,0,27]:[1600,3,1],'downward-kick rotation loop');e.clocks.lowerKick={before,after,observations,expectedBudgetAfterLower:0,expectedLinesAfterLoop:0};
    if(high){
      // Continue alternating back to the same lowest row. Reaching it again
      // is not a new low and must not manufacture a fresh reset allowance.
      let moves=3;
      while(count(g)===27&&moves<20){eq(rotate(g,moves%2?1:-1),true,'lower-loop shift');g.update(1);moves++;}
      eq(moves,14,'one reset spent by lower kick');eq([lines(g),score(g)],[3,1600],'lower-loop lock');
      e.clocks.lowerKick.fourteenFurther={moves,after:snapshot(g),expectedCount:27,expectedLines:0};
    }
  }
  e.scoring={normal:[],perfect:[],spins:[]};
  for(let n=1;n<=4;n++){const g=make();clearWith(g,n);eq([score(g),lines(g)],[ [0,100,300,500,800][n],n],'normal');e.scoring.normal.push(score(g));const pc=make();clearWith(pc,n,true);eq(score(pc),[0,900,1500,2300,2800][n],'perfect');eq(count(pc),0,'perfect empty');e.scoring.perfect.push(score(pc));}
  const spinPocket=(g,full,line)=>{clear(g);put(g,5,37);put(g,3,39);put(g,full?3:5,full?37:39);if(line)for(const x of[0,1,2,6,7,8,9])put(g,x,38);place(g,'T',3,3,37);eq(rotate(g,1),true,'spin CW');eq(ghost(g).y,37,'zero travel');};
  for(const full of[false,true])for(const line of[false,true])for(const timed of[false,true]){const g=make();spinPocket(g,full,line);if(timed)advance(g,500);else g.hardDrop();const expected=full?(line?800:400):(line?200:100);eq(score(g),expected,'integrated spin');e.scoring.spins.push({full,line,timed,actual:score(g),expected});}
  {const g=fresh('T',0,0,23);for(const[x,y]of[[0,37],[0,39],[2,39]])put(g,x,y);rotate(g,1);eq(ghost(g).y,37,'travel ghost');g.hardDrop();eq(score(g),28,'HD-SPIN-1');e.scoring.travel={actual:28,expected:28};}
  {const g=fresh('T',1,3,37);for(const[x,y]of[[4,35],[6,35],[6,37],[3,38],[6,38],[3,36]])put(g,x,y);eq(rotate(g,1),true,'fifth CW');eq(pose(g),{type:'T',rotation:2,x:4,y:35},'fifth pose');g.hardDrop();eq(score(g),400,'fifth full promotion');e.scoring.fifthKick={actual:score(g),expected:400};}
  {const g=make();clearWith(g,4);clearWith(g,4);eq(score(g),2050,'b2b combo');e.scoring.b2bCombo=2050;}
  {const g=make();clearWith(g,4);clear(g);place(g,'O',0,0,38);g.hardDrop();clearWith(g,4,true);eq(score(g),5200,'b2b PC');e.scoring.b2bPC=5200;}
  {const g=make();clearWith(g,4);clearWith(g,1);clearWith(g,4);eq(score(g),1850,'b2b break');e.scoring.b2bBreak=1850;}
  {const g=make();setLines(g,10);clearWith(g,1);const before=score(g);clearWith(g,1);eq(score(g)-before,300,'level 2 combo');e.scoring.level2Combo=300;}
  {const g=make();spinPocket(g,false,true);g.hardDrop();const before=score(g);spinPocket(g,false,true);g.hardDrop();eq(score(g)-before,350,'mini b2b');e.scoring.miniB2B=350;}
  {const g=make();clearWith(g,1);spinPocket(g,true,false);g.hardDrop();const before=score(g);clearWith(g,1);eq(score(g)-before,100,'no-line spin breaks combo');e.scoring.comboBreak=100;}
  {const g=fresh('T',0,0,23);for(const[x,y]of[[0,37],[0,39],[2,39]])put(g,x,y);rotate(g,1);soft(g,true);g.update(0);advance(g,700);eq(p(g).y,37,'soft spin travel destination');g.hardDrop();eq(score(g),14,'manual soft cancels rotation credit');e.scoring.softTravel={actual:14,expected:14};}
  {const g=make();spinPocket(g,true,false);eq(move(g,-1),false,'failed shift');soft(g,true);g.update(0);g.hardDrop();eq(score(g),400,'failed actions preserve spin');e.scoring.failedActions=400;}
  {const g=fresh('T',0,3,37);for(const[x,y]of[[3,37],[5,37],[3,39]])put(g,x,y);g.hardDrop();eq(score(g),0,'no rotation no spin');e.scoring.noRotation=0;}
  {const g=fresh('T',0,3,37);for(let x=0;x<10;x++){if(x!==4)put(g,x,39);if(x<3||x>5)put(g,x,38);}put(g,3,37);rotate(g,1);rotate(g,1);g.hardDrop();eq([score(g),lines(g)],[1200,2],'full double');e.scoring.double=1200;}
  {const g=fresh('T',0,4,35);const holes=new Set(local('T',1).map(([x,y])=>`${x+3},${y+37}`));for(let y=37;y<40;y++)for(let x=0;x<10;x++)if(!holes.has(`${x},${y}`))put(g,x,y);put(g,4,35);eq(fits(g),true,'triple source');eq(rotate(g,1),true,'triple real turn');eq(pose(g),{type:'T',rotation:1,x:3,y:37},'triple fifth kick');g.hardDrop();eq([score(g),lines(g)],[1600,3],'full triple');e.scoring.triple=1600;}
  for(let r=0;r<4;r++)for(const full of[false,true]){const g=fresh('T',(r+3)%4,3,35),fronts=[[0,1],[1,2],[2,3],[0,3]][r],corners=[[3,35],[5,35],[5,37],[3,37]],missing=full?[0,1,2,3].find(i=>!fronts.includes(i)):fronts[0];for(let i=0;i<4;i++)if(i!==missing)put(g,...corners[i]);eq(rotate(g,1),true,'facing real turn');eq(p(g).rotation,r,'facing rotation');advance(g,500);eq(score(g),full?400:100,'spin facing');}
  e.scoring.facings='full and mini zero-line spins in all four facings pass';
  {const g=fresh();for(const y of[36,38])for(let x=0;x<10;x++)put(g,x,y);put(g,0,35);g.hardDrop();eq(lines(g),2,'nonadjacent clear');eq(get(g,0,37),'J','nonadjacent shift');e.compaction='nonadjacent rows pass';}
  e.scoring.table=[];for(const spin of['none','mini','full'])for(let n=0;n<(spin==='none'?5:spin==='mini'?3:4);n++){
    const expected={none:[0,100,300,500,800],mini:[100,200,400],full:[400,800,1200,1600]}[spin][n];
    const lock={lines:n,tSpin:spin,level:1,perfectClear:false},chain={combo:-1,backToBack:false};
    let actual;if(high)actual=m.scoreLock({...lock,combo:0,backToBackReady:false}).points;else{const s=new m.Scoreboard();s.addLock(n,spin,false);actual=s.score;}
    eq(actual,expected,'scorer table');e.scoring.table.push({spin,n,actual});
  }
  e.crossings=[];for(const start of[8,9,18,19]){const g=make();setLines(g,start);clearWith(g,1);eq(score(g),100*(1+Math.floor(start/10)),'old-level scoring');e.crossings.push(snapshot(g));}
  e.gravity=[];for(let level=1;level<=20;level++){const g=fresh();setLines(g,(level-1)*10);let t=0;while(p(g).y===24&&t<2000){g.update(1);t++;}const expected=1000*(.8-(level-1)*.007)**(level-1);eq(interval(g),expected,'gravity helper');eq(t,Math.ceil(expected-1e-8),'gravity boundary');e.gravity.push({level,actual:t,expected:Math.ceil(expected-1e-8)});}
  {const g=fresh('T',0,3,20);put(g,7,22);put(g,8,22);for(let i=0;i<4;i++)eq(move(g,1),true,'partial right');eq(rotate(g,1),true,'partial kick');eq(pose(g),{type:'T',rotation:1,x:6,y:19},'partial pose');nextI(g);eq(ghost(g).y,19,'partial ghost');g.hardDrop();eq(over(g),false,'partial not lockout');eq(count(g),6,'partial retention');e.hiddenPartial='native moves/kick/lock retains four cells and continues';}
  {const g=fresh('T',0,0,18);put(g,2,20);put(g,3,21);put(g,4,21);eq(rotate(g,1),true,'hidden CW');eq(rotate(g,-1),true,'hidden CCW');move(g,-1);move(g,-1);nextI(g);const before=pose(g);eq(cells(g).every(([,y])=>y<20),true,'wholly hidden');eq(ghost(g).y,p(g).y,'hidden zero distance');g.hardDrop();eq(over(g),true,'whole lockout');eq(fits(g,{type:'I',rotation:0,x:3,y:18}),true,'incoming open');e.hiddenWhole={before,after:snapshot(g),incomingFits:true};}
  {const g=make();for(const y of[18,19])for(let x=2;x<9;x++)put(g,x,y);g.hold();eq(over(g),true,'blocked hold');e.blockedHold='pass';}
  {let g=fresh('O',0,3,38);for(const y of[18,19])for(let x=2;x<9;x++)put(g,x,y);g.hardDrop();eq(over(g),true,'blocked spawn');const before=JSON.stringify(snapshot(g));move(g,1);rotate(g,1);g.hold();g.hardDrop();g.update(1000);eq(JSON.stringify(snapshot(g)),before,'terminal guards');restart(g);const reset=restart(g);eq([score(reset),lines(reset),reset.held,reset.canHold,over(reset),count(reset)],[0,0,null,true,false,0],'restart');e.restart='blocked spawn/terminal guards/reset pass';}
  return e;
}
if(process.argv[1]&&resolve(process.argv[1])===resolve(new URL(import.meta.url).pathname)){
 const root=process.argv[2],mode=process.argv[3],m={};for(const file of['game','pieces','board',...(mode==='high'?['bag','scoring']:['pieceQueue','scoreboard'])])Object.assign(m,await import(pathToFileURL(resolve(root,'dist/'+file+'.js'))));console.log(JSON.stringify(probes(m,mode,{reference,normalKicks,iKicks})));
}
