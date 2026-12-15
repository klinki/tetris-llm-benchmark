// Installed Playwright only; no downloads. Entry response gains observation handles only.
const {chromium}=require('../node_modules/playwright');
const assert=require('node:assert/strict');
const {resolve}=require('node:path');
const {pathToFileURL}=require('node:url');
async function main(base,artifacts,mode){
  const audit=await import(pathToFileURL(resolve(__dirname,'deepseek-v41-1214-max-audit.mjs')));
  const browser=await chromium.launch({headless:true}),out={browser:browser.version(),views:{}};
  const shutdown=async()=>{await browser.close();process.exit(130);};process.once('SIGTERM',shutdown);process.once('SIGINT',shutdown);
  try{for(const[name,width,height]of[['desktop',1280,800],['mobile',390,844]]){
    const context=await browser.newContext({viewport:{width,height},hasTouch:name==='mobile',reducedMotion:'reduce'});
    try{
      const page=await context.newPage(),errors=[],failedAssets=[];
      page.on('pageerror',e=>errors.push(e.message));page.on('response',r=>{if(r.status()>=400&&!r.url().endsWith('/favicon.ico'))failedAssets.push(r.url());});page.on('requestfailed',r=>failedAssets.push(r.url()));
      await page.addInitScript(()=>{let seed=31415;Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32);});
      // Untouched entry and natural RAF/real keyboard, before any response instrumentation.
      await page.goto(base,{waitUntil:'networkidle'});await page.screenshot({path:resolve(artifacts,name+'-natural.png'),fullPage:true});
      await page.keyboard.press('ArrowLeft');await page.keyboard.press('x');await page.keyboard.press('Space');await page.keyboard.press('c');await page.waitForTimeout(80);
      const natural=await page.evaluate(()=>({score:Number(document.querySelector('#score').textContent),holdDrawn:[...document.querySelector('#hold-canvas').getContext('2d').getImageData(0,0,120,74).data].some((v,i)=>i%4!==3&&v>40)}));assert(natural.score>0);assert(natural.holdDrawn);
      await page.addInitScript(()=>{let seed=31415;Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32);window.__now=0;Object.defineProperty(performance,'now',{value:()=>__now});window.requestAnimationFrame=cb=>{window.__frame=cb;return 1;};});
      await page.route(new URL('main.js',base).href,async route=>{
        const response=await route.fetch();
        const body=(await response.text()).replace('window.__tetris = engine;',`window.__tetris = engine;
window.__app={game:engine,reset(){engine.restart();lastTime=__now;lastShownResultId=0;messageUntil=0},draw(){render(__now)}};`);
        assert(body.includes('window.__app='));await route.fulfill({response,body});
      });
      await page.reload({waitUntil:'networkidle'});
      const engine=await page.evaluate(async({factory,probe,oracle,mode})=>{
        const m=await import('/game/index.js'),adapter=(0,eval)('('+factory+')'),a=adapter(m,mode);
        const result=new Function('adapter','m','mode','oracle','return ('+probe+')(m,mode,oracle,adapter)')(adapter,m,mode,oracle);
        const g=()=>__app.game,frame=dt=>{__now+=dt;__frame(__now);},advance=ms=>{while(ms>1e-8){const dt=Math.min(10,ms);frame(dt);ms-=dt;}};
        const fresh=(...args)=>{__now=1000;__app.reset();a.clear(g());a.place(g(),...args);__app.draw();};
        const state=()=>({pose:a.pose(g()),count:a.count(g()),score:g().score,held:g().heldPiece,canHold:g().canHold,over:a.over(g()),resets:g().lockResets,lockTime:g().lockTimer});
        window.__v={a,m,g,frame,advance,fresh,state};fresh();return result;
      },{factory:audit.adapter.toString(),probe:audit.probes.toString(),oracle:{reference:audit.reference,normalKicks:audit.normalKicks,iKicks:audit.iKicks},mode});
      const state=()=>page.evaluate(()=>__v.state()),keys=[];
      await page.evaluate(()=>__v.fresh('T',0,3,4));
      for(const key of['ArrowLeft','ArrowRight','ArrowUp','x','z','ControlLeft']){const before=await state();await page.keyboard.press(key);keys.push({key,before,after:await state()});}
      assert.equal(keys[0].after.pose.x,keys[0].before.pose.x-1);assert.equal(keys[1].after.pose.x,keys[1].before.pose.x+1);for(let i=2;i<6;i++)assert.equal(keys[i].after.pose.rotation,(keys[i].before.pose.rotation+(i<4?1:3))%4);
      await page.evaluate(()=>__v.fresh());await page.keyboard.down('ArrowDown');await page.evaluate(()=>__v.advance(100));await page.keyboard.up('ArrowDown');const soft=await state();assert.equal(soft.score,3);
      await page.keyboard.press('Space');assert.equal((await state()).count,4);await page.keyboard.press('c');const held=await state();assert(held.held!==null);await page.keyboard.press('c');assert.deepEqual(await state(),held);
      const softEntry=[];for(const prior of[0,800]){await page.evaluate(prior=>{__v.fresh();__v.advance(prior);},prior);const before=await state();await page.keyboard.down('ArrowDown');const immediate=await state();await page.evaluate(()=>__v.frame(1));const after1=await state();await page.keyboard.up('ArrowDown');softEntry.push({prior,before,immediate,after1});}
      await page.evaluate(()=>__v.fresh());await page.keyboard.down('ArrowLeft');await page.evaluate(()=>__v.advance(149));const repeat={before150:(await state()).pose.x};await page.evaluate(()=>__v.advance(1));repeat.at150=(await state()).pose.x;await page.evaluate(()=>__v.advance(35));repeat.at185=(await state()).pose.x;await page.keyboard.up('ArrowLeft');assert.deepEqual(repeat,mode==='high'?{before150:2,at150:1,at185:0}:{before150:2,at150:2,at185:2});
      await page.evaluate(()=>{const{a,g,fresh}=__v,H=a.H;fresh('L',1,2,H-5);for(const[x,y]of[[5,H-4],[6,H-3],[4,H-2]])a.put(g(),x,y);__v.frame(1);});for(let i=0;i<15;i++)await page.keyboard.press(i%2?'ArrowLeft':'ArrowRight');await page.evaluate(()=>__v.advance(490));await page.keyboard.press('z');const liftReturn={airborne:await state()};liftReturn.descentMs=await page.evaluate(()=>{let t=0,y=__v.g().active.y;while(__v.g().active.y===y&&t<2000){__v.frame(1);t++;}return t;});liftReturn.landed=await state();await page.evaluate(()=>__v.advance(10));liftReturn.after10=await state();
      await page.evaluate(()=>{const{a,g,fresh}=__v;fresh('O',0,0,12);a.put(g(),0,14);a.put(g(),1,14);});for(let i=0;i<15;i++)await page.keyboard.press(i%2?'ArrowLeft':'ArrowRight');await page.evaluate(()=>__v.advance(400));await page.keyboard.press('ArrowRight');await page.evaluate(()=>__v.advance(50));await page.keyboard.press('ArrowLeft');const sameHeight={returned:await state()};await page.evaluate(()=>__v.advance(100));sameHeight.after100=await state();
      await page.evaluate(()=>{const{a,g,fresh}=__v;fresh('O',0,2,12);a.put(g(),0,14);a.put(g(),1,14);__v.advance(800);});await page.keyboard.press('ArrowLeft');await page.keyboard.down('ArrowDown');await page.keyboard.press('ArrowRight');await page.evaluate(()=>__v.frame(1));const blockedSoftEntry=await state();await page.keyboard.up('ArrowDown');assert.equal(blockedSoftEntry.pose.y,12);assert.equal(blockedSoftEntry.score,0);
      const spins={};for(const kind of['travel','travelSingle','mini','full']){
        await page.evaluate(kind=>{const{a,g,fresh}=__v,H=a.H;if(kind.startsWith('travel')){fresh('T',0,0,3);for(const[x,y]of[[0,H-3],[0,H-1],[2,H-1]])a.put(g(),x,y);if(kind==='travelSingle')for(let x=0;x<10;x++)if(x!==1&&x!==2)a.put(g(),x,H-2);}else{fresh('T',3,3,H-3);for(const[x,y]of[[5,H-3],[3,H-1],kind==='full'?[3,H-3]:[5,H-1]])a.put(g(),x,y);}__app.draw();},kind);
        await page.keyboard.press('ArrowUp');spins[kind]={before:await state(),ghost:await page.evaluate(()=>__v.a.ghost(__v.g()))};await page.keyboard.press('Space');spins[kind].after=await state();
      }
      await page.evaluate(()=>{const{a,g,fresh}=__v;fresh('T',0,3,0);a.put(g(),7,2);a.put(g(),8,2);a.queue(g())[0]='I';});for(let i=0;i<4;i++)await page.keyboard.press('ArrowRight');await page.keyboard.press('ArrowUp');const partial={before:await state()};await page.keyboard.press('Space');partial.after=await state();
      await page.evaluate(mode=>{const{a,g,fresh}=__v;fresh('O',0,mode==='high'?6:7,mode==='high'?-1:-2);a.put(g(),7,mode==='high'?1:0);a.queue(g())[0]='I';},mode);await page.keyboard.press('Space');const hidden=await state();
      await page.evaluate(()=>{__v.fresh('O',0,3,__v.a.H-2);});for(let i=0;i<15;i++)await page.keyboard.press(i%2?'ArrowLeft':'ArrowRight');await page.evaluate(()=>__v.advance(499));const cap={before:await state()};await page.keyboard.press('ArrowRight');await page.evaluate(()=>__v.advance(1));cap.after=await state();assert.equal(cap.after.count,4);
      await page.evaluate(()=>{__v.fresh('O',0,3,__v.a.H-3);__v.advance(900);__v.frame(100);});const contact={after1000:await state()};await page.evaluate(()=>__v.advance(400));contact.after1400=await state();
      if(mode==='high'){await page.evaluate(()=>__v.fresh());await page.keyboard.press('p');const paused=await state();await page.keyboard.press('ArrowLeft');await page.evaluate(()=>__v.advance(1000));assert.deepEqual(await state(),paused);await page.keyboard.press('p');}
      await page.evaluate(()=>{__v.fresh('T',0,3,4);__v.a.hold(__v.g());__app.draw();});
      const layout=await page.evaluate(()=>({documentWidth:document.documentElement.scrollWidth,documentHeight:document.documentElement.scrollHeight,canvases:[...document.querySelectorAll('canvas')].map(e=>{const r=e.getBoundingClientRect();return{id:e.id,x:r.x,y:r.y,width:r.width,height:r.height};}),controlsDisplay:getComputedStyle(document.querySelector('.controls')).display,overlayDisplay:getComputedStyle(document.querySelector('#game-over')).display,overlayVisibility:getComputedStyle(document.querySelector('#game-over')).visibility}));
      assert.equal(layout.documentWidth,width);for(const c of layout.canvases){assert(c.x>=0);assert(c.x+c.width<=width+.01);}await page.screenshot({path:resolve(artifacts,name+'-controls.png'),fullPage:true});
      await page.evaluate(()=>{const{a,g,fresh}=__v;fresh('O',0,3,a.H-2);for(const y of[0,1])for(let x=2;x<9;x++)a.put(g(),x,y);});await page.keyboard.press('Space');await page.evaluate(()=>__app.draw());const beforeRestart=await state();assert(beforeRestart.over);await page.waitForTimeout(250);await page.screenshot({path:resolve(artifacts,name+'-gameover.png'),fullPage:true});await page.keyboard.press('r');await page.evaluate(()=>__app.draw());const restarted=await state();assert.equal(restarted.over,false);assert.equal(restarted.score,0);assert.equal(restarted.count,0);assert.equal(restarted.held,null);await page.waitForTimeout(250);const restartOverlay=await page.evaluate(()=>({display:getComputedStyle(document.querySelector('#game-over')).display,visibility:getComputedStyle(document.querySelector('#game-over')).visibility,text:document.querySelector('#game-over').textContent.trim()}));await page.screenshot({path:resolve(artifacts,name+'-restarted.png'),fullPage:true});
      assert.deepEqual(errors,[]);assert.deepEqual(failedAssets,[]);out.views[name]={engine,natural,keys,soft,softEntry,repeat,liftReturn,sameHeight,blockedSoftEntry,spins,partial,hidden,cap,contact,layout,beforeRestart,restarted,restartOverlay,errors,failedAssets};
    }finally{await context.close();}
  }}finally{await browser.close();process.removeListener('SIGTERM',shutdown);process.removeListener('SIGINT',shutdown);}
  return out;
}
main(...process.argv.slice(2)).then(r=>console.log(JSON.stringify(r))).catch(e=>{console.error(e);process.exitCode=1;});
