// Installed Chromium; real keys and observation-only seams in served responses.
const {chromium}=require('../node_modules/playwright');
const assert=require('node:assert/strict');
const {resolve}=require('node:path');
const {pathToFileURL}=require('node:url');

async function main(base,artifacts){
  const audit=await import(pathToFileURL(resolve(__dirname,'gpt63-astra-low-audit.mjs')));
  const browser=await chromium.launch({headless:true}),out={browser:browser.version(),views:{}};
  const shutdown=async()=>{await browser.close();process.exit(130);};process.once('SIGTERM',shutdown);process.once('SIGINT',shutdown);
  try{for(const[name,width,height]of [['desktop',1280,800],['mobile',390,844]]){
    const context=await browser.newContext({viewport:{width,height}});
    try{
      const page=await context.newPage(),errors=[],failedAssets=[];
      page.on('pageerror',e=>errors.push(e.message));page.on('response',r=>{if(r.status()>=400&&!r.url().endsWith('/favicon.ico'))failedAssets.push(r.url());});page.on('requestfailed',r=>failedAssets.push(r.url()));
      await page.addInitScript(()=>{
        let seed=31415;Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32);
        window.__now=0;Object.defineProperty(performance,'now',{value:()=>__now});window.requestAnimationFrame=cb=>{window.__frame=cb;return 1;};
      });
      await page.route(new URL('dist/main.js',base).href,async route=>{
        const response=await route.fetch();await route.fulfill({response,body:(await response.text())+'\nwindow.__app={get game(){return game},get paused(){return paused},reset(g){game=g;paused=soft=false;last=0},draw};'});
      });
      await page.goto(base,{waitUntil:'networkidle'});
      const engine=await page.evaluate(async({factory,probe,oracle})=>{
        const m=await import('/dist/game.js'),a=(0,eval)('('+factory+')')(m);
        const engine=new Function('adapter','m','oracle','return ('+probe+')(m,oracle)')((0,eval)('('+factory+')'),m,oracle);
        let time=0;const g=()=>__app.game;
        const frame=dt=>{time+=dt;__now=time;__frame(time);};
        const advance=ms=>{while(ms>1e-8){const dt=Math.min(10,ms);frame(dt);ms-=dt;}};
        const fresh=(id=0,r=0,x=4,y=4)=>{time=0;__now=0;__app.reset(a.make());a.clear(g());a.place(g(),id,r,x,y);__app.draw();};
        const state=()=>({pose:a.pose(g()),count:a.count(g()),score:g().score,held:g().hold,used:g().usedHold,over:g().over,paused:__app.paused,queue:g().queue.slice(0,5)});
        window.__v={a,g,frame,advance,fresh,state};fresh();return engine;
      },{factory:audit.adapter.toString(),probe:audit.probes.toString(),oracle:{reference:audit.reference,normalKicks:audit.normalKicks,iKicks:audit.iKicks}});
      const keys=[];
      for(const key of ['ArrowLeft','ArrowRight','ArrowUp','x','z','ControlLeft']){const before=await page.evaluate(()=>__v.state());await page.keyboard.press(key);keys.push({key,before,after:await page.evaluate(()=>__v.state())});}
      assert.equal(keys[0].after.pose.x,keys[0].before.pose.x-1);assert.equal(keys[1].after.pose.x,keys[1].before.pose.x+1);
      for(let i=2;i<6;i++)assert.notDeepEqual(keys[i].before.pose.cells,keys[i].after.pose.cells);
      const beforeSoft=await page.evaluate(()=>__v.state());await page.keyboard.down('ArrowDown');await page.evaluate(()=>__v.advance(45));await page.keyboard.up('ArrowDown');
      const soft=await page.evaluate(()=>__v.state());assert.equal(soft.score,beforeSoft.score+1);assert.equal(soft.pose.y,beforeSoft.pose.y+1);
      await page.keyboard.press('Space');const hard=await page.evaluate(()=>__v.state());assert.equal(hard.count,3);
      await page.keyboard.press('c');const held=await page.evaluate(()=>__v.state());assert(held.held>=0);
      await page.keyboard.press('c');assert.deepEqual(await page.evaluate(()=>__v.state()),held);
      await page.evaluate(()=>__v.fresh());await page.keyboard.press('p');const paused=await page.evaluate(()=>__v.state());
      await page.keyboard.press('ArrowLeft');await page.evaluate(()=>__v.advance(1000));assert.deepEqual(await page.evaluate(()=>__v.state()),paused);
      await page.keyboard.press('p');assert.equal((await page.evaluate(()=>__v.state())).paused,false);
      await page.locator('#pause').click();assert.equal((await page.evaluate(()=>__v.state())).paused,true);
      await page.locator('#resume').click();assert.equal((await page.evaluate(()=>__v.state())).paused,false);
      await page.locator('h1').click();
      const pause='keyboard and both buttons pass';
      await page.evaluate(()=>{__v.fresh();__v.advance(800);});await page.keyboard.down('ArrowDown');await page.evaluate(()=>__v.frame(1));await page.keyboard.up('ArrowDown');const softEntry=await page.evaluate(()=>__v.state());assert.equal(softEntry.score,1);
      await page.evaluate(()=>__v.fresh(0,0,4,20));for(let i=0;i<15;i++)await page.keyboard.press(i%2?'ArrowLeft':'ArrowRight');
      const cap={after15:await page.evaluate(()=>__v.state().count)};await page.evaluate(()=>__v.advance(499));cap.after499=await page.evaluate(()=>__v.state().count);await page.keyboard.press('ArrowRight');await page.evaluate(()=>__v.advance(1));cap.after16Plus1=await page.evaluate(()=>__v.state().count);assert.deepEqual(cap,{after15:0,after499:0,after16Plus1:3});
      await page.evaluate(()=>{const{a,g,fresh}=__v;fresh(0,0,0,12);a.put(g(),0,13);a.put(g(),1,13);});
      for(let i=0;i<15;i++)await page.keyboard.press(i%2?'ArrowLeft':'ArrowRight');
      await page.keyboard.press('ArrowRight');await page.keyboard.press('ArrowRight');
      const newLowest=await page.evaluate(()=>{let t=0;while(__v.g().y<20&&t++<10000)__v.frame(1);__v.advance(400);return{resets:__v.g().resets,before:__v.state()};});
      await page.keyboard.press('ArrowRight');await page.evaluate(()=>__v.advance(100));newLowest.after=await page.evaluate(()=>__v.state());assert.equal(newLowest.after.count,5);
      // Real bag-boundary repetition: no queue or rule-body mutation.
      const redrawSetup=await page.evaluate(()=>{
        const{a,g}=__v;let found=null;
        for(let seed=1;seed<=2000&&!found;seed++){
          const candidate=a.make(seed);for(let i=0;i<6;i++){a.clear(candidate);candidate.drop();}
          if(candidate.id===0&&candidate.queue[0]===0)found={seed,candidate};
        }
        if(!found)throw Error('No repeated native bar found');
        a.clear(found.candidate);__v.fresh();__app.reset(found.candidate);a.put(g(),0,1);__app.draw();
        return {seed:found.seed,queue:g().queue.slice(0,5),start:__v.state()};
      });
      for(let i=0;i<4;i++)await page.keyboard.press('ArrowLeft');
      const redrawBefore=await page.evaluate(()=>({state:__v.state(),board:document.querySelector('#board').toDataURL(),next:document.querySelector('#next').toDataURL()}));
      await page.evaluate(()=>__v.advance(500));
      const redrawAfter=await page.evaluate(()=>({state:__v.state(),board:document.querySelector('#board').toDataURL(),next:document.querySelector('#next').toDataURL()}));
      const staleRedraw={seed:redrawSetup.seed,before:redrawBefore.state,after:redrawAfter.state,boardUnchanged:redrawBefore.board===redrawAfter.board,nextUnchanged:redrawBefore.next===redrawAfter.next};
      assert.equal(staleRedraw.before.pose.y,0);assert.equal(staleRedraw.after.pose.y,0);assert.equal(staleRedraw.after.pose.x,4);assert.equal(staleRedraw.after.count,4);
      assert.equal(staleRedraw.boardUnchanged,true);assert.equal(staleRedraw.nextUnchanged,true);assert.notDeepEqual(staleRedraw.before.queue,staleRedraw.after.queue);
      await page.screenshot({path:resolve(artifacts,name+'-stale-lock.png'),fullPage:true});
      await page.evaluate(()=>__v.advance(899));
      staleRedraw.after899=await page.evaluate(before=>({state:__v.state(),boardUnchanged:document.querySelector('#board').toDataURL()===before}),redrawBefore.board);
      assert.equal(staleRedraw.after899.boardUnchanged,true);
      await page.keyboard.press('ArrowRight');
      staleRedraw.repairedByInput=await page.evaluate(before=>({state:__v.state(),boardChanged:document.querySelector('#board').toDataURL()!==before}),redrawBefore.board);
      assert.equal(staleRedraw.repairedByInput.boardChanged,true);
      await page.evaluate(()=>__v.fresh());let drops=0;while(!(await page.evaluate(()=>__v.state().over))&&drops++<100)await page.keyboard.press('Space');assert(drops<100);
      const gameover=await page.evaluate(()=>({state:__v.state(),overlay:!document.querySelector('#overlay').hidden,heading:document.querySelector('#overlay h2').textContent}));assert(gameover.overlay);assert.equal(gameover.heading,'Game over');
      await page.keyboard.press('r');const restarted=await page.evaluate(()=>__v.state());assert.equal(restarted.over,false);assert.equal(restarted.score,0);assert.equal(restarted.count,0);
      const restartBag=[];for(let i=0;i<7;i++){restartBag.push((await page.evaluate(()=>__v.state())).pose.id);await page.evaluate(()=>__v.a.clear(__v.g()));await page.keyboard.press('Space');}assert.equal(new Set(restartBag).size,7);
      const layout=await page.evaluate(()=>{
        const{a,g,fresh}=__v;fresh(2);g().swap();a.clear(g());a.place(g(),0,0,4,4);__app.draw();window.scrollTo(0,0);
        const rect=e=>{const r=e.getBoundingClientRect();return{x:r.x,y:r.y,width:r.width,height:r.height};};
        const canvas=document.querySelector('#board'),ctx=canvas.getContext('2d'),rgba=(x,y)=>[...ctx.getImageData(x,y,1,1).data];
        const ghosts=g().cells.map(([x,y])=>[x+g().x,y+g().landing]);
        return {viewport:[innerWidth,innerHeight],document:[document.documentElement.scrollWidth,document.documentElement.scrollHeight],title:document.title,
          board:rect(canvas),hold:rect(document.querySelector('#hold')),next:rect(document.querySelector('#next')),main:rect(document.querySelector('main')),
          controls:rect(document.querySelector('.keys')),legendFont:parseFloat(getComputedStyle(document.querySelector('.keys p')).fontSize),footerFont:parseFloat(getComputedStyle(document.querySelector('footer')).fontSize),
          held:g().hold,nextPieces:g().queue.slice(0,5),score:document.querySelector('#score').textContent,ghost:ghosts.map(([x,y])=>({cell:[x,y],edge:rgba(x*60+2,y*60+20),center:rgba(x*60+30,y*60+30)})),
          labels:[...document.querySelectorAll('canvas')].map(e=>({id:e.id,label:e.getAttribute('aria-label')})),touchButtons:document.querySelectorAll('button').length};
      });
      assert.equal(layout.document[0],width);assert.equal(layout.nextPieces.length,5);assert.equal(layout.held,2);for(const p of layout.ghost)assert.notDeepEqual(p.edge,p.center);
      await page.screenshot({path:resolve(artifacts,name+'.png'),fullPage:true});
      assert.deepEqual(errors,[]);assert.deepEqual(failedAssets,[]);
      out.views[name]={engine,keys,soft,hard,held,pause,softEntry,cap,newLowest,staleRedraw,gameover,restarted,restartBag,layout,errors,failedAssets};
    }finally{await context.close();}
  }}finally{await browser.close();process.removeListener('SIGTERM',shutdown);process.removeListener('SIGINT',shutdown);}
  console.log(JSON.stringify(out));
}
main(...process.argv.slice(2)).catch(e=>{console.error(e);process.exitCode=1;});
