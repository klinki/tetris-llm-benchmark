// Installed Chromium; only append test handles and control browser clock APIs.
const {chromium}=require('../node_modules/playwright');
const assert=require('node:assert/strict');
const {resolve}=require('node:path');
const {pathToFileURL}=require('node:url');
async function main(base,artifacts){
 const audit=await import(pathToFileURL(resolve(__dirname,'glm54-low-audit.mjs')));
 const browser=await chromium.launch({headless:true}),out={browser:browser.version(),instrumentation:'Append module-local handles; unchanged rules/input/renderer/RAF callback, controlled time APIs after natural play',views:{}};
 const shutdown=async()=>{await browser.close();process.exit(130);};process.once('SIGTERM',shutdown);process.once('SIGINT',shutdown);
 try{for(const[name,width,height,dpr]of[['desktop',1280,800,1],['mobile',390,844,1],['desktop-dpr2',1280,800,2]]){
  const context=await browser.newContext({viewport:{width,height},hasTouch:name==='mobile',deviceScaleFactor:dpr});
  try{
   const page=await context.newPage(),errors=[],failedAssets=[];
   page.on('pageerror',e=>errors.push(e.message));page.on('response',r=>{if(r.status()>=400&&!r.url().endsWith('/favicon.ico'))failedAssets.push(r.url());});
   await page.route('**/dist/src/main.js',async route=>{const r=await route.fetch();await route.fulfill({response:r,body:await r.text()+'\nwindow.__auditRaw=game;window.__auditRenderer=renderer;window.__auditInput=input;'});});
   await page.addInitScript(()=>{let seed=31415;Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32);});
   await page.goto(base,{waitUntil:'networkidle'});
   const before=await page.evaluate(()=>({...__auditRaw.piece}));await page.waitForTimeout(2100);const after=await page.evaluate(()=>({...__auditRaw.piece}));
   const natural={rowsAfter2100:after.y-before.y,score:await page.evaluate(()=>__auditRaw.score)};assert(natural.rowsAfter2100>=2);assert.equal(natural.score,0);
   for(const key of['ArrowLeft','x','Space','c'])await page.keyboard.press(key);assert((await page.evaluate(()=>__auditRaw.score))>0);
   // Observe natural play before controlling time; screenshots below use pinned state.
   await page.addInitScript(()=>{window.__now=0;Object.defineProperty(performance,'now',{value:()=>__now});window.requestAnimationFrame=cb=>{window.__frame=cb;return 1;};});
   await page.reload({waitUntil:'networkidle'});
   const engine=await page.evaluate(async({factory,probe,oracle})=>{
    const m={};for(const f of['game','pieces'])Object.assign(m,await import('/dist/src/'+f+'.js'));
    const adapter=(0,eval)('('+factory+')'),a=adapter(m,'glm54'),result=new Function('adapter','m','oracle','return ('+probe+')(m,"glm54",oracle,adapter)')(adapter,m,oracle);
    const g=a.wrap(window.__auditRaw),frame=dt=>{__now+=dt;__frame(__now);},advance=(ms,step=10)=>{while(ms>1e-8){const d=Math.min(step,ms);frame(d);ms-=d;}};
    const fresh=(...args)=>{g.restart();a.clear(g);a.place(g,...args);frame(0);};
    window.__v={a,m,g,frame,advance,fresh,state:()=>a.snap(g)};fresh();return result;
   },{factory:audit.adapter.toString(),probe:audit.probes.toString(),oracle:{reference:audit.reference,normalKicks:audit.normalKicks,iKicks:audit.iKicks}});
   const state=()=>page.evaluate(()=>__v.state()),keys=[];
   await page.evaluate(()=>__v.fresh('T',0,3,6));
   for(const key of['ArrowLeft','ArrowRight','ArrowUp','x','z','ControlLeft']){const before=await state();await page.keyboard.press(key);keys.push({key,before,after:await state()});}
   assert.equal(keys[0].after.pose.x,keys[0].before.pose.x-1);assert.equal(keys[1].after.pose.x,keys[1].before.pose.x+1);for(let i=2;i<6;i++)assert.equal(keys[i].after.pose.rotation,(keys[i].before.pose.rotation+(i<4?1:3))%4);
   const raf=[];for(const hz of[60,144])for(const[level,ms]of[[1,2100],[2,800],[10,600],[15,100]]){await page.evaluate(level=>{__v.fresh('T',0,3,2);__v.g.level=level;__v.g.lines=(level-1)*10;},level);const before=await state();await page.evaluate(({hz,ms})=>__v.advance(ms,1000/hz),{hz,ms});const after=await state();raf.push({hz,level,ms,rows:after.pose.y-before.pose.y,points:after.score});assert(after.pose.y>before.pose.y);assert.equal(after.score,0);}
   const softEntry=[];for(const prior of[0,800]){await page.evaluate(prior=>{__v.fresh('O',0,3,2);__v.advance(prior);},prior);const before=await state();await page.keyboard.down('ArrowDown');await page.evaluate(()=>__v.frame(1));softEntry.push({prior,before,after:await state(),expectedRows:0});await page.keyboard.up('ArrowDown');assert.equal(softEntry.at(-1).after.pose.y-before.pose.y,prior?16:0);}
   await page.evaluate(()=>__v.fresh('T'));await page.keyboard.down('ArrowDown');await page.evaluate(()=>__v.advance(150));await page.keyboard.up('ArrowDown');const soft=await state();assert.equal(soft.score,3);await page.keyboard.press('Space');assert.equal((await state()).count,4);await page.keyboard.press('c');const held=await state();await page.keyboard.press('c');assert.deepEqual(await state(),held);
   const spins={};for(const kind of['travel','manual','mini','full','right-mini','right-full']){await page.evaluate(kind=>{const{a,g,fresh}=__v;if(kind==='travel'||kind==='manual'){fresh('T',0,0,5);for(const[x,y]of[[0,19],[0,21],[2,21]])a.put(g,x,y);}else if(kind.startsWith('right')){fresh('T',0,3,17);for(const[x,y]of(kind==='right-full'?[[5,17],[5,19],[3,19]]:[[3,17],[3,19],[5,19]]))a.put(g,x,y);}else{fresh('T',3,3,19);for(const[x,y]of[[5,19],[3,21],kind==='full'?[3,19]:[5,21]])a.put(g,x,y);}},kind);await page.keyboard.press('ArrowUp');spins[kind]={before:await state()};if(kind==='manual')for(let i=0;i<14;i++){await page.keyboard.down('ArrowDown');await page.evaluate(()=>__v.frame(51));await page.keyboard.up('ArrowDown');}await page.keyboard.press('Space');spins[kind].after=await state();assert.equal(spins[kind].after.score,{travel:428,manual:414,mini:100,full:400,'right-mini':400,'right-full':100}[kind]);}
   const floorKicks={};for(const type of['T','I']){await page.evaluate(type=>__v.fresh(type,0,3,20),type);floorKicks[type]={before:await state()};await page.keyboard.press('ArrowUp');floorKicks[type].after=await state();assert.deepEqual(floorKicks[type].after.pose,type==='T'?{type:'T',rotation:1,x:2,y:19}:{type:'I',rotation:1,x:4,y:18});}
   await page.evaluate(()=>__v.fresh('I',0,3,20));floorKicks.ICCw={before:await state()};await page.keyboard.press('z');floorKicks.ICCw.after=await state();assert.deepEqual(floorKicks.ICCw.after.pose,{type:'I',rotation:3,x:2,y:18});
   const contact=[];for(const dt of[1,10,100,1000/60,1000/144])contact.push(await page.evaluate(dt=>{__v.fresh('O',0,3,19);let elapsed=0,land;while(__v.a.count(__v.g)===0&&elapsed<1800){__v.frame(dt);elapsed+=dt;if(land===undefined&&__v.g.active?.y===20)land=elapsed;}return{dt,contact:land,lockAt:Math.round(elapsed*1e6)/1e6};},dt));
   await page.evaluate(()=>{__v.fresh('O',0,-1,14);__v.a.put(__v.g,0,16);__v.a.put(__v.g,1,16);});
   for(let i=0;i<15;i++)await page.keyboard.press(i%2?'ArrowLeft':'ArrowRight');await page.evaluate(()=>__v.advance(400));const sameHeight={before:await state()};await page.keyboard.press('ArrowRight');await page.evaluate(()=>__v.advance(50));sameHeight.airborne=await state();await page.keyboard.press('ArrowLeft');sameHeight.returned=await state();assert(Math.abs(sameHeight.before.lockTimer-400)<1e-6);assert.equal(sameHeight.returned.lockTimer,0);
   await page.evaluate(()=>{__v.fresh('T',0,4,15);for(let y=17;y<20;y++)for(let x=0;x<10;x++)if(![[4,17],[4,18],[5,18],[4,19]].some(p=>p[0]===x&&p[1]===y))__v.a.put(__v.g,x,y);__v.a.put(__v.g,4,15);__v.a.put(__v.g,4,20);});
   for(let i=0;i<12;i++){await page.evaluate(()=>__v.advance(10));await page.keyboard.press(i%2?'ArrowLeft':'ArrowRight');}const lowerKick={before:await state()};await page.keyboard.press('ArrowUp');lowerKick.after=await state();assert.deepEqual(lowerKick.after.pose,{type:'T',rotation:1,x:3,y:17});assert.equal(lowerKick.after.lockResets,13);
   await page.evaluate(()=>{__v.fresh('T',1,6,1);__v.a.put(__v.g,7,4);__v.a.put(__v.g,8,4);__v.a.nextI(__v.g);});const hiddenPartial={before:await state()};await page.keyboard.press('Space');hiddenPartial.after=await state();assert.equal(hiddenPartial.after.count,6);assert(!hiddenPartial.after.over);
   await page.evaluate(()=>{__v.fresh('T',0,0,0);for(const[x,y]of[[2,2],[3,3],[4,3]])__v.a.put(__v.g,x,y);__v.a.nextI(__v.g);});const hiddenWhole={before:await state()};await page.keyboard.press('Space');hiddenWhole.after=await state();assert(!hiddenWhole.after.over);
   await page.evaluate(()=>{__v.fresh('I',0,3,1);for(const[x,y]of[[3,3],[5,3],[6,3]])__v.a.put(__v.g,x,y);__v.g.queue[0]='O';});await page.keyboard.press('ArrowUp');const hiddenAbove={before:await state()};await page.keyboard.press('Space');hiddenAbove.after=await state();assert.equal(hiddenAbove.before.pose.y,-1);assert.equal(hiddenAbove.after.count,6);
   await page.evaluate(()=>{__v.fresh('I',0,3,20);for(let x=0;x<10;x++)if(x<3||x>6)__v.a.put(__v.g,x,21);});await page.keyboard.press('Space');const perfect=await state();assert.equal(perfect.score,900);
   await page.evaluate(()=>__v.fresh('T',0,3,6));await page.keyboard.down('ArrowLeft');await page.evaluate(()=>__v.advance(300));await page.keyboard.up('ArrowLeft');const das=await state();assert.equal(das.pose.x,0);
   await page.keyboard.down('ArrowDown');await page.evaluate(()=>dispatchEvent(new Event('blur')));await page.keyboard.up('ArrowDown');await page.evaluate(()=>__v.advance(100));const blur=await state();assert.equal(blur.pose.x,0);assert.equal(await page.evaluate(()=>__v.g.softDropping),false);
   await page.evaluate(()=>{__v.fresh('T',0,3,20);for(let x=2;x<9;x++)__v.a.put(__v.g,x,1);});await page.keyboard.press('Space');const over=await state();assert(over.over);await page.evaluate(()=>__v.frame(0));await page.screenshot({path:resolve(artifacts,name+'-gameover.png'),fullPage:true});
   for(const key of['ArrowLeft','ArrowUp','c','Space'])await page.keyboard.press(key);assert.deepEqual(await state(),over);await page.keyboard.press('r');const restart=await state();assert(!restart.over);assert.equal(restart.score,0);assert.equal(restart.count,0);
   await page.evaluate(()=>{__v.fresh('T',0,3,6);__v.g.queue.splice(0,5,'I','O','T','S','Z');});await page.keyboard.press('c');await page.evaluate(()=>__v.advance(2100));
   const layout=await page.evaluate(()=>{const e=document.querySelector('canvas'),r=e.getBoundingClientRect();return{viewport:[innerWidth,innerHeight],document:[document.documentElement.scrollWidth,document.documentElement.scrollHeight],canvas:{x:r.x,y:r.y,width:r.width,height:r.height,backing:[e.width,e.height]},board:{x:r.x+160*r.width/620,y:r.y+20*r.height/640,width:300*r.width/620,height:600*r.height/640},controls:document.querySelector('.controls').getBoundingClientRect().toJSON(),canvasLabel:e.getAttribute('aria-label'),touchButtons:document.querySelectorAll('button').length};});
   assert(layout.canvas.x>=0);assert(layout.canvas.x+layout.canvas.width<=width+.01);assert.equal(layout.document[0],width);
   await page.screenshot({path:resolve(artifacts,name+'-play.png'),fullPage:true});assert.deepEqual(errors,[]);assert.deepEqual(failedAssets,[]);
   out.views[name]={engine,natural,keys,raf,softEntry,soft,held,spins,floorKicks,contact,sameHeight,lowerKick,hiddenPartial,hiddenWhole,hiddenAbove,perfect,das,blur,over,restart,layout,errors,failedAssets};
  }finally{await context.close();}
 }}finally{await browser.close();}
 return out;
}
main(process.argv[2],process.argv[3]).then(r=>console.log(JSON.stringify(r))).catch(e=>{console.error(e);process.exit(1);});
