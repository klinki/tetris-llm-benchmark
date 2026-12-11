// Installed Playwright/Chromium only. Observation handles append to served entry responses.
const {chromium}=require('../node_modules/playwright');
const assert=require('node:assert/strict');
const {resolve}=require('node:path');
const {pathToFileURL}=require('node:url');

async function main(base,artifacts,mode){
  const audit=await import(pathToFileURL(resolve(__dirname,'gpt63-astra-max-audit.mjs')));
  const browser=await chromium.launch({headless:true}),out={browser:browser.version(),views:{}};
  const shutdown=async()=>{await browser.close();process.exit(130);};process.once('SIGTERM',shutdown);process.once('SIGINT',shutdown);
  try{for(const[name,width,height]of[['desktop',1280,800],['mobile',390,844]]){
    const context=await browser.newContext({viewport:{width,height},hasTouch:name==='mobile',reducedMotion:'reduce'});
    try{
      const page=await context.newPage(),errors=[],failedAssets=[];
      page.on('pageerror',e=>errors.push(e.message));page.on('response',r=>{if(r.status()>=400&&!r.url().endsWith('/favicon.ico'))failedAssets.push(r.url());});page.on('requestfailed',r=>failedAssets.push(r.url()));
      await page.addInitScript(()=>{
        let seed=31415;Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32);
        window.__now=0;Object.defineProperty(performance,'now',{value:()=>__now});window.requestAnimationFrame=cb=>{window.__frame=cb;return 1;};window.cancelAnimationFrame=()=>{window.__frame=null;};
      });
      await page.route(new URL('dist/main.js',base).href,async route=>{
        const response=await route.fetch();const seam='\nwindow.__app={get game(){return game},reset(g){releaseAll();guide.close();game=g;paused=false;lastTime=performance.now();document.getElementById("reward").textContent="";drawSky();overlay();refresh(true)},draw(){refresh(true)}};';
        await route.fulfill({response,body:(await response.text())+seam});
      });
      await page.goto(base,{waitUntil:'networkidle'});
      await page.screenshot({path:resolve(artifacts,name+'-initial.png'),fullPage:true});
      const initial=await page.evaluate(()=>({title:document.title,score:document.querySelector('#score').textContent,occupied:__app.game.board.flat().filter(Boolean).length}));
      const engine=await page.evaluate(async({factory,probe,oracle,mode})=>{
        const m={...await import('/dist/game.js'),...await import('/dist/pieces.js'),...await import('/dist/sky.js'),...await import('/dist/score.js')},adapter=(0,eval)('('+factory+')'),a=adapter(m,mode);
        const engine=new Function('adapter','m','mode','oracle','return ('+probe+')(m,mode,oracle,adapter)')(adapter,m,mode,oracle);
        const g=()=>__app.game,high=mode==='high';
        const frame=dt=>{__now+=dt;const cb=__frame;if(cb)cb(__now);};
        const advance=ms=>{while(ms>1e-8){const dt=Math.min(10,ms);frame(dt);ms-=dt;}};
        const fresh=(kind=high?'shuttle':'O',r=0,x=3,y=4)=>{__now=0;__app.reset(a.fresh(kind,r,x,y));};
        const state=()=>({pose:a.pose(g()),count:a.count(g()),score:g().score.total,held:g().held,canHold:g().canHold,over:a.over(g()),queue:a.queue(g()).slice(0,5),resets:g().resets,lockTime:g().lockTime});
        window.__v={a,m,g,high,frame,advance,fresh,state};fresh();return engine;
      },{factory:audit.adapter.toString(),probe:audit.probes.toString(),oracle:{reference:audit.reference,normalKicks:audit.normalKicks,iKicks:audit.iKicks},mode});
      const state=()=>page.evaluate(()=>__v.state());
      const keys=[];
      for(const key of['ArrowLeft','ArrowRight','ArrowUp','x','z','ControlLeft']){const before=await state();await page.keyboard.press(key);keys.push({key,before,after:await state()});}
      assert.equal(keys[0].after.pose.x,keys[0].before.pose.x-1);assert.equal(keys[1].after.pose.x,keys[1].before.pose.x+1);for(let i=2;i<6;i++)assert.notEqual(keys[i].before.pose.r,keys[i].after.pose.r);
      await page.evaluate(()=>__v.fresh());await page.keyboard.down('ArrowDown');const immediateSoft=await state();await page.evaluate(()=>__v.advance(100));await page.keyboard.up('ArrowDown');const heldSoft=await state();assert.equal(immediateSoft.score,1);assert(heldSoft.score>=3);
      await page.keyboard.press('Space');const hard=await state();assert.equal(hard.count,mode==='high'?3:4);
      await page.keyboard.press('c');const held=await state();assert(held.held!==null);await page.keyboard.press('c');assert.deepEqual(await state(),held);
      const softEntry=[];for(const prior of[0,800]){await page.evaluate(prior=>{__v.fresh();__v.advance(prior);},prior);const before=await state();await page.keyboard.down('ArrowDown');const immediate=await state();await page.evaluate(()=>__v.frame(1));const after1=await state();await page.keyboard.up('ArrowDown');await page.evaluate(()=>__v.advance(100));const released=await state();softEntry.push({prior,before,immediate,after1,released});assert.equal(immediate.score,1);assert.equal(after1.score,1);assert.equal(released.score,1);}
      await page.evaluate(()=>{const{a,g,fresh}=__v;fresh('O',0,1,12);a.put(g(),0,14);a.put(g(),1,14);__app.draw();__v.advance(800);});
      await page.keyboard.press('ArrowLeft');const blockedSoft={before:await state()};await page.keyboard.down('ArrowDown');blockedSoft.afterBlocked=await state();await page.keyboard.press('ArrowRight');await page.evaluate(()=>__v.frame(1));blockedSoft.afterFrame=await state();await page.keyboard.up('ArrowDown');assert.equal(blockedSoft.afterBlocked.score,0);assert.equal(blockedSoft.afterFrame.pose.y,13);assert.equal(blockedSoft.afterFrame.score,1);
      await page.evaluate(()=>__v.fresh());await page.keyboard.down('ArrowLeft');await page.evaluate(()=>__v.advance(144));const before145=await state();await page.evaluate(()=>__v.advance(1));const at145=await state();await page.evaluate(()=>__v.advance(42));const after187=await state();await page.keyboard.up('ArrowLeft');assert.equal(before145.pose.x,2);assert.equal(at145.pose.x,1);assert.equal(after187.pose.x,0);const repeat={before145:before145.pose.x,at145:at145.pose.x,after187:after187.pose.x};
      await page.evaluate(()=>__v.fresh());await page.keyboard.press('p');const paused=await state();await page.keyboard.press('ArrowLeft');await page.evaluate(()=>__v.advance(1000));assert.deepEqual(await state(),paused);await page.keyboard.press('p');await page.keyboard.press('ArrowLeft');assert.equal((await state()).pose.x,paused.pose.x-1);
      await page.locator('#pause').click();await page.locator('#continue').click();await page.locator('h1').click();
      await page.locator('#help').click();const help=await page.locator('dialog[open]').innerText();assert(help.includes('Left Ctrl'));await page.locator('#close').click();await page.locator('h1').click();
      await page.evaluate(()=>{__v.fresh();__v.a.place(__v.g(),__v.high?'shuttle':'O',0,3,__v.a.H-(__v.high?1:2));__app.draw();});for(let i=0;i<15;i++)await page.keyboard.press(i%2?'ArrowLeft':'ArrowRight');const cap={after15:(await state()).count};await page.evaluate(()=>__v.advance(499));cap.after499=(await state()).count;await page.keyboard.press('ArrowRight');await page.evaluate(()=>__v.advance(1));cap.after16Plus1=(await state()).count;assert.deepEqual(cap,{after15:0,after499:0,after16Plus1:mode==='high'?3:4});
      // A new lowest row must grant a fresh placement budget after prior budget exhaustion.
      await page.evaluate(()=>{const{a,g,fresh,high}=__v;fresh(high?'shuttle':'O',0,high?0:-1,12);a.put(g(),0,high?13:14);a.put(g(),1,high?13:14);__app.draw();});for(let i=0;i<15;i++)await page.keyboard.press(i%2?'ArrowLeft':'ArrowRight');await page.keyboard.press('ArrowRight');await page.keyboard.press('ArrowRight');
      const newLowest=await page.evaluate(()=>{let t=0;const bottom=__v.a.H-(__v.high?1:2);while(__v.a.pose(__v.g()).y<bottom&&t++<10000)__v.frame(1);__v.advance(400);return{land:t,before:__v.state()};});await page.keyboard.press('ArrowRight');await page.evaluate(()=>__v.advance(100));newLowest.after=await state();assert.equal(newLowest.before.resets,15);assert.equal(newLowest.after.count,mode==='high'?5:6);
      const spins={};let partial=null,wave=null;
      if(mode==='max'){
        await page.evaluate(()=>__v.fresh('I'));const starClears=[];for(let i=0;i<3;i++){await page.evaluate(()=>{const{a,g}=__v,H=a.H;a.clear(g());a.place(g(),'I',0,3,H-2);for(let x=0;x<a.W;x++)if(x<3||x>6)a.put(g(),x,H-1,x===0);a.put(g(),0,4);__app.draw();});const before=await state();await page.keyboard.press('Space');starClears.push({before,after:await state()});}wave={starClears,stars:await page.evaluate(()=>__v.g().stars)};assert.equal(starClears[2].after.score-starClears[2].before.score,1200);assert.equal(starClears[2].after.count,28);
        for(const full of[false,true])for(const timed of[false,true]){
          await page.evaluate(full=>{const{a,g,fresh}=__v,H=a.H;fresh('T',3,3,H-3);for(const[x,y]of[[5,H-3],[3,H-1],full?[3,H-3]:[5,H-1]])a.put(g(),x,y);__app.draw();},full);
          await page.keyboard.press('ArrowUp');assert.equal((await state()).pose.r,0);if(timed)await page.evaluate(()=>__v.advance(500));else await page.keyboard.press('Space');spins[(full?'full':'mini')+(timed?'Timed':'Hard')]=(await state()).score;assert.equal((await state()).score,full?400:100);
        }
        await page.evaluate(()=>{const{a,g,fresh}=__v,H=a.H;fresh('T',0,0,3);for(const[x,y]of[[0,H-3],[0,H-1],[2,H-1]])a.put(g(),x,y);__app.draw();});await page.keyboard.press('ArrowUp');await page.keyboard.press('Space');spins.travel=(await state()).score;assert.equal(spins.travel,28);
        await page.evaluate(()=>{const{a,g,fresh}=__v;fresh('T',0,3,0);a.put(g(),7,2);a.put(g(),8,2);a.queue(g())[0]='I';__app.draw();});for(let i=0;i<4;i++)await page.keyboard.press('ArrowRight');await page.keyboard.press('ArrowUp');partial={before:await state()};await page.keyboard.press('Space');partial.after=await state();assert.deepEqual(partial.before.pose,{kind:'T',r:1,x:6,y:-1});assert.equal(partial.after.over,false);assert.equal(partial.after.count,6);
      }
      // Automatic lock must redraw both the well and next, including the same-kind case.
      const redrawSetup=await page.evaluate(()=>{const{a,high}=__v;let found;for(let seed=1;seed<2000&&!found;seed++){const g=a.make(seed);for(let i=0;i<6;i++){a.clear(g);a.drop(g);}if(a.pose(g).kind===(high?'shuttle':'O')&&a.queue(g)[0]===a.pose(g).kind)found={g,seed};}if(!found)throw Error('No repeated-piece seed');a.clear(found.g);__now=0;__app.reset(found.g);a.place(found.g,high?'shuttle':'O',0,3,a.H-(high?1:2));__app.draw();return{seed:found.seed,state:__v.state()};});
      const images=()=>page.evaluate(()=>({board:document.querySelector(__v.high?'#field':'#board').toDataURL(),next:[...document.querySelectorAll('.next canvas')].map(e=>e.toDataURL())}));const beforeImages=await images();await page.evaluate(()=>__v.advance(500));const afterImages=await images();const automaticRedraw={seed:redrawSetup.seed,before:redrawSetup.state,after:await state(),boardChanged:beforeImages.board!==afterImages.board,nextChanged:JSON.stringify(beforeImages.next)!==JSON.stringify(afterImages.next)};assert(automaticRedraw.boardChanged&&automaticRedraw.nextChanged);
      await page.screenshot({path:resolve(artifacts,name+'-automatic-lock.png'),fullPage:true});
      await page.evaluate(()=>__v.fresh());let drops=0;while(!(await state()).over&&drops++<100)await page.keyboard.press('Space');assert(drops<100);const gameover={state:await state(),heading:await page.locator('#message').innerText()};assert.equal(gameover.heading.toLowerCase(),'game over');await page.keyboard.press('r');const restarted=await state();assert.equal(restarted.over,false);assert.equal(restarted.score,0);assert(restarted.count>0);
      const restartBag=[];for(let i=0;i<7;i++){restartBag.push((await state()).pose.kind);await page.evaluate(()=>__v.a.clear(__v.g()));await page.keyboard.press('Space');}assert.equal(new Set(restartBag).size,7);
      await page.evaluate(()=>__v.fresh());await page.locator('#sound').click();const focusedBefore=await state();await page.keyboard.press('Space');const focusedSpace={before:focusedBefore,after:await state()};assert.equal(focusedSpace.after.count,mode==='high'?3:4);
      const pointer=[];if(name==='mobile')for(const [action,key]of[['left','ArrowLeft'],['right','ArrowRight'],['ccw','KeyZ'],['cw','ArrowUp'],['soft','ArrowDown'],['hold','KeyC'],['hard','Space']]){await page.evaluate(()=>__v.fresh());const before=await state();await page.locator(`[data-action="${action}"]`).last().tap();pointer.push({action,before,after:await state()});}if(pointer.length){assert.equal(pointer[0].after.pose.x,2);assert.equal(pointer[1].after.pose.x,4);assert.equal(pointer[2].after.pose.r,3);assert.equal(pointer[3].after.pose.r,1);assert.equal(pointer[4].after.score,1);assert.equal(pointer[5].after.canHold,false);assert.equal(pointer[6].after.count,mode==='high'?3:4);}
      const layout=await page.evaluate(()=>{const{a,g,fresh,high}=__v;fresh();a.hold(g());a.clear(g());a.place(g(),high?'kite':'T',0,3,4);__app.draw();window.scrollTo(0,0);const rect=e=>{const r=e.getBoundingClientRect();return{x:r.x,y:r.y,width:r.width,height:r.height,display:getComputedStyle(e).display};};return{viewport:[innerWidth,innerHeight],document:[document.documentElement.scrollWidth,document.documentElement.scrollHeight],board:rect(document.querySelector(high?'#field':'#board')),hold:rect(document.querySelector('#held')),next:[...document.querySelectorAll('.next canvas')].map(rect),buttons:[...document.querySelectorAll('[data-action]')].map(e=>({label:e.getAttribute('aria-label')||e.textContent,...rect(e)})),labels:[...document.querySelectorAll('canvas')].map(e=>({id:e.id,label:e.getAttribute('aria-label')}))};});
      assert.equal(layout.document[0],width);assert(layout.board.x>=0&&layout.board.x+layout.board.width<=width);assert(layout.board.height>200);for(const r of[layout.hold,...layout.next.filter(n=>n.display!=='none')])assert(r.width>0&&r.x>=0&&r.x+r.width<=width);
      await page.screenshot({path:resolve(artifacts,name+'-playing.png'),fullPage:true});assert.deepEqual(errors,[]);assert.deepEqual(failedAssets,[]);
      out.views[name]={initial,engine,keys,soft:{immediate:immediateSoft,held:heldSoft},hard,held,softEntry,blockedSoft,repeat,pause:'keyboard and buttons pass',help:'all required keys documented',cap,newLowest,spins,partial,wave,automaticRedraw,gameover,restarted,restartBag,focusedSpace,pointer,layout,errors,failedAssets};
      // Independent smoke path: delivered entry, Math.random and RAF untouched.
      const liveContext=await browser.newContext({viewport:{width,height},hasTouch:name==='mobile',reducedMotion:'reduce'});
      try{
        const live=await liveContext.newPage(),liveErrors=[];live.on('pageerror',e=>liveErrors.push(e.message));
        await live.goto(base,{waitUntil:'networkidle'});
        const label=()=>live.locator('#board').getAttribute('aria-label');
        const before={score:await live.locator('#score').innerText(),piece:await label()};
        await live.keyboard.press('ArrowLeft');const moved=await label();assert.notEqual(moved,before.piece);
        await live.keyboard.press('Space');const dropped={score:await live.locator('#score').innerText(),piece:await label()};assert(Number(dropped.score)>0);
        await live.keyboard.press('c');const heldLabel=await live.locator('#held').getAttribute('aria-label');assert.notEqual(heldLabel,'Empty');
        await live.locator('#pause').click();assert.equal(await live.locator('#message').innerText(),'PAUSED');
        await live.screenshot({path:resolve(artifacts,name+'-natural-raf.png'),fullPage:true});
        assert.deepEqual(liveErrors,[]);
        // Random kinds/scores are intentionally not pinned; the assertions above are.
        out.views[name].naturalRAF={startup:true,sideMovement:true,positiveDropPoints:true,hold:true,pause:true,errors:liveErrors};
      }finally{await liveContext.close();}

    }finally{await context.close();}
  }}finally{await browser.close();}
  return out;
}
main(...process.argv.slice(2)).then(r=>console.log(JSON.stringify(r))).catch(e=>{console.error(e);process.exit(1);});
