// Browser audit explicitly uses the installed library; no browser downloads.
const {chromium}=require('../node_modules/playwright');
const assert=require('node:assert/strict');
const {resolve}=require('node:path');
const {pathToFileURL}=require('node:url');
async function main(base,artifacts){
 const audit=await import(pathToFileURL(resolve(__dirname,'hungerg-default-audit.mjs')));
 const browser=await chromium.launch({headless:true}),out={browser:browser.version(),views:{}};
 const shutdown=async()=>{await browser.close();process.exit(130)};
 process.once('SIGINT',shutdown);process.once('SIGTERM',shutdown);
 try{for(const[name,width,height]of [['desktop',1280,800],['mobile',390,844]]){
  const context=await browser.newContext({viewport:{width,height},hasTouch:name==='mobile'});
  try{
   const page=await context.newPage(),errors=[],failedAssets=[];
   page.on('pageerror',e=>errors.push(e.message));
   page.on('response',r=>{if(r.status()>=400&&!r.url().endsWith('/favicon.ico'))failedAssets.push(r.url())});
   page.on('requestfailed',r=>failedAssets.push(r.url()));
   await page.addInitScript(()=>{let seed=2026;Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32)});
   await page.goto(base,{waitUntil:'networkidle'});
   await page.locator('#overlayButton').click();await page.keyboard.press('Space');
   await page.waitForFunction(()=>Number(document.querySelector('#scoreValue').textContent.replaceAll(',',''))>0);
   await page.screenshot({path:resolve(artifacts,name+'-baseline.png'),fullPage:true});
   const baselineProgress=[];
   const dimensions=()=>page.evaluate(()=>({height:document.documentElement.scrollHeight,hold:document.querySelector('#holdPreview').getBoundingClientRect().height,nextY:document.querySelector('.next-list').getBoundingClientRect().y+scrollY}));
   baselineProgress.push({action:'start/drop',...await dimensions()});
   await page.keyboard.press('c');baselineProgress.push({action:'hold',...await dimensions()});
   for(let i=0;i<8;i++){await page.keyboard.press('Space');baselineProgress.push({action:'drop'+i,...await dimensions()})}
   await page.screenshot({path:resolve(artifacts,name+'-progression.png'),fullPage:true});
   if(name==='mobile')assert(baselineProgress.at(-1).hold>baselineProgress[0].hold+300);else assert.equal(baselineProgress.at(-1).hold,baselineProgress[0].hold);
   await page.addInitScript(()=>{
    let seed=31415;Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32);
    window.requestAnimationFrame=cb=>{window.__frame=cb;return 1};
    window.__draw=[];
    const proto=CanvasRenderingContext2D.prototype,rr=proto.roundRect,fill=proto.fill,stroke=proto.stroke;
    proto.roundRect=function(...a){this.__rect=a;return rr.apply(this,a)};
    proto.fill=function(...a){if(this.__rect)__draw.push({canvas:this.canvas.id||'next',kind:'fill',rect:this.__rect.slice(0,4),alpha:this.globalAlpha});return fill.apply(this,a)};
    proto.stroke=function(...a){if(this.__rect&&this.globalAlpha===.55)__draw.push({canvas:this.canvas.id,kind:'ghost',rect:this.__rect.slice(0,4)});return stroke.apply(this,a)};
   });
   await page.route(new URL('dist/app.js',base).href,async route=>{
    const response=await route.fetch();
    const access=`window.__app={game,get previewKey(){return previewKey},reset(g){releaseAllInputs();const listeners=game.listeners;Object.assign(game,g.raw);game.listeners=listeners;previousTime=0;lastPhase='ready';previewKey='';this.render()},render(){syncHud();syncOverlay();syncPreviews();renderer.draw(game,0)}};`;
    await route.fulfill({response,body:(await response.text())+'\n'+access});
   });
   await page.reload({waitUntil:'networkidle'});
   const engine=await page.evaluate(async({factory,probe,normalizer,oracle})=>{
    const raw={...await import('/dist/game.js'),...await import('/dist/tetromino.js'),...await import('/dist/randomizer.js')};
    const m=(0,eval)('('+normalizer+')')(raw),adapter=(0,eval)('('+factory+')');
    const engine=new Function('adapter','m','oracle','return ('+probe+')(m,oracle)')(adapter,m,oracle),a=adapter(m);
    let now=0;const g=()=>m.wrap(__app.game),frame=dt=>{now+=dt;__frame(now)},advance=(ms,dt=10)=>{while(ms>1e-8){const d=Math.min(dt,ms);frame(d);ms-=d}};
    const fresh=(kind='T',r=0,x=3,y=4)=>{now=0;__app.reset(a.make());a.clear(g());a.place(g(),kind,r,x,y);__app.render()};
    const state=()=>({pose:g().active?a.pose(g()):null,count:a.count(g()),score:g().score,held:g().held,used:g().usedHold,over:g().over});
    window.__v={a,g,frame,advance,fresh,state};fresh();return engine;
   },{factory:audit.adapter.toString(),probe:audit.probes.toString(),normalizer:audit.normalize.toString(),oracle:{reference:audit.reference,normalKicks:audit.normalKicks,iKicks:audit.iKicks}});
   await page.evaluate(()=>__v.fresh());
   const previewBefore=await page.evaluate(()=>({key:__app.previewKey,queue:__app.game.queue.slice()}));
   await page.keyboard.press('Space');
   const previewAfter=await page.evaluate(()=>({key:__app.previewKey,queue:__app.game.queue.slice()}));
   assert.equal(previewAfter.key,previewBefore.key);assert.notDeepEqual(previewAfter.queue,previewBefore.queue);
   assert.notEqual(previewAfter.key.split('|')[1],previewAfter.queue.join(''));
   await page.evaluate(()=>__v.fresh());
   const keys=[];
   for(const key of ['ArrowLeft','ArrowRight','ArrowUp','x','z','ControlLeft','ArrowDown','Space','c']){
    const before=await page.evaluate(()=>__v.state());
    if(key==='ArrowDown'){await page.keyboard.down(key);await page.evaluate(()=>__v.frame(1));await page.keyboard.up(key)}else await page.keyboard.press(key);
    await page.evaluate(()=>__app.render());keys.push({key,before,after:await page.evaluate(()=>__v.state())});
   }
   assert.equal(keys[0].after.pose.x,keys[0].before.pose.x-1);assert.equal(keys[1].after.pose.x,keys[1].before.pose.x+1);
   for(let i=2;i<6;i++)assert.equal(keys[i].after.pose.r,(keys[i].before.pose.r+(i<4?1:3))%4);
   assert.equal(keys[6].after.score,keys[6].before.score+1);assert.equal(keys[7].after.count,4);assert(keys[8].after.held);
   const spins={};
   for(const kind of ['travel','mini','full']){
    await page.evaluate(kind=>{const{a,g,fresh}=__v;if(kind==='travel'){fresh('T',0,0,3);for(const p of [[0,17],[0,19],[2,19]])a.put(g(),...p)}else{fresh('T',3,3,17);for(const p of [[5,17],[3,19],kind==='full'?[3,17]:[5,19]])a.put(g(),...p)}},kind);
    await page.keyboard.press('ArrowUp');const distance=await page.evaluate(()=>__v.g().ghost().y-__v.g().active.y);
    await page.keyboard.press('Space');spins[kind]={distance,actual:(await page.evaluate(()=>__v.state())).score,expected:{travel:28,mini:100,full:400}[kind]};
    assert.equal(spins[kind].actual,{travel:128,mini:100,full:400}[kind]);
   }
   const srs=[];for(const witness of engine.srsWitnesses){
    await page.evaluate(w=>{__v.fresh(w.before.kind,w.before.r,w.before.x,w.before.y);for(const p of w.stack)__v.a.put(__v.g(),...p)},witness);
    await page.keyboard.press(witness.d===1?'ArrowUp':'z');const actual=(await page.evaluate(()=>__v.state())).pose;
    assert.deepEqual(actual,witness.actual);srs.push({...witness,actual});
   }
   const partialPublic=await page.evaluate(()=>{__v.fresh('I',0,3,0);for(const p of [[5,0],[3,0],[6,2],[3,2]])__v.a.put(__v.g(),...p);__v.g().queue[0]='T';return{before:__v.state()}});
   await page.keyboard.press('ArrowUp');partialPublic.rotated=await page.evaluate(()=>__v.state());await page.keyboard.press('Space');partialPublic.after=await page.evaluate(()=>__v.state());assert.equal(partialPublic.after.over,true);
   const hidden=[];for(const partial of [false,true]){
    await page.evaluate(partial=>{const{fresh,a,g}=__v;fresh('O',0,-1,partial?-1:-2);a.put(g(),0,partial?1:0);g().queue[0]='I'},partial);
    await page.keyboard.press('Space');hidden.push({partial,state:await page.evaluate(()=>__v.state())});assert.equal(hidden.at(-1).state.over,true);
   }
   await page.evaluate(()=>__v.fresh('O',0,3,18));await page.evaluate(()=>__v.advance(100));
   for(let i=0;i<15;i++)await page.keyboard.press(i%2?'ArrowLeft':'ArrowRight');
   await page.evaluate(()=>__v.advance(499));const lock499=await page.evaluate(()=>__v.state());assert.equal(lock499.count,0);
   await page.keyboard.press('ArrowRight');await page.evaluate(()=>__v.advance(1));assert.equal((await page.evaluate(()=>__v.state())).count,4);
   const contact=await page.evaluate(()=>{__v.fresh('O',0,3,17);let ms=0;while(!__v.state().count&&ms<2000){__v.frame(100);ms+=100}return{actual:ms,expected:1500}});assert.equal(contact.actual,1400);
   const refresh=[];for(const hz of [60,144])refresh.push(await page.evaluate(hz=>{__v.fresh('O',0,3,0);__v.g().lines=10;__v.advance(1592,1000/hz);return{hz,state:__v.state()}},hz));
   assert.deepEqual(refresh.map(v=>v.state.pose.y),[1,2]);
   await page.evaluate(()=>{__v.fresh('O',0,3,0);__v.advance(800)});await page.keyboard.down('ArrowDown');await page.evaluate(()=>__v.frame(1));await page.keyboard.up('ArrowDown');
   const softEntry=await page.evaluate(()=>__v.state());assert.equal(softEntry.pose.y,1);assert.equal(softEntry.score,1);
   await page.evaluate(()=>__v.fresh());const beforePause=await page.evaluate(()=>__v.state());await page.keyboard.press('p');await page.evaluate(()=>__v.advance(2000));assert.deepEqual(await page.evaluate(()=>__v.state()),beforePause);
   await page.keyboard.press('Space');assert.equal(await page.evaluate(()=>__app.game.phase),'playing');
   await page.keyboard.down('ArrowLeft');await page.evaluate(()=>__v.advance(300));await page.keyboard.up('ArrowLeft');const das=await page.evaluate(()=>__v.state());assert.equal(das.pose.x,0);
   await page.evaluate(()=>__v.fresh());await page.keyboard.down('ArrowLeft');await page.keyboard.down('ArrowRight');await page.keyboard.up('ArrowRight');await page.keyboard.up('ArrowLeft');const opposite=await page.evaluate(()=>__v.state());assert.equal(opposite.pose.x,2);
   await page.evaluate(()=>{__v.fresh();window.dispatchEvent(new Event('blur'))});assert.equal(await page.evaluate(()=>__app.game.phase),'paused');await page.keyboard.press('p');
   await page.locator('#pauseButton').click();await page.locator('#pauseButton').click();await page.keyboard.press('Space');assert.equal((await page.evaluate(()=>__v.state())).count,4);
   await page.evaluate(()=>__v.fresh());let drops=0;while(!(await page.evaluate(()=>__v.state().over))&&drops++<100)await page.keyboard.press('Space');assert(drops<100);
   const gameover=await page.evaluate(()=>({state:__v.state(),overlayHidden:document.querySelector('#gameOverlay').hidden,text:document.querySelector('#gameOverlay').textContent}));assert.equal(gameover.overlayHidden,false);
   await page.keyboard.press('r');const restarted=await page.evaluate(()=>__v.state());assert.equal(restarted.count,0);assert.equal(restarted.over,false);assert.equal(restarted.score,0);
   const restartBag=await page.evaluate(()=>{const{a,g}=__v,arr=[];for(let i=0;i<7;i++){arr.push(g().active.kind);a.clear(g());g().hardDrop()}return{sequence:arr,distinct:new Set(arr).size}});
   await page.evaluate(()=>__app.reset(__v.a.make(42)));await page.keyboard.press('c');
   drops=0;while(!(await page.evaluate(()=>__v.state().over))&&drops++<100)await page.keyboard.press('Space');assert(drops<100);
   await page.keyboard.press('r');
   const seededRestartBag=await page.evaluate(()=>{const{a,g}=__v,arr=[];for(let i=0;i<7;i++){arr.push(g().active.kind);a.clear(g());g().hardDrop()}return{sequence:arr,distinct:new Set(arr).size}});assert.equal(seededRestartBag.distinct,6);
   const touch=[];if(name==='mobile')for(const action of ['left','right','rotate-cw','rotate-ccw','soft','hold','hard']){
    await page.evaluate(()=>__v.fresh());const before=await page.evaluate(()=>__v.state());const button=page.locator(`[data-action="${action}"]`);
    if(action==='soft'){await button.scrollIntoViewIfNeeded();const box=await button.boundingBox();await page.mouse.move(box.x+box.width/2,box.y+box.height/2);await page.mouse.down();await page.evaluate(()=>__v.frame(1));await page.mouse.up()}else await button.click();
    const after=await page.evaluate(()=>__v.state());touch.push({action,before,after});
    if(action==='left'||action==='right')assert.equal(after.pose.x,before.pose.x+(action==='left'?-1:1));
    if(action.startsWith('rotate'))assert.equal(after.pose.r,(before.pose.r+(action.endsWith('ccw')?3:1))%4);
    if(action==='soft')assert.equal(after.score,1);if(action==='hold')assert.equal(after.held,'T');if(action==='hard')assert.equal(after.count,4);
   }
   await page.evaluate(()=>{
    const{fresh,g,a}=__v;fresh('O');g().hold();a.clear(g());a.place(g(),'T',0,3,4);__draw=[];
   });
   // Request preview redraw through the observation handle, never change rule/render bodies.
   const presentation=await page.evaluate(()=>{
    __app.reset(__v.g());__draw=[];window.dispatchEvent(new Event('resize'));__app.render();window.scrollTo(0,0);
    const rect=e=>{const r=e.getBoundingClientRect();return{x:r.x,y:r.y,width:r.width,height:r.height,backing:e instanceof HTMLCanvasElement?[e.width,e.height]:null}};
    const previews=__draw.filter(v=>v.kind==='fill'&&v.canvas!=='gameCanvas');
    const ghosts=__draw.filter(v=>v.kind==='ghost');
    return{scrollWidth:document.documentElement.scrollWidth,scrollHeight:document.documentElement.scrollHeight,board:rect(document.querySelector('#gameCanvas')),hold:rect(document.querySelector('#holdPreview')),next:[...document.querySelectorAll('.next-list canvas')].map(rect),touch:rect(document.querySelector('.touch-controls')),overlayHidden:document.querySelector('#gameOverlay').hidden,held:__v.g().held,previews,ghosts};
   });
   assert.equal(presentation.scrollWidth,width);assert.equal(presentation.overlayHidden,true);assert.equal(presentation.held,'O');
   assert.equal(presentation.previews.length,24);assert.equal(presentation.ghosts.length,4);
   for(const p of presentation.previews)assert(Math.abs(p.rect[2]-p.rect[3])<1e-8);
   await page.screenshot({path:resolve(artifacts,name+'.png'),fullPage:true});
   assert.deepEqual(errors,[]);assert.deepEqual(failedAssets,[]);
   out.views[name]={baseline:{started:true,hardDropPointsPositive:true,progression:baselineProgress},previewBefore,previewAfter,engine,keys,spins,srs,partialPublic,hidden,lock499,contact,refresh,softEntry,pauseBlurButtons:'pass',das,opposite,gameover,restarted,restartBag,seededRestartBag,touch,presentation,errors,failedAssets};
  }finally{await context.close()}
 }}finally{await browser.close();process.removeListener('SIGTERM',shutdown);process.removeListener('SIGINT',shutdown)}
 console.log(JSON.stringify(out));
}
main(...process.argv.slice(2)).catch(e=>{console.error(e);process.exitCode=1});
