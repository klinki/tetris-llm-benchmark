#!/usr/bin/env python3
"""Reproduce the MiniMax M4 max audit in a random disposable copy."""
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
SLUG = 'minimax-m4-max'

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
    parser.add_argument('--offline', action='store_true')
    parser.add_argument('--engine-only', action='store_true')
    parser.add_argument('--review', action='store_true', help='Pause before deleting screenshots/copy')
    args = parser.parse_args()
    for sig in (signal.SIGTERM, signal.SIGINT):
        signal.signal(sig, lambda signum, frame: (_ for _ in ()).throw(SystemExit(128+signum)))
    before = hashes(ROOT / SLUG)
    result = {'run_id': SLUG, 'date': '2026-12-05', 'file_hashes_before': before}
    evidence_file = ROOT / '.audit' / f'{SLUG}-evidence.json'
    if evidence_file.exists():
        result = {**json.loads(evidence_file.read_text()), **result}
    result['cleanup_complete'] = False
    with tempfile.TemporaryDirectory(prefix='tetris-m4-audit-') as name:
        temporary = Path(name)
        copy = temporary / SLUG
        print(f'Disposable root: {temporary}', flush=True)
        shutil.copytree(ROOT / SLUG, copy, ignore=shutil.ignore_patterns('node_modules', 'dist', '.git'))
        result['install'] = run(['npm', 'ci', '--ignore-scripts'] + (['--offline'] if args.offline else []), copy, temporary/'install.log')
        result['build'] = run(['npm', 'run', 'build'], copy, temporary/'build.log')
        result['own_tests'] = run(['npm', 'test'], copy, temporary/'own.log')
        probe = run(['node', str(ROOT/'.audit/minimax-m4-max-audit.mjs'), str(copy)], ROOT, temporary/'engine.log')
        result.update(json.loads(probe.strip().splitlines()[-1]))
        if not args.engine_only:
            run(['node', '-e', 'require(process.argv[1]).instrument(process.argv[2],process.argv[3])', str(ROOT/'.audit/minimax-m4-max-browser.cjs'), str(copy), str(ROOT)], ROOT, temporary/'instrument.log')
            port = free_port()
            with (temporary/'server.log').open('w') as log:
                p = subprocess.Popen(['node', 'tools/serve.mjs'], cwd=copy, env={**os.environ, 'PORT': str(port), 'HOST': '127.0.0.1'}, stdout=log, stderr=subprocess.STDOUT, start_new_session=True)
                try:
                    deadline = time.monotonic()+20
                    while True:
                        if p.poll() is not None:
                            raise RuntimeError((temporary/'server.log').read_text())
                        try:
                            with socket.create_connection(('127.0.0.1', port), timeout=.1):
                                break
                        except OSError:
                            if time.monotonic() > deadline:
                                raise RuntimeError('Server timeout')
                            time.sleep(.1)
                    shots = temporary/'screenshots'
                    shots.mkdir()
                    browser = run(['node', str(ROOT/'.audit/minimax-m4-max-browser.cjs'), f'http://127.0.0.1:{port}/', str(shots)], ROOT, temporary/'browser.log')
                    result['browser'] = json.loads(browser.strip().splitlines()[-1])
                    for view in result['browser']['views'].values():
                        assert view['probes'] == {key: result[key] for key in ('engine', 'extras')}
                    result['screenshots'] = {f.name: {'sha256': hashlib.sha256(f.read_bytes()).hexdigest()} for f in sorted(shots.glob('*.png'))}
                    result['server_port'] = port
                finally:
                    stop(p)
        result['file_hashes_after'] = hashes(ROOT/SLUG)
        result['copied_hashes_after'] = hashes(copy)
        assert before == result['file_hashes_after'] == result['copied_hashes_after'], 'Delivery changed'
        result['hashes_unchanged'] = True
        result['temporary_artifacts'] = str(temporary)
        evidence_file.write_text(json.dumps(result, indent=2)+'\n')
        print(json.dumps({k:result[k] for k in ['engine','extras']}), flush=True)
        if args.review:
            input(f'Inspect {temporary}; press Enter to delete all temporary artifacts: ')
    result['cleanup_complete'] = True
    evidence_file.write_text(json.dumps(result, indent=2)+'\n')
    print('All owned servers, browsers and temporary copies removed.', flush=True)

if __name__ == '__main__':
    main()
