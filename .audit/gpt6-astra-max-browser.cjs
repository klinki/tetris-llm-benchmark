// Installed Playwright; baseline entry is unchanged. Instrumentation only adds accessors.
const {chromium}=require('../node_modules/playwright');
const assert=require('node:assert/strict');
const {resolve}=require('node:path');
const {pathToFileURL}=require('node:url');
// Shared-preview and standalone Playwright use identical deterministic fixtures.
async function sharedSetup(bundle) {
 const raw={...await import('/dist/game.js'),...await import('/dist/pieces.js')};
 const m=(0,eval)('('+bundle.normalizer+')')(raw),adapter=(0,eval)('('+bundle.adapter+')');
 const engine=new Function('adapter','m','oracle','return ('+bundle.probe+')(m,oracle)')(adapter,m,bundle.oracle),a=adapter(m);
 let now=0;
 const g=()=>m.wrap(__app.game),frame=dt=>{now+=dt;__frame(now)},advance=ms=>{while(ms>1e-8){const dt=Math.min(10,ms);frame(dt);ms-=dt}};
 const fresh=(kind='T',r=0,x=3,y=4)=>{now=0;__app.reset(a.make());a.clear(g());a.place(g(),kind,r,x,y);document.querySelector('#board').focus();__app.render()};
 const state=()=>({pose:g().active?a.pose(g()):null,count:a.count(g()),score:g().score,held:g().held,used:g().usedHold,over:g().over});
 window.__v={a,g,frame,advance,fresh,state};fresh();return engine;
}
function sharedChecks() {
 const {a,g,frame,advance,fresh,state}=__v,out={};
 const eq=(v,w,label)=>{if(JSON.stringify(v)!==JSON.stringify(w))throw Error(label+': '+JSON.stringify({v,w}))};
 const key=code=>{window.dispatchEvent(new KeyboardEvent('keydown',{code,bubbles:true,cancelable:true}));window.dispatchEvent(new KeyboardEvent('keyup',{code,bubbles:true}))};
 out.keys=[];fresh();for(const code of ['ArrowLeft','ArrowRight','ArrowUp','KeyX','KeyZ','ControlLeft','ArrowDown','Space','KeyC']){const before=state();key(code);out.keys.push({code,before,after:state()})}
 eq(out.keys[0].after.pose.x,2,'left');eq(out.keys[1].after.pose.x,3,'right');
 for(let i=2;i<6;i++)eq(out.keys[i].after.pose.r,(out.keys[i].before.pose.r+(i<4?1:3))%4,'rotation');
 eq(out.keys[6].after.score,1,'soft');eq(out.keys[7].after.count,4,'drop');eq(out.keys[8].after.held!==null,true,'hold');
 out.spins={};for(const kind of ['travel','mini','full']){
  if(kind==='travel'){fresh('T',0,0,3);for(const[x,y]of [[0,17],[0,19],[2,19]])a.put(g(),x,y)}
  else{fresh('T',3,3,17);for(const[x,y]of [[5,17],[3,19],kind==='full'?[3,17]:[5,19]])a.put(g(),x,y)}
  key('ArrowUp');const distance=g().ghost().y-g().active.y;key('Space');out.spins[kind]={distance,score:state().score};eq(state().score,{travel:28,mini:100,full:400}[kind],'spin');
 }
 fresh('O',0,3,18);advance(100);for(let i=0;i<15;i++)key(i%2?'ArrowLeft':'ArrowRight');eq(state().count,0,'15');advance(499);eq(state().count,0,'15+499');key('ArrowRight');advance(1);eq(state().count,4,'16+500');out.cap='pass';
 out.ledges=[];for(const retained of [false,true]){
  fresh('O',0,-1,12);a.put(g(),0,14);a.put(g(),1,14);for(let i=0;i<(retained?15:14);i++)key(i%2?'ArrowLeft':'ArrowRight');if(retained)advance(490);key('ArrowRight');key('ArrowRight');
  let t=0;while(g().active.y<20&&t++<8000)frame(1);const resets=g().resets,lock=g().lock;eq(t,6000,'land');if(!retained){advance(400);key('ArrowRight')}advance(retained?10:100);
  eq(state().count,6,'known lower-row lock defect');out.ledges.push({retained,land:t,resets,lock,after:state(),expectedCells:2});
 }
 fresh('O',0,3,17);let contact=0;while(!state().count&&contact<2000){frame(100);contact+=100}eq(contact,1500,'contact');out.contact=contact;
 fresh('O',0,3,0);advance(800);key('ArrowDown');frame(1);out.softEntry=state();eq(out.softEntry.pose.y,1,'soft-entry');eq(out.softEntry.score,1,'soft-entry points');
 fresh('O',0,-1,12);a.put(g(),0,14);a.put(g(),1,14);advance(400);key('ArrowRight');advance(400);window.dispatchEvent(new KeyboardEvent('keydown',{code:'ArrowDown'}));key('ArrowRight');key('ArrowRight');frame(1);window.dispatchEvent(new KeyboardEvent('keyup',{code:'ArrowDown'}));out.softEntryLedge=state();eq(state().pose.y,12,'blocked-entry');eq(state().score,0,'blocked-entry points');
 out.hidden=[];for(const partial of [false,true]){fresh('O',0,-1,partial?-1:-2);a.put(g(),0,partial?1:0);g().queue[0]='I';key('Space');out.hidden.push({partial,over:state().over});eq(state().over,!partial,'hidden')}
 out.refresh=[];for(const hz of [60,144]){fresh('O',0,3,1);for(let i=0;i<hz;i++)frame(1100/hz);eq(state().pose.y,2,'refresh');out.refresh.push({hz,state:state()})}
 fresh();const before=state();key('KeyP');key('Space');advance(2000);eq(state(),before,'pause');key('KeyP');key('Space');eq(state().count,4,'resume');fresh();window.dispatchEvent(new Event('blur'));eq(__app.paused,true,'blur');key('KeyP');out.pauseAndBlur='pass';
 fresh();let drops=0;while(!state().over&&drops++<100)key('Space');eq(drops<100,true,'topout');__app.render();out.gameover={drops,state:state(),title:document.querySelector('#overlay-title').textContent};key('KeyR');eq(state().count,0,'restart');eq(state().score,0,'restart score');eq(state().over,false,'restart over');out.restart='pass';
 fresh();document.querySelector('#pause-button').click();document.querySelector('#pause-button').click();key('Space');eq(state().count,4,'button space');out.buttonSpace='pass';
 document.querySelector('#help-button').click();eq(__app.paused,true,'help pause');eq(document.querySelector('#help-dialog').open,true,'help open');document.querySelector('#help-dialog').close();
 // Dialog close event is asynchronous; it is checked separately after yielding.
 out.touch=[];if(innerWidth===390)for(const action of ['left','right','cw','ccw','soft','hold','drop']){document.querySelector('#help-dialog').dispatchEvent(new Event('close'));fresh();const before=state();document.querySelector(`[data-action="${action}"]`).click();const after=state();out.touch.push({action,before,after});if(action==='left'||action==='right')eq(after.pose.x,before.pose.x+(action==='left'?-1:1),action);if(action==='cw'||action==='ccw')eq(after.pose.r,(before.pose.r+(action==='cw'?1:3))%4,action);if(action==='soft')eq(after.score,1,action);if(action==='hold')eq(after.held,'T',action);if(action==='drop')eq(after.count,4,action)}
 document.querySelector('#help-dialog').dispatchEvent(new Event('close'));fresh('O');g().hold();a.clear(g());a.place(g(),'T',0,3,4);__app.render();window.scrollTo(0,0);
 const rect=e=>{const r=e.getBoundingClientRect();return{x:r.x,y:r.y,width:r.width,height:r.height}};
 out.layout={viewport:[innerWidth,innerHeight],scrollWidth:document.documentElement.scrollWidth,scrollHeight:document.documentElement.scrollHeight,board:rect(document.querySelector('#board')),hold:rect(document.querySelector('#hold')),next:rect(document.querySelector('#next')),held:g().held,overlay:getComputedStyle(document.querySelector('#overlay')).display};
 eq(out.layout.scrollWidth<=innerWidth,true,'width');eq(out.layout.held,'O','held');eq(out.layout.overlay,'none','overlay');out.eventMethod='DOM keyboard events, assistive clicks; engine actions and app RAF unchanged';return out;
}
async function main(base,artifacts){
 const audit=await import(pathToFileURL(resolve(__dirname,'gpt6-astra-max-audit.mjs')));
 const bundle={normalizer:audit.normalize.toString(),adapter:audit.adapter.toString(),probe:audit.probes.toString(),oracle:{reference:audit.reference,normalKicks:audit.normalKicks,iKicks:audit.iKicks}};
 const browser=await chromium.launch({headless:true}),out={browser:browser.version(),transport:'installed Playwright',views:{}};
 const shutdown=async()=>{await browser.close();process.exit(130)};process.once('SIGTERM',shutdown);process.once('SIGINT',shutdown);
 try{for(const[name,width,height]of [['desktop',1280,800],['mobile',390,844]]){
  const context=await browser.newContext({viewport:{width,height}});
  try{const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.goto(base,{waitUntil:'networkidle'});await page.locator('#play-button').click();await page.keyboard.press('Space');await page.screenshot({path:resolve(artifacts,name+'-baseline.png'),fullPage:true});
   await page.addInitScript(()=>{let seed=31415;Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32);window.requestAnimationFrame=cb=>{window.__frame=cb;return 1}});
   await page.route(new URL('dist/main.js',base).href,async route=>{const response=await route.fetch();await route.fulfill({response,body:(await response.text())+'\nwindow.__app={get game(){return game},reset(g){Object.assign(game,g.raw);input.clear();lastTime=0;lastStatus=null;lastPieces=0;clearUntil=0;renderer.revision=-1},render(){renderer.revision=-1;updateUI(lastTime);renderer.render(game,lastTime)},get paused(){return game.status==="paused"}};'})});
   await page.reload({waitUntil:'networkidle'});const engine=await page.evaluate(sharedSetup,bundle),checks=await page.evaluate(sharedChecks);await page.screenshot({path:resolve(artifacts,name+'.png'),fullPage:true});assert.deepEqual(errors,[]);out.views[name]={engine,...checks,errors};
  }finally{await context.close()}
 }}finally{await browser.close();process.removeListener('SIGTERM',shutdown);process.removeListener('SIGINT',shutdown)}console.log(JSON.stringify(out));
}
module.exports={sharedSetup,sharedChecks};
if(require.main===module){
 const task=process.argv[2]==='--bundle' ? (async()=>{
  const a=await import(pathToFileURL(resolve(__dirname,'gpt6-astra-max-audit.mjs')));
  console.log('export const bundle='+JSON.stringify({normalizer:a.normalize.toString(),adapter:a.adapter.toString(),probe:a.probes.toString(),oracle:{reference:a.reference,normalKicks:a.normalKicks,iKicks:a.iKicks}})+';\nexport const setup='+sharedSetup.toString()+';\nexport const checks='+sharedChecks.toString()+';');
 })() : main(...process.argv.slice(2));
 task.catch(e=>{console.error(e);process.exitCode=1});
}
