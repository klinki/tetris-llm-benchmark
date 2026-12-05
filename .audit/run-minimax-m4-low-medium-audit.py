#!/usr/bin/env python3
"""Audit preserved MiniMax M4 low/medium in disposable copies, low first."""
import argparse
import hashlib
import json
import os
from pathlib import Path
import shutil
import signal
import socket
import subprocess
import tempfile
import time
ROOT = Path(__file__).resolve().parents[1]
SLUG = 'minimax-m4-low-medium'

def hashes(directory, generated=False):
    return {str(p.relative_to(directory)): hashlib.sha256(p.read_bytes()).hexdigest()
            for p in sorted(directory.rglob('*')) if p.is_file()
            and p.name != 'STATISTICS.md'
            and not set(p.relative_to(directory).parts) & ({'node_modules', '.git'} if generated else {'node_modules', 'dist', 'dist-test', '.git'})}

def stop(p):
    try: os.killpg(p.pid, signal.SIGTERM)
    except ProcessLookupError: pass
    try: p.wait(timeout=5)
    except subprocess.TimeoutExpired:
        os.killpg(p.pid, signal.SIGKILL)
        p.wait()

def run(cmd, cwd, destination):
    print('$ ' + ' '.join(map(str, cmd)), flush=True)
    p = subprocess.Popen(cmd, cwd=cwd, text=True, stdout=subprocess.PIPE,
                         stderr=subprocess.STDOUT, start_new_session=True)
    try: output, _ = p.communicate(timeout=180)
    finally: stop(p)
    destination.write_text(output)
    if p.returncode:
        print(output, flush=True)
        raise RuntimeError(f'Command failed: {p.returncode}')
    return output

def free_port():
    for port in range(41000, 50000):
        try:
            with socket.socket() as sock: sock.bind(('127.0.0.1', port))
            return port
        except PermissionError: raise
        except OSError: pass
    raise RuntimeError('No free audit port')

def identity():
    sid=os.environ['CODEX_SESSION_ID']
    paths=list((Path.home()/'.codex/sessions').glob('*/*/*/*'+sid+'.jsonl'))
    assert len(paths)==1
    contexts=[]
    for line in paths[0].open():
        record=json.loads(line)
        if record['type']=='turn_context':
            p=record['payload'];contexts.append({k:p.get(k) for k in ('turn_id','model','effort')})
    assert contexts[-1]['model']=='gpt-6.1-sol' and contexts[-1]['effort']=='xhigh'
    return {'native_session_id':sid,'rollout':str(paths[0]),'turn_context':contexts[-1],
            't3_thread_id':os.environ.get('T3CODE_THREAD_ID')}

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--offline',action='store_true')
    parser.add_argument('--engine-only',action='store_true')
    parser.add_argument('--review',action='store_true')
    parser.add_argument('--effort',choices=['low','medium'])
    args=parser.parse_args()
    for sig in (signal.SIGTERM,signal.SIGINT):
        signal.signal(sig,lambda s,f: (_ for _ in ()).throw(SystemExit(128+s)))
    evidence_file=ROOT/'.audit'/f'{SLUG}-evidence.json'
    result=json.loads(evidence_file.read_text()) if evidence_file.exists() else {}
    result.update(date='2026-12-05',reviewer=identity())
    result.setdefault('runs',{})
    for effort in ([args.effort] if args.effort else ['low','medium']):
        run_id=f'minimax-m4-{effort}'
        before=hashes(ROOT/run_id)
        inventory=hashes(ROOT/run_id,generated=True)
        r={'run_id':run_id,'file_hashes_before':before,'cleanup_complete':False}
        with tempfile.TemporaryDirectory(prefix=f'tetris-m4-{effort}-audit-') as name:
            temp=Path(name);copy=temp/run_id
            print(f'Disposable root: {temp}',flush=True)
            shutil.copytree(ROOT/run_id,copy,ignore=shutil.ignore_patterns('node_modules','dist','dist-test','.git'))
            r['install']=run(['npm','ci','--ignore-scripts']+(['--offline'] if args.offline else []),copy,temp/'install.log')
            r['build']=run(['npm','run','build'],copy,temp/'build.log')
            r['own_tests']=run(['npm','test'],copy,temp/'own.log')
            probe=run(['node',str(ROOT/'.audit'/f'{SLUG}-audit.mjs'),str(copy),effort],ROOT,temp/'engine.log')
            r.update(json.loads(probe.strip().splitlines()[-1]))
            pinned=json.loads((ROOT/'.audit'/f'{SLUG}-engine-results.json').read_text())[effort]
            assert {k:r[k] for k in ('engine','extras','more')}==pinned,'Recorded engine outcome changed'
            if not args.engine_only:
                browser_script=ROOT/'.audit'/f'{SLUG}-browser.cjs'
                port=free_port()
                with (temp/'server.log').open('w') as log:
                    p=subprocess.Popen(['npm','start'],cwd=copy,env={**os.environ,'PORT':str(port)},stdout=log,stderr=subprocess.STDOUT,start_new_session=True)
                    try:
                        deadline=time.monotonic()+20
                        while True:
                            if p.poll() is not None: raise RuntimeError((temp/'server.log').read_text())
                            try:
                                with socket.create_connection(('127.0.0.1',port),timeout=.1): break
                            except OSError:
                                if time.monotonic()>deadline: raise RuntimeError('Server timeout')
                                time.sleep(.1)
                        # Medium npm start rebuilds dist; add observation handles after it finishes.
                        run(['node','-e','require(process.argv[1]).instrument(process.argv[2],process.argv[3],process.argv[4])',str(browser_script),str(copy),str(ROOT),effort],ROOT,temp/'instrument.log')
                        shots=temp/'screenshots';shots.mkdir()
                        browser=run(['node',str(browser_script),f'http://127.0.0.1:{port}/',str(shots),effort],ROOT,temp/'browser.log')
                        r['browser']=json.loads(browser.strip().splitlines()[-1]);r['server_port']=port
                        for view in r['browser']['views'].values():
                            assert view['probes']=={key:r[key] for key in ('engine','extras','more')}
                        r['screenshots']={f.name:{'sha256':hashlib.sha256(f.read_bytes()).hexdigest()} for f in sorted(shots.glob('*.png'))}
                    finally: stop(p)
            r['file_hashes_after']=hashes(ROOT/run_id);r['copied_hashes_after']=hashes(copy)
            assert before==r['file_hashes_after']==r['copied_hashes_after'],'Delivery changed'
            r['delivery_inventory_before']=inventory;r['delivery_inventory_after']=hashes(ROOT/run_id,generated=True)
            assert r['delivery_inventory_before']==r['delivery_inventory_after'],'Generated delivery changed'
            r['hashes_unchanged']=True;r['temporary_artifacts']=str(temp)
            result['runs'][effort]=r;evidence_file.write_text(json.dumps(result,indent=2)+'\n')
            print(f"{run_id}: builds/tests/probes passed; delivery hashes unchanged.",flush=True)
            if args.review: input(f'Inspect {temp}; press Enter to remove temporary artifacts: ')
        r['cleanup_complete']=True
        evidence_file.write_text(json.dumps(result,indent=2)+'\n')
    print('All owned servers, browsers and temporary copies removed.',flush=True)
if __name__=='__main__': main()
