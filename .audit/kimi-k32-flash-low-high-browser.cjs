// Installed Playwright only; expose engine object without replacing game methods.
const {chromium}=require('../node_modules/playwright');
const assert=require('node:assert/strict');
const {resolve}=require('node:path');
const {pathToFileURL}=require('node:url');
async function main(base,artifacts,mode){
 const audit=await import(pathToFileURL(resolve(__dirname,'kimi-k32-flash-low-high-audit.mjs'))),browser=await chromium.launch({headless:true}),out={browser:browser.version(),views:{}};
 const shutdown=async()=>{await browser.close();process.exit(130);};process.once('SIGTERM',shutdown);process.once('SIGINT',shutdown);
 try{for(const[name,width,height]of[['desktop',1280,800],['mobile',390,844]]){
  const context=await browser.newContext({viewport:{width,height},hasTouch:name==='mobile'});
  try{
   const page=await context.newPage(),errors=[],failedAssets=[];
   page.on('pageerror',e=>errors.push(e.message));page.on('response',r=>{if(r.status()>=400&&!r.url().endsWith('/favicon.ico'))failedAssets.push(r.url());});
   await page.addInitScript(()=>{let seed=31415;Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32);});
   await page.goto(base,{waitUntil:'networkidle'});const before=await page.locator('#board').evaluate(c=>c.toDataURL());await page.waitForTimeout(2100);const after=await page.locator('#board').evaluate(c=>c.toDataURL());
   const natural={boardChangedAfter2100:before!==after,score:Number(await page.locator('#score').textContent())};assert(natural.boardChangedAfter2100);
   await page.keyboard.press('ArrowLeft');await page.keyboard.press('x');await page.keyboard.press('Space');await page.keyboard.press('c');await page.waitForTimeout(80);assert(Number(await page.locator('#score').textContent())>0);
   await page.screenshot({path:resolve(artifacts,name+'-natural.png'),fullPage:true});
   await page.addInitScript(()=>{window.__now=0;Object.defineProperty(performance,'now',{value:()=>__now});window.requestAnimationFrame=cb=>{window.__frame=cb;return 1;};});
   await page.route(new URL('dist/main.js',base).href,async route=>{const response=await route.fetch();let body=await response.text();body=mode==='high'?body.replace('new TetrisApp();','window.__app = new TetrisApp();'):body+'\nwindow.__app={game,render,reset(){game.reset();keys.clear();leftRepeat=rightRepeat=softRepeat=0;last=0;}};';await route.fulfill({response,body});});
   await page.reload({waitUntil:'networkidle'});
   const engine=await page.evaluate(async({factory,probe,oracle,mode})=>{
    const m={};for(const f of['engine','tetromino','constants',...(mode==='high'?['randomizer']:[])])Object.assign(m,await import('/dist/'+f+'.js'));
    const adapter=(0,eval)('('+factory+')'),a=adapter(m,mode),result=new Function('adapter','m','mode','oracle','return ('+probe+')(m,mode,oracle,adapter)')(adapter,m,mode,oracle);
    const g=()=>__app.game,frame=dt=>{__now+=dt;__frame(__now);},advance=(ms,step=10)=>{while(ms>1e-8){const d=Math.min(step,ms);frame(d);ms-=d;}};
    const draw=()=>__app.render(),fresh=(...args)=>{__now=0;if(mode==='high'){__app.restart();__app.lastTime=0;}else __app.reset();a.clear(g());a.place(g(),...args);frame(0);draw();};
    window.__v={a,m,g,frame,advance,fresh,draw,state:()=>a.snap(g())};fresh();return result;
   },{factory:audit.adapter.toString(),probe:audit.probes.toString(),oracle:{reference:audit.reference,normalKicks:audit.normalKicks,iKicks:audit.iKicks},mode});
   const state=()=>page.evaluate(()=>__v.state()),keys=[];
   await page.evaluate(()=>__v.fresh('T',0,3,__v.a.V+4));
   for(const key of['ArrowLeft','ArrowRight','ArrowUp','x','z','ControlLeft']){const before=await state();await page.keyboard.press(key);keys.push({key,before,after:await state()});}
   assert.equal(keys[0].after.pose.x,keys[0].before.pose.x-1);assert.equal(keys[1].after.pose.x,keys[1].before.pose.x+1);for(let i=2;i<6;i++)assert.equal(keys[i].after.pose.rotation,(keys[i].before.pose.rotation+(i<4?1:3))%4);
   const raf=[];for(const hz of[60,144])for(const[level,ms]of[[1,2100],[2,800],[10,600],[15,100]]){await page.evaluate(level=>{__v.fresh('T',0,3,__v.a.V+2);__v.g().level=level;__v.g().lines=(level-1)*10;__v.frame(.001);},level);const before=await state();await page.evaluate(({hz,ms})=>__v.advance(ms,1000/hz),{hz,ms});const after=await state();raf.push({hz,level,ms,rows:after.pose.y-before.pose.y,points:after.score});assert(after.pose.y>before.pose.y);}
   const softEntry=[];for(const prior of[0,800]){await page.evaluate(prior=>{__v.fresh('O',0,3,__v.a.V);__v.frame(.001);__v.advance(prior);},prior);const before=await state();await page.keyboard.down('ArrowDown');await page.evaluate(()=>__v.frame(1));softEntry.push({prior,before,after:await state()});await page.keyboard.up('ArrowDown');}
   await page.evaluate(()=>{__v.fresh('T');__v.frame(.001);});await page.keyboard.down('ArrowDown');await page.evaluate(()=>__v.advance(150));await page.keyboard.up('ArrowDown');const soft=await state();assert(soft.score>0);await page.keyboard.press('Space');assert.equal((await state()).count,4);await page.keyboard.press('c');const held=await state();await page.keyboard.press('c');assert.deepEqual(await state(),held);
   const spins={};for(const kind of['travel','mini','full']){await page.evaluate(kind=>{const{a,g,fresh}=__v,H=a.H;if(kind==='travel'){fresh('T',0,0,H-17);for(const[x,y]of[[0,H-3],[0,H-1],[2,H-1]])a.put(g(),x,y);}else{fresh('T',3,3,H-3);for(const[x,y]of[[5,H-3],[3,H-1],kind==='full'?[3,H-3]:[5,H-1]])a.put(g(),x,y);}},kind);await page.keyboard.press('ArrowUp');spins[kind]={before:await state()};await page.keyboard.press('Space');spins[kind].after=await state();assert.equal(spins[kind].after.score,{travel:mode==='low'?428:128,mini:mode==='low'?400:100,full:400}[kind]);}
   await page.evaluate(()=>__v.fresh('O',0,3,__v.a.H-6));const oRotation={before:await page.evaluate(()=>__v.a.cells(__v.g()))};await page.keyboard.press('ArrowUp');oRotation.after=await page.evaluate(()=>__v.a.cells(__v.g()));
   await page.evaluate(()=>{__v.fresh('T',0,4,__v.a.H-5);const{a,g}=__v,H=a.H,holes=new Set(a.local('T',1).map(([x,y])=>`${x+3},${y+H-3}`));for(let y=H-3;y<H;y++)for(let x=0;x<10;x++)if(!holes.has(`${x},${y}`))a.put(g(),x,y);a.put(g(),4,H-5);__v.frame(.001);});
   for(let i=0;i<12;i++){await page.evaluate(()=>__v.advance(10));await page.keyboard.press(i%2?'ArrowLeft':'ArrowRight');}const lowerKick={before:await state()};await page.keyboard.press('ArrowUp');lowerKick.after=await state();assert.equal(lowerKick.after.lockResets,13);
   await page.evaluate(()=>{const{a,g,fresh}=__v;fresh('T',0,3,a.V);a.put(g(),7,a.V+2);a.put(g(),8,a.V+2);a.nextI(g());});for(let i=0;i<4;i++)await page.keyboard.press('ArrowRight');await page.keyboard.press('ArrowUp');const hiddenPartial={before:await state()};await page.keyboard.press('Space');hiddenPartial.after=await state();assert.equal(hiddenPartial.after.count,mode==='low'?6:5);
   await page.evaluate(()=>{const{a,g,fresh}=__v;fresh('T',0,0,a.V-2);for(const[x,y]of[[2,a.V],[3,a.V+1],[4,a.V+1]])a.put(g(),x,y);a.nextI(g());});for(const key of['ArrowUp','z','ArrowLeft','ArrowLeft'])await page.keyboard.press(key);const hiddenWhole={before:await state()};await page.keyboard.press('Space');hiddenWhole.after=await state();assert.equal(hiddenWhole.after.over,mode==='high');
   await page.evaluate(()=>{__v.fresh('T',0,3,__v.a.V+4);__v.a.hold(__v.g());__v.draw();});
   const layout=await page.evaluate(()=>({documentWidth:document.documentElement.scrollWidth,documentHeight:document.documentElement.scrollHeight,canvases:[...document.querySelectorAll('canvas')].map(e=>{const r=e.getBoundingClientRect();return{id:e.id,x:r.x,y:r.y,width:r.width,height:r.height,backing:[e.width,e.height]};}),panels:[...document.querySelectorAll('.panel')].map(e=>{const r=e.getBoundingClientRect();return{x:r.x,y:r.y,width:r.width,height:r.height};}),overlayDisplay:getComputedStyle(document.querySelector('#overlay')).display}));
   layout.horizontalFit=layout.canvases.every(c=>c.x>=0&&c.x+c.width<=width+.01);layout.negativeScroll=await page.evaluate(()=>{scrollTo(-1000,0);const x=scrollX;scrollTo(0,0);return x;});assert.equal(layout.overlayDisplay,'none');
   await page.screenshot({path:resolve(artifacts,name+'-controls.png'),fullPage:true});
   await page.evaluate(()=>{const{a,g,fresh}=__v;fresh('T',0,3,a.H-2);for(let y=Math.max(0,a.V-1);y<=a.V+1;y++)for(let x=2;x<9;x++)a.put(g(),x,y);});await page.keyboard.press('Space');await page.evaluate(()=>__v.frame(1));const beforeRestart=await state();assert(beforeRestart.over);await page.screenshot({path:resolve(artifacts,name+'-gameover.png'),fullPage:true});await page.keyboard.press('r');await page.evaluate(()=>__v.frame(1));const restarted=await state();assert(!restarted.over&&restarted.count===0&&restarted.score===0);assert.equal(await page.locator('#overlay').evaluate(e=>getComputedStyle(e).display),'none');await page.screenshot({path:resolve(artifacts,name+'-restarted.png'),fullPage:true});
   assert.deepEqual(errors,[]);assert.deepEqual(failedAssets,[]);out.views[name]={engine,natural,keys,raf,softEntry,soft,spins,oRotation,lowerKick,hiddenPartial,hiddenWhole,layout,beforeRestart,restarted,errors,failedAssets};
  }finally{await context.close();}
 }}finally{await browser.close();process.removeListener('SIGTERM',shutdown);process.removeListener('SIGINT',shutdown);}return out;
}
main(...process.argv.slice(2)).then(r=>console.log(JSON.stringify(r))).catch(e=>{console.error(e);process.exitCode=1;});
