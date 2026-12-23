// Installed Playwright; capture the module-local game without replacing delivered rule bodies.
const {chromium}=require('../node_modules/playwright');
const assert=require('node:assert/strict');
const {resolve}=require('node:path');
const {pathToFileURL}=require('node:url');
async function main(base,artifacts,mode){
 const audit=await import(pathToFileURL(resolve(__dirname,'kimi-k31-pro-low-high-audit.mjs')));
 const browser=await chromium.launch({headless:true}),out={browser:browser.version(),instrumentation:'Append window.__auditRaw=game to served main module; control RAF time only; all delivered rules unchanged',views:{}};
 const shutdown=async()=>{await browser.close();process.exit(130);};process.once('SIGTERM',shutdown);process.once('SIGINT',shutdown);
 try{for(const[name,width,height,dpr]of[['desktop',1280,800,1],['mobile',390,844,1],['desktop-dpr2',1280,800,2]]){
  const context=await browser.newContext({viewport:{width,height},hasTouch:name==='mobile',deviceScaleFactor:dpr});
  try{
   const page=await context.newPage(),errors=[],failedAssets=[];
   page.on('pageerror',e=>errors.push(e.message));page.on('response',r=>{if(r.status()>=400&&!r.url().endsWith('/favicon.ico'))failedAssets.push(r.url());});
   await page.route('**/dist/main.js',async route=>{const r=await route.fetch();await route.fulfill({response:r,body:await r.text()+'\nwindow.__auditRaw=game;'});});
   await page.addInitScript(()=>{let seed=31415;Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32);});
   await page.goto(base,{waitUntil:'networkidle'});
   const before=await page.evaluate(()=>({...__auditRaw.active}));await page.waitForTimeout(2100);const after=await page.evaluate(()=>({...__auditRaw.active}));
   const natural={rowsAfter2100:after.y-before.y,score:Number(await page.locator('#score').textContent())};assert(natural.rowsAfter2100>=2);assert.equal(natural.score,0);
   for(const key of['ArrowLeft','x','Space','c'])await page.keyboard.press(key);await page.waitForTimeout(80);assert(Number(await page.locator('#score').textContent())>0);
   await page.screenshot({path:resolve(artifacts,name+'-natural.png'),fullPage:true});
   await page.addInitScript(()=>{window.__now=0;Object.defineProperty(performance,'now',{value:()=>__now});window.requestAnimationFrame=cb=>{window.__frame=cb;return 1;};});
   await page.reload({waitUntil:'networkidle'});
   const engine=await page.evaluate(async({factory,prep,probe,oracle,mode})=>{
    const m={};for(const f of(mode==='high'?['game','pieces']:['game']))Object.assign(m,await import('/dist/'+f+'.js'));
    (0,eval)('('+prep+')')(m,mode,await(await fetch('/src/'+(mode==='high'?'pieces':'game')+'.ts')).text());
    const adapter=(0,eval)('('+factory+')'),a=adapter(m,mode),result=new Function('adapter','m','oracle','mode','return ('+probe+')(m,mode,oracle,adapter)')(adapter,m,oracle,mode);
    const g=a.wrap(window.__auditRaw),frame=dt=>{__now+=dt;__frame(__now);},advance=(ms,step=10)=>{while(ms>1e-8){const d=Math.min(step,ms);frame(d);ms-=d;}};
    const fresh=(...args)=>{g.restart();a.clear(g);a.place(g,...args);frame(0);};
    window.__v={a,m,g,frame,advance,fresh,state:()=>a.snap(g)};fresh();return result;
   },{factory:audit.adapter.toString(),prep:audit.prepare.toString(),probe:audit.probes.toString(),mode,oracle:{reference:audit.reference,normalKicks:audit.normalKicks,iKicks:audit.iKicks}});
   const state=()=>page.evaluate(()=>__v.state()),keys=[];
   await page.evaluate(()=>__v.fresh('T',0,3,6));
   for(const key of['ArrowLeft','ArrowRight','ArrowUp','x','z','ControlLeft']){const before=await state();await page.keyboard.press(key);keys.push({key,before,after:await state()});}
   assert.equal(keys[0].after.pose.x,keys[0].before.pose.x-1);assert.equal(keys[1].after.pose.x,keys[1].before.pose.x+1);for(let i=2;i<6;i++)assert.equal(keys[i].after.pose.rotation,(keys[i].before.pose.rotation+(i<4?1:3))%4);
   const raf=[];for(const hz of[60,144])for(const[level,ms]of[[1,2100],[2,800],[10,600],[15,100]]){await page.evaluate(level=>{__v.fresh('T',0,3,2);__v.g.level=level;__v.g.lines=(level-1)*10;},level);const before=await state();await page.evaluate(({hz,ms})=>__v.advance(ms,1000/hz),{hz,ms});const after=await state();raf.push({hz,level,ms,rows:after.pose.y-before.pose.y,points:after.score});assert(after.pose.y>before.pose.y);assert.equal(after.score,0);}
   const softEntry=[];for(const prior of[0,800]){await page.evaluate(prior=>{__v.fresh('O',0,3,2);__v.advance(prior);},prior);const before=await state();await page.keyboard.down('ArrowDown');await page.evaluate(()=>__v.frame(1));softEntry.push({prior,before,after:await state(),expectedRows:mode==='high'?1:0});await page.keyboard.up('ArrowDown');assert.equal(softEntry.at(-1).after.pose.y-before.pose.y,mode==='high'?1:prior?1:0);}
   await page.evaluate(()=>__v.fresh('T'));await page.keyboard.down('ArrowDown');await page.evaluate(()=>__v.advance(150));await page.keyboard.up('ArrowDown');const soft=await state();assert.equal(soft.score,mode==='high'?5:3);await page.keyboard.press('Space');assert.equal((await state()).count,4);await page.keyboard.press('c');const held=await state();await page.keyboard.press('c');assert.deepEqual(await state(),held);
   const spins={};for(const kind of['travel','manual','mini','full']){await page.evaluate(kind=>{const{a,g,fresh}=__v;if(kind==='travel'||kind==='manual'){fresh('T',0,0,5);for(const[x,y]of[[0,19],[0,21],[2,21]])a.put(g,x,y);}else{fresh('T',3,3,19);for(const[x,y]of[[5,19],[3,21],kind==='full'?[3,19]:[5,21]])a.put(g,x,y);}},kind);await page.keyboard.press('ArrowUp');spins[kind]={before:await state()};if(kind==='manual')for(let i=0;i<14;i++){await page.keyboard.down('ArrowDown');if(mode==='low')await page.evaluate(()=>__v.frame(50));await page.keyboard.up('ArrowDown');}await page.keyboard.press('Space');spins[kind].after=await state();assert.equal(spins[kind].after.score,{travel:128,manual:mode==='high'?114:14,mini:100,full:400}[kind]);}
   const floorKicks={};for(const type of['T','I']){await page.evaluate(type=>__v.fresh(type,0,3,20),type);floorKicks[type]={before:await state()};await page.keyboard.press('ArrowUp');floorKicks[type].after=await state();assert.deepEqual(floorKicks[type].after.pose,type==='T'?{type:'T',rotation:1,x:2,y:19}:{type:'I',rotation:1,x:4,y:18});}
   if(mode==='high'){await page.evaluate(()=>__v.fresh('I',0,3,20));floorKicks.ICCw={before:await state()};await page.keyboard.press('z');floorKicks.ICCw.after=await state();assert.equal(floorKicks.ICCw.after.pose.rotation,0);}
   const contact=[];for(const dt of[100,1000/60,1000/144])contact.push(await page.evaluate(dt=>{__v.fresh('O',0,3,19);let elapsed=0,land;while(__v.a.count(__v.g)===0&&elapsed<1800){__v.frame(dt);elapsed+=dt;if(land===undefined&&__v.g.active?.y===20)land=elapsed;}return{dt,contact:land,lockAt:Math.round(elapsed*1e6)/1e6};},dt));
   await page.evaluate(mode=>{__v.fresh('O',0,mode==='high'?-1:0,14);__v.a.put(__v.g,0,16);__v.a.put(__v.g,1,16);},mode);
   for(let i=0;i<15;i++)await page.keyboard.press(i%2?'ArrowLeft':'ArrowRight');await page.evaluate(()=>__v.advance(400));const sameHeight={before:await state()};await page.keyboard.press('ArrowRight');await page.evaluate(()=>__v.advance(50));sameHeight.airborne=await state();await page.keyboard.press('ArrowLeft');sameHeight.returned=await state();assert.equal(sameHeight.before.lockTimer,400);assert.equal(sameHeight.returned.lockTimer,0);
   await page.evaluate(()=>{__v.fresh('T',0,4,15);for(let y=17;y<20;y++)for(let x=0;x<10;x++)if(![[4,17],[4,18],[5,18],[4,19]].some(p=>p[0]===x&&p[1]===y))__v.a.put(__v.g,x,y);__v.a.put(__v.g,4,15);__v.a.put(__v.g,4,20);});
   for(let i=0;i<12;i++){await page.evaluate(()=>__v.advance(10));await page.keyboard.press(i%2?'ArrowLeft':'ArrowRight');}const lowerKick={before:await state()};await page.keyboard.press('ArrowUp');lowerKick.after=await state();assert.deepEqual(lowerKick.after.pose,{type:'T',rotation:1,x:3,y:17});assert.equal(lowerKick.after.lockResets,13);
   await page.evaluate(()=>{__v.fresh('T',1,6,1);__v.a.put(__v.g,7,4);__v.a.put(__v.g,8,4);__v.a.nextI(__v.g);});const hiddenPartial={before:await state()};await page.keyboard.press('Space');hiddenPartial.after=await state();assert.equal(hiddenPartial.after.count,6);assert(!hiddenPartial.after.over);
   await page.evaluate(()=>{__v.fresh('T',0,0,0);for(const[x,y]of[[2,2],[3,3],[4,3]])__v.a.put(__v.g,x,y);__v.a.nextI(__v.g);});const hiddenWhole={before:await state()};await page.keyboard.press('Space');hiddenWhole.after=await state();assert(hiddenWhole.after.over);
   let hiddenAbove=null;if(mode==='high'){await page.evaluate(()=>{__v.fresh('I',0,3,1);for(const[x,y]of[[3,3],[5,3],[6,3]])__v.a.put(__v.g,x,y);__v.g.queue[0]='O';});await page.keyboard.press('ArrowUp');hiddenAbove={before:await state()};await page.keyboard.press('Space');hiddenAbove.after=await state();assert.equal(hiddenAbove.before.pose.y,-1);assert(hiddenAbove.after.over);assert.equal(hiddenAbove.after.count,6);}
   await page.evaluate(()=>{__v.fresh('I',0,3,20);for(let x=0;x<10;x++)if(x<3||x>6)__v.a.put(__v.g,x,21);});await page.keyboard.press('Space');await page.evaluate(()=>__v.frame(0));const pc=await state();assert.equal(pc.score,mode==='high'?900:100);assert.equal(pc.count,0);await page.screenshot({path:resolve(artifacts,name+'-clear.png'),fullPage:true});
   await page.evaluate(()=>{__v.fresh('T',0,3,6);__v.g.holdPiece();__v.frame(0);});
   const layout=await page.evaluate(()=>({documentWidth:document.documentElement.scrollWidth,documentHeight:document.documentElement.scrollHeight,canvases:[...document.querySelectorAll('canvas')].map(e=>{const r=e.getBoundingClientRect();return{id:e.id,x:r.x,y:r.y,width:r.width,height:r.height,backing:[e.width,e.height],visible:!!(r.width&&r.height)};}),dpr:devicePixelRatio,controlsDisplay:getComputedStyle(document.querySelector('.controls')).display}));
   assert.equal(layout.documentWidth,width);for(const c of layout.canvases)assert(c.visible&&c.x>=0&&c.x+c.width<=width);await page.screenshot({path:resolve(artifacts,name+'-controls.png'),fullPage:true});
   await page.evaluate(()=>{__v.fresh('T',0,3,20);for(let y=0;y<=3;y++)for(let x=2;x<9;x++)__v.a.put(__v.g,x,y);});await page.keyboard.press('Space');await page.evaluate(()=>__v.frame(1));const beforeRestart=await state();assert(beforeRestart.over);await page.waitForTimeout(300);await page.screenshot({path:resolve(artifacts,name+'-gameover.png'),fullPage:true});await page.keyboard.press('r');await page.evaluate(()=>__v.frame(1));const restarted=await state();assert(!restarted.over&&restarted.count===0&&restarted.score===0);await page.waitForTimeout(300);await page.screenshot({path:resolve(artifacts,name+'-restarted.png'),fullPage:true});
   let upperCeiling=null;if(mode==='low'){await page.evaluate(()=>{__v.fresh('I',0,3,0);for(const[x,y]of[[3,3],[5,3],[6,3]])__v.a.put(__v.g,x,y);__v.advance(1000);});upperCeiling={before:await state()};await page.keyboard.press('ArrowUp');upperCeiling.after=await state();assert.equal(upperCeiling.before.pose.y,1);assert.deepEqual(upperCeiling.after.pose,upperCeiling.before.pose);}
   assert.deepEqual(errors,[]);assert.deepEqual(failedAssets,[]);out.views[name]={engine,natural,keys,raf,softEntry,soft,spins,floorKicks,contact,sameHeight,lowerKick,hiddenPartial,hiddenWhole,hiddenAbove,...(mode==='low'?{upperCeiling}:{}),pc,layout,beforeRestart,restarted,errors,failedAssets};
  }finally{await context.close();}
 }}finally{await browser.close();process.removeListener('SIGTERM',shutdown);process.removeListener('SIGINT',shutdown);}return out;
}
main(...process.argv.slice(2)).then(r=>console.log(JSON.stringify(r))).catch(e=>{console.error(e);process.exitCode=1;});
