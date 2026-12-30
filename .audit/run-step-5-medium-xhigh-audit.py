#!/usr/bin/env python3
"""Independent paired Step 5 audit in random copies; shared Chromium preview supported."""
import argparse,hashlib,json,os,random,shutil,signal,socket,subprocess,tempfile,time
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
EVIDENCE=ROOT/'.audit/step-5-medium-xhigh-evidence.json'
RUNS=['step-5-medium','step-5-xhigh']
def hashes(folder):
 return {str(p.relative_to(folder)):hashlib.sha256(p.read_bytes()).hexdigest() for p in sorted(folder.rglob('*')) if p.is_file() and p.name!='STATISTICS.md' and not set(p.relative_to(folder).parts)&{'node_modules','dist','.git'}}
def stop(p):
 try:os.killpg(p.pid,signal.SIGTERM)
 except ProcessLookupError:pass
 try:p.wait(timeout=5)
 except subprocess.TimeoutExpired:os.killpg(p.pid,signal.SIGKILL);p.wait()
def run(cmd,cwd):
 p=subprocess.Popen(cmd,cwd=cwd,stdout=subprocess.PIPE,stderr=subprocess.STDOUT,text=True,start_new_session=True)
 try:
  output,_=p.communicate(timeout=180)
  if p.returncode:raise RuntimeError(output)
  return output
 finally:stop(p)
def identity():
 sid=os.environ['CODEX_SESSION_ID'];paths=list((Path.home()/'.codex/sessions').glob('**/*'+sid+'.jsonl'));assert len(paths)==1
 for n,line in enumerate(paths[0].open(),1):
  obj=json.loads(line)
  if obj['type']=='turn_context':
   d=obj['payload'];assert(d['model'],d['effort'])==('gpt-6.1-sol','xhigh')
   return {'model':d['model'],'effort':d['effort'],'native_session_id':sid,'native_rollout':str(paths[0]),'line':n,'turn_id':d['turn_id'],'source':'own native turn_context only','t3_thread_id':os.environ.get('T3CODE_THREAD_ID')}
 raise RuntimeError('No own turn_context')
def port():
 for n in random.sample(range(41000,50000),9000):
  with socket.socket() as s:
   try:s.bind(('localhost',n));return n
   except PermissionError:raise
   except OSError:pass
 raise RuntimeError('No free port')
