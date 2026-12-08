#!/usr/bin/env python3
"""Reproduce the SubQ Savant 1.4 max/high audit in a random disposable copy."""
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
SLUG = 'subq-savant-1.4-max-high'

def hashes(directory):
    return {str(p.relative_to(directory)): hashlib.sha256(p.read_bytes()).hexdigest()
            for p in sorted(directory.rglob('*')) if p.is_file()
            and p.name != 'STATISTICS.md'
            and not set(p.relative_to(directory).parts) & {'node_modules', 'dist', '.git'}}

def stop(p):
    try:
        os.killpg(p.pid, signal.SIGTERM)
    except ProcessLookupError:
        pass
    try:
        p.wait(timeout=5)
    except subprocess.TimeoutExpired:
        os.killpg(p.pid, signal.SIGKILL)
        p.wait()

def run(cmd, cwd, destination):
    print('$ ' + ' '.join(map(str, cmd)), flush=True)
    p = subprocess.Popen(cmd, cwd=cwd, text=True, stdout=subprocess.PIPE,
                         stderr=subprocess.STDOUT, start_new_session=True)
    try:
        output, _ = p.communicate(timeout=180)
    finally:
        stop(p)
    destination.write_text(output)
    if p.returncode:
        print(output, flush=True)
        raise RuntimeError(f'Command failed: {p.returncode}')
    return output

def free_port():
    for port in range(41000, 50000):
        try:
            with socket.socket() as sock:
                sock.bind(('127.0.0.1', port))
            return port
        except PermissionError:
            raise
        except OSError:
            pass
    raise RuntimeError('No free audit port')

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--effort', choices=['max','high'])
    parser.add_argument('--observe', action='store_true', help='Record unpinned diagnostics during audit development')
    parser.add_argument('--offline', action='store_true')
    parser.add_argument('--engine-only', action='store_true')
    parser.add_argument('--review', action='store_true', help='Pause before deleting screenshots/copy')
    args = parser.parse_args()
    for sig in (signal.SIGTERM, signal.SIGINT):
        signal.signal(sig, lambda signum, frame: (_ for _ in ()).throw(SystemExit(128+signum)))
    sid = os.environ.get('CODEX_SESSION_ID')
    paths = list(Path.home().glob('.codex/sessions/**/*'+str(sid)+'.jsonl'))
    if not sid or len(paths)!=1: raise RuntimeError('Own session unavailable')
    records = [json.loads(line) for line in paths[0].read_text().splitlines()]
    context = next(r['payload'] for r in reversed(records) if r['type']=='turn_context')
    reviewer = {'native_session_id':sid,'rollout':str(paths[0]),'model':context['model'],'effort':context['effort'],'turn_id':context.get('turn_id'),'verification_source':'own native turn_context'}
    assert reviewer['model']=='gpt-6.1-sol' and reviewer['effort']=='xhigh'
    evidence_file = ROOT/'.audit'/f'{SLUG}-evidence.json'
    result={'date':'2026-12-08','reviewer':reviewer,'runs':{},'cleanup_complete':False}
    for effort in ([args.effort] if args.effort else ['max','high']):
        run_id = 'subq-savant-1.4-free-'+effort
        before = hashes(ROOT/run_id)
        r={'file_hashes_before':before}
        with tempfile.TemporaryDirectory(prefix='tetris-subq-'+effort+'-audit-',dir='/tmp') as name:
            temporary=Path(name);copy=temporary/run_id
            print(f'Disposable root: {temporary}',flush=True)
            shutil.copytree(ROOT/run_id,copy,ignore=shutil.ignore_patterns('node_modules','dist','.git'))
            r['install']=run(['npm','ci','--ignore-scripts']+(['--offline'] if args.offline else []),copy,temporary/'install.log')
            r['build']=run(['npm','run','build'],copy,temporary/'build.log')
            r['own_tests']=run(['npm','test'],copy,temporary/'own.log')
            probe=run(['node',str(ROOT/'.audit'/f'{SLUG}-audit.mjs'),str(copy),effort]+(['--observe'] if args.observe else []),ROOT,temporary/'engine.log')
            r.update(json.loads(probe.strip().splitlines()[-1]))
            if not args.engine_only:
                browser_script=ROOT/'.audit'/f'{SLUG}-browser.cjs'
                run(['node','-e','require(process.argv[1]).instrument(process.argv[2],process.argv[3],process.argv[4])',str(browser_script),str(copy),str(ROOT),effort],ROOT,temporary/'instrument.log')
                port=free_port()
                # The high server hardcodes8321. Only transport binding is redirected;
                # authored server and static-root routing remain untouched.
                (temporary/'launch-server.mjs').write_text(
                    "import {Server} from 'node:http';\n"
                    + ("const listen=Server.prototype.listen;Server.prototype.listen=function(...a){a[0]=Number(process.env.PORT);return listen.apply(this,a)};\n" if effort=='high' else '')
                    + f"await import({json.dumps(str(copy/'scripts/serve.mjs'))});\n")
                with (temporary/'server.log').open('w') as log:
                    p=subprocess.Popen(['node',str(temporary/'launch-server.mjs')],cwd=copy,env={**os.environ,'PORT':str(port),'HOST':'127.0.0.1'},stdout=log,stderr=subprocess.STDOUT,start_new_session=True)
                    try:
                        deadline=time.monotonic()+20
                        while True:
                            if p.poll() is not None:raise RuntimeError((temporary/'server.log').read_text())
                            try:
                                with socket.create_connection(('127.0.0.1',port),timeout=.1):break
                            except OSError:
                                if time.monotonic()>deadline:raise RuntimeError('Server timeout')
                                time.sleep(.1)
                        shots=temporary/'screenshots';shots.mkdir()
                        browser=run(['node',str(browser_script),f'http://127.0.0.1:{port}/',str(shots),effort],ROOT,temporary/'browser.log')
                        r['browser']=json.loads(browser.strip().splitlines()[-1])
                        for view in r['browser']['views'].values():assert view['probes']=={key:r[key] for key in ['engine','extras','focused']}
                        r['screenshots']={f.name:{'sha256':hashlib.sha256(f.read_bytes()).hexdigest()} for f in sorted(shots.glob('*.png'))}
                        r['server_port']=port
                    finally:stop(p)
            r['file_hashes_after']=hashes(ROOT/run_id);r['copied_hashes_after']=hashes(copy)
            assert before==r['file_hashes_after']==r['copied_hashes_after'],'Delivery changed'
            r['hashes_unchanged']=True;r['temporary_artifacts']=str(temporary)
            result['runs'][run_id]=r
            evidence_file.write_text(json.dumps(result,indent=2)+'\n')
            print(json.dumps({'effort':effort,'engine_written':True,'hashes_unchanged':True}),flush=True)
            if args.review:input(f'Inspect {temporary}; press Enter to delete all temporary artifacts: ')
        r['cleanup_complete']=True
    result['cleanup_complete']=True
    evidence_file.write_text(json.dumps(result,indent=2)+'\n')
    print('All owned servers, browsers and temporary copies removed.',flush=True)

if __name__ == '__main__':main()
