#!/usr/bin/env python3
"""Fresh-copy engine and delivered-server audit. --shared-preview keeps copies for T3 checks."""
import argparse,hashlib,json,os,random,shutil,signal,socket,subprocess,tempfile,time,urllib.request,urllib.error
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
EVIDENCE=ROOT/'.audit/step-5-low-high-evidence.json'
def hashes(root):
 return {str(p.relative_to(root)):hashlib.sha256(p.read_bytes()).hexdigest() for p in sorted(root.rglob('*')) if p.is_file() and p.name!='STATISTICS.md' and not set(p.relative_to(root).parts)&{'node_modules','dist','build','.git'}}
def run(cmd,cwd):
 p=subprocess.run(cmd,cwd=cwd,stdout=subprocess.PIPE,stderr=subprocess.STDOUT,text=True,timeout=180,env={**os.environ,"NODE_NO_WARNINGS":"1"})
 return {'command':cmd,'exit_code':p.returncode,'output':p.stdout}
def identity():
 sid=os.environ['CODEX_SESSION_ID']; paths=list((Path.home()/'.codex/sessions').glob('**/*'+sid+'.jsonl'));assert len(paths)==1
 with paths[0].open() as f:
  for n,line in enumerate(f,1):
   obj=json.loads(line)
   if obj['type']=='turn_context':
    p=obj['payload'];assert(p['model'],p['effort'])==('gpt-6.1-sol','xhigh')
    return {'native_session_id':sid,'model':p['model'],'effort':p['effort'],'turn_id':p['turn_id'],'native_rollout':str(paths[0]),'line':n,'t3_thread_id':os.environ.get('T3CODE_THREAD_ID'),'source':'own native turn_context only'}
 raise RuntimeError('No own turn context')
def port():
 for n in random.sample(range(41000,50000),9000):
  with socket.socket() as s:
   try:s.bind(('localhost',n));return n
   except PermissionError:raise
   except OSError:pass
 raise RuntimeError('No port')
def stop(p):
 try:os.killpg(p.pid,signal.SIGTERM)
 except ProcessLookupError:pass
 try:p.wait(timeout=5)
 except subprocess.TimeoutExpired:os.killpg(p.pid,signal.SIGKILL);p.wait()
def main():
 ap=argparse.ArgumentParser(description=__doc__);ap.add_argument('--shared-preview',action='store_true');ap.add_argument('--offline',action='store_true');ap.add_argument('--record',action='store_true');args=ap.parse_args()
 def interrupt(signum,_):raise SystemExit(128+signum)
 signal.signal(signal.SIGTERM,interrupt);signal.signal(signal.SIGINT,interrupt)
 temp=Path(tempfile.mkdtemp(prefix='tetris-step-5-review-'));result={'audited':'2026-12-29','reviewer':identity(),'runs':{}};owned=[];originals={}
 protected={name:hashlib.sha256((ROOT/name).read_bytes()).hexdigest() for name in ['benchmark-runs.json','pricing.json','STATISTICS.md'] if (ROOT/name).exists()}
 try:
  for mode in ['low','high']:
   rid='step-5-'+mode;source=ROOT/rid;before=hashes(source);originals[rid]=before;copy=temp/rid
   shutil.copytree(source,copy,ignore=shutil.ignore_patterns('node_modules','dist','build','.git'))
   workflow=[]
   for cmd in [['npm','ci','--ignore-scripts']+(['--offline'] if args.offline else []),['npm','install','--offline','--ignore-scripts'],['npm','run','build'],['npm','test']]:
    outcome=run(cmd,copy);workflow.append(outcome);assert outcome['exit_code']==0,outcome
   engine=run(['node',str(ROOT/'.audit/step-5-low-high-audit.mjs'),str(copy),mode],ROOT);assert engine['exit_code']==0,engine
   # npm install can rewrite metadata; report it, then restore exact delivered lock before preservation check.
   changed=hashes(copy)!=before
   if changed:
    for name in before:
     p=copy/name
     if p.is_file() and hashlib.sha256(p.read_bytes()).hexdigest()!=before[name]:p.write_bytes((source/name).read_bytes())
   pn=port();log=(temp/(mode+'-server.log')).open('w');p=subprocess.Popen(['npm','start'],cwd=copy,env={**os.environ,'PORT':str(pn)},stdout=log,stderr=subprocess.STDOUT,start_new_session=True);owned.append((p,log))
   for i in range(150):
    if p.poll() is not None:raise RuntimeError('Server exited')
    try:
     with socket.create_connection(('localhost',pn),timeout=.1):break
    except OSError:time.sleep(.05)
   responses={}
   for url in ['/','/index.html','/style.css','/main.js','/engine.js']:
    try:
     with urllib.request.urlopen(f'http://localhost:{pn}'+url) as r:responses[url]={'status':r.status,'mime':r.headers.get('content-type'),'body_prefix':r.read(160).decode()}
    except urllib.error.HTTPError as e:responses[url]={'status':e.code,'body_prefix':e.read(160).decode()}
   result['runs'][rid]={'hashes':before,'workflow':workflow,'install_metadata_changed':changed,'engine':json.loads(engine['output'][engine['output'].index('{'):]),'http':responses,'port':pn}
   print(json.dumps({'run':rid,'copy':str(copy),'port':pn,'http':{k:v['status'] for k,v in responses.items()},'failed_check_count':len(result['runs'][rid]['engine']['failures'])}),flush=True)
  (temp/'stage.json').write_text(json.dumps(result,indent=2)+'\n')
  print('STAGE '+str(temp),flush=True)
  if args.shared_preview:input('Complete shared browser checks, save browser.json here, then Enter: ')
  for rid in originals:
   engine=run(['node',str(ROOT/'.audit/step-5-low-high-audit.mjs'),str(temp/rid),rid.rsplit('-',1)[1]],ROOT);assert engine['exit_code']==0,engine
   result['runs'][rid]['engine']=json.loads(engine['output'][engine['output'].index('{'):])
  if (temp/'browser.json').exists():result['browser']=json.loads((temp/'browser.json').read_text())
  for rid,before in originals.items():assert hashes(ROOT/rid)==before;assert hashes(temp/rid)==before
  for name,h in protected.items():assert hashlib.sha256((ROOT/name).read_bytes()).hexdigest()==h
  result['preservation']={'delivery_hashes_unchanged':True,'copied_hashes_unchanged':True,'protected_hashes':protected,'excluded':['STATISTICS.md','node_modules/','dist/','build/','.git/'],'cleanup':'All owned servers, temporary copies and logs removed; shared browser closure recorded separately'}
  if args.record:EVIDENCE.write_text(json.dumps(result,indent=2)+'\n')
  else:
   old=json.loads(EVIDENCE.read_text())
   for rid in originals:assert old['runs'][rid]['hashes']==result['runs'][rid]['hashes'];assert old['runs'][rid]['engine']==result['runs'][rid]['engine']
 finally:
  for p,log in owned:stop(p);log.close()
  shutil.rmtree(temp);print('Removed all audit copies and servers.',flush=True)
if __name__=='__main__':main()
