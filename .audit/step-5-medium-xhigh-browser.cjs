// Build a self-contained shared Chromium payload from the independent probes.
const {resolve}=require('node:path');const {pathToFileURL}=require('node:url');
async function browserRun(mode){
 const m={};for(const f of ['game','pieces'])Object.assign(m,await import((mode==='medium'?'/':'/dist/')+f+'.js'));
 const result=__audit.runAudit(m,mode),serialized=JSON.stringify(result);
 const digest=async s=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s)))).map(n=>n.toString(16).padStart(2,'0')).join('');
 const a=__audit.adapter(m,mode,__audit.reference),g=a.wrap(__auditRaw.game);
 __auditRaw.resetInput();if(mode==='medium')g.raw.restart();else __auditRaw.startGame();
 const frame=dt=>{__now+=dt;__auditRaw.frame(__now);},advance=(ms,step=10)=>{while(ms>1e-8){const d=Math.min(ms,step);frame(d);ms-=d;}};
 const fresh=(...args)=>{__auditRaw.resetInput();if(mode==='medium')g.raw.restart();else g.raw.start();g.level=1;a.clear(g);a.place(g,...args);frame(0);};
 const key=(code,key,type='keydown',repeat=false)=>document.dispatchEvent(new KeyboardEvent(type,{code,key,bubbles:true,cancelable:true,repeat}));
 const press=(code,k)=>{key(code,k);key(code,k,'keyup');};
 const keys=[];for(const[code,k]of[['ArrowLeft','ArrowLeft'],['ArrowRight','ArrowRight'],['ArrowUp','ArrowUp'],['KeyX','x'],['KeyZ','z'],['ControlLeft','Control']]){fresh('T',0,3,4);const before=a.snap(g);press(code,k);keys.push({code,before,after:a.snap(g)});}
 const repeat=[];for(const[code,k]of[['ArrowLeft','ArrowLeft'],['ArrowDown','ArrowDown']]){fresh('O',0,3,0);key(code,k);advance(300);key(code,k,'keyup');repeat.push({code,after:a.snap(g)});}
 const softEntry=[];for(const prior of[0,800]){fresh('O',0,3,0);advance(prior);const before=a.snap(g);key('ArrowDown','ArrowDown');frame(1);key('ArrowDown','ArrowDown','keyup');softEntry.push({prior,before,after:a.snap(g)});}
 fresh('O',0,3,0);key('ArrowDown','ArrowDown');advance(200);key('ArrowDown','ArrowDown','keyup');const soft=a.snap(g);advance(800);const released=a.snap(g);
 fresh('O',0,3,0);key('ArrowDown','ArrowDown');window.dispatchEvent(new Event('blur'));advance(200);key('ArrowDown','ArrowDown','keyup');const blur=a.snap(g);
 fresh('T',0,3,4);press('KeyC','c');const held=a.snap(g);press('KeyC','c');const heldTwice=a.snap(g);press('Space',' ');const drop=a.snap(g);press('KeyC','c');const retrieved=a.snap(g);
 const gravity=[];for(let level=1;level<=20;level++){fresh('O',0,3,0);g.level=level;g.lines=(level-1)*10;const formula=1000*(.8-(level-1)*.007)**(level-1),trace=[];for(let n=1;n<=66;n++){frame(1000/60);trace.push({frame:n,rows:g.active.y,expected:Math.min(18,Math.floor((n*1000/60+1e-8)/formula))});if(g.active.y>0&&n>=6)break;}gravity.push({level,formula,trace});}
 const spins=[];for(const full of[false,true])for(const line of[false,true])for(const timed of[false,true]){fresh('T',3,3,17);a.put(g,5,17);a.put(g,3,19);a.put(g,full?3:5,full?17:19);if(line)for(const x of[0,1,2,6,7,8,9])a.put(g,x,18);press('ArrowUp','ArrowUp');const rotated=a.snap(g);if(timed)advance(500,1);else press('Space',' ');frame(0);spins.push({full,line,timed,rotated,after:a.snap(g),expected:full?(line?800:400):(line?200:100)});}
 fresh('T',1,6,-1);a.put(g,7,2);a.put(g,8,2);a.queue(g)[0]='I';press('Space',' ');frame(0);const partial=a.snap(g);
 fresh('O',0,3,18);for(let y=0;y<2;y++)for(let x=2;x<9;x++)a.put(g,x,y);press('Space',' ');frame(0);const over=a.snap(g);press('ArrowLeft','ArrowLeft');press('KeyC','c');const terminal=a.snap(g);press('KeyR','r');frame(0);const restart=a.snap(g);
 fresh('T',0,3,4);press('Escape','Escape');const paused=a.snap(g);advance(2000);const afterPause=a.snap(g);press('Escape','Escape');
 const rect=e=>{if(!e)return null;const r=e.getBoundingClientRect();return {x:r.x,y:r.y,width:r.width,height:r.height,display:getComputedStyle(e).display,backing:e instanceof HTMLCanvasElement?[e.width,e.height]:null};};
 const layout={viewport:[innerWidth,innerHeight],document:[document.documentElement.scrollWidth,document.documentElement.scrollHeight],canvases:[...document.querySelectorAll('canvas')].map(e=>({label:e.getAttribute('aria-label'),...rect(e)})),touch:rect(document.querySelector('.touch-controls')),stats:rect(document.querySelector('.stats-panel')),text:document.body.innerText};
 window.__v={a,g,fresh,frame,advance,press,state:()=>a.snap(g)};
 return {engine:{sha256:await digest(serialized),checks:result.checks.length,failed:result.failures},keys,repeat,softEntry,soft,released,blur,held,heldTwice,drop,retrieved,gravity,spins,partial,over,terminal,restart,paused,afterPause,layout};
}
async function main(){const a=await import(pathToFileURL(resolve(__dirname,'step-5-medium-xhigh-audit.mjs')));const keys=['adapter','normalize','probes','runAudit'];let s='globalThis.__audit='+JSON.stringify({reference:a.reference,normalKicks:a.normalKicks,iKicks:a.iKicks})+';\n';for(const k of keys)s+=`__audit.${k}=${a[k].toString()};\n`;s+='const {adapter,normalize,probes,reference,normalKicks,iKicks}=__audit;\n';s+=`globalThis.__browserRun=${browserRun.toString()};\n`;process.stdout.write(s);}
if(require.main===module&&process.argv[2]!=='capture')main().catch(e=>{console.error(e);process.exit(1);});
async function capture(stage){
 const {chromium}=require('../node_modules/playwright');const {mkdirSync,writeFileSync}=require('node:fs');
 const browser=await chromium.launch({headless:true}),out={version:browser.version(),route:'Installed Playwright after two T3 screenshot timeouts',views:{}};
 const pngdir=resolve(stage,'screenshots');mkdirSync(pngdir,{recursive:true});
 try{for(const[mode,port]of Object.entries(JSON.parse(require('node:fs').readFileSync(resolve(stage,'stage.json'),'utf8')).runs).map(([rid,d])=>[rid.replace('step-5-',''),d.port]))for(const[name,width,height]of[['desktop',1280,800],['mobile',390,844]]){
  const context=await browser.newContext({viewport:{width,height},deviceScaleFactor:2,hasTouch:name==='mobile'});
  try{const page=await context.newPage(),errors=[],failedAssets=[];page.on('pageerror',e=>errors.push(e.message));page.on('response',r=>{if(r.status()>=400&&!r.url().endsWith('favicon.ico'))failedAssets.push({path:new URL(r.url()).pathname,status:r.status()});});
   await page.goto(`http://localhost:${port}/`,{waitUntil:'networkidle'});if(!require('node:fs').existsSync(resolve(pngdir,mode+'-'+name+'-ready.png')))await page.screenshot({path:resolve(pngdir,mode+'-'+name+'-ready.png'),fullPage:true});
   await page.evaluate(mode=>{if(mode==='xhigh')__auditRaw.startGame();else __auditRaw.game.restart();},mode);
   const before=await page.evaluate(()=>({...__auditRaw.game.active}));await page.waitForTimeout(2200);const after=await page.evaluate(()=>({...__auditRaw.game.active}));
   await page.evaluate(()=>{window.__now=performance.now();window.requestAnimationFrame=()=>1;Object.defineProperty(performance,'now',{value:()=>__now});});await page.waitForTimeout(60);
   const observed=await page.evaluate(async mode=>{(0,eval)(await(await fetch('/audit-payload.js')).text());return await __browserRun(mode);},mode);
   const trusted=[];for(const key of['ArrowLeft','ArrowRight','ArrowUp','x','z','ControlLeft']){await page.evaluate(()=>{__v.fresh('T',0,3,4);document.activeElement?.blur();});const before=await page.evaluate(()=>__v.state());await page.keyboard.press(key);trusted.push({key,before,after:await page.evaluate(()=>__v.state())});}
   await page.evaluate(()=>{__v.fresh('T',0,3,4);__v.press('KeyC','c');__v.press('Space',' ');__v.frame(0);});if(!require('node:fs').existsSync(resolve(pngdir,mode+'-'+name+'-play.png')))await page.screenshot({path:resolve(pngdir,mode+'-'+name+'-play.png'),fullPage:true});
   let touch=null;if(name==='mobile'){
    const selector='[data-action="left"]';await page.locator(selector).scrollIntoViewIfNeeded();const before=await page.evaluate(()=>__v.state());await page.locator(selector).click();await page.evaluate(()=>__v.frame(0));touch={before,after:await page.evaluate(()=>__v.state())};if(!require('node:fs').existsSync(resolve(pngdir,mode+'-'+name+'-scrolled.png')))await page.screenshot({path:resolve(pngdir,mode+'-'+name+'-scrolled.png')});
   }
   await page.evaluate(()=>{__v.fresh('O',0,3,18);for(let y=0;y<2;y++)for(let x=2;x<9;x++)__v.a.put(__v.g,x,y);__v.press('Space',' ');__v.frame(0);scrollTo(0,0);});await page.screenshot({path:resolve(pngdir,mode+'-'+name+'-over.png'),fullPage:true});
   const over=await page.evaluate(()=>__v.state());require('node:assert/strict').equal(over.over,true);await page.keyboard.press('r');const restart=await page.evaluate(()=>__v.state());require('node:assert/strict').equal(restart.score,0);require('node:assert/strict').equal(restart.over,false);out.views[mode+'-'+name]={natural:{before,after,rows:after.y-before.y},engine:observed.engine,keys:trusted,touch,over,restart,errors,failedAssets,layout:observed.layout};
  }finally{await context.close();}
 }}finally{await browser.close();}writeFileSync(resolve(stage,'fallback.json'),JSON.stringify(out,null,2)+'\n');console.log(JSON.stringify({version:out.version,views:Object.fromEntries(Object.entries(out.views).map(([k,v])=>[k,{rows:v.natural.rows,engine:v.engine.sha256,errors:v.errors,failedAssets:v.failedAssets}]))}));
}
if(process.argv[2]==='capture')capture(process.argv[3]).catch(e=>{console.error(e);process.exit(1);});
