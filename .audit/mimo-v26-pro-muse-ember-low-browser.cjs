// Installed Playwright/Chromium only. Append handles; never replace delivered rule bodies.
const {chromium}=require('../node_modules/playwright');
const assert=require('node:assert/strict');
const {resolve}=require('node:path');
const {pathToFileURL}=require('node:url');
async function main(base,artifacts,mode){
 const audit=await import(pathToFileURL(resolve(__dirname,'mimo-v26-pro-muse-ember-low-audit.mjs')));
 const mimo=mode==='mimo',H=mimo?22:24,V=mimo?2:4;
 const browser=await chromium.launch({headless:true}),out={browser:browser.version(),instrumentation:'Append module-local handles, seed random/time; unchanged input, engine, draw and RAF callbacks',views:{}};
 const shutdown=async()=>{await browser.close();process.exit(130);};process.once('SIGTERM',shutdown);process.once('SIGINT',shutdown);
 try{for(const[name,width,height,dpr]of[['desktop',1280,800,1],['mobile',390,844,1],['desktop-dpr2',1280,800,2]]){
  const context=await browser.newContext({viewport:{width,height},hasTouch:name==='mobile',deviceScaleFactor:dpr});
  try{
   const page=await context.newPage(),errors=[],failedAssets=[];
   page.on('pageerror',e=>errors.push(e.message));page.on('response',r=>{if(r.status()>=400&&!r.url().endsWith('/favicon.ico'))failedAssets.push(r.url());});
   await page.route('**/dist/main.js',async route=>{const r=await route.fetch();await route.fulfill({response:r,body:await r.text()+'\nwindow.__auditRaw=game;window.__auditDraw='+ (mimo?'()=>renderer.draw(game)':'draw')+';'});});
   await page.addInitScript(()=>{let seed=31415;Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32);Date.now=()=>123456789;});
   await page.goto(base,{waitUntil:'networkidle'});
   const before=await page.evaluate(mimo=>({...__auditRaw[mimo?'current':'active']}),mimo);await page.waitForTimeout(2100);const after=await page.evaluate(mimo=>({...__auditRaw[mimo?'current':'active']}),mimo);
   const natural={rowsAfter2100:after.y-before.y,score:await page.evaluate(()=>__auditRaw.score)};assert(natural.rowsAfter2100>=2);assert.equal(natural.score,0);
   for(const key of['ArrowLeft','x','Space','c'])await page.keyboard.press(key);assert((await page.evaluate(()=>__auditRaw.score))>0);
   await page.addInitScript(()=>{window.__now=0;Object.defineProperty(performance,'now',{value:()=>__now});window.requestAnimationFrame=cb=>{window.__frame=cb;return 1;};window.__text=[];const fill=CanvasRenderingContext2D.prototype.fillText;CanvasRenderingContext2D.prototype.fillText=function(text,x,y,...rest){window.__text.push({text:String(text),x,y,canvas:this.canvas.id,height:this.canvas.height,font:this.font});return fill.call(this,text,x,y,...rest);};});
   await page.reload({waitUntil:'networkidle'});
   const engine=await page.evaluate(async({factory,probe,oracle,mode,mimo})=>{
    const m={};for(const f of(mimo?['game','pieces','constants']:['logic']))Object.assign(m,await import('/dist/'+f+'.js'));
    const adapter=(0,eval)('('+factory+')'),a=adapter(m,mode),result=new Function('adapter','m','oracle','mode','return ('+probe+')(m,mode,oracle,adapter)')(adapter,m,oracle,mode);
    const g=a.wrap(window.__auditRaw),frame=dt=>{__now+=dt;__frame(__now);},advance=(ms,step=10)=>{while(ms>1e-8){const d=Math.min(step,ms);frame(d);ms-=d;}};
    const fresh=(...args)=>{g.restart();a.clear(g);a.place(g,...args);__auditDraw();};
    window.__v={a,m,g,frame,advance,fresh,state:()=>a.snap(g)};fresh();return result;
   },{factory:audit.adapter.toString(),probe:audit.probes.toString(),oracle:{reference:audit.reference,normalKicks:audit.normalKicks,iKicks:audit.iKicks},mode,mimo});
   const state=()=>page.evaluate(()=>__v.state()),keys=[];
   await page.evaluate(()=>__v.fresh('T',0,3,6));
   for(const key of['ArrowLeft','ArrowRight','ArrowUp','x','z','ControlLeft']){const before=await state();await page.keyboard.press(key);keys.push({key,before,after:await state()});}
   assert.equal(keys[0].after.pose.x,keys[0].before.pose.x-1);assert.equal(keys[1].after.pose.x,keys[1].before.pose.x+1);for(let i=2;i<6;i++)assert.equal(keys[i].after.pose.rotation,(keys[i].before.pose.rotation+(i<4?1:3))%4);
   const raf=[];for(const hz of[60,144])for(const[level,ms]of[[1,2100],[2,800],[10,600],[15,100]]){await page.evaluate(({level,V})=>{__v.fresh('T',0,3,V);__v.g.level=level;__v.g.lines=(level-1)*10;},{level,V});const before=await state();await page.evaluate(({hz,ms})=>__v.advance(ms,1000/hz),{hz,ms});const after=await state();raf.push({hz,level,ms,rows:after.pose.y-before.pose.y,points:after.score});assert(after.pose.y>before.pose.y);assert.equal(after.score,0);}
   const softEntry=[];for(const prior of[0,800]){await page.evaluate(({prior,V})=>{__v.fresh('O',0,3,V);__v.advance(prior);},{prior,V});const before=await state();await page.keyboard.down('ArrowDown');await page.evaluate(()=>__v.frame(1));softEntry.push({prior,before,after:await state(),expectedRows:0});await page.keyboard.up('ArrowDown');assert.equal(softEntry.at(-1).after.pose.y-before.pose.y,prior?16:0);}
   await page.evaluate(()=>__v.fresh('T'));await page.keyboard.down('ArrowDown');await page.evaluate(()=>__v.advance(150));await page.keyboard.up('ArrowDown');const soft=await state();assert.equal(soft.score,3);await page.keyboard.press('Space');assert.equal((await state()).count,4);await page.keyboard.press('c');const held=await state();await page.keyboard.press('c');assert.deepEqual(await state(),held);
   const spins={};for(const kind of['travel','manual','mini','full','mini-timed','full-timed','promotion']){
    await page.evaluate(({kind,H})=>{const{a,g,fresh}=__v;if(kind==='travel'||kind==='manual'){fresh('T',0,0,H-17);for(const[x,y]of[[0,H-3],[0,H-1],[2,H-1]])a.put(g,x,y);}else if(kind==='promotion'){fresh('T',1,3,H-3);for(const[x,y]of[[4,H-5],[6,H-5],[6,H-3],[3,H-2],[6,H-2],[3,H-4]])a.put(g,x,y);}else{fresh('T',3,3,H-3);for(const[x,y]of[[5,H-3],[3,H-1],kind.startsWith('full')?[3,H-3]:[5,H-1]])a.put(g,x,y);}},{kind,H});
    await page.keyboard.press('ArrowUp');spins[kind]={before:await state()};if(kind==='manual')for(let i=0;i<14;i++){await page.keyboard.down('ArrowDown');await page.evaluate(()=>__v.frame(51));await page.keyboard.up('ArrowDown');}spins[kind].beforeLock=await state();if(kind.endsWith('timed'))await page.evaluate(()=>__v.advance(500));else await page.keyboard.press('Space');spins[kind].after=await state();
    assert.equal(spins[kind].after.score,(mimo?{travel:128,manual:14,mini:100,full:400,'mini-timed':100,'full-timed':400,promotion:100}:{travel:28,manual:14,mini:0,full:0,'mini-timed':400,'full-timed':400,promotion:0})[kind],JSON.stringify({kind,data:spins[kind]}));
   }
   const floorKicks={};for(const[type,key]of[['T','ArrowUp'],['I','ArrowUp'],['I','z']]){await page.evaluate(({type,H})=>__v.fresh(type,0,3,H-2),{type,H});const id=type+key;floorKicks[id]={before:await state()};await page.keyboard.press(key);floorKicks[id].after=await state();assert.deepEqual(floorKicks[id].after.pose,type==='T'?{type:'T',rotation:1,x:2,y:H-3}:key==='ArrowUp'?{type:'I',rotation:1,x:4,y:H-4}:mimo?{type:'I',rotation:3,x:2,y:H-4}:{type:'I',rotation:0,x:3,y:H-2});}
   const contact=[];for(const dt of[1,10,100,1000/60,1000/144])contact.push(await page.evaluate(({dt,H})=>{__v.fresh('O',0,3,H-3);let elapsed=0,land;while(__v.a.count(__v.g)===0&&elapsed<1800){__v.frame(dt);elapsed+=dt;if(land===undefined&&__v.g.active?.y===H-2)land=elapsed;}return{dt,contact:land,lockAt:Math.round(elapsed*1e6)/1e6};},{dt,H}));
   await page.evaluate(H=>{__v.fresh('O',0,-1,H-8);__v.a.put(__v.g,0,H-6);__v.a.put(__v.g,1,H-6);},H);
   for(let i=0;i<15;i++)await page.keyboard.press(i%2?'ArrowLeft':'ArrowRight');await page.evaluate(()=>__v.advance(400));const sameHeight={before:await state()};await page.keyboard.press('ArrowRight');await page.evaluate(()=>__v.advance(50));sameHeight.airborne=await state();await page.keyboard.press('ArrowLeft');sameHeight.returned=await state();assert.equal(sameHeight.before.lockTimer,400);assert.equal(sameHeight.returned.lockTimer,mimo?0:400);
   await page.evaluate(H=>{__v.fresh('T',0,4,H-7);for(let y=H-5;y<H-2;y++)for(let x=0;x<10;x++)if(![[4,H-5],[4,H-4],[5,H-4],[4,H-3]].some(p=>p[0]===x&&p[1]===y))__v.a.put(__v.g,x,y);__v.a.put(__v.g,4,H-7);__v.a.put(__v.g,4,H-2);},H);
   for(let i=0;i<12;i++){await page.evaluate(()=>__v.advance(10));await page.keyboard.press(i%2?'ArrowLeft':'ArrowRight');}const lowerKick={before:await state()};await page.keyboard.press('ArrowUp');lowerKick.after=await state();assert.deepEqual(lowerKick.after.pose,{type:'T',rotation:1,x:3,y:H-5});assert.equal(lowerKick.after.lockResets,13);
   await page.evaluate(H=>{__v.fresh('L',1,2,H-7);for(const[x,y]of[[5,H-6],[6,H-5],[4,H-4]])__v.a.put(__v.g,x,y);__v.frame(1);},H);
   for(let i=0;i<15;i++)await page.keyboard.press(i%2?'ArrowLeft':'ArrowRight');await page.evaluate(()=>__v.advance(490));const upwardReturn={before:await state()};await page.keyboard.press('z');upwardReturn.kicked=await state();await page.evaluate(()=>__v.frame(1));upwardReturn.airborne=await state();await page.evaluate(()=>{let i=0;while(!__v.g.isGrounded()&&i++<2000)__v.frame(1);});upwardReturn.contact=await state();assert.equal(upwardReturn.kicked.pose.y,H-9);assert.equal(upwardReturn.contact.lockResets,mimo?15:0);
   await page.evaluate(V=>{__v.fresh('T',1,6,V-1);__v.a.put(__v.g,7,V+2);__v.a.put(__v.g,8,V+2);__v.a.nextI(__v.g);},V);const hiddenPartial={before:await state()};await page.keyboard.press('Space');hiddenPartial.after=await state();assert.equal(hiddenPartial.after.count,6);assert(!hiddenPartial.after.over);
   await page.evaluate(V=>{__v.fresh('T',0,0,V-2);for(const[x,y]of[[2,V],[3,V+1],[4,V+1]])__v.a.put(__v.g,x,y);__v.a.nextI(__v.g);},V);const hiddenWhole={before:await state()};await page.keyboard.press('Space');hiddenWhole.after=await state();assert(hiddenWhole.after.over);
   let hiddenAbove=null;if(mimo){await page.evaluate(()=>{__v.fresh('I',0,5,1);for(const[x,y]of[[5,3],[7,3],[8,3]])__v.a.put(__v.g,x,y);__v.g.queue[0]='O';});await page.keyboard.press('ArrowUp');hiddenAbove={before:await state()};await page.keyboard.press('Space');hiddenAbove.after=await state();assert.equal(hiddenAbove.before.pose.y,-1);assert.equal(hiddenAbove.after.count,6);assert(!hiddenAbove.after.over);}
   await page.evaluate(H=>{__v.fresh('I',0,3,H-2);for(let x=0;x<10;x++)if(x<3||x>6)__v.a.put(__v.g,x,H-1);},H);await page.keyboard.press('Space');const perfect=await state();assert.equal(perfect.score,100);
   await page.evaluate(()=>__v.fresh('T',0,3,6));await page.keyboard.down('ArrowLeft');await page.evaluate(()=>__v.advance(300));await page.keyboard.up('ArrowLeft');const das=await state();assert.equal(das.pose.x,0);
   await page.keyboard.down('ArrowDown');await page.evaluate(()=>dispatchEvent(new Event('blur')));await page.keyboard.up('ArrowDown');await page.evaluate(()=>__v.advance(100));const blur=await state();assert.equal(blur.pose.x,0);assert.equal(await page.evaluate(()=>__v.g.softDropping),false);
   await page.evaluate(({H,V})=>{__v.fresh('T',0,3,H-2);for(let y=V-2;y<=V+1;y++)for(let x=2;x<9;x++)__v.a.put(__v.g,x,y);},{H,V});await page.keyboard.press('Space');const over=await state();assert(over.over);await page.evaluate(()=>__auditDraw());await page.screenshot({path:resolve(artifacts,name+'-gameover.png')});
   for(const key of['ArrowLeft','ArrowUp','c','Space'])await page.keyboard.press(key);assert.deepEqual(await state(),over);await page.keyboard.press('r');const restart=await state();assert(!restart.over);assert.equal(restart.score,0);assert.equal(restart.count,0);
   if(!mimo){await page.evaluate(()=>{__v.g.score=99;});await page.locator('#restart').click();assert.equal((await state()).score,0);}
   await page.evaluate(()=>{__v.fresh('T',0,3,6);__v.g.queue.splice(0,5,'I','O','T','S','Z');});await page.keyboard.press('c');await page.evaluate(()=>{__v.advance(2100);__text=[];__v.g.score=12345;__v.g.lines=12;__v.g.level=2;__v.g.combo=2;__v.g.backToBack=true;__auditDraw();});
   const layout=await page.evaluate(mimo=>{const rect=s=>{const e=document.querySelector(s);return e?e.getBoundingClientRect().toJSON():null;},e=document.querySelector(mimo?'#game':'#board'),r=e.getBoundingClientRect();return{viewport:[innerWidth,innerHeight],document:[document.documentElement.scrollWidth,document.documentElement.scrollHeight],canvas:{...r.toJSON(),backing:[e.width,e.height]},board:mimo?{x:r.x+198*r.width/736,y:r.y+24*r.height/648,width:300*r.width/736,height:600*r.height/648}:r.toJSON(),hold:rect('#hold'),next:rect('#next'),controls:rect('.controls'),canvasLabel:e.getAttribute('aria-label'),touchButtons:document.querySelectorAll('button').length,text:__text};},mimo);
   assert(layout.board.x>=0);assert(layout.board.x+layout.board.width<=width+.01);
   if(mimo){assert.equal(layout.document[0],width);assert(layout.text.some(t=>t.text==='LINES'&&t.y>t.height));}
   else if(width===390){assert(layout.hold.x<0);assert(layout.next.x+layout.next.width>390);}
   await page.screenshot({path:resolve(artifacts,name+'-play.png')});assert.deepEqual(errors,[]);assert.deepEqual(failedAssets,[]);
   out.views[name]={engine,natural,keys,raf,softEntry,soft,held,spins,floorKicks,contact,sameHeight,lowerKick,upwardReturn,hiddenPartial,hiddenWhole,hiddenAbove,perfect,das,blur,over,restart,layout,errors,failedAssets};
  }finally{await context.close();}
 }}finally{await browser.close();}
 return out;
}
main(process.argv[2],process.argv[3],process.argv[4]).then(r=>console.log(JSON.stringify(r))).catch(e=>{console.error(e);process.exit(1);});
