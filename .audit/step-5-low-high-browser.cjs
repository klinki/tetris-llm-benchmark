/* Installed Playwright fallback and shared-preview support writer.
   Delivery navigation precedes explicitly repaired diagnostic paths. */
const fs=require('node:fs');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
async function prepare(root){
 const audit=await import(pathToFileURL(path.resolve(__dirname,'step-5-low-high-audit.mjs')));
 for(const mode of ['low','high']){
  const dir=path.join(root,'step-5-'+mode),dist=path.join(dir,'dist');
  const source=fs.readFileSync(path.join(dist,'engine.js'),'utf8');
  const actualTables={};
  if(mode==='high')for(const [local,name]of[['KICKS_I','I_KICKS'],['KICKS_JLSTZ','JLSTZ_KICKS']])actualTables[local]=(0,eval)('('+source.match(new RegExp('const '+name+' = (\\{[\\s\\S]*?\\n\\});'))[1]+')');
  const support=['export const reference='+JSON.stringify(audit.reference)+';', 'export const normalKicks='+JSON.stringify(audit.normalKicks)+';','export const iKicks='+JSON.stringify(audit.iKicks)+';',audit.adapter.toString(),audit.normalize.toString(),audit.probes.toString()].join('\n').replaceAll(/^function (adapter|normalize|probes)/gm,'export function $1');
  fs.writeFileSync(path.join(dist,'audit-support.js'),support+'\nexport '+engineInPage.toString()+'\nexport '+setupPage.toString()+'\nexport '+observePage.toString()+'\nexport const actualTables='+JSON.stringify(actualTables)+';');
  let html=fs.readFileSync(path.join(dir,'index.html'),'utf8');
  html=html.replace('src="./main.js"','src="./diagnostic-main.js"').replace('src="main.js"','src="diagnostic-main.js"');
  if(mode==='low'){html=html.replace('href="style.css"','href="diagnostic-style.css"').replace('href="./style.css"','href="./diagnostic-style.css"');fs.copyFileSync(path.join(dir,'style.css'),path.join(dist,'diagnostic-style.css'));}
  fs.writeFileSync(path.join(dist,'diagnostic.html'),html);
  fs.writeFileSync(path.join(dist,'diagnostic-controlled.html'),html.replace('<script type="module"', '<script>('+clockInit.toString()+')()</script><script type="module"'));
  let main=fs.readFileSync(path.join(dist,'main.js'),'utf8');
  if(mode==='high')main=main.replace('    updateOverlay();\n}', '    if (game) updateOverlay();\n}');
  fs.writeFileSync(path.join(dist,'diagnostic-main.js'),main+'\nwindow.__auditRaw=game;window.__auditRenderer=renderer;window.__auditFrame=frame;');
 }
}
async function engineInPage(mode){
 const support=await import('/audit-support.js'),m={};for(const f of mode==='high'?['engine']:['engine','pieces'])Object.assign(m,await import('/'+f+'.js'));
 Object.assign(m,support.actualTables);return support.probes(support.normalize(m,mode),mode,support);
}
async function setupPage(mode){
 const support=await import('/audit-support.js'),m={};for(const f of mode==='high'?['engine']:['engine','pieces'])Object.assign(m,await import('/'+f+'.js'));
 Object.assign(m,support.actualTables);const a=support.adapter(m,mode,support.reference),g=a.wrap(window.__auditRaw);
 const frame=dt=>{window.__auditNow+=dt;window.__auditRaf(window.__auditNow);};
 const advance=(ms,step=10)=>{while(ms>1e-8){const dt=Math.min(ms,step);frame(dt);ms-=dt;}};
 const fresh=(...args)=>{for(const code of ['ArrowLeft','ArrowRight','ArrowDown'])window.dispatchEvent(new KeyboardEvent('keyup',{key:code,code,bubbles:true}));g.reset();a.clear(g);a.place(g,...args);frame(0);};
 window.__v={a,g,m,mode,frame,advance,fresh,state:()=>a.snap(g)};fresh();return __v.state();
}
async function observePage(){
 const out={diagnosticOnly:true,viewport:[innerWidth,innerHeight],ua:navigator.userAgent,dpr:devicePixelRatio};
 const stable=JSON.stringify(window.__engine,(_,v)=>typeof v==='number'?Math.round(v*1e8)/1e8:v);
 out.engineSha256=[...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(stable)))].map(x=>x.toString(16).padStart(2,'0')).join('');
 out.engineCheckCount=__engine.checks.length;out.failedCheckCount=__engine.failures.length;
 const key=(code,k,repeat=false,type='keydown')=>dispatchEvent(new KeyboardEvent(type,{code,key:k??code,repeat,bubbles:true,cancelable:true}));
 out.keys=[];
 for(const[code,k]of[['ArrowLeft'],['ArrowRight'],['ArrowUp'],['KeyX','x'],['KeyZ','z'],['ControlLeft','Control']]){__v.fresh();key(code,k);out.keys.push({code,state:__v.state()});key(code,k,false,'keyup');}
 __v.fresh('O',0,3,0);__v.advance(800);key('ArrowDown');__v.frame(1);out.softEntry=__v.state();key('ArrowDown',undefined,false,'keyup');
 __v.fresh('O',0,3,4);key('ArrowLeft');key('ArrowLeft',undefined,true);key('ArrowLeft',undefined,true);out.osRepeat=__v.state();key('ArrowLeft',undefined,false,'keyup');
 out.gravityRaf=[];for(let level=1;level<=20;level++){__v.fresh('O',0,3,0);__v.g.level=level;__v.g.lines=(level-1)*10;const trace=[];for(let frame=1;frame<=60;frame++){__v.frame(1000/60);trace.push({frame,rows:__v.g.active.y,expectedRows:Math.min(18,Math.floor((frame*1000/60+1e-8)/(1000*(.8-(level-1)*.007)**(level-1))))});if(__v.g.active.y>0&&frame>=6)break;}out.gravityRaf.push({level,trace});}
 __v.fresh('T',0,3,4);key('KeyC','c');out.hold=__v.state();key('KeyC','c');out.restricted=__v.state();key('Space',' ');out.drop=__v.state();__v.frame(0);
 const rect=e=>{const r=e.getBoundingClientRect();return{x:r.x,y:r.y,width:r.width,height:r.height,display:getComputedStyle(e).display};};
 out.layout={document:[document.documentElement.scrollWidth,document.documentElement.scrollHeight],board:rect(document.querySelector('#board')),panels:[...document.querySelectorAll('.panel')].map(rect),previews:[...document.querySelectorAll('.next-preview')].map(rect),buttons:[...document.querySelectorAll('[data-action]')].map(rect)};
 window.__browserOut=out;return out;
}
function clockInit(){window.__auditNow=0;Object.defineProperty(performance,'now',{value:()=>window.__auditNow});window.requestAnimationFrame=cb=>{window.__auditRaf=cb;return 1;};let seed=31415;Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32);}
// Usage --prepare TEMP or --browser TEMP (default paired browser replay).
async function main(){
 const root=process.argv[3];await prepare(root);if(process.argv[2]==='--prepare')return;
 const {chromium}=require('../node_modules/playwright'),stage=JSON.parse(fs.readFileSync(path.join(root,'stage.json'))),browser=await chromium.launch({headless:true}),out={route:'installed Playwright',version:browser.version(),runs:{}};
 try{for(const mode of ['low','high']){
  const run=out.runs['step-5-'+mode]={views:{}},port=stage.runs['step-5-'+mode].port;
  for(const[name,width,height]of[['desktop',1280,800],['mobile',390,844]]){
   const context=await browser.newContext({viewport:{width,height}}),page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
   const response=await page.goto('http://localhost:'+port+'/');await page.waitForTimeout(100);
   const delivered={status:response.status(),errors:[...errors],canvases:await page.locator('canvas').count(),text:await page.locator('body').innerText()};
   await context.addInitScript(clockInit);await page.goto('http://localhost:'+port+'/diagnostic.html');await page.evaluate(setupPage,mode);
   const engine=await page.evaluate(engineInPage,mode);await page.evaluate(e=>{window.__engine=e;},engine);const observation=await page.evaluate(observePage);run.views[name]={delivered,...observation};await page.screenshot({path:path.join(root,mode+'-'+name+'-diagnostic.png'),fullPage:true});await context.close();
  }
 }}finally{await browser.close();}
 fs.writeFileSync(path.join(root,'browser.json'),JSON.stringify(out,null,2)+'\n');
}
module.exports={prepare,engineInPage,setupPage,clockInit,observePage};
if(require.main===module)main().catch(e=>{console.error(e);process.exit(1);});
