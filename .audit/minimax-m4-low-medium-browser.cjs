// Actual Chromium keyboard and render checks. Only emitted observation seams are inserted.
const {chromium}=require('../node_modules/playwright');
const fs=require('node:fs');
const {resolve}=require('node:path');
const assert=require('node:assert/strict');
function instrument(copy,root,effort){
 const source=fs.readFileSync(resolve(root,'.audit/minimax-m4-low-medium-audit.mjs'),'utf8');
 fs.writeFileSync(resolve(copy,'dist/__audit.js'),source.slice(source.indexOf('export const reference'),source.indexOf('export async function loadModules')));
 const file=resolve(copy,'dist/main.js');let main=fs.readFileSync(file,'utf8');
 if(main.includes('window.__app='))return;
 const hook=`\nwindow.__app={game,renderer,input,resetClock(){last=0;window.__now=0;}${effort==='medium'?',get paused(){return paused;}':''}};\n`;
 if(effort==='low')main=main.replace('    requestAnimationFrame(frame);','    requestAnimationFrame(frame);').replace('\n    requestAnimationFrame(frame);\n}',hook+'\n    requestAnimationFrame(frame);\n}');
 else main+=hook;
 fs.writeFileSync(file,main);
}
function bootstrap(){
 window.__now=0;Object.defineProperty(performance,'now',{value:()=>__now});
 window.requestAnimationFrame=cb=>{window.__frame=cb;return 1;};
 window.__draws=[];
 for(const name of ['fillRect','strokeRect','fillText']){const old=CanvasRenderingContext2D.prototype[name];CanvasRenderingContext2D.prototype[name]=function(...args){__draws.push({method:name,args,alpha:this.globalAlpha,color:this.fillStyle});return old.apply(this,args);};}
}
async function setup(effort){
 const m=await import('/dist/__audit.js');
 const a=m.createAdapter({game:await import('/dist/game.js'),pieces:await import('/dist/pieces.js'),srs:effort==='medium'?await import('/dist/srs.js'):null},effort);
 const engine=m.runProbes(a,m),extras=m.runExtras(a),more=m.runMore(a);
 let now=0;
 const frame=dt=>{now+=dt;window.__now=now;window.__draws=[];__frame(now);};
 const advance=ms=>{while(ms>1e-8){const dt=Math.min(ms,16);frame(dt);ms-=dt;}};
 const fresh=(t='T',r=0,x=3,y=5)=>{const notify=__app.game.onLock;Object.assign(__app.game,a.make());if(notify)__app.game.onLock=notify;__app.resetClock();now=0;a.clear(__app.game);a.place(__app.game,t,r,x,y);frame(0);};
 const state=()=>({active:a.active(__app.game),count:a.count(__app.game),score:__app.game.score,lines:__app.game.lines,held:a.held(__app.game),over:a.over(__app.game),paused:!!__app.paused});
 window.__v={a,g:__app.game,fresh,frame,advance,state};fresh();return {engine,extras,more};
}
function scenario(name){
 const {a,g,fresh,frame,advance,state}=__v;
 if(name==='soft'){fresh('O',0,3,0);advance(800);}
 if(name==='landing'){fresh('O',0,3,17);advance(990);frame(16);advance(483);}
 if(name==='travel'){fresh('T',0,0,3);for(const[x,y]of [[0,17],[0,19],[2,19]])a.put(g,x,y);}
 if(name==='mini'||name==='full'){fresh('T',3,3,17);for(const[x,y]of [[5,17],[3,19],name==='mini'?[5,19]:[3,17]])a.put(g,x,y);}
 if(name==='display'){fresh();a.hold(g);a.clear(g);a.place(g,'T',0,3,4);frame(0);}
 if(name==='publicHidden'){fresh();for(const[x,y]of [[4,0],[5,0],[0,0],[1,0]])a.put(g,x,y);a.spawn(g,'O');a.queue(g)[0]='I';frame(0);}
 return state();
}
function layout(){
 const rect=e=>{const r=e.getBoundingClientRect();return {x:r.x,y:r.y,width:r.width,height:r.height,bottom:r.bottom,right:r.right};};
 return {width:innerWidth,height:innerHeight,scrollWidth:document.documentElement.scrollWidth,scrollHeight:document.documentElement.scrollHeight,canvas:rect(document.querySelector('canvas')),help:rect(document.querySelector('p')),text:document.querySelector('p').textContent,draws:__draws};
}
function renderChecks(effort){
 const {a,g}=__v,low=effort==='low',cell=low?32:30,bx=low?168:170,by=low?16:20;
 const expected=a.cells({...a.active(g),y:a.ghost(g)}).map(([x,y])=>[bx+x*cell+(low?2:1),by+y*cell+(low?2:1)]);
 const actual=__draws.filter(d=>(low?d.method==='strokeRect'&&d.alpha===.45:d.method==='fillRect'&&d.alpha===.25&&d.args[2]===28)).map(d=>d.args.slice(0,2));
 const key=cs=>cs.map(c=>c.join(',')).sort().join(' ');
 const previewBlocks=__draws.filter(d=>d.method==='fillRect'&&!d.color.startsWith('rgba')&&d.alpha===1&&d.args[2]===d.args[3]&&d.args[2]===(low?20:20)&&(d.args[0]<bx||d.args[0]>=bx+10*cell)).length;
 const text=__draws.filter(d=>d.method==='fillText');
 return {expected,actual,ghostMatches:key(actual)===key(expected),previewBlocks,text};
}
async function main(base,artifacts,effort){
 const low=effort==='low',browser=await chromium.launch({headless:true});const out={version:browser.version(),playwright:require('../node_modules/playwright/package.json').version,views:{}};
 const shutdown=async()=>{await browser.close();process.exit(130);};process.once('SIGTERM',shutdown);process.once('SIGINT',shutdown);
 try{for(const[name,width,height]of [['desktop',1280,800],['mobile',390,844]]){
  const context=await browser.newContext({viewport:{width,height}});
  try{
   await context.addInitScript(bootstrap);const page=await context.newPage(),errors=[],assets=[];
   page.on('pageerror',e=>errors.push(e.message));page.on('response',r=>{if(r.status()>=400&&!r.url().endsWith('/favicon.ico'))assets.push({url:r.url(),status:r.status()});});
   await page.goto(base,{waitUntil:'networkidle'});assert.equal(await page.locator('#game').count(),1);
   const probes=await page.evaluate(setup,effort);
   const keys=[];
   for(const key of ['ArrowLeft','ArrowRight','ArrowUp','x','z','ControlLeft']){await page.evaluate(()=>__v.fresh());const before=await page.evaluate(()=>__v.state());await page.keyboard.press(key);const after=await page.evaluate(()=>__v.state());keys.push({key,before,after});if(key==='ArrowLeft')assert.equal(after.active.x,before.active.x-1);else if(key==='ArrowRight')assert.equal(after.active.x,before.active.x+1);else assert.equal(after.active.rotation,key==='z'||key==='ControlLeft'?3:1);}
   await page.evaluate(()=>__v.fresh('O',0,3,0));await page.keyboard.down('ArrowDown');await page.evaluate(()=>__v.advance(150));await page.keyboard.up('ArrowDown');const softPoints=await page.evaluate(()=>__v.state());assert.equal(softPoints.score,3);assert.equal(softPoints.active.y,3);
   await page.evaluate(scenario,'soft');await page.keyboard.down('ArrowDown');await page.evaluate(()=>__v.frame(1));const softEntry=await page.evaluate(()=>__v.state());await page.keyboard.up('ArrowDown');assert.equal(softEntry.score,low?16:0);
   const spins={};for(const kind of ['travel','mini','full']){await page.evaluate(scenario,kind);await page.keyboard.press('ArrowUp');const distance=await page.evaluate(()=>__v.a.ghost(__v.g)-__v.state().active.y);await page.keyboard.press('Space');spins[kind]={distance,score:(await page.evaluate(()=>__v.state())).score};}assert.deepEqual(spins,low?{travel:{distance:14,score:28},mini:{distance:0,score:0},full:{distance:0,score:0}}:{travel:{distance:14,score:128},mini:{distance:0,score:100},full:{distance:0,score:400}});
   await page.evaluate(scenario,'landing');const at1489=await page.evaluate(()=>__v.state().count);await page.evaluate(()=>__v.frame(1));const at1490=await page.evaluate(()=>__v.state().count);assert.equal(at1489,0);assert.equal(at1490,4);
   await page.evaluate(()=>__v.fresh());const beforeHold=await page.evaluate(()=>__v.state());await page.keyboard.press('c');const held=await page.evaluate(()=>__v.state());await page.keyboard.press('c');assert.deepEqual(await page.evaluate(()=>__v.state()),held);assert.equal(held.held,beforeHold.active.type);
   let paused=null;if(!low){await page.keyboard.press('p');paused=await page.evaluate(()=>__v.state());for(const k of ['Space','c','ArrowLeft','x'])await page.keyboard.press(k);await page.evaluate(()=>__v.advance(1000));assert.deepEqual(await page.evaluate(()=>__v.state()),paused);await page.keyboard.press('p');}
   let hidden=null;if(low){await page.evaluate(scenario,'publicHidden');for(let i=0;i<4;i++)await page.keyboard.press('ArrowLeft');const before=await page.evaluate(()=>__v.state());await page.keyboard.press('Space');hidden={before,after:await page.evaluate(()=>__v.state())};assert.equal(hidden.after.over,false);}
   await page.evaluate(()=>{const notify=__v.g.onLock;Object.assign(__v.g,__v.a.make(42));if(notify)__v.g.onLock=notify;__app.resetClock();});
   let drops=0;while(!(await page.evaluate(()=>__v.state())).over&&drops++<100)await page.keyboard.press('Space');assert(drops<100);
   await page.keyboard.press('r');const reset=await page.evaluate(()=>__v.state());assert.equal(reset.over,false);assert.equal(reset.score,0);assert.equal(reset.count,0);
   const opening=[];for(let i=0;i<7;i++){opening.push((await page.evaluate(()=>__v.state())).active.type);await page.evaluate(()=>__v.a.clear(__v.g));await page.keyboard.press('Space');}assert.equal(new Set(opening).size,5);
   await page.evaluate(scenario,'display');const geometry=await page.evaluate(layout),rendered=await page.evaluate(renderChecks,effort);assert(rendered.ghostMatches,JSON.stringify(rendered));assert.equal(rendered.previewBlocks,24);
   await page.screenshot({path:resolve(artifacts,`${name}.png`),fullPage:false});
   if(!low)await page.keyboard.press('p');else await page.evaluate(()=>__v.g.over=true);
   await page.evaluate(()=>__v.frame(0));
   await page.screenshot({path:resolve(artifacts,`${name}-overlay.png`)});
   if(!low)await page.keyboard.press('p');
   // Real RAF refresh-rate comparison, no alternate update loop.
   const refresh=[];for(const hz of [60,144]){await page.evaluate(()=>{__v.fresh('O',0,3,0);__v.g.level=10;});await page.evaluate(hz=>{let t=0;while(t<600-1e-8){const dt=Math.min(1000/hz,600-t);__v.frame(dt);t+=dt;}},hz);refresh.push((await page.evaluate(()=>__v.state())).active.y);}assert.deepEqual(refresh,[9,9]);
   assert.deepEqual(errors,[]);assert.deepEqual(assets,[]);
   out.views[name]={probes,keys,softPoints,softEntry,spins,contact:{at1489,at1490,expectedLockAt:1500},held,paused,hidden,drops,reset,opening,openingDistinct:new Set(opening).size,layout:geometry,rendered,refresh,errors,assets};
  }finally{await context.close();}
 }}finally{await browser.close();process.removeListener('SIGTERM',shutdown);process.removeListener('SIGINT',shutdown);}
 console.log(JSON.stringify(out));
}
module.exports={instrument};
if(require.main===module)main(...process.argv.slice(2)).catch(e=>{console.error(e);process.exitCode=1;});
