// Temporary emitted observation seams; all delivered rule/input/render bodies stay intact.
const fs=require('node:fs');
const {resolve}=require('node:path');
const assert=require('node:assert/strict');
function bootstrap(){
 window.__now=0;Object.defineProperty(performance,'now',{value:()=>__now});
 window.requestAnimationFrame=cb=>{window.__frame=cb;return 1};
 window.__draws=[];window.__errors=[];window.addEventListener('error',e=>__errors.push(e.message));
 for(const name of ['roundRect','stroke','fill']){const old=CanvasRenderingContext2D.prototype[name];CanvasRenderingContext2D.prototype[name]=function(...args){if(name==='roundRect')this.__rect=args;__draws.push({method:name,args,rect:this.__rect,canvas:this.canvas.id,alpha:this.globalAlpha,color:this.strokeStyle});return old.apply(this,args)}}
}
async function setup(){
 const m=await import('/dist/__audit.js'),a=m.createAdapter({game:await import('/dist/game/game.js'),constants:await import('/dist/game/constants.js')}),probes=m.runAll(a),g=__app.game;
 let now=0;
 const frame=dt=>{now+=dt;window.__now=now;window.__draws=[];__frame(now)};
 const advance=ms=>{while(ms>1e-8){const dt=Math.min(16,ms);frame(dt);ms-=dt}};
 const reset=(seed=42)=>{const n=a.make(seed);Object.assign(g,n);g.onEvent=__app.handleEvent;__app.resetClock();now=0;__app.syncUI()};
 const fresh=(t='T',r=0,x=3,y=5)=>{reset();a.clear(g);a.place(g,t,r,x,y);__app.syncUI();frame(0)};
 const state=()=>({active:a.active(g),count:a.count(g),score:g.score,lines:g.lines,level:g.level,held:g.held,queue:g.queue.slice(),over:a.over(g),status:g.status,lock:g.lockElapsed,resets:g.lockResets});
 const key=(key,code=key,repeat=false,type='keydown')=>window.dispatchEvent(new KeyboardEvent(type,{key,code,repeat,bubbles:true,cancelable:true}));
 const press=(k,code=k)=>{key(k,code);key(k,code,false,'keyup')};
 window.__v={a,g,frame,advance,reset,fresh,state,key,press};fresh();return probes;
}
function scenario(name){
 const{a,g,fresh,advance,state}=__v;
 if(name==='soft'){fresh('O',0,3,0);advance(800)}
 if(name==='landing'){fresh('O',0,3,17);advance(990);__v.frame(16);advance(483)}
 if(name==='travel'){fresh('T',0,0,3);for(const[x,y]of [[0,17],[0,19],[2,19]])a.put(g,x,y)}
 if(['mini','full','miniSingle'].includes(name)){fresh('T',3,3,17);for(const[x,y]of [[5,17],[3,19],name==='full'?[3,17]:[5,19]])a.put(g,x,y);if(name==='miniSingle')for(const x of [0,1,2,6,7,8,9])a.put(g,x,18)}
 if(name==='retained'){fresh('L',1,2,15);for(const[x,y]of [[5,16],[6,17],[4,18]])a.put(g,x,y);__v.frame(1)}
 if(name==='partial'){__v.reset();a.clear(g);for(const[x,y]of [[2,1],[0,1],[3,1]])a.put(g,x,y);a.spawn(g,'I');g.moveDown();a.queue(g)[0]='O'}
 if(name==='hiddenClear'){fresh('I',1,2,16);a.put(g,0,-1);a.put(g,1,-2);for(let x=0;x<10;x++)if(x!==4)a.put(g,x,19)}
 if(name==='tetrisPc'){a.clear(g);a.place(g,'I',1,2,16);for(let y=16;y<20;y++)for(let x=0;x<10;x++)if(x!==4)a.put(g,x,y)}
 if(name==='display'){fresh();__v.press('c','KeyC');a.clear(g);a.place(g,'T',0,3,4);__v.frame(0)}
 __app.syncUI();return state();
}
function layout(){
 const rect=e=>{const r=e.getBoundingClientRect();return{x:r.x,y:r.y,width:r.width,height:r.height,bottom:r.bottom,right:r.right}};
 return{width:innerWidth,height:innerHeight,scrollWidth:document.documentElement.scrollWidth,scrollHeight:document.documentElement.scrollHeight,board:rect(document.querySelector('#board')),hold:rect(document.querySelector('#hold')),next:{display:getComputedStyle(document.querySelector('.next-panel')).display,...rect(document.querySelector('.next-panel'))},touch:{display:getComputedStyle(document.querySelector('.touch-controls')).display,...rect(document.querySelector('.touch-controls'))},stats:[...document.querySelectorAll('.stat')].map(e=>({text:e.textContent.trim(),...rect(e)})),legend:{text:document.querySelector('.controls-bar').textContent,display:getComputedStyle(document.querySelector('.controls-bar')).display},errors:__errors};
}
function renderChecks(){
 const{a,g}=__v,p=a.active(g),expected=a.cells({...p,y:a.ghost(g)}).map(([x,y])=>[x*30+3,y*30+3]);
 const actual=__draws.filter(d=>d.canvas==='board'&&d.method==='stroke'&&d.alpha===.34).map(d=>d.rect.slice(0,2));
 const key=cs=>cs.map(c=>c.join(',')).sort().join(' ');
 return{ghostRects:actual,expectedGhostRects:expected,ghostMatches:key(actual)===key(expected),nextLabels:[...document.querySelectorAll('.next-piece')].map(c=>c.getAttribute('aria-label')),queue:g.nextPieces};
}
function runBrowserCases(){
 const {a,g,fresh,frame,advance,state,press,key}=__v,out={};
 out.keys=[];
 for(const[k,code]of [['ArrowLeft','ArrowLeft'],['ArrowRight','ArrowRight'],['ArrowUp','ArrowUp'],['x','KeyX'],['z','KeyZ'],['Control','ControlLeft']]){fresh();const before=state();press(k,code);out.keys.push({key:k,code,before,after:state()})}
 fresh('O',0,3,0);key('ArrowDown');advance(150);key('ArrowDown','ArrowDown',false,'keyup');out.softPoints=state();
 scenario('soft');key('ArrowDown');frame(1);key('ArrowDown','ArrowDown',false,'keyup');out.softEntry=state();
 out.spins={};for(const kind of ['travel','mini','full','miniSingle']){scenario(kind);press('ArrowUp');const distance=a.ghost(g)-state().active.y;press(' ','Space');out.spins[kind]={distance,score:g.score,lines:g.lines}}
 scenario('landing');const at1489=a.count(g);frame(1);out.contact={at1489,at1490:a.count(g),expectedLockAt:1500};
 scenario('retained');for(let i=0;i<15;i++)press(i%2?'ArrowLeft':'ArrowRight');advance(490);const before=state();press('z','KeyZ');const lifted=state();let elapsed=0,land=null;while(a.count(g)===3&&elapsed<2000){frame(1);elapsed++;if(land===null&&a.active(g)?.y===14)land=elapsed}out.retained={before,lifted,land,lock:elapsed,final:state()};
 scenario('partial');for(let i=0;i<3;i++)press('ArrowLeft');press('ArrowUp');const pose=state();press(' ','Space');out.partial={pose,after:state(),expectedCells:7};
 scenario('hiddenClear');press(' ','Space');out.hiddenClear={score:g.score,lines:g.lines,hiddenTop:a.get(g,1,-2),hiddenBottom:a.get(g,0,-1),visibleTop:a.get(g,0,0),expectedVisibleTop:'J'};
 fresh();scenario('tetrisPc');press(' ','Space');const first=g.score;scenario('tetrisPc');press(' ','Space');out.consecutivePC={first,secondDelta:g.score-first,expectedSecondDelta:4450,total:g.score};
 // Automatic no-clear lock: no input occurs after the first UI synchronization.
 fresh('O',0,3,18);const queueBefore=g.nextPieces.slice(),labelsBefore=[...document.querySelectorAll('.next-piece')].map(c=>c.getAttribute('aria-label'));advance(500);out.autoPreview={queueBefore,queueAfter:g.nextPieces,labelsBefore,labelsAfter:[...document.querySelectorAll('.next-piece')].map(c=>c.getAttribute('aria-label'))};advance(1000);out.autoPreview.labelsAfterWait=[...document.querySelectorAll('.next-piece')].map(c=>c.getAttribute('aria-label'));press('ArrowLeft');out.autoPreview.labelsAfterInput=[...document.querySelectorAll('.next-piece')].map(c=>c.getAttribute('aria-label'));
 fresh();press('c','KeyC');const held=state();press('c','KeyC');out.hold={held,second:state()};press('p','KeyP');const paused=state();press(' ','Space');advance(1000);out.pause={before:paused,after:state()};press('p','KeyP');
 fresh('O',0,3,0);key('ArrowDown');window.dispatchEvent(new Event('blur'));const blurBefore=g.score;advance(150);key('ArrowDown','ArrowDown',false,'keyup');out.blur={before:blurBefore,after:g.score};
 fresh();let drops=0;while(!a.over(g)&&drops++<100)press(' ','Space');out.drops=drops;out.gameover=state();press('r','KeyR');out.reset=state();out.opening=[];for(let i=0;i<7;i++){out.opening.push(a.active(g).type);a.clear(g);press(' ','Space')}
 // Forward actual pointer listeners; physical mobile devices are outside scope.
 fresh();document.querySelector('[data-action=left]').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,cancelable:true,pointerId:1}));out.pointerLeft=state();
 scenario('display');out.layout=layout();out.rendered=renderChecks();return out;
}
function instrument(copy,root){
 const source=fs.readFileSync(resolve(root,'.audit/step-5-default-audit.mjs'),'utf8');
 const body=source.slice(source.indexOf('export const reference'),source.indexOf('export async function loadModules'));
 fs.writeFileSync(resolve(copy,'dist/__audit.js'),body);
 const main=resolve(copy,'dist/main.js');
 fs.writeFileSync(main,`(${bootstrap})();\n`+fs.readFileSync(main,'utf8')+'\nwindow.__app={game,renderer,handleEvent,syncUI,resetClock(){previousTime=0;window.__now=0;}};\n');
 fs.writeFileSync(resolve(copy,'dist/__browser.js'),[setup,scenario,layout,renderChecks,runBrowserCases].map(f=>'export '+f).join('\n'));
}
function assertBrowser(out){
 for(const view of Object.values(out.views)){
  for(const k of view.nativeKeys??[]){
   const before=k.before.active,after=k.after.active;assert(!k.actionError);
   if(k.key==='ArrowLeft')assert.equal(after.x,before.x-1);
   else if(k.key==='ArrowRight')assert.equal(after.x,before.x+1);
   else assert.equal(after.rotation,k.key==='z'||k.key==='Control'||k.key==='ControlLeft'?3:1);
  }
  for(const d of view.diagnostics??[]){assert.deepEqual(d.console,[]);assert.deepEqual(d.failedAssets,[])}
  const r=view.cases;assert.deepEqual(r.spins,{travel:{distance:14,score:28,lines:0},mini:{distance:0,score:100,lines:0},full:{distance:0,score:400,lines:0},miniSingle:{distance:0,score:100,lines:1}});
  assert.deepEqual(r.contact,{at1489:0,at1490:4,expectedLockAt:1500});assert.equal(r.softEntry.score,17);assert.equal(r.softPoints.score,4);
  assert.equal(r.retained.land,509);assert.equal(r.retained.lock,1008);assert.equal(r.partial.after.count,6);assert.equal(r.hiddenClear.visibleTop,null);assert.equal(r.consecutivePC.secondDelta,3250);
  assert.deepEqual(r.autoPreview.labelsAfter,r.autoPreview.labelsBefore);assert.deepEqual(r.autoPreview.labelsAfterWait,r.autoPreview.labelsBefore);assert.notDeepEqual(r.autoPreview.queueBefore,r.autoPreview.queueAfter);
  assert.deepEqual(r.hold.held,r.hold.second);assert.deepEqual(r.pause.before,r.pause.after);assert.equal(r.blur.before,r.blur.after);assert.equal(new Set(r.opening).size,7);assert.equal(r.reset.score,0);assert.equal(r.reset.count,0);assert(r.rendered.ghostMatches);assert.deepEqual(r.layout.errors,[]);
 }
 assert.equal(out.views.mobile.cases.layout.next.display,'none');
}
async function main(base,artifacts){
 const {chromium}=require('../node_modules/playwright'),browser=await chromium.launch({headless:true}),out={version:browser.version(),playwright:require('../node_modules/playwright/package.json').version,method:'installed Playwright',views:{}};
 try{for(const[name,width,height]of[['desktop',1280,800],['mobile',390,844]]){
  const context=await browser.newContext({viewport:{width,height}});try{
   const page=await context.newPage(),errors=[],assets=[];page.on('pageerror',e=>errors.push(e.message));page.on('response',r=>{if(r.status()>=400&&!r.url().endsWith('/favicon.ico'))assets.push({url:r.url(),status:r.status()})});
   await page.goto(base,{waitUntil:'networkidle'});await page.evaluate(()=>__frame(0));await page.screenshot({path:resolve(artifacts,`${name}-initial.png`)});
   const probes=await page.evaluate(async()=>{window.__b=await import('/dist/__browser.js');return __b.setup()});const cases=await page.evaluate(()=>__b.runBrowserCases());
   // Native keyboard witnesses independently of synthesized event fixture replay.
   const nativeKeys=[];for(const k of ['ArrowLeft','ArrowRight','ArrowUp','x','z','ControlLeft']){await page.evaluate(()=>__v.fresh());const before=await page.evaluate(()=>__v.state());await page.keyboard.press(k);const after=await page.evaluate(()=>__v.state());nativeKeys.push({key:k,before,after});assert.equal(after.active.rotation,k==='z'||k==='ControlLeft'?3:k==='ArrowUp'||k==='x'?1:0)}
   await page.evaluate(()=>__b.scenario('display'));await page.screenshot({path:resolve(artifacts,`${name}-play.png`)});
   await page.evaluate(()=>{__v.fresh();while(!__v.a.over(__v.g))__v.press(' ','Space')});await page.screenshot({path:resolve(artifacts,`${name}-gameover.png`)});
   assert.deepEqual(errors,[]);assert.deepEqual(assets,[]);out.views[name]={probes,cases,nativeKeys,errors,assets};
  }finally{await context.close()}
 }}finally{await browser.close()}
 assertBrowser(out);console.log(JSON.stringify(out));
}
module.exports={instrument,assertBrowser};
if(require.main===module)main(...process.argv.slice(2)).catch(e=>{console.error(e);process.exitCode=1});
