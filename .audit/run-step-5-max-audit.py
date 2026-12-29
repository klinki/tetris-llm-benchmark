#!/usr/bin/env python3
"""Replay Step 5 max in a fresh copy; failed conformance checks are observations."""
import argparse,hashlib,json,os,random,shutil,signal,socket,subprocess,tempfile,time
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
EVIDENCE=ROOT/'.audit/step-5-max-evidence.json'
RUN_ID='step-5-max'
def hashes(folder):
 return {str(p.relative_to(folder)):hashlib.sha256(p.read_bytes()).hexdigest() for p in sorted(folder.rglob('*')) if p.is_file() and p.name!='STATISTICS.md' and not set(p.relative_to(folder).parts)&{'node_modules','dist','.git'}}
def stop(p):
 try:os.killpg(p.pid,signal.SIGTERM)
 except ProcessLookupError:pass
 try:p.wait(timeout=5)
 except subprocess.TimeoutExpired:os.killpg(p.pid,signal.SIGKILL);p.wait()
def run(cmd,cwd):
 print('$ '+' '.join(map(str,cmd)),flush=True)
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
 for name in ['record','offline','engine-only','review','shared-preview']:ap.add_argument('--'+name,action='store_true')
 args=ap.parse_args()
 def interrupt(s,_):raise SystemExit(128+s)
 signal.signal(signal.SIGTERM,interrupt);signal.signal(signal.SIGINT,interrupt)
 before=hashes(ROOT/RUN_ID);protected={n:hashlib.sha256((ROOT/n).read_bytes()).hexdigest() for n in ['benchmark-runs.json','pricing.json','STATISTICS.md'] if (ROOT/n).exists()}
 temp=Path(tempfile.mkdtemp(prefix='tetris-step-5-max-audit-'));copy=temp/RUN_ID
 result={'audited':'2026-12-30','reviewer':identity(),'run':{'run_id':RUN_ID,'hashes':before}}
 data=result['run'];print('STAGE '+str(temp),flush=True)
 try:
  shutil.copytree(ROOT/RUN_ID,copy,ignore=shutil.ignore_patterns('node_modules','dist','.git'))
  data['workflow']={}
  for name,cmd in [('install',['npm','ci','--ignore-scripts']+(['--offline'] if args.offline else [])),('build',['npm','run','build']),('unchanged_npm_test',['npm','test'])]:data['workflow'][name]=run(cmd,copy)
  data['engine']=json.loads(run(['node',str(ROOT/'.audit/step-5-max-audit.mjs'),str(copy)],ROOT))
  print('ENGINE '+json.dumps({'checks':len(data['engine']['checks']),'failures':data['engine']['failures']}),flush=True)
  if not args.engine_only:
   pn=port();data['port']=pn;log=(temp/'server.log').open('w');p=subprocess.Popen(['npm','start'],cwd=copy,env={**os.environ,'PORT':str(pn)},stdout=log,stderr=subprocess.STDOUT,start_new_session=True)
   try:
    for _ in range(250):
     if p.poll() is not None:raise RuntimeError((temp/'server.log').read_text())
     try:
      with socket.create_connection(('localhost',pn),timeout=.1):break
     except OSError:time.sleep(.05)
    else:raise RuntimeError('Server startup timeout')
    mainjs=copy/'dist/main.js';mainjs.write_text(mainjs.read_text()+'\n// Independent audit observation seam (copied dist only).\nglobalThis.__auditRaw={game,renderer,syncOverlay,resetInput:()=>{keyboardSoftDrop=false;pointerSoftDrop=false;clearTouchRepeat();}};\n')
    screenshots=temp/'screenshots';screenshots.mkdir()
    print('SERVER '+json.dumps({'port':pn,'copy':str(copy)}),flush=True)
    if args.shared_preview:
     (temp/'stage.json').write_text(json.dumps(result,indent=2)+'\n')
     input('Shared preview and browser probes can run now; Enter finishes collection: ')
     if (temp/'browser.json').exists():data['browser']=json.loads((temp/'browser.json').read_text())
     if (temp/'shared-preview.json').exists():data['shared_preview']=json.loads((temp/'shared-preview.json').read_text())
    else:data['browser']=json.loads(run(['node',str(ROOT/'.audit/step-5-max-browser.cjs'),f'http://localhost:{pn}/',str(screenshots)],ROOT))
    if 'browser' in data:
     for v in data['browser']['views'].values():assert v['engine']==data['engine'],'Node/served-Chromium divergence'
    data['screenshots']=hashes(screenshots)
    if args.review:
     input(f'Inspect PNGs in {screenshots}; Enter confirms inspection and cleanup: ')
     data['screenshots_inspected']=sorted(data['screenshots'])
   finally:stop(p);log.close()
  assert hashes(copy)==before,'Copied delivery changed'
  if args.record:
   result['environment']={k:subprocess.check_output(c,cwd=ROOT,text=True).strip() for k,c in {'node':['node','--version'],'npm':['npm','--version'],'python':['python3','--version'],'playwright':['node','-p',"require('./node_modules/playwright/package.json').version"]}.items()}
  else:
   old=json.loads(EVIDENCE.read_text());assert before==old['run']['hashes'];assert data['engine']==old['run']['engine']
   if 'browser' in data:assert data['browser']==old['run']['browser']
 finally:
  assert hashes(ROOT/RUN_ID)==before,'Delivered implementation changed'
  for n,h in protected.items():assert hashlib.sha256((ROOT/n).read_bytes()).hexdigest()==h,n
  shutil.rmtree(temp);print('Removed all owned copies, servers, logs and PNGs; hashes unchanged.',flush=True)
 result['preservation']={'delivery_hashes_unchanged':True,'copied_hashes_unchanged':True,'protected_hashes':protected,'excluded':['STATISTICS.md','node_modules/','dist/','.git/'],'cleanup':'All owned copies/server/browser processes/logs/PNGs removed; shared preview closure recorded separately'}
 if args.record:EVIDENCE.write_text(json.dumps(result,indent=2)+'\n')
if __name__=='__main__':main()
