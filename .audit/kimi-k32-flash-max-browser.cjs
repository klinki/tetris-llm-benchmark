// Installed Playwright; fixtures and clocks only, never replace delivered rule bodies.
const {chromium}=require('../node_modules/playwright');
const assert=require('node:assert/strict');
const {resolve}=require('node:path');
const {pathToFileURL}=require('node:url');
async function main(base,artifacts){
 const audit=await import(pathToFileURL(resolve(__dirname,'kimi-k32-flash-max-audit.mjs')));
 const browser=await chromium.launch({headless:true}),out={browser:browser.version(),views:{}};
 const shutdown=async()=>{await browser.close();process.exit(130);};process.once('SIGTERM',shutdown);process.once('SIGINT',shutdown);
 try{for(const[name,width,height,dpr]of[['desktop',1280,800,1],['mobile',390,844,1],['desktop-dpr2',1280,800,2]]){
  const context=await browser.newContext({viewport:{width,height},hasTouch:name==='mobile',deviceScaleFactor:dpr});
  try{
   const page=await context.newPage(),errors=[],failedAssets=[];
   page.on('pageerror',e=>errors.push(e.message));page.on('response',r=>{if(r.status()>=400&&!r.url().endsWith('/favicon.ico'))failedAssets.push(r.url());});
   await page.addInitScript(()=>{let seed=31415;Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32);});
   await page.goto(base,{waitUntil:'networkidle'});
   const before=await page.evaluate(()=>({...game.activePiece}));await page.waitForTimeout(2100);const after=await page.evaluate(()=>({...game.activePiece}));
   const natural={rowsAfter2100:after.y-before.y,score:Number(await page.locator('#score').textContent())};assert(natural.rowsAfter2100>=2);assert.equal(natural.score,0);
   await page.keyboard.press('ArrowLeft');await page.keyboard.press('x');await page.keyboard.press('Space');await page.keyboard.press('c');await page.waitForTimeout(80);assert(Number(await page.locator('#score').textContent())>0);
   await page.screenshot({path:resolve(artifacts,name+'-natural.png'),fullPage:true});
   await page.addInitScript(()=>{window.__now=0;Object.defineProperty(performance,'now',{value:()=>__now});window.requestAnimationFrame=cb=>{window.__frame=cb;return 1;};});
   await page.reload({waitUntil:'networkidle'});
   const engine=await page.evaluate(async({factory,probe,oracle})=>{
    const m={};for(const f of['game','pieces','constants','scoring','randomizer'])Object.assign(m,await import('/dist/'+f+'.js'));
    const adapter=(0,eval)('('+factory+')'),a=adapter(m),result=new Function('adapter','m','oracle','return ('+probe+')(m,"max",oracle,adapter)')(adapter,m,oracle);
    const g=()=>window.game,frame=dt=>{__now+=dt;__frame(__now);},advance=(ms,step=10)=>{while(ms>1e-8){const d=Math.min(step,ms);frame(d);ms-=d;}};
    const draw=()=>tetrisApp.renderer.render(),fresh=(...args)=>{tetrisApp.restart();a.clear(g());a.place(g(),...args);frame(0);draw();};
    window.__v={a,m,g,frame,advance,fresh,draw,state:()=>a.snap(g())};fresh();return result;
   },{factory:audit.adapter.toString(),probe:audit.probes.toString(),oracle:{reference:audit.reference,normalKicks:audit.normalKicks,iKicks:audit.iKicks}});
   const state=()=>page.evaluate(()=>__v.state()),keys=[];
   await page.evaluate(()=>__v.fresh('T',0,3,4));
   for(const key of['ArrowLeft','ArrowRight','ArrowUp','x','z','ControlLeft']){const before=await state();await page.keyboard.press(key);keys.push({key,before,after:await state()});}
   assert.equal(keys[0].after.pose.x,keys[0].before.pose.x-1);assert.equal(keys[1].after.pose.x,keys[1].before.pose.x+1);for(let i=2;i<6;i++)assert.equal(keys[i].after.pose.rotation,(keys[i].before.pose.rotation+(i<4?1:3))%4);
   const raf=[];for(const hz of[60,144])for(const[level,ms]of[[1,2100],[2,800],[10,600],[15,100]]){await page.evaluate(level=>{__v.fresh('T',0,3,2);__v.g().level=level;__v.g().lines=(level-1)*10;},level);const before=await state();await page.evaluate(({hz,ms})=>__v.advance(ms,1000/hz),{hz,ms});const after=await state();raf.push({hz,level,ms,rows:after.pose.y-before.pose.y,points:after.score});assert(after.pose.y>before.pose.y);assert.equal(after.score,0);}
   const softEntry=[];for(const prior of[0,800]){await page.evaluate(prior=>{__v.fresh('O',0,4,0);__v.advance(prior);},prior);const before=await state();await page.keyboard.down('ArrowDown');await page.evaluate(()=>__v.frame(1));softEntry.push({prior,before,after:await state()});await page.keyboard.up('ArrowDown');assert.equal(softEntry.at(-1).after.pose.y-before.pose.y,1);}
   await page.evaluate(()=>__v.fresh('T'));await page.keyboard.down('ArrowDown');await page.evaluate(()=>__v.advance(150));await page.keyboard.up('ArrowDown');const soft=await state();assert.equal(soft.score,5);await page.keyboard.press('Space');assert.equal((await state()).count,4);await page.keyboard.press('c');const held=await state();await page.keyboard.press('c');assert.deepEqual(await state(),held);
   const spins={};for(const kind of['travel','mini','full']){await page.evaluate(kind=>{const{a,g,fresh}=__v;if(kind==='travel'){fresh('T',0,0,3);for(const[x,y]of[[0,17],[0,19],[2,19]])a.put(g(),x,y);}else{fresh('T',3,3,17);for(const[x,y]of[[5,17],[3,19],kind==='full'?[3,17]:[5,19]])a.put(g(),x,y);}},kind);await page.keyboard.press('ArrowUp');spins[kind]={before:await state()};await page.keyboard.press('Space');spins[kind].after=await state();assert.equal(spins[kind].after.score,{travel:128,mini:100,full:400}[kind]);}
   await page.evaluate(()=>__v.fresh('O',0,4,14));const oRotation={before:await page.evaluate(()=>__v.a.cells(__v.g()))};await page.keyboard.press('ArrowUp');oRotation.after=await page.evaluate(()=>__v.a.cells(__v.g()));assert.deepEqual(oRotation.after,oRotation.before);
   const contact=[];for(const dt of[100,1000/60,1000/144]){contact.push(await page.evaluate(dt=>{__v.fresh('O',0,4,17);let elapsed=0,land;while(__v.a.count(game)===0&&elapsed<1800){__v.frame(dt);elapsed+=dt;if(land===undefined&&game.activePiece.y===18)land=elapsed;}return{dt,contact:land,lockAt:Math.round(elapsed*1e6)/1e6};},dt));}
   await page.evaluate(()=>{__v.fresh('L',1,2,15);for(const[x,y]of[[5,16],[6,17],[4,18]])__v.a.put(game,x,y);__v.frame(1);});
   for(let i=0;i<15;i++)await page.keyboard.press(i%2?'ArrowLeft':'ArrowRight');await page.evaluate(()=>__v.advance(490));const lift={before:await state()};await page.keyboard.press('z');lift.after=await state();await page.evaluate(()=>__v.frame(1));lift.airborne=await state();assert.equal(lift.after.lockTimer,490);assert.equal(lift.airborne.lockTimer,0);
   await page.evaluate(()=>{__v.fresh('T',0,4,15);const{a,g}=__v,holes=new Set(a.local('T',1).map(([x,y])=>`${x+3},${y+17}`));for(let y=17;y<20;y++)for(let x=0;x<10;x++)if(!holes.has(`${x},${y}`))a.put(g(),x,y);a.put(g(),4,15);});
   for(let i=0;i<12;i++){await page.evaluate(()=>__v.advance(10));await page.keyboard.press(i%2?'ArrowLeft':'ArrowRight');}const lowerKick={before:await state()};await page.keyboard.press('ArrowUp');lowerKick.after=await state();assert.equal(lowerKick.after.lockResets,13);
   await page.evaluate(()=>{__v.fresh('T',0,3,0);__v.a.put(game,7,2);__v.a.put(game,8,2);__v.a.nextI(game);});for(let i=0;i<4;i++)await page.keyboard.press('ArrowRight');await page.keyboard.press('ArrowUp');const hiddenPartial={before:await state()};await page.keyboard.press('Space');hiddenPartial.after=await state();assert.equal(hiddenPartial.after.count,5);
   await page.evaluate(()=>{__v.fresh('T',0,0,-2);for(const[x,y]of[[2,0],[3,1],[4,1]])__v.a.put(game,x,y);__v.a.nextI(game);});for(const key of['ArrowUp','z','ArrowLeft','ArrowLeft'])await page.keyboard.press(key);const hiddenWhole={before:await state()};await page.keyboard.press('Space');hiddenWhole.after=await state();assert(hiddenWhole.after.over);
   await page.evaluate(()=>{__v.fresh('T',0,3,4);game.hold();__v.frame(0);});
   const layout=await page.evaluate(()=>({documentWidth:document.documentElement.scrollWidth,documentHeight:document.documentElement.scrollHeight,canvases:[...document.querySelectorAll('canvas')].map(e=>{const r=e.getBoundingClientRect();return{id:e.id,x:r.x,y:r.y,width:r.width,height:r.height,backing:[e.width,e.height],visible:!!(r.width&&r.height)};}),dpr:devicePixelRatio,nextFrameDisplay:getComputedStyle(document.querySelector('.next-frame')).display,previewFrames:[...document.querySelectorAll('.preview-frame')].map(e=>{const r=e.getBoundingClientRect();return{x:r.x,y:r.y,width:r.width,height:r.height,overflow:getComputedStyle(e).overflow};}),gameOverDisplay:getComputedStyle(document.querySelector('#game-over-overlay')).display,touchDisplay:getComputedStyle(document.querySelector('.touch-controls')).display}));
   assert.equal(layout.documentWidth,width);assert.equal(layout.gameOverDisplay,'none');await page.screenshot({path:resolve(artifacts,name+'-controls.png'),fullPage:true});
   await page.keyboard.press('p');await page.evaluate(()=>__v.frame(0));const paused=await state();await page.evaluate(()=>__v.advance(2000));assert.deepEqual(await state(),paused);await page.keyboard.press('p');
   const touch={};if(name==='mobile'){await page.evaluate(()=>__v.fresh('T'));await page.locator('#control-left').tap();touch.left=await state();assert.equal(touch.left.pose.x,2);await page.locator('#control-cw').tap();assert.equal((await state()).pose.rotation,1);await page.locator('#control-down').tap();assert.equal((await state()).score,1);await page.locator('#control-drop').tap();assert.equal((await state()).count,4);await page.locator('#control-hold').tap();assert((await state()).held);}
   await page.evaluate(()=>{__v.fresh('T',0,3,18);for(let y=0;y<=1;y++)for(let x=2;x<9;x++)__v.a.put(game,x,y);});await page.keyboard.press('Space');await page.evaluate(()=>__v.frame(1));const beforeRestart=await state();assert(beforeRestart.over);await page.screenshot({path:resolve(artifacts,name+'-gameover.png'),fullPage:true});await page.keyboard.press('r');await page.evaluate(()=>__v.frame(1));const restarted=await state();assert(!restarted.over&&restarted.count===0&&restarted.score===0);assert.equal(await page.locator('#game-over-overlay').evaluate(e=>getComputedStyle(e).display),'none');await page.screenshot({path:resolve(artifacts,name+'-restarted.png'),fullPage:true});
   assert.deepEqual(errors,[]);assert.deepEqual(failedAssets,[]);out.views[name]={engine,natural,keys,raf,softEntry,soft,spins,oRotation,contact,lift,lowerKick,hiddenPartial,hiddenWhole,layout,paused,touch,beforeRestart,restarted,errors,failedAssets};
  }finally{await context.close();}
 }}finally{await browser.close();process.removeListener('SIGTERM',shutdown);process.removeListener('SIGINT',shutdown);}return out;
}
main(...process.argv.slice(2)).then(r=>console.log(JSON.stringify(r))).catch(e=>{console.error(e);process.exitCode=1;});
