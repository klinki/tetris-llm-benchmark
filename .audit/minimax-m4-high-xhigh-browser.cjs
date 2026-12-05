// Observes delivered RAF, keyboard handlers and canvas; rules remain unchanged.
const {chromium}=require('../node_modules/playwright');
const fs=require('node:fs');
const {resolve}=require('node:path');
const assert=require('node:assert/strict');
function instrument(copy,root,mode){
 const source=fs.readFileSync(resolve(root,'.audit/minimax-m4-high-xhigh-audit.mjs'),'utf8');
 fs.writeFileSync(resolve(copy,'dist/__audit.js'),source.slice(source.indexOf('export const reference'),source.indexOf('export async function loadModules')));
 fs.appendFileSync(resolve(copy,'dist/main.js'),`\nwindow.__app={game,renderer,input,resetClock(){${mode==='high'?'previousTime':'previous'}=0;window.__now=0;}};\n`);
}
function bootstrap(){
 window.__now=0;Object.defineProperty(performance,'now',{value:()=>__now});
 window.requestAnimationFrame=cb=>{window.__frame=cb;return 1;};
 window.__draws=[];
 for(const name of ['fillRect','strokeRect','fillText']){const old=CanvasRenderingContext2D.prototype[name];CanvasRenderingContext2D.prototype[name]=function(...args){__draws.push({canvas:this.canvas.id,method:name,args,alpha:this.globalAlpha,color:this.fillStyle});return old.apply(this,args);};}
}
async function setup(mode){
 const m=await import('/dist/__audit.js');
 const a=m.createAdapter({game:await import('/dist/game.js'),pieces:await import('/dist/tetrominoes.js')},mode);
 const engine=m.runProbes(a,m),extras=m.runExtras(a);
 const g=__app.game;
 if(mode==='xhigh')for(const k of ['score','lines','level'])Object.defineProperty(g,k,{get:()=>g.scorer[k],set:v=>g.scorer[k]=v,configurable:true});
 let now=0;
 const frame=dt=>{now+=dt;window.__now=now;window.__draws=[];__frame(now);};
 const advance=ms=>{while(ms>1e-8){const dt=Math.min(ms,16);frame(dt);ms-=dt;}};
 const reset=seed=>{const listeners=g.listeners;Object.assign(g,a.make(seed));if(listeners)g.listeners=listeners;__app.resetClock();now=0;};
 const fresh=(t='T',r=0,x=3,y=5)=>{reset(42);a.clear(g);a.place(g,t,r,x,y);frame(0);};
 const state=()=>({active:a.active(g),count:a.count(g),score:g.score,lines:g.lines,held:a.held(g),over:a.over(g),status:g.status});
 window.__v={a,g,fresh,frame,advance,state,reset,mode};fresh();return {engine,extras};
}
function scenario(name){
 const {a,g,fresh,frame,advance,state}=__v;
 if(name==='soft'){fresh('O',0,3,0);advance(800);}
 if(name==='landing'){fresh('O',0,3,17);advance(990);frame(16);advance(483);}
 if(name==='travel'){fresh('T',0,0,3);for(const[x,y]of [[0,17],[0,19],[2,19]])a.put(g,x,y);}
 if(name==='mini'||name==='full'){fresh('T',3,3,17);for(const[x,y]of [[5,17],[3,19],name==='mini'?[5,19]:[3,17]])a.put(g,x,y);}
 if(name==='single'){fresh('I',1,2,16);for(let x=0;x<10;x++)if(x!==4)a.put(g,x,19);a.put(g,0,10);}
 if(name==='noClear'){a.clear(g);a.place(g,'O',0,7,18);}
 if(name==='display'){fresh();a.hold(g);a.clear(g);a.place(g,'T',0,3,4);__app.renderer.drawnNext='';__app.renderer.drawnHold=null;frame(0);}
 if(name==='cap')fresh('O',0,3,18);
 if(name==='retained'){fresh('L',1,2,15);for(const[x,y]of [[5,16],[6,17],[4,18]])a.put(g,x,y);frame(1);}
 return state();
}
function layout(){
 const rect=e=>{const r=e.getBoundingClientRect();return {x:r.x,y:r.y,width:r.width,height:r.height,bottom:r.bottom,right:r.right};};
 return {width:innerWidth,height:innerHeight,scrollWidth:document.documentElement.scrollWidth,scrollHeight:document.documentElement.scrollHeight,scrollX,board:rect(document.querySelector('#board')),hold:rect(document.querySelector('#hold')),next:rect(document.querySelector('#next')),score:rect(document.querySelector('#score')),overlayHidden:document.querySelector('#overlay').hidden,help:document.querySelector('footer,ul').textContent};
}
function renderChecks(){
 const {a,g,mode}=__v;
 const ghost=__draws.filter(d=>d.canvas==='board'&&(mode==='high'?d.method==='strokeRect'&&d.alpha===.6:d.method==='fillRect'&&d.alpha===.28&&!d.color.startsWith('rgba'))).map(d=>d.args.slice(0,2));
 const cell=30,offset=mode==='high'?2:1,expected=a.cells({...a.active(g),y:a.ghost(g)}).map(([x,y])=>[x*cell+offset,y*cell+offset]);
 const key=cs=>cs.map(c=>c.join(',')).sort().join(' ');
 const previewBlocks=__draws.filter(d=>['hold','next'].includes(d.canvas)&&d.method==='fillRect'&&!d.color.startsWith('rgba')&&d.args[2]===d.args[3]&&d.args[2]<30).length;
 return {ghost,expected,ghostMatches:key(ghost)===key(expected),previewBlocks};
}
async function main(base,artifacts,mode){
 const browser=await chromium.launch({headless:true});const out={version:browser.version(),playwright:require('../node_modules/playwright/package.json').version,views:{}};
 const shutdown=async()=>{await browser.close();process.exit(130);};process.once('SIGTERM',shutdown);process.once('SIGINT',shutdown);
 try{for(const[name,width,height]of [['desktop',1280,800],['mobile',390,844]]){
  const context=await browser.newContext({viewport:{width,height}});
  try{
   await context.addInitScript(bootstrap);const page=await context.newPage(),errors=[],assets=[];
   page.on('pageerror',e=>errors.push(e.message));page.on('response',r=>{if(r.status()>=400&&!r.url().endsWith('/favicon.ico'))assets.push({url:r.url(),status:r.status()});});
   await page.goto(base,{waitUntil:'networkidle'});assert.equal(await page.locator('#board').count(),1);
   // Screenshot before audit accessors or fixture setup, exercising the original served startup.
   await page.evaluate(()=>__frame(0));const initial=await page.evaluate(layout);await page.screenshot({path:resolve(artifacts,`${name}-initial.png`),fullPage:true});
   const probes=await page.evaluate(setup,mode),keys=[];
   for(const key of ['ArrowLeft','ArrowRight','ArrowUp','x','z','ControlLeft']){await page.evaluate(()=>__v.fresh());const before=await page.evaluate(()=>__v.state());await page.keyboard.press(key);const after=await page.evaluate(()=>__v.state());keys.push({key,before,after});if(key==='ArrowLeft')assert.equal(after.active.x,before.active.x-1);else if(key==='ArrowRight')assert.equal(after.active.x,before.active.x+1);else assert.equal(after.active.rotation,key==='z'||key==='ControlLeft'?3:1);}
   await page.evaluate(()=>__v.fresh('O',0,3,0));await page.keyboard.down('ArrowDown');await page.evaluate(()=>__v.advance(150));await page.keyboard.up('ArrowDown');const softPoints=await page.evaluate(()=>__v.state());assert.equal(softPoints.score,3);assert.equal(softPoints.active.y,3);
   const softEntry={};for(const paused of [false,true]){await page.evaluate(scenario,'soft');if(paused)await page.keyboard.press('p');await page.keyboard.down('ArrowDown');if(paused)await page.keyboard.press('p');await page.evaluate(()=>__v.frame(1));softEntry[paused?'paused':'normal']=await page.evaluate(()=>__v.state());await page.keyboard.up('ArrowDown');assert.equal(softEntry[paused?'paused':'normal'].score,16);}
   const spins={};for(const kind of ['travel','mini','full']){await page.evaluate(scenario,kind);await page.keyboard.press('ArrowUp');const distance=await page.evaluate(()=>__v.a.ghost(__v.g)-__v.state().active.y);await page.keyboard.press('Space');spins[kind]={distance,score:(await page.evaluate(()=>__v.state())).score};}assert.deepEqual(spins,{travel:{distance:14,score:128},mini:{distance:0,score:100},full:{distance:0,score:400}});
   await page.evaluate(scenario,'landing');const at1489=await page.evaluate(()=>__v.state().count);await page.evaluate(()=>__v.frame(1));const at1490=await page.evaluate(()=>__v.state().count);await page.evaluate(()=>__v.advance(10));const at1500=await page.evaluate(()=>__v.state().count);assert.deepEqual([at1489,at1490,at1500],mode==='high'?[0,4,4]:[0,0,4]);
   await page.evaluate(scenario,'cap');for(let i=0;i<15;i++)await page.keyboard.press(i%2?'ArrowLeft':'ArrowRight');await page.evaluate(()=>__v.frame(1));const capAt1=await page.evaluate(()=>__v.state().count);assert.equal(capAt1,mode==='high'?0:4);
   await page.evaluate(scenario,'retained');for(let i=0;i<13;i++)await page.keyboard.press(i%2?'ArrowLeft':'ArrowRight');await page.evaluate(()=>__v.advance(490));const before=await page.evaluate(()=>({state:__v.state(),clock:__v.g.lockTimer,resets:__v.g.lockResets}));await page.keyboard.press('z');const lifted=await page.evaluate(()=>({state:__v.state(),clock:__v.g.lockTimer,resets:__v.g.lockResets}));const retained=await page.evaluate(()=>{let elapsed=0,land=null;while(__v.state().count===3&&elapsed<2000){__v.frame(1);elapsed++;if(land===null&&__v.state().active?.y===14)land=elapsed;}return {land,lock:elapsed,count:__v.state().count};});
   await page.evaluate(scenario,'single');await page.keyboard.press('Space');await page.evaluate(()=>{if(__v.g.status==='clearing')__v.advance(250);});const beforeCombo=await page.evaluate(()=>__v.state());await page.evaluate(scenario,'noClear');await page.keyboard.press('Space');const afterCombo=await page.evaluate(()=>__v.state());assert.equal(afterCombo.score-beforeCombo.score,0);
   await page.evaluate(()=>__v.fresh());const beforeHold=await page.evaluate(()=>__v.state());await page.keyboard.press('c');const held=await page.evaluate(()=>__v.state());await page.keyboard.press('c');assert.deepEqual(await page.evaluate(()=>__v.state()),held);assert.equal(held.held,beforeHold.active.type);
   await page.keyboard.press('p');const paused=await page.evaluate(()=>__v.state());await page.keyboard.press('Space');await page.evaluate(()=>__v.advance(1000));assert.deepEqual(await page.evaluate(()=>__v.state()),paused);await page.keyboard.press('p');
   await page.evaluate(()=>__v.reset(42));let drops=0;while(!(await page.evaluate(()=>__v.state())).over&&drops++<100){await page.keyboard.press('Space');await page.evaluate(()=>{if(__v.g.status==='clearing')__v.advance(250);});}assert(drops<100);
   await page.keyboard.press('r');const reset=await page.evaluate(()=>__v.state());assert.equal(reset.over,false);assert.equal(reset.score,0);assert.equal(reset.count,0);
   const opening=[];for(let i=0;i<7;i++){opening.push((await page.evaluate(()=>__v.state())).active.type);await page.evaluate(()=>__v.a.clear(__v.g));await page.keyboard.press('Space');}assert.equal(new Set(opening).size,7);
   await page.evaluate(scenario,'display');const geometry=await page.evaluate(layout),rendered=await page.evaluate(renderChecks);
   assert(rendered.ghostMatches,JSON.stringify(rendered));assert.equal(rendered.previewBlocks,mode==='high'?24:16);
   await page.screenshot({path:resolve(artifacts,`${name}.png`),fullPage:true});
   await page.keyboard.press('p');await page.evaluate(()=>__v.frame(0));await page.screenshot({path:resolve(artifacts,`${name}-paused.png`),fullPage:true});
   assert.deepEqual(errors,[]);assert.deepEqual(assets,[]);
   out.views[name]={probes,initial,keys,softPoints,softEntry,spins,contact:{at1489,at1490,at1500,expectedLockAt:1500},capAt1,retained:{before,lifted,...retained},noClearCombo:{before:beforeCombo,after:afterCombo,expectedDelta:0},held,paused,drops,reset,opening,openingDistinct:new Set(opening).size,layout:geometry,rendered,errors,assets};
  }finally{await context.close();}
 }}finally{await browser.close();process.removeListener('SIGTERM',shutdown);process.removeListener('SIGINT',shutdown);}
 console.log(JSON.stringify(out));
}
module.exports={instrument};
if(require.main===module)main(...process.argv.slice(2)).catch(e=>{console.error(e);process.exitCode=1;});
