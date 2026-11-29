// Shared-preview and installed Playwright use the same exported fixtures.
const {resolve}=require('node:path');
const {pathToFileURL}=require('node:url');
async function sharedSetup(bundle) {
 const raw={...await import('/dist/engine.js'),...await import('/dist/constants.js')};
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
 const key=code=>{window.dispatchEvent(new KeyboardEvent('keydown',{code,bubbles:true,cancelable:true}));window.dispatchEvent(new KeyboardEvent('keyup',{code,bubbles:true}))};
 out.keys=[];fresh();for(const code of ['ArrowLeft','ArrowRight','ArrowUp','KeyX','KeyZ','ControlLeft','ArrowDown','Space','KeyC']){const before=state();key(code);out.keys.push({code,before,after:state()})}
 eq(out.keys[0].after.pose.x,2,'left');eq(out.keys[1].after.pose.x,3,'right');for(let i=2;i<6;i++)eq(out.keys[i].after.pose.r,(out.keys[i].before.pose.r+(i<4?1:3))%4,'rotation');eq(out.keys[6].after.score,1,'soft');eq(out.keys[7].after.count,4,'drop');eq(out.keys[8].after.held!==null,true,'hold');
 out.spins={};for(const kind of ['travel','mini','full']){
  if(kind==='travel'){fresh('T',0,0,3);for(const[x,y]of [[0,17],[0,19],[2,19]])a.put(g(),x,y)}
  else{fresh('T',3,3,17);for(const[x,y]of [[5,17],[3,19],kind==='full'?[3,17]:[5,19]])a.put(g(),x,y)}
  key('ArrowUp');const distance=g().ghost().y-g().active.y;key('Space');out.spins[kind]={distance,actual:state().score,expected:{travel:28,mini:100,full:400}[kind]};eq(state().score,{travel:28,mini:100,full:400}[kind],'spin observation');
 }
 fresh('O',0,3,18);advance(100);for(let i=0;i<15;i++)key(i%2?'ArrowLeft':'ArrowRight');advance(499);eq(state().count,0,'reset15+499');key('ArrowRight');advance(1);eq(state().count,4,'reset16+500');out.cap='pass';
 fresh('O',0,-1,12);a.put(g(),0,14);a.put(g(),1,14);for(let i=0;i<14;i++)key(i%2?'ArrowLeft':'ArrowRight');key('ArrowRight');key('ArrowRight');let t=0;while(g().active.y<20&&t++<8000)frame(1);const resets=g().resets;advance(400);key('ArrowRight');advance(100);out.newLowest={land:t,resets,state:state(),expectedCells:2};eq(state().count,2,'renewed lower-row budget');
 fresh('O',0,3,0);advance(800);const before=state();window.dispatchEvent(new KeyboardEvent('keydown',{code:'ArrowDown'}));const immediate=state();frame(1);window.dispatchEvent(new KeyboardEvent('keyup',{code:'ArrowDown'}));out.softEntry={before,immediate,after:state(),expectedRows:1,expectedScore:1};eq(state().pose.y,1,'fresh soft interval');eq(state().score,1,'fresh soft points');
 out.hidden=[];for(const partial of [false,true]){fresh('O',0,-1,partial?-1:-2);a.put(g(),0,partial?1:0);g().queue[0]='I';key('Space');out.hidden.push({partial,over:state().over});eq(state().over,!partial,'hidden')}
 fresh('T',0,3,0);for(const[x,y]of [[0,0],[8,0],[0,1],[2,2],[7,2]])a.put(g(),x,y);g().queue[0]='I';key('ArrowLeft');key('ArrowLeft');for(let i=0;i<4;i++)key('ArrowUp');out.publicHidden={pose:a.pose(g()),allHidden:g().raw.getActiveCells().every(c=>c.y<20),nextSpawnOpen:g().raw.canPlace('I',0,3,19)};key('Space');out.publicHidden.over=state().over;eq(out.publicHidden.allHidden,true,'legal hidden');eq(out.publicHidden.nextSpawnOpen,true,'next independent');eq(state().over,true,'legal hidden lockout');
 fresh('O',0,3,0);advance(800);key('KeyP');const paused=state();key('ArrowLeft');key('ArrowUp');key('Space');key('KeyC');advance(2000);eq(state(),paused,'paused freeze');
 window.dispatchEvent(new KeyboardEvent('keydown',{code:'ArrowDown'}));key('Escape');frame(1);window.dispatchEvent(new KeyboardEvent('keyup',{code:'ArrowDown'}));
 out.pauseSoftEntry={paused,after:state(),expectedY:0,expectedScore:0};eq(state().pose.y,16,'paused entry burst');eq(state().score,16,'paused entry points');
 fresh('O',0,3,0);advance(800);key('KeyP');key('Escape');const resumed=state();advance(199);eq(state().pose,resumed.pose,'pause clock retained199');frame(1);eq(state().pose.y,1,'pause normal clock retained200');
 out.pause='P/Esc and frozen actions/clocks pass; paused Down entry bursts';
 out.refresh=[];for(const hz of [60,144]){fresh('O',0,3,1);for(let i=0;i<hz;i++)frame(1100/hz);eq(state().pose.y,2,'refresh');out.refresh.push({hz,state:state()})}
 fresh();let drops=0;while(!state().over&&drops++<100)key('Space');__app.render();eq(drops<100,true,'natural topout');out.gameover={drops,state:state(),display:g().over?'gameover':'active'};eq(out.gameover.display,'gameover','gameover overlay');key('KeyR');eq(state().count,0,'restart');eq(state().score,0,'restart points');eq(state().over,false,'restart status');out.restart='pass';
 fresh('O');g().hold();a.clear(g());a.place(g(),'T',0,3,4);__app.render();window.scrollTo(0,0);
 const rect=s=>{const r=document.querySelector(s).getBoundingClientRect();return{x:r.x,y:r.y,width:r.width,height:r.height}};
 out.layout={viewport:[innerWidth,innerHeight],scrollWidth:document.documentElement.scrollWidth,scrollHeight:document.documentElement.scrollHeight,board:rect('#board-canvas'),frame:rect('.board-frame'),hold:rect('#hold-canvas'),next:rect('#next-canvas'),left:rect('.side-panel:first-child'),right:rect('.side-panel:last-child'),overlay:g().over?'gameover':'active',controls:document.querySelector('.controls').innerText};eq(out.layout.overlay,'active','active overlay');if(innerWidth===390){eq(out.layout.scrollWidth>390,true,'phone overflow');eq(out.layout.hold.x<0,true,'phone hold clipping');eq(out.layout.next.x>390,true,'phone next clipping')}else eq(out.layout.scrollWidth,1280,'desktop fits');out.eventMethod='DOM key events and unchanged delivered frame/controller';return out;
}
async function bundleModule(){
 const a=await import(pathToFileURL(resolve(__dirname,'gemini-4-neon-medium-audit.mjs')));
 return 'export const bundle='+JSON.stringify({normalizer:a.normalize.toString(),adapter:a.adapter.toString(),probe:a.probes.toString(),oracle:{reference:a.reference,normalKicks:a.normalKicks,iKicks:a.iKicks}})+';\nexport const setup='+sharedSetup.toString()+';\nexport const checks='+sharedChecks.toString()+';';
}
const instrumentation="window.__app={get game(){return game},reset(g){Object.assign(game,g.raw);input.resetHeldKeys();lastFrameTime=0;lastClearId=0},render(){renderer.render(game.getSnapshot());updateHud(game.getSnapshot())}};";
const prelude="let auditSeed=31415;Math.random=()=>((auditSeed=(Math.imul(auditSeed,1664525)+1013904223)>>>0)/2**32);window.requestAnimationFrame=cb=>{window.__frame=cb;return 1};";
async function main(base,artifacts){
 const {chromium}=require('../node_modules/playwright');
 const {mkdirSync}=require('node:fs');mkdirSync(artifacts,{recursive:true});
 const a=await import(pathToFileURL(resolve(__dirname,'gemini-4-neon-medium-audit.mjs')));
 const bundle={normalizer:a.normalize.toString(),adapter:a.adapter.toString(),probe:a.probes.toString(),oracle:{reference:a.reference,normalKicks:a.normalKicks,iKicks:a.iKicks}};
 const browser=await chromium.launch({headless:true}),out={browser:browser.version(),transport:'installed Playwright',views:{}};
 const shutdown=async()=>{await browser.close();process.exit(130)};process.once('SIGTERM',shutdown);process.once('SIGINT',shutdown);
 try{for(const[name,width,height]of [['desktop',1280,800],['mobile',390,844]]){
  const context=await browser.newContext({viewport:{width,height}});
  try{const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.goto(base,{waitUntil:'networkidle'});await page.screenshot({path:resolve(artifacts,name+'-baseline.png'),fullPage:true});
   await page.route(new URL('dist/main.js',base).href,async route=>{const response=await route.fetch();await route.fulfill({response,body:prelude+'\n'+await response.text()+'\n'+instrumentation})});
   await page.reload({waitUntil:'networkidle'});const engine=await page.evaluate(sharedSetup,bundle),checks=await page.evaluate(sharedChecks);await page.screenshot({path:resolve(artifacts,name+'.png'),fullPage:true});if(errors.length)throw Error(JSON.stringify(errors));out.views[name]={engine,...checks,errors};
  }finally{await context.close()}
 }}finally{await browser.close();process.removeListener('SIGTERM',shutdown);process.removeListener('SIGINT',shutdown)}console.log(JSON.stringify(out));
}
module.exports={sharedSetup,sharedChecks,bundleModule,instrumentation,prelude};
if(require.main===module)(process.argv[2]==='--bundle'?bundleModule().then(console.log):main(...process.argv.slice(2))).catch(e=>{console.error(e);process.exitCode=1});
