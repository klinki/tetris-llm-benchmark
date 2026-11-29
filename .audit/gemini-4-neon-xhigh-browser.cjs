// Shared-preview and installed Playwright use the same exported fixtures.
const {resolve}=require('node:path');
const {pathToFileURL}=require('node:url');
async function sharedSetup(bundle) {
 const raw={...await import('/dist/game.js'),...await import('/dist/tetrominoes.js')};
 const m=(0,eval)('('+bundle.normalizer+')')(raw),adapter=(0,eval)('('+bundle.adapter+')');
 const engine=new Function('adapter','m','oracle','return ('+bundle.probe+')(m,oracle)')(adapter,m,bundle.oracle),a=adapter(m);
 let now=0;
 const g=()=>m.wrap(__app.game),frame=dt=>{now+=dt;__frame(now)},advance=ms=>{while(ms>1e-8){const dt=Math.min(10,ms);frame(dt);ms-=dt}};
 const fresh=(kind='T',r=0,x=3,y=4)=>{now=0;__app.reset(a.make());a.clear(g());a.place(g(),kind,r,x,y);__app.render()};
 const state=()=>({pose:g().active?a.pose(g()):null,count:a.count(g()),score:g().score,held:g().held,used:g().usedHold,over:g().over});
 window.__v={a,g,frame,advance,fresh,state};fresh();return engine;
}
function sharedChecks(){
 const {a,g,frame,advance,fresh,state}=__v,out={};
 const eq=(v,w,n)=>{if(JSON.stringify(v)!==JSON.stringify(w))throw Error(n+': '+JSON.stringify({v,w}))};
 const key=code=>{const key=({KeyX:'x',KeyZ:'z',KeyC:'c',KeyP:'p',KeyR:'r',Space:' ',ControlLeft:'Control'})[code]||code;window.dispatchEvent(new KeyboardEvent('keydown',{code,key,bubbles:true,cancelable:true}));window.dispatchEvent(new KeyboardEvent('keyup',{code,key,bubbles:true}))};
 out.keys=[];fresh();for(const code of ['ArrowLeft','ArrowRight','ArrowUp','KeyX','KeyZ','ControlLeft','ArrowDown','Space','KeyC']){const before=state();key(code);out.keys.push({code,before,after:state()})}
 eq(out.keys[0].after.pose.x,2,'left');eq(out.keys[1].after.pose.x,3,'right');for(let i=2;i<6;i++)eq(out.keys[i].after.pose.r,(out.keys[i].before.pose.r+(i<4?1:3))%4,'rotation');eq(out.keys[6].after.score,1,'soft');eq(out.keys[7].after.count,4,'drop');eq(out.keys[8].after.held!==null,true,'hold');
 out.spins={};for(const kind of ['travel','mini','full']){
  if(kind==='travel'){fresh('T',0,0,3);for(const[x,y]of [[0,17],[0,19],[2,19]])a.put(g(),x,y)}
  else{fresh('T',3,3,17);for(const[x,y]of [[5,17],[3,19],kind==='full'?[3,17]:[5,19]])a.put(g(),x,y)}
  key('ArrowUp');const distance=g().ghost().y-g().active.y;key('Space');out.spins[kind]={distance,actual:state().score,expected:{travel:28,mini:100,full:400}[kind]};eq(state().score,{travel:28,mini:100,full:400}[kind],'spin observation');
 }
 fresh('O',0,3,18);advance(100);for(let i=0;i<15;i++)key(i%2?'ArrowLeft':'ArrowRight');advance(499);eq(state().count,0,'reset15+499');key('ArrowRight');advance(1);eq(state().count,4,'reset16+500');out.cap='pass';
 fresh('O',0,-1,12);a.put(g(),0,14);a.put(g(),1,14);for(let i=0;i<14;i++)key(i%2?'ArrowLeft':'ArrowRight');key('ArrowRight');key('ArrowRight');let t=0;while(g().active.y<20&&t++<8000)frame(1);const resets=g().resets;advance(400);key('ArrowRight');advance(100);out.newLowest={land:t,resets,state:state(),expectedCells:2};eq(state().count,2,'renewed lower-row budget');
 fresh('L',1,2,15);for(const[x,y]of [[5,16],[6,17],[4,18]])a.put(g(),x,y);frame(1);
 for(let i=0;i<15;i++)key(i%2?'ArrowLeft':'ArrowRight');advance(490);const lockBefore={pose:a.pose(g()),lock:g().lock,resets:g().resets};key('KeyZ');const lifted={pose:a.pose(g()),lock:g().lock,resets:g().resets,grounded:g().raw.isGrounded(),kick:g().kick};advance(1000);const landing={pose:a.pose(g()),lock:g().lock,resets:g().resets,cells:a.count(g())};advance(10);const after10Cells=a.count(g());advance(490);out.publicRetained={before:lockBefore,lifted,landing,after10Cells,after500Cells:a.count(g()),expectedLandingLock:490,expectedAfter10Cells:7};eq(out.publicRetained.after10Cells,3,'keyboard lost lock clock');eq(out.publicRetained.after500Cells,7,'keyboard eventual lock');
 fresh('O',0,3,0);advance(800);const before=state();window.dispatchEvent(new KeyboardEvent('keydown',{code:'ArrowDown'}));const immediate=state();frame(1);window.dispatchEvent(new KeyboardEvent('keyup',{code:'ArrowDown'}));out.softEntry={before,immediate,after:state(),expectedRows:1,expectedScore:1};eq(state().pose.y,1,'fresh soft interval');eq(state().score,1,'fresh soft points');
 out.hidden=[];for(const partial of [false,true]){fresh('O',0,-1,partial?-1:-2);a.put(g(),0,partial?1:0);g().queue[0]='I';key('Space');out.hidden.push({partial,over:state().over});eq(state().over,!partial,'hidden')}
 fresh('T',0,3,-1);advance(1000);for(const[x,y]of [[0,0],[8,0],[0,1],[2,2],[7,2]])a.put(g(),x,y);g().queue[0]='I';key('ArrowLeft');key('ArrowLeft');for(let i=0;i<4;i++)key('ArrowUp');out.publicHidden={pose:a.pose(g()),allHidden:g().raw.getActiveCells().every(c=>c[1]<20),nextSpawnOpen:g().raw.canPlace('I',3,18,0)};key('Space');out.publicHidden.over=state().over;eq(out.publicHidden.allHidden,true,'legal hidden');eq(out.publicHidden.nextSpawnOpen,true,'next independent');eq(state().over,true,'legal hidden lockout');
 fresh('O',0,3,0);advance(800);key('KeyP');const paused=state();key('ArrowLeft');key('ArrowUp');key('Space');key('KeyC');advance(2000);eq(state(),paused,'paused freeze');
 window.dispatchEvent(new KeyboardEvent('keydown',{code:'ArrowDown'}));key('Escape');frame(1);window.dispatchEvent(new KeyboardEvent('keyup',{code:'ArrowDown'}));
 out.pauseSoftEntry={paused,after:state(),expectedY:0,expectedScore:0};eq(state().pose.y,0,'paused entry no burst');eq(state().score,0,'paused entry no points');
 fresh('O',0,3,0);advance(800);key('KeyP');key('Escape');const resumed=state();advance(199);eq(state().pose,resumed.pose,'pause clock retained199');frame(1);eq(state().pose.y,1,'pause normal clock retained200');
 out.pause='P/Esc, frozen actions/clocks and paused Down entry pass';
 out.refresh=[];for(const hz of [60,144]){fresh('O',0,3,1);for(let i=0;i<hz;i++)frame(1100/hz);eq(state().pose.y,2,'refresh');out.refresh.push({hz,state:state()})}
 fresh();let drops=0;while(!state().over&&drops++<100)key('Space');__app.render();eq(drops<100,true,'natural topout');out.gameover={drops,state:state(),display:getComputedStyle(document.getElementById('board-overlay')).display};eq(out.gameover.display,'flex','gameover overlay');eq(document.getElementById('board-overlay').classList.contains('visible'),true,'visible terminal overlay');key('KeyR');eq(state().count,0,'restart');eq(state().score,0,'restart points');eq(state().over,false,'restart status');__app.render();eq(document.getElementById('board-overlay').classList.contains('visible'),false,'hidden active overlay');out.restart='pass';
 fresh('O');g().hold();a.clear(g());a.place(g(),'T',0,3,4);__app.render();window.scrollTo(0,0);
 const rect=s=>{const r=document.querySelector(s).getBoundingClientRect();return{x:r.x,y:r.y,width:r.width,height:r.height}};
 out.layout={viewport:[innerWidth,innerHeight],scrollWidth:document.documentElement.scrollWidth,scrollHeight:document.documentElement.scrollHeight,board:rect('#board-canvas'),frame:rect('.board-shell'),hold:rect('#hold-canvas'),next:rect('#next-canvas'),left:rect('.side-panel:first-child'),right:rect('.side-panel:last-child'),overlay:document.getElementById('board-overlay').classList.contains('visible'),controls:document.querySelector('.controls-list').innerText};eq(out.layout.overlay,false,'active overlay');eq(out.layout.scrollWidth,innerWidth,'fits width');for(const selector of ['#board-canvas','#hold-canvas','#next-canvas','.stats-card','.controls-card']){const r=rect(selector);eq(r.x>=0&&r.x+r.width<=innerWidth,true,'panel width '+selector)}out.eventMethod='DOM key events and unchanged delivered frame/controller';return out;
}
async function bundleModule(){
 const a=await import(pathToFileURL(resolve(__dirname,'gemini-4-neon-xhigh-audit.mjs')));
 return 'export const bundle='+JSON.stringify({normalizer:a.normalize.toString(),adapter:a.adapter.toString(),probe:a.probes.toString(),oracle:{reference:a.reference,normalKicks:a.normalKicks,iKicks:a.iKicks}})+';\nexport const setup='+sharedSetup.toString()+';\nexport const checks='+sharedChecks.toString()+';';
}
const instrumentation="window.__app={get game(){return game},reset(g){Object.assign(game,g.raw);input.reset();lastTimestamp=0;lastSeenEventId=0;calloutRemainingMs=0},render(){renderer.render(game);updateHud(0)}};";
const prelude="let auditSeed=31415;Math.random=()=>((auditSeed=(Math.imul(auditSeed,1664525)+1013904223)>>>0)/2**32);window.requestAnimationFrame=cb=>{window.__frame=cb;return 1};";
async function main(base,artifacts){
 const {chromium}=require('../node_modules/playwright');
 const {mkdirSync}=require('node:fs');mkdirSync(artifacts,{recursive:true});
 const a=await import(pathToFileURL(resolve(__dirname,'gemini-4-neon-xhigh-audit.mjs')));
 const bundle={normalizer:a.normalize.toString(),adapter:a.adapter.toString(),probe:a.probes.toString(),oracle:{reference:a.reference,normalKicks:a.normalKicks,iKicks:a.iKicks}};
 const browser=await chromium.launch({headless:true}),out={browser:browser.version(),transport:'installed Playwright',views:{}};
 const shutdown=async()=>{await browser.close();process.exit(130)};process.once('SIGTERM',shutdown);process.once('SIGINT',shutdown);
 try{for(const[name,width,height]of [['desktop',1280,800],['mobile',390,844]]){
  const context=await browser.newContext({viewport:{width,height}});
  try{const page=await context.newPage(),errors=[],consoleErrors=[],failedAssets=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',e=>{if(e.type()==='error'&&!e.text().includes('favicon'))consoleErrors.push(e.text())});page.on('response',r=>{if(r.status()>=400&&!r.url().endsWith('favicon.ico'))failedAssets.push({url:r.url(),status:r.status()})});
   await page.goto(base,{waitUntil:'networkidle'});await page.waitForTimeout(250);await page.screenshot({path:resolve(artifacts,name+'-baseline.png'),fullPage:false});
   await page.route(new URL('dist/main.js',base).href,async route=>{const response=await route.fetch();await route.fulfill({response,body:prelude+'\n'+(await response.text()).replace('\n    renderer.render(game);', '\n    '+instrumentation+'\n    renderer.render(game);')})});
   await page.reload({waitUntil:'networkidle'});const engine=await page.evaluate(sharedSetup,bundle);
   const hostKeys=[];await page.evaluate(()=>__v.fresh());
   for(const key of ['ArrowLeft','ArrowRight','ArrowUp','x','z','ControlLeft','ArrowDown','Space','c']){
    const before=await page.evaluate(()=>__v.state());await page.keyboard.press(key);const after=await page.evaluate(()=>__v.state());hostKeys.push({key,before,after});
   }
   await page.evaluate(()=>{if(__v.state().count!==4||!__v.state().held)throw Error('host key sequence');});
   const checks=await page.evaluate(sharedChecks);checks.hostKeys=hostKeys;if(JSON.stringify(hostKeys.map(({before,after})=>({before,after})))!==JSON.stringify(checks.keys.map(({before,after})=>({before,after}))))throw Error('host/DOM key divergence');
   await page.evaluate(()=>{__v.fresh('O');window.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyP',key:'p'}));__app.render()});
   if(width===390)await page.evaluate(()=>window.scrollTo(0,document.querySelector('.board-column').offsetTop-20));
   await page.waitForTimeout(250);await page.screenshot({path:resolve(artifacts,name+'-paused.png'),fullPage:false});
   const pauseButton=await page.locator('#btn-pause').innerText();await page.locator('#btn-pause').click();
   checks.pauseButton={text:pauseButton,paused:await page.evaluate(()=>__app.game.paused)};if(checks.pauseButton.paused)throw Error('Resume click');
   await page.evaluate(()=>{let n=0;while(!__v.state().over&&n++<100)window.dispatchEvent(new KeyboardEvent('keydown',{code:'Space',key:' '}));__app.render()});
   await page.waitForTimeout(250);await page.screenshot({path:resolve(artifacts,name+'-gameover.png'),fullPage:false});
   await page.keyboard.press('r');await page.evaluate(()=>__app.render());
   checks.hostRestart=await page.evaluate(()=>({state:__v.state(),overlayHidden:!document.getElementById('board-overlay').classList.contains('visible')}));
   if(checks.hostRestart.state.count||checks.hostRestart.state.score||checks.hostRestart.state.over||!checks.hostRestart.overlayHidden)throw Error('host restart');
   await page.evaluate(()=>{__v.fresh('O');__v.g().hold();__v.a.clear(__v.g());__v.a.place(__v.g(),'T',0,3,4);__app.render()});
   await page.waitForTimeout(250);await page.screenshot({path:resolve(artifacts,name+'.png'),fullPage:width===390});
   if(width===390){await page.evaluate(()=>window.scrollTo(0,document.querySelector('.board-column').offsetTop-20));await page.waitForTimeout(250);await page.screenshot({path:resolve(artifacts,'mobile-board.png')});await page.evaluate(()=>document.querySelector('.side-panel:last-child').scrollIntoView());await page.waitForTimeout(250);await page.screenshot({path:resolve(artifacts,'mobile-next.png')});}if(errors.length)throw Error(JSON.stringify(errors));if(consoleErrors.length||failedAssets.length)throw Error(JSON.stringify({consoleErrors,failedAssets}));out.views[name]={engine,...checks,errors,consoleErrors,failedAssets};
  }finally{await context.close()}
 }}finally{await browser.close();process.removeListener('SIGTERM',shutdown);process.removeListener('SIGINT',shutdown)}console.log(JSON.stringify(out));
}
module.exports={sharedSetup,sharedChecks,bundleModule,instrumentation,prelude};
if(require.main===module)(process.argv[2]==='--bundle'?bundleModule().then(console.log):main(...process.argv.slice(2))).catch(e=>{console.error(e);process.exitCode=1});
