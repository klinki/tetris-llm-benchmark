// Installed Chromium; forwarded handles, unchanged rule bodies and RAF callbacks.
const {chromium}=require('../node_modules/playwright');
const assert=require('node:assert/strict');
const {resolve}=require('node:path');
const {pathToFileURL}=require('node:url');
async function main(base,dir,mode){
 const audit=await import(pathToFileURL(resolve(__dirname,'muse-ember-11-max-audit.mjs'))),hi=true;
 const browser=await chromium.launch({headless:true}),out={browser:browser.version(),views:{}};
 const shutdown=async()=>{await browser.close();process.exit(130);};process.once('SIGTERM',shutdown);process.once('SIGINT',shutdown);
 try{for(const[name,width,height,dpr]of[['desktop',1280,800,1],['mobile',390,844,1],['desktop-dpr2',1280,800,2]]){
  const context=await browser.newContext({viewport:{width,height},hasTouch:name==='mobile',deviceScaleFactor:dpr});
  try{
   const page=await context.newPage(),errors=[],failedAssets=[];
   page.on('pageerror',e=>errors.push(e.message));page.on('response',r=>{if(r.status()>=400&&!r.url().endsWith('/favicon.ico'))failedAssets.push(r.url());});
   await page.route('**/dist/main.js',async route=>{const r=await route.fetch();await route.fulfill({response:r,body:await r.text()+'\nwindow.__auditRaw=game;window.__auditDraw=render;window.__auditUnpause=()=>{};'});});
   await page.addInitScript(()=>{let seed=31415;Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32);Date.now=()=>123456789;});
   await page.goto(base,{waitUntil:'networkidle'});
   const before=await page.evaluate(()=>({...__auditRaw.active}));await page.waitForTimeout(2100);const after=await page.evaluate(()=>({...__auditRaw.active}));
   const natural={rowsAfter2100:after.y-before.y,score:await page.evaluate(()=>__auditRaw.score)};assert(natural.rowsAfter2100>=2);assert.equal(natural.score,0);
   const overlay=await page.evaluate(hi=>{const e=document.querySelector('#game-over');return{hidden:e.hidden,display:getComputedStyle(e).display,text:e.textContent.trim(),gameOver:__auditRaw.gameOver};},hi);
   await page.screenshot({path:resolve(dir,name+'-startup.png'),fullPage:true});
   await page.addInitScript(()=>{window.__now=0;Object.defineProperty(performance,'now',{value:()=>__now});window.requestAnimationFrame=cb=>{window.__frame=cb;return 1;};window.setInterval=cb=>{window.__interval=cb;return 2;};});
   await page.reload({waitUntil:'networkidle'});
   const engine=await page.evaluate(async({factory,probe,oracle,mode,hi})=>{
    const m={};for(const f of['engine','pieces'])Object.assign(m,await import('/dist/'+f+'.js'));
    m.kicksFor=m.getWallKicks;
    const adapter=(0,eval)('('+factory+')'),a=adapter(m,mode),result=new Function('adapter','m','oracle','mode','return ('+probe+')(m,mode,oracle,adapter)')(adapter,m,oracle,mode);
    const g=a.wrap(__auditRaw),frame=dt=>{__now+=dt;__frame(__now);},advance=(ms,step=10)=>{while(ms>1e-8){const d=Math.min(step,ms);frame(d);ms-=d;}};
    const fresh=(...args)=>{__auditUnpause();g.restart();a.clear(g);a.place(g,...args);__auditDraw();};
    window.__v={a,m,g,frame,advance,fresh,state:()=>a.snap(g)};fresh();return result;
   },{factory:audit.adapter.toString(),probe:audit.probes.toString(),oracle:{reference:audit.reference,normalKicks:audit.normalKicks,iKicks:audit.iKicks},mode,hi});
   const state=()=>page.evaluate(()=>__v.state()),keys=[];
   for(const key of['ArrowLeft','ArrowRight','ArrowUp','x','z','ControlLeft']){await page.evaluate(()=>__v.fresh('T',0,3,__v.a.V+2));const before=await state();await page.keyboard.press(key);keys.push({key,before,after:await state()});}
   for(let i=0;i<keys.length;i++){const k=keys[i];if(i<2)assert.equal(k.after.pose.x,k.before.pose.x+(i?1:-1));else assert.equal(k.after.pose.rotation,(i<4?1:3));}
   const raf=[];for(const hz of[60,144])for(const[level,ms]of[[1,2100],[2,800],[10,600],[15,100]]){await page.evaluate(level=>{__v.fresh('O',0,3,__v.a.V);__v.g.lines=(level-1)*10;__v.g.level=level;},level);const before=await state();await page.evaluate(({hz,ms})=>__v.advance(ms,1000/hz),{hz,ms});const after=await state();raf.push({hz,level,ms,rows:after.pose.y-before.pose.y,points:after.score});assert(after.pose.y>before.pose.y);assert.equal(after.score,0);}
   const softEntry=[];for(const prior of[0,800]){await page.evaluate(prior=>{__v.fresh('O',0,3,__v.a.V);__v.advance(prior);},prior);const before=await state();await page.keyboard.down('ArrowDown');await page.evaluate(()=>__v.frame(1));await page.keyboard.up('ArrowDown');const after=await state();softEntry.push({prior,rows:after.pose.y-before.pose.y,points:after.score});}
   await page.evaluate(()=>__v.fresh('O',0,3,__v.a.V));await page.keyboard.down('ArrowDown');await page.evaluate(()=>__v.advance(151));await page.keyboard.up('ArrowDown');const soft=await state();assert.equal(soft.score,4);
   await page.evaluate(()=>__v.fresh('T',0,3,__v.a.V+2));await page.keyboard.press('c');const held=await state();await page.keyboard.press('c');assert.deepEqual(await state(),held);await page.keyboard.press('Space');const dropped=await state();assert(dropped.score>0);await page.keyboard.press('c');assert.equal((await state()).canHold,false);
   const floorKicks=[];for(const key of['ArrowUp','z']){await page.evaluate(()=>__v.fresh('I',0,3,__v.a.H-2));const before=await state();await page.keyboard.press(key);floorKicks.push({key,before,after:await state()});}
   const contact=[];for(const dt of[100,1000/60,1000/144])contact.push(await page.evaluate(dt=>{__v.fresh('O',0,3,__v.a.H-3);let elapsed=0,land;while(__v.a.count(__v.g)===0&&elapsed<1800){__v.frame(dt);elapsed+=dt;if(land===undefined&&__v.g.active?.y===__v.a.H-2)land=elapsed;}return{dt,contact:land,lockAt:Math.round(elapsed*1e6)/1e6};},dt));
   await page.evaluate(()=>{__v.fresh('O',0,-1,__v.a.H-8);__v.a.put(__v.g,0,__v.a.H-6);__v.a.put(__v.g,1,__v.a.H-6);});
   for(let i=0;i<15;i++)await page.keyboard.press(i%2?'ArrowLeft':'ArrowRight');await page.evaluate(()=>__v.advance(400));const sameHeight={before:await state()};await page.keyboard.press('ArrowRight');sameHeight.left=await state();await page.evaluate(()=>__v.advance(50));await page.keyboard.press('ArrowLeft');sameHeight.returned=await state();
   await page.evaluate(()=>{const{H}=__v.a;__v.fresh('T',0,4,H-7);for(let y=H-5;y<H-2;y++)for(let x=0;x<10;x++)if(![[4,H-5],[4,H-4],[5,H-4],[4,H-3]].some(p=>p[0]===x&&p[1]===y))__v.a.put(__v.g,x,y);__v.a.put(__v.g,4,H-7);__v.a.put(__v.g,4,H-2);});for(let i=0;i<12;i++)await page.keyboard.press(i%2?'ArrowLeft':'ArrowRight');const lowerKick={before:await state()};await page.keyboard.press('ArrowUp');lowerKick.after=await state();
   await page.evaluate(()=>{const{H}=__v.a;__v.fresh('L',1,2,H-7);for(const[x,y]of[[5,H-6],[6,H-5],[4,H-4]])__v.a.put(__v.g,x,y);__v.frame(1);});for(let i=0;i<15;i++)await page.keyboard.press(i%2?'ArrowLeft':'ArrowRight');await page.evaluate(()=>__v.advance(490));const upward={before:await state()};await page.keyboard.press('z');upward.kicked=await state();await page.evaluate(()=>__v.frame(1));upward.airborne=await state();await page.evaluate(()=>{let n=0;while(!__v.g.isGrounded()&&n++<2000)__v.frame(1);});upward.contact=await state();
   const spins=[];for(const full of[false,true])for(const line of[false,true]){
    await page.evaluate(({full,line})=>{const{H}=__v.a;__v.fresh('T',3,3,H-3);for(const[x,y]of[[5,H-3],[3,H-1],[full?3:5,full?H-3:H-1]])__v.a.put(__v.g,x,y);if(line)for(const x of[0,1,2,6,7,8,9])__v.a.put(__v.g,x,H-2);},{full,line});await page.keyboard.press('ArrowUp');const before=await state();await page.keyboard.press('Space');spins.push({full,line,before,after:await state()});
   }
   await page.evaluate(()=>{const{H}=__v.a;__v.fresh('T',0,0,H-17);for(const[x,y]of[[0,H-3],[0,H-1],[2,H-1]])__v.a.put(__v.g,x,y);});await page.keyboard.press('ArrowUp');const travel={before:await state()};await page.keyboard.press('Space');travel.after=await state();
   await page.evaluate(()=>{const{H}=__v.a;__v.fresh('I',0,3,H-2);for(let x=0;x<10;x++)if(x<3||x>6)__v.a.put(__v.g,x,H-1);});await page.keyboard.press('Space');const perfect=await state();assert.equal(perfect.score,900);
   const hidden=[];for(const partial of[false,true]){await page.evaluate(partial=>{const{V}=__v.a;if(partial){__v.fresh('T',1,6,V-1);__v.a.put(__v.g,7,V+2);__v.a.put(__v.g,8,V+2);}else{__v.fresh('T',0,0,V-2);__v.a.put(__v.g,2,V);__v.a.put(__v.g,3,V+1);__v.a.put(__v.g,4,V+1);}__v.g.queue[0]='I';},partial);const before=await state();await page.keyboard.press('Space');hidden.push({partial,before,after:await state()});}
   const das=[];for(const hz of[60,144]){await page.evaluate(()=>{__v.fresh('I',1,5,__v.a.V+2);__v.frame(1);});await page.keyboard.down('ArrowLeft');await page.evaluate(hz=>__v.advance(300,1000/hz),hz);await page.keyboard.up('ArrowLeft');das.push({hz,state:await state()});}
   await page.evaluate(()=>__v.fresh('O',0,3,__v.a.V+2));await page.keyboard.down('ArrowLeft');const blur={before:await state()};await page.evaluate(()=>dispatchEvent(new Event('blur')));await page.evaluate(()=>__v.advance(300));blur.after=await state();await page.keyboard.up('ArrowLeft');
   const softBlur={};await page.evaluate(()=>__v.fresh('O',0,3,__v.a.V+2));await page.keyboard.down('ArrowDown');softBlur.before=await state();await page.evaluate(()=>dispatchEvent(new Event('blur')));await page.evaluate(()=>__v.advance(150));softBlur.after=await state();await page.keyboard.up('ArrowDown');
   let pause=null;if(!hi){await page.evaluate(()=>__v.fresh('O',0,3,__v.a.V+2));await page.keyboard.press('p');pause={before:await state()};await page.evaluate(()=>__v.advance(1100));pause.afterTime=await state();await page.keyboard.press('ArrowLeft');pause.afterLeft=await state();await page.keyboard.press('Space');pause.afterSpace=await state();await page.screenshot({path:resolve(dir,name+'-pause.png'),fullPage:true});await page.keyboard.press('p');}
   await page.evaluate(()=>{const{V,H}=__v.a;__v.fresh('I',0,3,H-2);for(let y=V-3;y<V+2;y++)for(let x=2;x<9;x++)__v.a.put(__v.g,x,y);});await page.keyboard.press('Space');const over=await state();assert(over.over);await page.evaluate(()=>__v.frame(.001));await page.screenshot({path:resolve(dir,name+'-gameover.png'),fullPage:true});
   for(const key of['ArrowLeft','ArrowUp','c','Space'])await page.keyboard.press(key);assert.deepEqual(await state(),over);await page.keyboard.press('r');const restart=await state();assert(!restart.over);assert.equal(restart.score,0);assert.equal(restart.count,0);
   await page.evaluate(()=>{__v.fresh('O',0,3,__v.a.V+2);__v.g.score=99;});await page.locator(hi?'#restart':'#restart-button').click();assert.equal((await state()).score,0);
   await page.evaluate(()=>{__v.fresh('T',0,3,__v.a.V+2);__v.g.queue.splice(0,5,'I','O','T','S','Z');});await page.keyboard.press('c');await page.evaluate(()=>{__v.advance(2100);__v.g.score=12345;__v.g.lines=12;__v.g.level=2;__auditDraw();});
   const layout=await page.evaluate(()=>{const rect=s=>document.querySelector(s)?.getBoundingClientRect().toJSON()??null;return{viewport:[innerWidth,innerHeight],document:[document.documentElement.scrollWidth,document.documentElement.scrollHeight],board:rect('#board'),hold:rect('#hold'),next:rect('#next'),score:rect('#score'),controls:rect('.controls'),buttons:document.querySelectorAll('button').length};});
   await page.screenshot({path:resolve(dir,name+'-play.png'),fullPage:true});assert.deepEqual(errors,[]);assert.deepEqual(failedAssets,[]);
   // Use actual browser focus transfer as well as deterministic window events.
   await page.evaluate(()=>{__v.fresh('O',0,3,__v.a.V+2);window.__focusEvents={window:0,document:0};window.addEventListener('blur',()=>__focusEvents.window++);document.addEventListener('blur',()=>__focusEvents.document++);});
   await page.keyboard.down('ArrowLeft');const realFocus={before:await state()};
   const focusTab=await context.newPage();await focusTab.goto('about:blank');await focusTab.bringToFront();
   await page.evaluate(()=>__v.advance(300));realFocus.after=await state();realFocus.events=await page.evaluate(()=>__focusEvents);await focusTab.close();await page.bringToFront();await page.keyboard.up('ArrowLeft');
   realFocus.observed=realFocus.events.window>0;if(!realFocus.observed)realFocus.limitation='Headless tab switch did not emit window blur, so OS focus transfer is not established; the target-correct window-blur control confirms held-input release.';
   const fallback=await page.evaluate(()=>{__v.fresh('O',0,3,__v.a.V+2);__v.frame(1);const before=__v.state();for(let i=0;i<41;i++){__now+=100;__interval();}return {before,after:__v.state(),elapsed:4100,accumulator:__v.g.raw.dropAccumulatorMs};});
   assert.equal(blur.after.pose.x,blur.before.pose.x);assert.equal(softBlur.after.score,softBlur.before.score);
   assert.equal(fallback.after.pose.y-fallback.before.pose.y,1);assert.equal(fallback.after.score,0);assert.equal(Math.round(fallback.accumulator),1);
   // Replay every level through the unchanged foreground frame/render callback.
   // The reference row counts come only from the independent Guideline formula.
   const gravityRaf=await page.evaluate(()=>{
    const records=[];for(let level=1;level<=20;level++){
     // Synchronize the main loop clock after the throttled-fallback fixture.
     __v.frame(.001);__v.fresh('O',0,3,__v.a.V);__v.g.lines=(level-1)*10;__v.g.level=level;
     const start=__v.g.active.y,formula=1000*(.8-(level-1)*.007)**(level-1),trace=[];
     let firstFrame=null,firstRows=null;
     for(let frame=1;frame<=66;frame++){
      __v.frame(1000/60);const rows=__v.g.active.y-start;
      if(frame<=6)trace.push({frame,rows,formulaRows:Math.min(__v.a.H-2-start,Math.floor((frame*1000/60+1e-8)/formula))});
      if(firstFrame===null&&rows>0){firstFrame=frame;firstRows=rows;}
      if(firstFrame!==null&&frame>=6)break;
     }
     records.push({level,hz:60,firstFrame,firstAtMs:firstFrame*1000/60,firstRows,trace,points:__v.g.score});
    }return records;
   });
   for(const r of gravityRaf){assert(r.firstFrame!==null);assert.equal(r.points,0);}
   assert.deepEqual(errors,[]);assert.deepEqual(failedAssets,[]);
   out.views[name]={fallback,realFocus,engine,natural,overlay,keys,raf,softEntry,soft,held,dropped,floorKicks,contact,sameHeight,lowerKick,upward,spins,travel,perfect,hidden,das,blur,softBlur,pause,over,restart,layout,errors,failedAssets,gravityRaf};
  }finally{await context.close();}
 }}finally{await browser.close();}return out;
}
main(process.argv[2],process.argv[3],process.argv[4]).then(r=>console.log(JSON.stringify(r))).catch(e=>{console.error(e);process.exit(1);});
