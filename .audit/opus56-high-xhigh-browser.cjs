// Installed Playwright/Chromium only. Observation handles are appended to main's response.
const {chromium}=require('../node_modules/playwright');
const assert=require('node:assert/strict');
const {resolve}=require('node:path');
const {pathToFileURL}=require('node:url');
async function main(base,artifacts,mode){
  const audit=await import(pathToFileURL(resolve(__dirname,'opus56-high-xhigh-audit.mjs')));
  const browser=await chromium.launch({headless:true}),out={browser:browser.version(),views:{}};
  const shutdown=async()=>{await browser.close();process.exit(130);};process.once('SIGTERM',shutdown);process.once('SIGINT',shutdown);
  try{for(const[name,width,height]of[['desktop',1280,800],['mobile',390,844]]){
    const context=await browser.newContext({viewport:{width,height},hasTouch:name==='mobile',reducedMotion:'reduce'});
    try{
      const page=await context.newPage(),errors=[],failedAssets=[];
      page.on('pageerror',e=>errors.push(e.message));page.on('response',r=>{if(r.status()>=400&&!r.url().endsWith('/favicon.ico'))failedAssets.push(r.url());});page.on('requestfailed',r=>failedAssets.push(r.url()));
      await page.addInitScript(()=>{let seed=31415;Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32);});
      // Actual delivery, natural RAF, before instrumentation. Canvas bitmap exposes gravity movement.
      await page.goto(base,{waitUntil:'networkidle'});
      const naturalBefore=await page.locator('#matrix').evaluate(c=>c.toDataURL());
      await page.waitForTimeout(2100);
      const naturalAfter=await page.locator('#matrix').evaluate(c=>c.toDataURL());
      const natural={boardChangedAfter2100:naturalBefore!==naturalAfter,score:Number(await page.locator('#score').textContent())};
      assert.equal(natural.boardChangedAfter2100,true);
      await page.keyboard.press('ArrowLeft');await page.keyboard.press('x');await page.keyboard.press('Space');await page.keyboard.press('c');await page.waitForTimeout(80);
      assert(Number(await page.locator('#score').textContent())>0);
      await page.screenshot({path:resolve(artifacts,name+'-natural.png'),fullPage:true});
      await page.addInitScript(()=>{window.__now=0;Object.defineProperty(performance,'now',{value:()=>__now});window.requestAnimationFrame=cb=>{window.__frame=cb;return 1;};});
      await page.route(new URL('dist/main.js',base).href,async route=>{
        const response=await route.fetch();
        const seam=mode==='high'?'\nwindow.__app={get game(){return game},input,reset(){game=new Game();input.directions=[];previous=performance.now()},draw(){renderer.render(game,performance.now())}};':'\nwindow.__app={get game(){return game},input:keyboard,reset(){game.phase="gameOver";game.restart();keyboard.autoShift.releaseAll();game.softDropping=false;previousTime=performance.now();drawnRevision=-1},draw(){renderer.render(game);hud.render(game)}};';
        await route.fulfill({response,body:(await response.text())+seam});
      });
      await page.reload({waitUntil:'networkidle'});
      const engine=await page.evaluate(async({factory,probe,oracle,mode})=>{
        const m={};for(const file of['game','pieces','board',...(mode==='high'?['bag','scoring']:['pieceQueue','scoreboard'])])Object.assign(m,await import('/dist/'+file+'.js'));
        const adapter=(0,eval)('('+factory+')'),a=adapter(m,mode);
        const result=new Function('adapter','m','mode','oracle','return ('+probe+')(m,mode,oracle,adapter)')(adapter,m,mode,oracle);
        const g=()=>__app.game,frame=dt=>{__now+=dt;__frame(__now);},advance=(ms,dt=10)=>{while(ms>1e-8){const step=Math.min(ms,dt);frame(step);ms-=step;}};
        const fresh=(...args)=>{__now=0;__app.reset();a.clear(g());a.place(g(),...args);__app.draw();};
        window.__v={a,m,g,frame,advance,fresh,state:()=>a.snapshot(g())};fresh();return result;
      },{factory:audit.adapter.toString(),probe:audit.probes.toString(),oracle:{reference:audit.reference,normalKicks:audit.normalKicks,iKicks:audit.iKicks},mode});
      const state=()=>page.evaluate(()=>__v.state()),keys=[];
      await page.evaluate(()=>__v.fresh('T',0,3,24));
      for(const key of['ArrowLeft','ArrowRight','ArrowUp','x','z','ControlLeft']){const before=await state();await page.keyboard.press(key);keys.push({key,before,after:await state()});}
      assert.equal(keys[0].after.pose.x,keys[0].before.pose.x-1);assert.equal(keys[1].after.pose.x,keys[1].before.pose.x+1);for(let i=2;i<6;i++)assert.equal(keys[i].after.pose.rotation,(keys[i].before.pose.rotation+(i<4?1:3))%4);
      const raf=[];for(const hz of[60,144])for(const[level,ms,expectedRows]of[[1,2100,2],[2,793.001,1],[10,600,9],[15,100,14]]){
        await page.evaluate(level=>{__v.fresh('O',0,3,24);__v.a.setLines(__v.g(),(level-1)*10);},level);const before=await state();
        await page.evaluate(({hz,ms})=>__v.advance(ms,1000/hz),{hz,ms});const after=await state();
        raf.push({hz,level,ms,before,after,expectedRows,actualRows:after.pose.y-before.pose.y});assert.equal(after.pose.y-before.pose.y,expectedRows);
      }
      const softEntry=[];for(const prior of[0,800]){
        await page.evaluate(prior=>{__v.fresh();__v.advance(prior);},prior);const before=await state();await page.keyboard.down('ArrowDown');await page.evaluate(()=>__v.frame(1));const after=await state();await page.keyboard.up('ArrowDown');assert.equal(after.pose.y-before.pose.y,mode==='high'?1:0);assert.equal(after.score,mode==='high'?1:0);softEntry.push({prior,before,after});
      }
      await page.evaluate(()=>__v.fresh());await page.keyboard.down('ArrowDown');await page.evaluate(()=>__v.advance(150));await page.keyboard.up('ArrowDown');const soft=await state();assert.equal(soft.score,mode==='high'?4:3);
      await page.keyboard.press('Space');assert.equal((await state()).count,4);await page.keyboard.press('c');const held=await state();assert(held.held!==null);await page.keyboard.press('c');assert.deepEqual(await state(),held);
      const repeat=await page.evaluate(()=>{__v.fresh('T',0,5,24);return{};});
      await page.keyboard.down('ArrowLeft');await page.evaluate(()=>__v.advance(166));repeat.before=(await state()).pose.x;
      await page.evaluate(mode=>__v.advance(1),mode);repeat.after=(await state()).pose.x;await page.keyboard.up('ArrowLeft');assert.deepEqual(repeat,{before:4,after:3});
      await page.keyboard.press('Escape');const paused=await state();await page.keyboard.press('ArrowRight');await page.evaluate(()=>__v.advance(1000));assert.deepEqual(await state(),paused);await page.keyboard.press('Escape');
      const inputChecks={};
      await page.evaluate(()=>__v.fresh('T',0,5,24));await page.keyboard.down('ArrowLeft');await page.keyboard.down('ArrowRight');
      await page.evaluate(()=>__v.advance(167));inputChecks.latest=(await state()).pose.x;assert.equal(inputChecks.latest,6);
      await page.keyboard.up('ArrowRight');await page.evaluate(()=>__v.advance(167));inputChecks.fallback=(await state()).pose.x;assert.equal(inputChecks.fallback,5);await page.keyboard.up('ArrowLeft');
      const stopped=await state();await page.evaluate(()=>__v.advance(167));assert.equal((await state()).pose.x,stopped.pose.x);
      await page.keyboard.down('ArrowDown');await page.keyboard.down('ArrowRight');await page.evaluate(()=>window.dispatchEvent(new Event('blur')));
      const blurred=await state();await page.evaluate(()=>__v.advance(2000));assert.deepEqual(await state(),blurred);await page.keyboard.up('ArrowDown');await page.keyboard.up('ArrowRight');await page.keyboard.press('Escape');
      await page.evaluate(()=>__v.advance(200));inputChecks.blurReleased=(await state()).pose.x===blurred.pose.x;assert(inputChecks.blurReleased);
      const spins={};for(const kind of['travel','mini','full']){
        await page.evaluate(kind=>{const{a,g,fresh}=__v;if(kind==='travel'){fresh('T',0,0,23);for(const[x,y]of[[0,37],[0,39],[2,39]])a.put(g(),x,y);}else{fresh('T',3,3,37);for(const[x,y]of[[5,37],[3,39],kind==='full'?[3,37]:[5,39]])a.put(g(),x,y);}__app.draw();},kind);
        await page.keyboard.press('ArrowUp');spins[kind]={before:await state(),ghost:await page.evaluate(()=>__v.a.ghost(__v.g()))};await page.keyboard.press('Space');spins[kind].after=await state();assert.equal(spins[kind].after.score,{travel:28,mini:100,full:400}[kind]);
      }
      await page.evaluate(()=>__v.fresh('O',0,3,38));
      for(let i=0;i<15;i++){await page.evaluate(()=>__v.advance(10));await page.keyboard.press(i%2?'ArrowLeft':'ArrowRight');}
      const cap={before:await state(),expectedCountAfter1:0};await page.evaluate(()=>__v.frame(1));cap.after=await state();assert.equal(cap.before.lockResets,15);assert.equal(cap.after.count,4);
      await page.evaluate(()=>{
        const{a,g,fresh}=__v;fresh('T',0,4,35);
        const holes=new Set(a.local('T',1).map(([x,y])=>`${x+3},${y+37}`));
        for(let y=37;y<40;y++)for(let x=0;x<10;x++)if(!holes.has(`${x},${y}`))a.put(g(),x,y);
        a.put(g(),4,35);a.place(g(),'T',0,4,35);__app.draw();
      });
      for(let i=0;i<12;i++){await page.evaluate(()=>__v.advance(10));await page.keyboard.press(i%2?'ArrowLeft':'ArrowRight');}
      const lowerKick={before:await state()};await page.keyboard.press('ArrowUp');lowerKick.after=await state();
      assert.equal(lowerKick.after.lockResets,mode==='high'?1:13);
      lowerKick.observations=[];for(const key of['z','ArrowUp','z']){await page.keyboard.press(key);await page.evaluate(()=>__v.frame(1));lowerKick.observations.push(await state());}
      assert.equal((await state()).lines,mode==='high'?0:3);
      if(mode==='high'){
        let moves=3;while((await state()).count===27&&moves<20){await page.keyboard.press(moves%2?'ArrowUp':'z');await page.evaluate(()=>__v.frame(1));moves++;}
        lowerKick.fourteenFurther={moves,after:await state(),expectedCount:27,expectedLines:0};assert.equal(moves,14);assert.equal(lowerKick.fourteenFurther.after.lines,3);
      }
      await page.evaluate(()=>{const{a,g,fresh}=__v;fresh('T',0,0,18);for(const[x,y]of[[2,20],[3,21],[4,21]])a.put(g(),x,y);a.nextI(g());});
      await page.keyboard.press('ArrowUp');await page.keyboard.press('z');await page.keyboard.press('ArrowLeft');await page.keyboard.press('ArrowLeft');const hidden={before:await state()};await page.keyboard.press('Space');hidden.after=await state();assert(hidden.after.over);
      await page.keyboard.press('r');assert.equal((await state()).over,false);
      await page.evaluate(()=>{__v.fresh('T',0,3,24);__v.g().hold();__app.draw();});
      const layout=await page.evaluate(()=>({title:document.title,documentWidth:document.documentElement.scrollWidth,documentHeight:document.documentElement.scrollHeight,canvases:[...document.querySelectorAll('canvas')].map(e=>{const r=e.getBoundingClientRect();return{id:e.id,x:r.x,y:r.y,width:r.width,height:r.height,backing:[e.width,e.height]};}),panels:[...document.querySelectorAll('aside,dl')].map(e=>{const r=e.getBoundingClientRect();return{tag:e.tagName,x:r.x,y:r.y,width:r.width,height:r.height};}),overlayDisplay:getComputedStyle(document.querySelector('#overlay')).display}));
      assert.equal(layout.overlayDisplay,'none');
      for(const c of layout.canvases)assert(Math.abs(c.width/c.height-c.backing[0]/c.backing[1])<.001,'canvas aspect');
      layout.horizontalFit=layout.documentWidth===width&&layout.canvases.every(c=>c.x>=0&&c.x+c.width<=width+.01);
      assert.equal(layout.horizontalFit,!(mode==='high'&&name==='mobile'));
      layout.negativeScroll=await page.evaluate(()=>{window.scrollTo(-1000,0);const left=scrollX;window.scrollTo(0,0);return left;});assert.equal(layout.negativeScroll,0);
      await page.screenshot({path:resolve(artifacts,name+'-controls.png'),fullPage:true});
      await page.evaluate(()=>{const{a,g,fresh}=__v;fresh('O',0,3,38);for(const y of[18,19])for(let x=2;x<9;x++)a.put(g(),x,y);});await page.keyboard.press('Space');await page.evaluate(()=>__app.draw());const beforeRestart=await state();assert(beforeRestart.over);
      await page.screenshot({path:resolve(artifacts,name+'-gameover.png'),fullPage:true});await page.keyboard.press('r');await page.evaluate(()=>__app.draw());const restarted=await state();assert.equal(restarted.over,false);assert.equal(restarted.score,0);assert.equal(restarted.count,0);assert.equal(restarted.held,null);
      await page.screenshot({path:resolve(artifacts,name+'-restarted.png'),fullPage:true});
      assert.deepEqual(errors,[]);assert.deepEqual(failedAssets,[]);out.views[name]={engine,natural,keys,raf,soft,softEntry,repeat,inputChecks,spins,cap,lowerKick,hidden,layout,beforeRestart,restarted,errors,failedAssets};
    }finally{await context.close();}
  }}finally{await browser.close();process.removeListener('SIGTERM',shutdown);process.removeListener('SIGINT',shutdown);}
  return out;
}
main(...process.argv.slice(2)).then(r=>console.log(JSON.stringify(r))).catch(e=>{console.error(e);process.exitCode=1;});
