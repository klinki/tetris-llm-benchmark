// Real delivered keyboard listeners/RAF/renderers, with only observation handles.
const {chromium}=require('../node_modules/playwright');
const fs=require('node:fs');
const {resolve}=require('node:path');
const assert=require('node:assert/strict');
function instrument(copy,root,mode){
 const source=fs.readFileSync(resolve(root,'.audit/subq-savant-1.4-max-high-audit.mjs'),'utf8');
 fs.writeFileSync(resolve(copy,'dist/__audit.js'),source.slice(source.indexOf('export const reference'),source.indexOf('export async function loadModules'))+'\nexport function runAll(a){return {engine:runProbes(a,{reference,normalKicks,iKicks}),extras:runExtras(a),focused:runFocused(a)}}\n');
 fs.appendFileSync(resolve(copy,'dist/main.js'),`\nwindow.__app={game,renderer,${mode==='max'?'input,':''}resetClock(){${mode==='max'?'last':'lastTime'}=0;window.__now=0;}};\n`);
}
function bootstrap(){
 window.__now=0;Object.defineProperty(performance,'now',{value:()=>__now});
 window.requestAnimationFrame=cb=>{window.__frame=cb;return 1};
 window.__draws=[];
 for(const name of ['fill','stroke','fillText','moveTo']){const old=CanvasRenderingContext2D.prototype[name];CanvasRenderingContext2D.prototype[name]=function(...args){if(name==='moveTo')this.__auditStart=args.slice();__draws.push({method:name,args,alpha:this.globalAlpha,color:this.fillStyle,stroke:this.strokeStyle,start:this.__auditStart});return old.apply(this,args)}}
}
async function setup(mode){
 const m=await import(mode==='max'?'/dist/__audit.js':'/__audit.js'),base=mode==='max'?'/dist/':'/';
 const a=m.createAdapter({game:await import(base+'game.js'),pieces:await import(base+(mode==='max'?'piece':'pieces')+'.js'),scoring:await import(base+'scoring.js'),...(mode==='max'?{input:await import(base+'input.js')}:{})},mode);
 const probes=m.runAll(a),g=__app.game;
 let now=0;
 const frame=dt=>{now+=dt;window.__now=now;window.__draws=[];__frame(now)};
 const advance=ms=>{while(ms>1e-8){const dt=Math.min(16,ms);frame(dt);ms-=dt}};
 const reset=(seed=42)=>{Object.assign(g,a.make(seed));if(mode==='max')__app.input.handleBlur();__app.resetClock();now=0};
 const fresh=(t='T',r=0,x=3,y=5)=>{reset();a.clear(g);a.place(g,t,r,x,y);frame(0)};
 const state=()=>({active:a.active(g),count:a.count(g),score:g.score,lines:g.lines,level:g.level,held:a.held(g),queue:g.nextQueue.slice(),over:a.over(g),lock:g.lockTimer,resets:g.lockResets});
 window.__v={a,g,frame,advance,reset,fresh,state,mode};fresh();return probes;
}
function scenario(name){
 const {a,g,fresh,frame,advance,state}=__v;
 if(name==='soft'){fresh('O',0,3,0);advance(800)}
 if(name==='landing'){fresh('O',0,3,17);advance(990);frame(16);advance(483)}
 if(name==='travel'){fresh('T',0,0,3);for(const[x,y]of [[0,17],[0,19],[2,19]])a.put(g,x,y)}
 if(name==='mini'||name==='full'){fresh('T',3,3,17);for(const[x,y]of [[5,17],[3,19],name==='mini'?[5,19]:[3,17]])a.put(g,x,y)}
 if(name==='fifth'){fresh('T',1,3,17);for(const[x,y]of [[4,15],[6,15],[6,17],[3,18],[6,18],[3,16]])a.put(g,x,y)}
 if(name==='retained'){fresh('L',1,2,15);for(const[x,y]of [[5,16],[6,17],[4,18]])a.put(g,x,y);frame(1)}
 if(name==='iKick')fresh('I',0,0,17);
 if(name==='partial'){fresh('I',0,3,-1);for(const[x,y]of [[5,1],[3,1],[6,1]])a.put(g,x,y);a.queue(g)[0]='O'}
 if(name==='double'){fresh('O',0,3,18);const occupied=new Set(a.cells(a.active(g)).map(c=>c.join(',')));for(const y of [18,19])for(let x=0;x<10;x++)if(!occupied.has(`${x},${y}`))a.put(g,x,y)}
 if(name==='pcSingle'){fresh('I',0,3,18);for(const x of [0,1,2,7,8,9])a.put(g,x,19)}
 if(name==='display'){fresh();a.hold(g);a.clear(g);a.place(g,'T',0,3,4);frame(0)}
 return state();
}
function layout(){
 const rect=e=>{const r=e.getBoundingClientRect();return{x:r.x,y:r.y,width:r.width,height:r.height,bottom:r.bottom,right:r.right}};
 const c=document.querySelector('#game'),r=c.getBoundingClientRect(),v=__v;
 let board,panel,cell;
 if(v?.mode==='max'){const q=__app.renderer;cell=q.cell;board={x:r.x+q.boardX,y:r.y+q.boardY,width:10*cell,height:20*cell};panel={x:r.x+q.panelX,y:r.y+q.boardY,width:q.panelWidth,height:20*cell}}
 else {cell=r.width*30/620;board={x:r.x+r.width*20/620,y:r.y+r.height*20/640,width:r.width*300/620,height:r.height*600/640};panel={x:r.x+r.width*350/620,y:r.y,width:r.width*250/620,height:r.height}}
 return{width:innerWidth,height:innerHeight,scrollWidth:document.documentElement.scrollWidth,scrollHeight:document.documentElement.scrollHeight,canvas:rect(c),board,panel,cell,legend:document.querySelector('.controls')?.textContent??null,labels:__draws.filter(d=>d.method==='fillText').map(d=>({text:d.args[0],x:d.args[1],y:d.args[2]}))};
}
function renderChecks(){
 const{a,g,mode}=__v,p=a.active(g),r=__app.renderer;
 const strokes=__draws.filter(d=>d.method==='stroke'&&d.alpha===(mode==='max'?.3:.55));
 const labels=__draws.filter(d=>d.method==='fillText').map(d=>d.args[0]);
 const cell=mode==='max'?r.cell:30,ox=mode==='max'?r.boardX:20,oy=mode==='max'?r.boardY:20,inset=mode==='max'?Math.max(.5,cell*.12):2,radius=Math.max(2,cell*.18);
 const expected=a.cells({...p,y:a.ghost(g)}).map(([x,y])=>[ox+x*cell+inset+radius,oy+y*cell+inset]);
 const starts=strokes.map(d=>d.start),key=cs=>cs.map(c=>c.map(x=>Math.round(x*1e5)/1e5).join(',')).sort().join(' ');
 return{ghostStrokeCount:strokes.length,ghostPathStarts:starts,expectedGhostPathStarts:expected,ghostMatches:key(starts)===key(expected),expectedGhostCells:a.cells({...p,y:a.ghost(g)}),labels};
}
async function main(base,artifacts,mode){
 const browser=await chromium.launch({headless:true}),out={version:browser.version(),playwright:require('../node_modules/playwright/package.json').version,views:{}};
 try{for(const[name,width,height]of[['desktop',1280,800],['mobile',390,844]]){
  const context=await browser.newContext({viewport:{width,height}});
  try{
   await context.addInitScript(bootstrap);const page=await context.newPage(),errors=[],assets=[];
   page.on('pageerror',e=>errors.push(e.message));page.on('response',r=>{if(r.status()>=400&&!r.url().endsWith('/favicon.ico'))assets.push({url:r.url(),status:r.status()})});
   await page.goto(base,{waitUntil:'networkidle'});assert.equal(await page.locator('#game').count(),1);
   await page.evaluate(()=>__frame(0));await page.screenshot({path:resolve(artifacts,`${name}-initial.png`)});
   const probes=await page.evaluate(setup,mode),initial=await page.evaluate(layout),keys=[];
   for(const key of ['ArrowLeft','ArrowRight','ArrowUp','x','z','ControlLeft']){await page.evaluate(()=>__v.fresh());const before=await page.evaluate(()=>__v.state());await page.keyboard.press(key);const after=await page.evaluate(()=>__v.state());keys.push({key,before,after});if(key==='ArrowLeft')assert.equal(after.active.x,before.active.x-1);else if(key==='ArrowRight')assert.equal(after.active.x,before.active.x+1);else assert.equal(after.active.rotation,key==='z'||key==='ControlLeft'?3:1)}
   await page.evaluate(()=>__v.fresh('O',0,3,0));await page.keyboard.down('ArrowDown');await page.evaluate(()=>__v.advance(150));await page.keyboard.up('ArrowDown');const softPoints=await page.evaluate(()=>__v.state());assert.equal(softPoints.score,mode==='max'?4:3);
   await page.evaluate(scenario,'soft');await page.keyboard.down('ArrowDown');await page.evaluate(()=>__v.frame(1));const softEntry=await page.evaluate(()=>__v.state());await page.keyboard.up('ArrowDown');assert.equal(softEntry.score,mode==='max'?1:16);
   const spins={};for(const kind of ['travel','mini','full']){await page.evaluate(scenario,kind);await page.keyboard.press('ArrowUp');const distance=await page.evaluate(()=>__v.a.ghost(__v.g)-__v.state().active.y);await page.keyboard.press('Space');spins[kind]={distance,score:(await page.evaluate(()=>__v.state())).score}}assert.deepEqual(spins,{travel:{distance:14,score:28},mini:{distance:0,score:0},full:{distance:0,score:0}});
   const timedSpins={};for(const kind of ['mini','full','fifth']){await page.evaluate(scenario,kind);await page.keyboard.press('ArrowUp');const pose=await page.evaluate(()=>__v.state().active);await page.evaluate(()=>__v.advance(500));timedSpins[kind]={pose,score:(await page.evaluate(()=>__v.state())).score}}assert.equal(timedSpins.fifth.score,100);
   await page.evaluate(scenario,'landing');const at1489=await page.evaluate(()=>__v.state().count);await page.evaluate(()=>__v.frame(1));const at1490=await page.evaluate(()=>__v.state().count);assert.deepEqual([at1489,at1490],[0,4]);
   await page.evaluate(scenario,'retained');for(let i=0;i<13;i++)await page.keyboard.press(i%2?'ArrowLeft':'ArrowRight');await page.evaluate(()=>__v.advance(490));const before=await page.evaluate(()=>__v.state());await page.keyboard.press('z');const lifted=await page.evaluate(()=>__v.state());const retained=await page.evaluate(()=>{let elapsed=0,land=null;while(__v.state().count===3&&elapsed<2000){__v.frame(1);elapsed++;if(land===null&&__v.state().active?.y===14)land=elapsed}return{land,lock:elapsed,count:__v.state().count}});assert.deepEqual([retained.land,retained.lock],[509,1008]);
   await page.evaluate(scenario,'iKick');await page.keyboard.press('z');const iKick=await page.evaluate(()=>__v.state());assert.equal(iKick.active.rotation,mode==='max'?3:0);
   await page.evaluate(scenario,'partial');await page.keyboard.press('ArrowUp');const partialPose=await page.evaluate(()=>__v.state());await page.keyboard.press('Space');const partial=await page.evaluate(()=>__v.state());
   await page.evaluate(scenario,'double');await page.keyboard.press('Space');const double=await page.evaluate(()=>__v.state());assert.equal(double.count,mode==='max'?10:0);assert.equal(double.score,mode==='max'?300:1500);
   await page.evaluate(scenario,'pcSingle');await page.keyboard.press('Space');const pcSingle=await page.evaluate(()=>__v.state());assert.equal(pcSingle.score,mode==='max'?100:900);
   await page.evaluate(()=>__v.fresh());const first=await page.evaluate(()=>__v.state().active.type);await page.keyboard.press('c');const held=await page.evaluate(()=>__v.state());await page.keyboard.press('c');assert.deepEqual(await page.evaluate(()=>__v.state()),held);assert.equal(held.held,first);
   await page.evaluate(()=>__v.reset(42));let drops=0;while(!(await page.evaluate(()=>__v.state())).over&&drops++<100)await page.keyboard.press('Space');assert(drops<100);
   await page.evaluate(()=>__v.frame(0));await page.screenshot({path:resolve(artifacts,`${name}-gameover.png`)});
   await page.keyboard.press('r');const reset=await page.evaluate(()=>__v.state());assert.equal(reset.over,false);assert.equal(reset.score,0);assert.equal(reset.count,0);
   const opening=[];for(let i=0;i<7;i++){opening.push((await page.evaluate(()=>__v.state())).active.type);await page.evaluate(()=>__v.a.clear(__v.g));await page.keyboard.press('Space')}assert.equal(new Set(opening).size,mode==='max'?6:7);
   // Held movement and key release/blur cleanup exercise the actual main/input path.
   await page.evaluate(()=>__v.fresh());await page.keyboard.down('ArrowRight');await page.evaluate(()=>__v.advance(300));await page.keyboard.up('ArrowRight');const repeated=await page.evaluate(()=>__v.state().active.x);assert(repeated>4);const afterRelease=await page.evaluate(()=>{__v.advance(100);return __v.state().active.x});assert.equal(afterRelease,repeated);
   await page.keyboard.down('ArrowDown');await page.evaluate(()=>window.dispatchEvent(new Event('blur')));const blurBefore=await page.evaluate(()=>__v.state().score);await page.evaluate(()=>__v.advance(150));const blurAfter=await page.evaluate(()=>__v.state().score);await page.keyboard.up('ArrowDown');assert.equal(blurBefore,blurAfter);
   await page.evaluate(scenario,'display');const geometry=await page.evaluate(layout),rendered=await page.evaluate(renderChecks);assert.equal(rendered.ghostStrokeCount,4);assert(rendered.ghostMatches,JSON.stringify(rendered));
   await page.screenshot({path:resolve(artifacts,`${name}-play.png`)});
   assert.deepEqual(errors,[]);assert.deepEqual(assets,[]);
   out.views[name]={probes,initial,keys,softPoints,softEntry,spins,timedSpins,contact:{at1489,at1490,expectedLockAt:1500},retained:{before,lifted,...retained},iKick,partialPose,partial,double,pcSingle,held,drops,reset,opening,openingDistinct:new Set(opening).size,repeat:{repeated,afterRelease},blur:{before:blurBefore,after:blurAfter},layout:geometry,rendered,errors,assets};
  }finally{await context.close()}
 }}finally{await browser.close()}
 console.log(JSON.stringify(out));
}
module.exports={instrument};
if(require.main===module)main(...process.argv.slice(2)).catch(e=>{console.error(e);process.exitCode=1});
