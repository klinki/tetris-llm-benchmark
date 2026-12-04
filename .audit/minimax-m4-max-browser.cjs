// Actual Chromium keyboard and render checks; no game/input/renderer rule bodies replaced.
const {chromium}=require('../node_modules/playwright');
const fs=require('node:fs');
const {resolve}=require('node:path');
const assert=require('node:assert/strict');
function instrument(copy,root){
 const source=fs.readFileSync(resolve(root,'.audit/minimax-m4-max-audit.mjs'),'utf8');
 fs.writeFileSync(resolve(copy,'dist/__audit.js'),source.slice(source.indexOf('export const reference'),source.indexOf('export async function loadModules')));
 const main=resolve(copy,'dist/main.js');
 fs.appendFileSync(main,'\nwindow.__app={game,renderer,input,resetClock(){previous=0;window.__now=0;}};\n');
}
function bootstrap(){
 window.__now=0;Object.defineProperty(performance,'now',{value:()=>__now});
 window.requestAnimationFrame=cb=>{window.__frame=cb;return 1;};
 window.__draws=[];
 for(const name of ['fillRect','strokeRect','fillText']){const old=CanvasRenderingContext2D.prototype[name];CanvasRenderingContext2D.prototype[name]=function(...args){__draws.push({method:name,args,alpha:this.globalAlpha,color:this.fillStyle});return old.apply(this,args);};}
}
async function setup(){
 const m=await import('/dist/__audit.js');
 const a=m.createAdapter({game:await import('/dist/game.js'),pieces:await import('/dist/pieces.js'),srs:await import('/dist/srs.js')});
 const engine=m.runProbes(a,m),extras=m.runExtras(a); // Compare outside the browser with the same asserted Node evidence.
 let now=0;
 const frame=dt=>{now+=dt;window.__now=now;window.__draws=[];__frame(now);};
 const advance=ms=>{while(ms>1e-8){const dt=Math.min(ms,16);frame(dt);ms-=dt;}};
 const fresh=(t='T',r=0,x=3,y=5)=>{Object.assign(__app.game,a.make());__app.resetClock();now=0;a.clear(__app.game);a.place(__app.game,t,r,x,y);frame(0);};
 const state=()=>({active:a.active(__app.game),count:a.count(__app.game),score:__app.game.score,lines:__app.game.lines,held:a.held(__app.game),over:a.over(__app.game),paused:__app.game.paused});
 window.__v={a,g:__app.game,fresh,frame,advance,state};fresh();return {engine,extras};
}
function scenario(name){
 const {a,g,fresh,frame,advance,state}=__v;
 if(name==='soft'){fresh('O',0,3,0);advance(800);}
 if(name==='landing'){fresh('O',0,3,17);advance(990);frame(16);advance(483);}
 if(name==='travel'){fresh('T',0,0,3);for(const[x,y]of [[0,17],[0,19],[2,19]])a.put(g,x,y);}
 if(name==='mini'||name==='full'){fresh('T',3,3,17);for(const[x,y]of [[5,17],[3,19],name==='mini'?[5,19]:[3,17]])a.put(g,x,y);}
 if(name==='single'){fresh('I',1,2,16);for(let x=0;x<10;x++)if(x!==4)a.put(g,x,19);a.put(g,0,10);}
 if(name==='noClear'){a.clear(g);a.place(g,'O',0,7,18);}
 if(name==='display'){fresh();a.hold(g);a.clear(g);a.place(g,'T',0,3,4);frame(0);}
 return state();
}
function layout(){
 const rect=e=>{const r=e.getBoundingClientRect();return {x:r.x,y:r.y,width:r.width,height:r.height,bottom:r.bottom,right:r.right};};
 return {width:innerWidth,height:innerHeight,scrollWidth:document.documentElement.scrollWidth,scrollHeight:document.documentElement.scrollHeight,canvas:rect(document.querySelector('canvas')),help:rect(document.querySelector('p')),text:document.querySelector('p').textContent,draws:__draws};
}
function renderChecks(){
 const {a,g}=__v,cell=parseFloat(document.querySelector('canvas').style.width)/22;
 const expected=a.cells({...a.active(g),y:a.ghost(g)}).map(([x,y])=>[(6+x)*cell+Math.max(1,cell*.04)+1,(1+y)*cell+Math.max(1,cell*.04)+1]);
 const actual=__draws.filter(d=>d.method==='strokeRect'&&Math.abs(d.alpha-.75)<.01).map(d=>d.args.slice(0,2));
 const key=cs=>cs.map(c=>c.map(x=>Math.round(x*1000)/1000).join(',')).sort().join(' ');
 const previewBlocks=__draws.filter(d=>d.method==='fillRect'&&!d.color.startsWith('rgba')&&d.alpha===1&&d.args[2]===d.args[3]&&d.args[2]<cell&&(d.args[0]<6*cell||d.args[0]>16*cell)).length;
 return {cell,expected,actual,ghostMatches:key(actual)===key(expected),previewBlocks};
}
async function main(base,artifacts){
 const browser=await chromium.launch({headless:true});const out={version:browser.version(),playwright:require('../node_modules/playwright/package.json').version,views:{}};
 const shutdown=async()=>{await browser.close();process.exit(130);};process.once('SIGTERM',shutdown);process.once('SIGINT',shutdown);
 try{for(const[name,width,height]of [['desktop',1280,800],['mobile',390,844]]){
  const context=await browser.newContext({viewport:{width,height}});
  try{
   await context.addInitScript(bootstrap);const page=await context.newPage(),errors=[],assets=[];
   page.on('pageerror',e=>errors.push(e.message));page.on('response',r=>{if(r.status()>=400&&!r.url().endsWith('/favicon.ico'))assets.push({url:r.url(),status:r.status()});});
   await page.goto(base,{waitUntil:'networkidle'});assert.equal(await page.locator('#game').count(),1);
   const probes=await page.evaluate(setup);
   const keys=[];
   for(const key of ['ArrowLeft','ArrowRight','ArrowUp','x','z','ControlLeft']){await page.evaluate(()=>__v.fresh());const before=await page.evaluate(()=>__v.state());await page.keyboard.press(key);const after=await page.evaluate(()=>__v.state());keys.push({key,before,after});if(key==='ArrowLeft')assert.equal(after.active.x,before.active.x-1);else if(key==='ArrowRight')assert.equal(after.active.x,before.active.x+1);else assert.equal(after.active.rotation,key==='z'||key==='ControlLeft'?3:1);}
   await page.evaluate(()=>__v.fresh('O',0,3,0));await page.keyboard.down('ArrowDown');await page.evaluate(()=>__v.advance(150));await page.keyboard.up('ArrowDown');const softPoints=await page.evaluate(()=>__v.state());assert.equal(softPoints.score,3);assert.equal(softPoints.active.y,3);
   await page.evaluate(scenario,'soft');await page.keyboard.down('ArrowDown');await page.evaluate(()=>__v.frame(1));const softEntry=await page.evaluate(()=>__v.state());await page.keyboard.up('ArrowDown');assert.equal(softEntry.score,16);assert.equal(softEntry.active.y,16);
   const spins={};for(const kind of ['travel','mini','full']){await page.evaluate(scenario,kind);await page.keyboard.press('ArrowUp');const distance=await page.evaluate(()=>__v.a.ghost(__v.g)-__v.state().active.y);await page.keyboard.press('Space');spins[kind]={distance,score:(await page.evaluate(()=>__v.state())).score};}assert.deepEqual(spins,{travel:{distance:14,score:28},mini:{distance:0,score:100},full:{distance:0,score:400}});
   await page.evaluate(scenario,'landing');const at1489=await page.evaluate(()=>__v.state().count);await page.evaluate(()=>__v.frame(1));const at1490=await page.evaluate(()=>__v.state().count);assert.equal(at1489,0);assert.equal(at1490,4);
   await page.evaluate(scenario,'single');await page.keyboard.press('Space');const beforeCombo=await page.evaluate(()=>__v.state());await page.evaluate(scenario,'noClear');await page.keyboard.press('Space');const afterCombo=await page.evaluate(()=>__v.state());assert.equal(afterCombo.score-beforeCombo.score,50);
   await page.evaluate(()=>__v.fresh());const beforeHold=await page.evaluate(()=>__v.state());await page.keyboard.press('c');const held=await page.evaluate(()=>__v.state());await page.keyboard.press('c');assert.deepEqual(await page.evaluate(()=>__v.state()),held);assert.equal(held.held,beforeHold.active.type);
   await page.keyboard.press('p');const paused=await page.evaluate(()=>__v.state());await page.keyboard.press('Space');await page.evaluate(()=>__v.advance(1000));assert.deepEqual(await page.evaluate(()=>__v.state()),paused);await page.keyboard.press('p');
   // Natural top-out through real Space; restart through the delivered R listener.
   await page.evaluate(()=>{Object.assign(__v.g,__v.a.make(42));__app.resetClock();});
   let drops=0;while(!(await page.evaluate(()=>__v.state())).over&&drops++<100)await page.keyboard.press('Space');assert(drops<100);
   await page.keyboard.press('r');const reset=await page.evaluate(()=>__v.state());assert.equal(reset.over,false);assert.equal(reset.score,0);assert.equal(reset.count,0);
   const opening=[];for(let i=0;i<7;i++){opening.push((await page.evaluate(()=>__v.state())).active.type);await page.evaluate(()=>__v.a.clear(__v.g));await page.keyboard.press('Space');}assert.equal(new Set(opening).size,6);
   await page.evaluate(scenario,'display');const geometry=await page.evaluate(layout),rendered=await page.evaluate(renderChecks);assert(rendered.ghostMatches);assert.equal(rendered.previewBlocks,24);
   await page.screenshot({path:resolve(artifacts,`${name}.png`),fullPage:true});
   await page.keyboard.press('p');await page.evaluate(()=>__v.frame(0));await page.screenshot({path:resolve(artifacts,`${name}-paused.png`),fullPage:true});
   assert.deepEqual(errors,[]);assert.deepEqual(assets,[]);
   out.views[name]={probes,keys,softPoints,softEntry,spins,contact:{at1489,at1490,expectedLockAt:1500},noClearCombo:{before:beforeCombo,after:afterCombo,expectedDelta:0},held,paused,drops,reset,opening,openingDistinct:new Set(opening).size,layout:geometry,rendered,errors,assets};
  }finally{await context.close();}
 }}finally{await browser.close();process.removeListener('SIGTERM',shutdown);process.removeListener('SIGINT',shutdown);}
 console.log(JSON.stringify(out));
}
module.exports={instrument};
if(require.main===module)main(...process.argv.slice(2)).catch(e=>{console.error(e);process.exitCode=1;});
