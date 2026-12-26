// Installed Playwright, forwarded module handles, unchanged application callbacks.
const {chromium}=require('../node_modules/playwright');
const assert=require('node:assert/strict');
const {resolve}=require('node:path');
const {pathToFileURL}=require('node:url');
async function main(base,dir,mode){
 const audit=await import(pathToFileURL(resolve(__dirname,'muse-ember-11-minimal-medium-audit.mjs'))),mini=mode==='minimal';
 const browser=await chromium.launch({headless:true}),out={browser:browser.version(),views:{}};
 const shutdown=async()=>{await browser.close();process.exit(130);};process.once('SIGTERM',shutdown);process.once('SIGINT',shutdown);
 try{for(const[name,width,height,dpr]of[['desktop',1280,800,1],['mobile',390,844,1],['desktop-dpr2',1280,800,2]]){
  const context=await browser.newContext({viewport:{width,height},hasTouch:name==='mobile',deviceScaleFactor:dpr});
  try{
   const page=await context.newPage(),errors=[],failedAssets=[];
   page.on('pageerror',e=>errors.push(e.message));page.on('response',r=>{if(r.status()>=400&&!r.url().endsWith('/favicon.ico'))failedAssets.push(r.url());});
   await page.route('**/dist/logic.js',async route=>{const r=await route.fetch();await route.fulfill({response:r,body:await r.text()+"\nexport function kicksFor(t,f,to){return (t==='I'?IK:JLSTZ)[`${f}>${to}`].map(([x,y])=>[x,-y||0]);}"});});
   await page.route('**/dist/main.js',async route=>{const r=await route.fetch();await route.fulfill({response:r,body:await r.text()+'\nwindow.__auditRaw=game;window.__auditDraw='+ (mini?'render':'()=>renderBoard(performance.now())')+';window.__auditUnpause=()=>{paused=false;};'});});
   await page.addInitScript(()=>{let seed=31415;Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32);Date.now=()=>123456789;});
   await page.goto(base,{waitUntil:'networkidle'});
   const before=await page.evaluate(()=>({...__auditRaw.active}));await page.waitForTimeout(2100);const after=await page.evaluate(()=>({...__auditRaw.active}));
   const natural={rowsAfter2100:after.y-before.y,score:await page.evaluate(()=>__auditRaw.score)};assert(natural.rowsAfter2100>=2);assert.equal(natural.score,0);
   await page.screenshot({path:resolve(dir,name+'-startup.png')});
   await page.addInitScript(()=>{window.__now=0;Object.defineProperty(performance,'now',{value:()=>__now});window.requestAnimationFrame=cb=>{window.__frame=cb;return 1;};});
   await page.reload({waitUntil:'networkidle'});
   const engine=await page.evaluate(async({factory,probe,extra,oracle,mode,mini})=>{
    const m={};for(const f of(mini?['logic']:['game','pieces','randomizer']))Object.assign(m,await import('/dist/'+f+'.js'));
    if(!mini)m.kicksFor=(t,f,to)=>m.getWallKicks(t,f,to).map(([x,y])=>[x,-y||0]);
    const adapter=(0,eval)('('+factory+')'),a=adapter(m,mode),result=new Function('adapter','m','oracle','mode','return ('+probe+')(m,mode,oracle,adapter)')(adapter,m,oracle,mode);
    result.extra=new Function('adapter','m','mode','return ('+extra+')(m,mode)')(adapter,m,mode);
    const g=a.wrap(__auditRaw),frame=dt=>{__now+=dt;__frame(__now);},advance=(ms,step=10)=>{while(ms>1e-8){const d=Math.min(step,ms);frame(d);ms-=d;}};
    const fresh=(...args)=>{__auditUnpause();g.restart();a.clear(g);a.place(g,...args);__auditDraw();};
    window.__v={a,m,g,frame,advance,fresh,state:()=>a.snap(g)};fresh();return result;
   },{factory:audit.adapter.toString(),probe:audit.probes.toString(),extra:audit.extra.toString(),oracle:{reference:audit.reference,normalKicks:audit.normalKicks,iKicks:audit.iKicks},mode,mini});
   const state=()=>page.evaluate(()=>__v.state()),keys=[];
   for(const key of['ArrowLeft','ArrowRight','ArrowUp','x','z','ControlLeft']){await page.evaluate(()=>__v.fresh('T',0,3,6));const before=await state();await page.keyboard.press(key);keys.push({key,before,after:await state()});}
   for(let i=0;i<keys.length;i++){const k=keys[i];if(i<2)assert.equal(k.after.pose.x,k.before.pose.x+(i?1:-1));else assert.equal(k.after.pose.rotation,(i<4?1:3));}
   const raf=[];for(const hz of[60,144])for(const[level,ms]of[[1,2100],[2,800],[10,600],[15,100]]){await page.evaluate(level=>{__v.fresh('O',0,3,4);__v.g.level=level;__v.g.lines=(level-1)*10;},level);const before=await state();await page.evaluate(({hz,ms})=>__v.advance(ms,1000/hz),{hz,ms});const after=await state();raf.push({hz,level,ms,rows:after.pose.y-before.pose.y,points:after.score});assert(after.pose.y>before.pose.y);assert.equal(after.score,0);}
   const softEntry=[];for(const prior of[0,800]){await page.evaluate(prior=>{__v.fresh('O',0,3,4);__v.advance(prior);},prior);const before=await state();await page.keyboard.down('ArrowDown');await page.evaluate(()=>__v.frame(1));await page.keyboard.up('ArrowDown');const after=await state();softEntry.push({prior,rows:after.pose.y-before.pose.y,points:after.score});}
   await page.evaluate(()=>__v.fresh('O',0,3,4));await page.keyboard.down('ArrowDown');await page.evaluate(()=>__v.advance(150));await page.keyboard.up('ArrowDown');const soft=await state();assert.equal(soft.score,mini?4:3);
   await page.evaluate(()=>__v.fresh('T',0,3,6));await page.keyboard.press('c');const held=await state();await page.keyboard.press('c');assert.deepEqual(await state(),held);await page.keyboard.press('Space');const dropped=await state();assert(dropped.score>0);await page.keyboard.press('c');assert.equal((await state()).canHold,false);
   const floorKicks=[];for(const key of['ArrowUp','z']){await page.evaluate(()=>__v.fresh('I',0,3,22));const before=await state();await page.keyboard.press(key);floorKicks.push({key,before,after:await state()});}
   const contact=[];for(const dt of[100,1000/60,1000/144])contact.push(await page.evaluate(dt=>{__v.fresh('O',0,3,21);let elapsed=0,land;while(__v.a.count(__v.g)===0&&elapsed<1800){__v.frame(dt);elapsed+=dt;if(land===undefined&&__v.g.active?.y===22)land=elapsed;}return{dt,contact:land,lockAt:Math.round(elapsed*1e6)/1e6};},dt));
   await page.evaluate(()=>{__v.fresh('O',0,-1,16);__v.a.put(__v.g,0,18);__v.a.put(__v.g,1,18);});
   for(let i=0;i<15;i++)await page.keyboard.press(i%2?'ArrowLeft':'ArrowRight');await page.evaluate(()=>__v.advance(400));const sameHeight={before:await state()};await page.keyboard.press('ArrowRight');sameHeight.left=await state();await page.evaluate(()=>__v.advance(50));await page.keyboard.press('ArrowLeft');sameHeight.returned=await state();
   const blockedSpawns=[];for(const heldSpawn of[false,true]){await page.evaluate(heldSpawn=>{__v.fresh('I',0,3,22);__v.g.queue[0]='T';for(const[x,y]of[[3,3],[4,3],[5,3],[3,4],[4,4],[5,4]])__v.a.put(__v.g,x,y);if(heldSpawn)__auditRaw[__v.m.HEIGHT?'hold':'holdPiece']='T';},heldSpawn);await page.keyboard.press(heldSpawn?'c':'Space');blockedSpawns.push({heldSpawn,after:await state()});}
   let hiddenNative=null;if(mini){await page.evaluate(()=>{__v.fresh('T',0,0,0);__v.a.put(__v.g,1,3);__v.g.queue[0]='I';});const before=await state();await page.keyboard.press('Space');hiddenNative={before,after:await state()};}
   const lowerKick={};if(mini){await page.evaluate(fixture=>{__v.fresh('T',2,3,15);for(const[x,y]of fixture.stack)__v.a.put(__v.g,x,y);},engine.extra.nativeDownKick);for(let i=0;i<12;i++)await page.keyboard.press(i%2?'ArrowLeft':'ArrowRight');lowerKick.before=await state();await page.keyboard.press('ArrowUp');lowerKick.after=await state();}
   else{await page.evaluate(()=>{__v.fresh('T',0,4,17);for(let y=19;y<22;y++)for(let x=0;x<10;x++)if(![[4,19],[4,20],[5,20],[4,21]].some(p=>p[0]===x&&p[1]===y))__v.a.put(__v.g,x,y);__v.a.put(__v.g,4,17);__v.a.put(__v.g,4,22);});for(let i=0;i<12;i++)await page.keyboard.press(i%2?'ArrowLeft':'ArrowRight');lowerKick.before=await state();await page.keyboard.press('ArrowUp');lowerKick.after=await state();}
   const spins=[];if(mini)for(const full of[false,true])for(const line of[false,true]){
 await page.evaluate(({full,line})=>{__v.fresh('T',1,2,21);for(const[x,y]of(full?[[5,21],[5,23],[3,23]]:[[3,21],[5,21],[3,23]]))__v.a.put(__v.g,x,y);if(line)for(const x of[0,1,2,6,7,8,9])__v.a.put(__v.g,x,22);},{full,line});await page.keyboard.press('z');const before=await state();await page.keyboard.press('Space');spins.push({full,line,before,after:await state()});
 }
 if(!mini)for(const full of[false,true])for(const line of[false,true]){
    await page.evaluate(({full,line})=>{__v.fresh('T',3,3,21);for(const[x,y]of[[5,21],[3,23],[full?3:5,full?21:23]])__v.a.put(__v.g,x,y);if(line)for(const x of[0,1,2,6,7,8,9])__v.a.put(__v.g,x,22);},{full,line});await page.keyboard.press('ArrowUp');const before=await state();await page.keyboard.press('Space');spins.push({full,line,before,after:await state()});
   }
   await page.evaluate(()=>{__v.fresh('I',0,3,22);for(let x=0;x<10;x++)if(x<3||x>6)__v.a.put(__v.g,x,23);});await page.keyboard.press('Space');const perfect=await state();assert.equal(perfect.score,mini?100:900);
   const das=[];for(const hz of[60,144]){await page.evaluate(()=>{__v.fresh('I',1,5,6);__v.frame(1);});await page.keyboard.down('ArrowLeft');await page.evaluate(hz=>__v.advance(300,1000/hz),hz);await page.keyboard.up('ArrowLeft');das.push({hz,state:await state()});}
   await page.evaluate(()=>__v.fresh('O',0,3,6));await page.keyboard.press('p');const pause={before:await state()};await page.evaluate(()=>__v.advance(1100));pause.afterTime=await state();await page.keyboard.press('ArrowLeft');pause.afterLeft=await state();await page.keyboard.press('Space');pause.afterSpace=await state();await page.evaluate(()=>__auditDraw());await page.screenshot({path:resolve(dir,name+'-pause.png')});await page.keyboard.press('p');
   await page.evaluate(()=>__v.fresh('O',0,3,6));await page.keyboard.down('ArrowLeft');await page.evaluate(()=>dispatchEvent(new Event('blur')));await page.evaluate(()=>__v.advance(300));const blur=await state();await page.keyboard.up('ArrowLeft');
   await page.evaluate(()=>{__v.fresh('I',0,3,22);for(let y=0;y<8;y++)for(let x=2;x<9;x++)__v.a.put(__v.g,x,y);});await page.keyboard.press('Space');const over=await state();assert(over.over);await page.evaluate(()=>__v.frame(.001));await page.screenshot({path:resolve(dir,name+'-gameover.png')});
   for(const key of['ArrowLeft','ArrowUp','c','Space'])await page.keyboard.press(key);assert.deepEqual(await state(),over);await page.keyboard.press('r');const restart=await state();assert(!restart.over);assert.equal(restart.score,0);assert.equal(restart.count,0);
   await page.evaluate(()=>{__v.fresh('O',0,3,6);__v.g.score=99;});await page.locator(mini?'#restartBtn':'#btn-restart').click();assert.equal((await state()).score,0);
   await page.evaluate(()=>{__v.fresh('T',0,3,6);__v.g.queue.splice(0,5,'I','O','T','S','Z');});await page.keyboard.press('c');await page.evaluate(()=>{__v.advance(2100);__v.g.score=12345;__v.g.lines=12;__v.g.level=2;__auditDraw();});
   const layout=await page.evaluate(mini=>{const rect=s=>document.querySelector(s)?.getBoundingClientRect().toJSON()??null;return{viewport:[innerWidth,innerHeight],document:[document.documentElement.scrollWidth,document.documentElement.scrollHeight],board:rect('#board'),hold:rect('#hold'),next:rect(mini?'#next0':'#next'),score:rect('#score'),controls:rect(mini?'small':'.touch-controls'),buttons:document.querySelectorAll('button').length};},mini);
   await page.screenshot({path:resolve(dir,name+'-play.png'),fullPage:true});assert.deepEqual(errors,[]);assert.deepEqual(failedAssets,[]);
   out.views[name]={engine,natural,keys,raf,softEntry,soft,held,dropped,floorKicks,contact,sameHeight,blockedSpawns,hiddenNative,lowerKick,spins,perfect,das,pause,blur,over,restart,layout,errors,failedAssets};
  }finally{await context.close();}
 }}finally{await browser.close();}return out;
}
main(process.argv[2],process.argv[3],process.argv[4]).then(r=>console.log(JSON.stringify(r))).catch(e=>{console.error(e);process.exit(1);});
