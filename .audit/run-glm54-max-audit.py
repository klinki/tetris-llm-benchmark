#!/usr/bin/env python3
"""Fresh-copy replay; known-defect expectations are distinct from conformance."""
import argparse, hashlib, json, os, random, shutil, signal, socket, subprocess, tempfile, time
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
ROOT=Path(__file__).resolve().parents[1]
SLUG='glm54-max'
EVIDENCE=ROOT/('.audit/'+SLUG+'-evidence.json')
RUN_ID='glm-5.4-max'
def hashes(folder):
 return {str(p.relative_to(folder)):hashlib.sha256(p.read_bytes()).hexdigest() for p in sorted(folder.rglob('*')) if p.is_file() and p.name!='STATISTICS.md' and not set(p.relative_to(folder).parts)&{'node_modules','dist','.git'}}
def stop(p):
 try: os.killpg(p.pid,signal.SIGTERM)
 except ProcessLookupError: pass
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
def free_port():
 for port in random.sample(range(41000,50000),9000):
  with socket.socket() as sock:
   try:sock.bind(('localhost',port));return port
   except PermissionError as e:raise RuntimeError('Local audit port binding is denied by the execution sandbox') from e
   except OSError:pass
 raise RuntimeError('No free audit port')
def reviewer():
 sid=os.environ.get('CODEX_THREAD_ID') or os.environ['CODEX_SESSION_ID']
 paths=list((Path.home()/'.codex/sessions').glob('**/*'+sid+'.jsonl'));assert len(paths)==1
 for line in paths[0].open():
  obj=json.loads(line)
  if obj['type']=='turn_context':
   d=obj['payload'];assert(d['model'],d['effort'])==('gpt-6.1-sol','xhigh')
   return {'model':d['model'],'effort':d['effort'],'native_session_id':sid,'native_rollout':str(paths[0]),'turn_id':d['turn_id'],'source':'own native Codex turn_context','t3_thread_id':os.environ.get('T3CODE_THREAD_ID')}
 raise RuntimeError('Own turn_context absent')
def main():
 ap=argparse.ArgumentParser(description=__doc__)
 for flag in ['offline','record','engine-only','review']:ap.add_argument('--'+flag,action='store_true')
 args=ap.parse_args()
 def interrupt(s,_):raise SystemExit(128+s)
 signal.signal(signal.SIGTERM,interrupt);signal.signal(signal.SIGINT,interrupt)
 old=json.loads(EVIDENCE.read_text()) if EVIDENCE.exists() else {}
 result={**old,'audited':'2026-12-27','reviewer':old.get('reviewer') or reviewer()}
 source=ROOT/RUN_ID;before=hashes(source);temp=Path(tempfile.mkdtemp(prefix='tetris-'+SLUG+'-'));copy=temp/RUN_ID
 print('Disposable root: '+str(temp),flush=True)
 try:
  shutil.copytree(source,copy,ignore=shutil.ignore_patterns('node_modules','dist','.git'))
  ci=run(['npm','ci','--ignore-scripts']+(['--offline'] if args.offline else []),copy)
  build=run(['npm','run','build'],copy)
  with ThreadPoolExecutor(2) as pool:
   own_future=pool.submit(run,['npm','test'],copy)
   engine_future=pool.submit(run,['node',str(ROOT/('.audit/'+SLUG+'-audit.mjs')),str(copy),'high'],ROOT)
   own=own_future.result();engine=json.loads(engine_future.result())
  assert 'checks passed' in own and 'FAIL' not in own
  data={'run_id':RUN_ID,'hashes':before,'workflow':{'install':ci,'build':build,'unchanged_npm_test':own},'engine':engine}
  if not args.engine_only:
   port=free_port();data['port']=port;server=copy/'scripts/serve.mjs';original=server.read_bytes();server.write_text(original.decode().replace('const PORT = 8321;',f'const PORT = {port};'));log=(temp/'server.log').open('w')
   p=subprocess.Popen(['npm','start'],cwd=copy,env={**os.environ,'PORT':str(port)},stdout=log,stderr=subprocess.STDOUT,start_new_session=True)
   try:
    deadline=time.monotonic()+15
    while True:
     if p.poll() is not None:raise RuntimeError((temp/'server.log').read_text())
     try:
      with socket.create_connection(('localhost',port),timeout=.1):break
     except OSError:
      if time.monotonic()>deadline:raise RuntimeError('Server startup timeout')
      time.sleep(.05)
    screenshots=temp/'screenshots';screenshots.mkdir()
    data['browser']=json.loads(run(['node',str(ROOT/('.audit/'+SLUG+'-browser.cjs')),f'http://localhost:{port}/',str(screenshots),'high'],ROOT))
    for view in data['browser']['views'].values():assert view['engine']==engine,'Node/served-Chromium engine divergence'
    data['screenshots']=hashes(screenshots)
    if data['screenshots']==old.get('run',{}).get('screenshots') and old['run'].get('screenshots_inspected'):data['screenshots_inspected']=old['run']['screenshots_inspected']
    if args.review:
     input(f'Inspect PNGs in {screenshots}; Enter confirms inspection and cleanup: ')
     data['screenshots_inspected']=sorted(hashes(screenshots))
   finally:stop(p);log.close();server.write_bytes(original)
  assert hashes(copy)==before,'Copied delivery changed'
  if not args.record:
   assert before==old['run']['hashes'],'Delivery differs from pinned audit'
   assert engine==old['run']['engine'],'Engine outcome changed'
   if not args.engine_only:assert data['browser']==old['run']['browser'],'Browser outcome changed'
  else:
   if args.engine_only and before==old.get('run',{}).get('hashes') and engine==old.get('run',{}).get('engine'):
    for k in ['browser','screenshots','screenshots_inspected']:
     if k in old['run']:data[k]=old['run'][k]
   result['run']=data
  print('Fresh install/build and unchanged own suite passed; audit outcomes recorded or matched (including known defects).',flush=True)
 finally:
  assert hashes(source)==before,'Delivered files changed'
  shutil.rmtree(temp)
  print('Temporary copy, server, browser, logs and PNGs removed; hashes unchanged.',flush=True)
 if args.record:
  result['environment']={k:subprocess.check_output(c,cwd=ROOT,text=True).strip() for k,c in {'node':['node','--version'],'npm':['npm','--version'],'python':['python3','--version'],'playwright':['node','-p',"require('./node_modules/playwright/package.json').version"]}.items()}
  result['preservation']={'delivered_hashes_unchanged':True,'copied_hashes_unchanged':True,'excluded':['STATISTICS.md','node_modules/','dist/','.git/'],'temporary_binding':'Only disposable server port literal changes; restored before copy hashing; repository server unchanged','cleanup':'All owned browser/server processes closed and temp copies/logs/PNGs removed'}
  EVIDENCE.write_text(json.dumps(result,indent=2)+'\n')
if __name__=='__main__':main()