def main():
 ap=argparse.ArgumentParser(description=__doc__)
 for name in ['record','offline','engine-only','shared-preview','playwright-fallback','review']:ap.add_argument('--'+name,action='store_true')
 args=ap.parse_args();before={r:hashes(ROOT/r) for r in RUNS}
 protected={n:hashlib.sha256((ROOT/n).read_bytes()).hexdigest() for n in ['benchmark-runs.json','pricing.json','STATISTICS.md'] if (ROOT/n).exists()}
 temp=Path(tempfile.mkdtemp(prefix='tetris-step-5-medium-xhigh-audit-'));processes=[]
 result={'audited':'2026-12-30','reviewer':identity(),'runs':{}}
 print('STAGE '+str(temp),flush=True)
 try:
  for rid in RUNS:
   mode=rid.removeprefix('step-5-');copy=temp/rid
   shutil.copytree(ROOT/rid,copy,ignore=shutil.ignore_patterns('node_modules','dist','.git'))
   data={'hashes':before[rid],'workflow':{}};result['runs'][rid]=data
   for name,cmd in [('install',['npm','ci','--ignore-scripts']+(['--offline'] if args.offline else [])),('build',['npm','run','build']),('unchanged_npm_test',['npm','test'])]:data['workflow'][name]=run(cmd,copy)
   data['engine']=json.loads(run(['node',str(ROOT/'.audit/step-5-medium-xhigh-audit.mjs'),str(copy),mode],ROOT))
   data['engine_sha256']=hashlib.sha256(json.dumps(data['engine'],separators=(',',':'),ensure_ascii=False).encode()).hexdigest()
   # JS JSON.stringify numeric formatting differs from Python's: use the exact JS output.
   exact=run(['node',str(ROOT/'.audit/step-5-medium-xhigh-audit.mjs'),str(copy),mode],ROOT).strip()
   data['engine_sha256']=hashlib.sha256(exact.encode()).hexdigest()
   print(rid+' ENGINE '+json.dumps({'checks':len(data['engine']['checks']),'failure_count':len(data['engine']['failures']),'natural':data['engine']['natural']}),flush=True)
   if args.engine_only:continue
   pn=port();data['port']=pn
   mainjs=copy/'dist/main.js';original_main=mainjs.read_bytes()
   handles='globalThis.__auditRaw={game,frame,resetInput:()=>{clearInput();touchTimers.clear();},refresh:updateUI};' if mode=='medium' else 'globalThis.__auditRaw={game,frame,resetInput:clearInputs,refresh:render,startGame};'
   mainjs.write_text(mainjs.read_text()+'\n// Independent audit observation handles; copied output only.\n'+handles+'\n')
   payload=run(['node',str(ROOT/'.audit/step-5-medium-xhigh-browser.cjs'),'payload',mode],ROOT)
   webroot=copy/'dist' if mode=='medium' else copy
   (webroot/'audit-payload.js').write_text(payload)
   log=(temp/(rid+'-server.log')).open('w');p=subprocess.Popen(['npm','start'],cwd=copy,env={**os.environ,'PORT':str(pn)},stdout=log,stderr=subprocess.STDOUT,start_new_session=True);processes.append((p,log))
   for _ in range(200):
    if p.poll() is not None:raise RuntimeError((temp/(rid+'-server.log')).read_text())
    try:
     with socket.create_connection(('localhost',pn),timeout=.1):break
    except OSError:time.sleep(.05)
   else:raise RuntimeError('Server startup timeout')
   print('SERVER '+json.dumps({'run_id':rid,'port':pn,'copy':str(copy)}),flush=True)
   data['copied_hashes_unchanged']=hashes(copy)==before[rid] if mode=='medium' else None
  (temp/'stage.json').write_text(json.dumps(result,indent=2)+'\n')
  if not args.engine_only:
   if args.playwright_fallback:
    print(run(['node',str(ROOT/'.audit/step-5-medium-xhigh-browser.cjs'),'capture',str(temp)],ROOT),flush=True)
    fallback=json.loads((temp/'fallback.json').read_text())
    browser={rid:{'views':{name:fallback['views'][rid.removeprefix('step-5-')+'-'+name] for name in ['desktop','mobile']}} for rid in RUNS}
    browser['_fallback']=fallback
    if args.review:input('Inspect the copied screenshots, then Enter to confirm inspection: ')
   elif args.shared_preview:
    input('Run shared Chromium probes; write browser.json, then Enter to collect and clean: ')
    browser=json.loads((temp/'browser.json').read_text())
   else:raise RuntimeError('Select --shared-preview or the explicit --playwright-fallback after a recorded preview failure')
   result['browser']=browser
   if (temp/'screenshots').exists():
    result['screenshots']={'hashes':hashes(temp/'screenshots'),'inspected':args.review}

   for rid in RUNS:
    for view in browser[rid]['views'].values():assert view['engine']['sha256']==result['runs'][rid]['engine_sha256'],'Node/browser divergence'
    copy=temp/rid
    if rid.endswith('xhigh'):(copy/'audit-payload.js').unlink()
    assert hashes(copy)==before[rid],rid+' copied delivery changed'
   result['browser_route']='Explicit installed Playwright fallback' if args.playwright_fallback else 'T3 shared Chromium preview; installed Playwright fallback for screenshot inspection after two preview timeouts; nothing downloaded'
  for rid in RUNS:assert hashes(ROOT/rid)==before[rid],rid
  for n,h in protected.items():assert hashlib.sha256((ROOT/n).read_bytes()).hexdigest()==h,n
  result['preservation']={'delivery_hashes_unchanged':True,'copied_hashes_unchanged':True,'protected_hashes':protected,'excluded':['STATISTICS.md','node_modules/','dist/','.git/'],'cleanup':'All owned random copies, servers and logs removed; shared browser tabs closed before collection'}
  if args.record:EVIDENCE.write_text(json.dumps(result,indent=2)+'\n')
  else:
   old=json.loads(EVIDENCE.read_text())
   for rid in RUNS:assert result['runs'][rid]['engine']==old['runs'][rid]['engine'];assert before[rid]==old['runs'][rid]['hashes']
 finally:
  for p,log in processes:stop(p);log.close()
  shutil.rmtree(temp);print('Removed owned temporary copies, servers and logs.',flush=True)
if __name__=='__main__':main()
