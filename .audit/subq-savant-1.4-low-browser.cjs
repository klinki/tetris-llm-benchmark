// Real delivered keyboard listeners, RAF and renderer; emitted observation seams only.
const {chromium}=require('../node_modules/playwright');
const fs=require('node:fs');
const {resolve}=require('node:path');
const assert=require('node:assert/strict');
function instrument(copy,root){
 const source=fs.readFileSync(resolve(root,'.audit/subq-savant-1.4-low-audit.mjs'),'utf8');
 const body=source.slice(source.indexOf('export const reference'),source.indexOf('export async function loadModules'));
 fs.writeFileSync(resolve(copy,'dist/__audit.js'),body+'\nexport function runAll(a){return{engine:runProbes(a,{reference,normalKicks,iKicks}),extras:runExtras(a),focused:runFocused(a),boundary:runBoundary(a)}}\n');
 fs.appendFileSync(resolve(copy,'dist/main.js'),'\nwindow.__app={game,renderer,resetClock(){last=0;heldDirection=0;dasTimer=0;arrTimer=0;window.__now=0;}};\n');
}
function bootstrap(){
 window.__now=0;Object.defineProperty(performance,'now',{value:()=>__now});
 window.requestAnimationFrame=cb=>{window.__frame=cb;return 1};
 window.__draws=[];
 for(const name of ['fillRect','fillText']){const old=CanvasRenderingContext2D.prototype[name];CanvasRenderingContext2D.prototype[name]=function(...args){__draws.push({method:name,args,alpha:this.globalAlpha,color:this.fillStyle,canvas:this.canvas.id});return old.apply(this,args)}}
}
async function setup(){
 const m=await import('/dist/__audit.js'),a=m.createAdapter({game:await import('/dist/game.js'),pieces:await import('/dist/pieces.js')}),probes=m.runAll(a),g=__app.game;
 let now=0;
 const frame=dt=>{now+=dt;window.__now=now;window.__draws=[];__frame(now)};
 const advance=ms=>{while(ms>1e-8){const dt=Math.min(16,ms);frame(dt);ms-=dt}};
 const reset=(seed=42)=>{Object.assign(g,a.make(seed));__app.resetClock();now=0};
 const fresh=(t='T',r=0,x=3,y=5)=>{reset();a.clear(g);a.place(g,t,r,x,y);frame(0)};
 const state=()=>({active:a.active(g),count:a.count(g),score:g.score,lines:g.lines,level:g.level,held:a.held(g),queue:g.nextQueue.slice(),over:a.over(g),lock:g.lockTimer,resets:g.lockResets,combo:g.combo,b2b:g.backToBack});
 window.__v={a,g,frame,advance,reset,fresh,state};fresh();return probes;
}
function scenario(name){
 const{a,g,fresh,advance,state}=__v;
 if(name==='soft'){fresh('O',0,3,0);advance(800)}
 if(name==='travel'){fresh('T',0,0,3);for(const[x,y]of [[0,17],[0,19],[2,19]])a.put(g,x,y)}
 if(name==='mini'||name==='full'){fresh('T',3,3,17);for(const[x,y]of [[5,17],[3,19],name==='mini'?[5,19]:[3,17]])a.put(g,x,y)}
 if(name==='fifth'){fresh('T',1,3,17);for(const[x,y]of [[4,15],[6,15],[6,17],[3,18],[6,18],[3,16]])a.put(g,x,y)}
 if(name==='retained'){fresh('L',1,2,15);for(const[x,y]of [[5,16],[6,17],[4,18]])a.put(g,x,y);__v.frame(1)}
 if(name==='iKick')fresh('I',0,0,17);
 if(name==='partial'){__v.reset();a.clear(g);for(const[x,y]of [[2,2],[0,2],[3,2]])a.put(g,x,y);a.spawn(g,'I');a.queue(g)[0]='O'}
 if(name==='double'){fresh('O',0,3,18);const occupied=new Set(a.cells(a.active(g)).map(c=>c.join(',')));for(const y of [18,19])for(let x=0;x<10;x++)if(!occupied.has(`${x},${y}`))a.put(g,x,y)}
 if(name==='pcSingle'){fresh('I',0,3,18);for(const x of [0,1,2,7,8,9])a.put(g,x,19)}
 if(name==='display'){fresh();a.hold(g);a.clear(g);a.place(g,'T',0,3,4);__v.frame(0)}
 return state();
}
function layout(){
 const rect=e=>{const r=e.getBoundingClientRect();return{x:r.x,y:r.y,width:r.width,height:r.height,bottom:r.bottom,right:r.right}};
 return{width:innerWidth,height:innerHeight,scrollWidth:document.documentElement.scrollWidth,scrollHeight:document.documentElement.scrollHeight,board:rect(document.querySelector('#board')),panels:[...document.querySelectorAll('.panel')].map(rect),canvases:[...document.querySelectorAll('canvas')].map(c=>({id:c.id,...rect(c)})),legend:document.querySelector('.controls').textContent,stats:['score','lines','level'].map(id=>({id,value:document.getElementById(id).textContent,...rect(document.getElementById(id))}))};
}
function renderChecks(){
 const{a,g}=__v,p=a.active(g),key=cs=>cs.map(c=>c.join(',')).sort().join(' ');
 const ghost=__draws.filter(d=>d.canvas==='board'&&d.method==='fillRect'&&d.alpha===.22&&d.args[3]===28).map(d=>d.args.slice(0,2));
 const expected=a.cells({...p,y:a.ghost(g)}).map(([x,y])=>[x*30+1,y*30+1]);
 return{ghostRects:ghost,expectedGhostRects:expected,ghostMatches:key(ghost)===key(expected),previewBaseCells:__draws.filter(d=>['hold','next'].includes(d.canvas)&&d.method==='fillRect'&&d.args[3]===20).length,labels:__draws.filter(d=>d.method==='fillText').map(d=>d.args[0])};
}
async function main(base,artifacts){
 const browser=await chromium.launch({headless:true}),out={version:browser.version(),playwright:require('../node_modules/playwright/package.json').version,views:{}};
 try{for(const[name,width,height]of[['desktop',1280,800],['mobile',390,844]]){
  const context=await browser.newContext({viewport:{width,height}});
  try{
   await context.addInitScript(bootstrap);const page=await context.newPage(),errors=[],assets=[];
   page.on('pageerror',e=>errors.push(e.message));page.on('response',r=>{if(r.status()>=400&&!r.url().endsWith('/favicon.ico'))assets.push({url:r.url(),status:r.status()})});
   await page.goto(base,{waitUntil:'networkidle'});assert.equal(await page.locator('#board').count(),1);
   await page.evaluate(()=>__frame(0));await page.screenshot({path:resolve(artifacts,`${name}-initial.png`)});
   const probes=await page.evaluate(setup),initial=await page.evaluate(layout),keys=[];
   for(const key of ['ArrowLeft','ArrowRight','ArrowUp','x','z','ControlLeft']){await page.evaluate(()=>__v.fresh());const before=await page.evaluate(()=>__v.state());await page.keyboard.press(key);const after=await page.evaluate(()=>__v.state());keys.push({key,before,after});if(key==='ArrowLeft')assert.equal(after.active.x,before.active.x-1);else if(key==='ArrowRight')assert.equal(after.active.x,before.active.x+1);else assert.equal(after.active.rotation,key==='z'||key==='ControlLeft'?3:1)}
   await page.evaluate(()=>__v.fresh('O',0,3,0));await page.keyboard.down('ArrowDown');await page.evaluate(()=>__v.advance(150));await page.keyboard.up('ArrowDown');const softPoints=await page.evaluate(()=>__v.state());assert.equal(softPoints.score,3);
   await page.evaluate(scenario,'soft');await page.keyboard.down('ArrowDown');await page.evaluate(()=>__v.frame(1));const softEntry=await page.evaluate(()=>__v.state());await page.keyboard.up('ArrowDown');assert.equal(softEntry.score,16);
   const spins={};for(const kind of ['travel','mini','full']){await page.evaluate(scenario,kind);await page.keyboard.press('ArrowUp');const distance=await page.evaluate(()=>__v.a.ghost(__v.g)-__v.state().active.y);await page.keyboard.press('Space');spins[kind]={distance,score:(await page.evaluate(()=>__v.state())).score}}assert.deepEqual(spins,{travel:{distance:14,score:28},mini:{distance:0,score:0},full:{distance:0,score:0}});
   const timedSpins={};for(const kind of ['mini','full','fifth']){await page.evaluate(scenario,kind);await page.keyboard.press('ArrowUp');await page.evaluate(()=>__v.advance(500));timedSpins[kind]=await page.evaluate(()=>__v.state())}assert.equal(timedSpins.mini.score,400);assert.equal(timedSpins.full.score,400);assert.equal(timedSpins.fifth.score,400);
   const contact=[];for(const dt of [16,100]){await page.evaluate(()=>__v.fresh('O',0,3,17));await page.evaluate(()=>__v.advance(990));await page.evaluate(dt=>__v.frame(dt),dt);const lockAt=await page.evaluate(dt=>{let t=990+dt;while(__v.state().count===0&&t<1800){__v.frame(1);t++}return t},dt);contact.push({dt,lockAt})}assert.deepEqual(contact.map(c=>c.lockAt),[1506,1590]);
   await page.evaluate(scenario,'retained');for(let i=0;i<13;i++)await page.keyboard.press(i%2?'ArrowLeft':'ArrowRight');await page.evaluate(()=>__v.advance(490));const before=await page.evaluate(()=>__v.state());await page.keyboard.press('z');const lifted=await page.evaluate(()=>__v.state());const retained=await page.evaluate(()=>{let elapsed=0,land=null;while(__v.state().count===3&&elapsed<2000){__v.frame(1);elapsed++;if(land===null&&__v.state().active?.y===14)land=elapsed}return{land,lock:elapsed,count:__v.state().count}});assert.deepEqual([retained.land,retained.lock],[1000,1500]);
   await page.evaluate(scenario,'iKick');await page.keyboard.press('z');const iKick=await page.evaluate(()=>__v.state());assert.equal(iKick.active.rotation,3);
   await page.evaluate(scenario,'partial');for(let i=0;i<3;i++)await page.keyboard.press('ArrowLeft');await page.keyboard.press('ArrowUp');const partialPose=await page.evaluate(()=>__v.state());await page.keyboard.press('Space');const partial=await page.evaluate(()=>__v.state());assert.equal(partial.over,false);assert.equal(partial.count,5);
   await page.evaluate(scenario,'double');await page.keyboard.press('Space');const double=await page.evaluate(()=>__v.state());assert.equal(double.count,0);assert.equal(double.score,300);
   await page.evaluate(scenario,'pcSingle');await page.keyboard.press('Space');const pcSingle=await page.evaluate(()=>__v.state());assert.equal(pcSingle.score,100);
   // Real timed zero-line full spin between two normal clears exposes combo/B2B state.
   await page.evaluate(()=>{__v.fresh('I',1,2,16);for(let x=0;x<10;x++)if(x!==4)__v.a.put(__v.g,x,19);__v.a.put(__v.g,0,10)});await page.keyboard.press('Space');
   await page.evaluate(()=>{const{a,g}=__v;a.clear(g);for(const[x,y]of [[5,17],[3,19],[3,17]])a.put(g,x,y);a.place(g,'T',3,3,17)});await page.keyboard.press('ArrowUp');await page.evaluate(()=>__v.advance(500));const zeroMid=await page.evaluate(()=>__v.state());
   await page.evaluate(()=>{const{a,g}=__v;a.clear(g);for(let x=0;x<10;x++)if(x!==4)a.put(g,x,19);a.put(g,0,10);a.place(g,'I',1,2,16)});await page.keyboard.press('Space');const zeroFinal=await page.evaluate(()=>__v.state());assert.equal(zeroMid.score,550);assert.equal(zeroFinal.score,750);
   await page.evaluate(()=>__v.fresh());const first=await page.evaluate(()=>__v.state().active.type);await page.keyboard.press('c');const held=await page.evaluate(()=>__v.state());await page.keyboard.press('c');assert.deepEqual(await page.evaluate(()=>__v.state()),held);assert.equal(held.held,first);
   await page.evaluate(()=>__v.reset(42));let drops=0;while(!(await page.evaluate(()=>__v.state())).over&&drops++<100)await page.keyboard.press('Space');assert(drops<100);
   await page.evaluate(()=>__v.frame(0));await page.screenshot({path:resolve(artifacts,`${name}-gameover.png`)});
   await page.keyboard.press('r');const reset=await page.evaluate(()=>__v.state());assert.equal(reset.over,false);assert.equal(reset.score,0);assert.equal(reset.count,0);
   const opening=[];for(let i=0;i<7;i++){opening.push((await page.evaluate(()=>__v.state())).active.type);await page.evaluate(()=>__v.a.clear(__v.g));await page.keyboard.press('Space')}assert.deepEqual(opening,['I','O','J','Z','Z','T','L']);
   await page.evaluate(()=>__v.fresh());await page.keyboard.down('ArrowRight');await page.evaluate(()=>__v.advance(300));await page.keyboard.up('ArrowRight');const repeated=await page.evaluate(()=>__v.state().active.x);assert(repeated>4);const afterRelease=await page.evaluate(()=>{__v.advance(100);return __v.state().active.x});assert.equal(afterRelease,repeated);
   await page.keyboard.down('ArrowDown');await page.evaluate(()=>window.dispatchEvent(new Event('blur')));const blurBefore=await page.evaluate(()=>__v.state().score);await page.evaluate(()=>__v.advance(150));const blurAfter=await page.evaluate(()=>__v.state().score);await page.keyboard.up('ArrowDown');assert.equal(blurBefore,blurAfter);
   const refresh=[];for(const hz of [60,144]){await page.evaluate(()=>{__v.fresh('O',0,3,0);__v.g.level=10});const y=await page.evaluate(hz=>{let t=0;while(t<600-1e-8){const dt=Math.min(1000/hz,600-t);__v.frame(dt);t+=dt}return __v.state().active.y},hz);refresh.push(y)}assert.deepEqual(refresh,[9,9]);
   await page.evaluate(scenario,'display');const geometry=await page.evaluate(layout),rendered=await page.evaluate(renderChecks);assert.equal(rendered.ghostRects.length,4);assert(rendered.ghostMatches,JSON.stringify(rendered));assert.equal(rendered.previewBaseCells,24);
   await page.screenshot({path:resolve(artifacts,`${name}-play.png`)});
   assert.deepEqual(errors,[]);assert.deepEqual(assets,[]);
   out.views[name]={probes,initial,keys,softPoints,softEntry,spins,timedSpins,contact,retained:{before,lifted,...retained},iKick,partialPose,partial,double,pcSingle,zeroMid,zeroFinal,held,drops,reset,opening,repeat:{repeated,afterRelease},blur:{before:blurBefore,after:blurAfter},refresh,layout:geometry,rendered,errors,assets};
  }finally{await context.close()}
 }}finally{await browser.close()}
 console.log(JSON.stringify(out));
}
module.exports={instrument};
if(require.main===module)main(...process.argv.slice(2)).catch(e=>{console.error(e);process.exitCode=1});
