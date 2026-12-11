#!/usr/bin/env python3
"""Fresh-copy replay of pinned conformance outcomes, including known defects."""
import argparse
import hashlib
import json
import os
from pathlib import Path
import random
import shutil
import signal
import socket
import subprocess
import tempfile
import time

ROOT = Path(__file__).resolve().parents[1]
EVIDENCE = ROOT / '.audit/gpt63-astra-medium-evidence.json'
RUN_ID = 'gpt-6.3-astra-medium'


def hashes(folder):
    return {str(p.relative_to(folder)): hashlib.sha256(p.read_bytes()).hexdigest()
            for p in sorted(folder.rglob('*')) if p.is_file()
            and p.name != 'STATISTICS.md'
            and not set(p.relative_to(folder).parts) & {'node_modules', 'dist', '.git'}}


def stop(process):
    try:
        os.killpg(process.pid, signal.SIGTERM)
    except ProcessLookupError:
        pass
    try:
        process.wait(timeout=5)
    except subprocess.TimeoutExpired:
        os.killpg(process.pid, signal.SIGKILL)
        process.wait()


def run(command, cwd):
    print('$ ' + ' '.join(map(str, command)), flush=True)
    process = subprocess.Popen(command, cwd=cwd, stdout=subprocess.PIPE,
                               stderr=subprocess.STDOUT, text=True, start_new_session=True)
    try:
        output, _ = process.communicate(timeout=180)
        if process.returncode:
            raise RuntimeError(output)
        return output
    finally:
        stop(process)


def free_port():
    for port in random.sample(range(41000, 50000), 9000):
        with socket.socket() as sock:
            try:
                sock.bind(('127.0.0.1', port))
                return port
            except PermissionError:
                raise
            except OSError:
                pass
    raise RuntimeError('No free audit port')


def reviewer():
    sid = os.environ['CODEX_SESSION_ID']
    paths = list((Path.home() / '.codex/sessions').glob('**/*' + sid + '.jsonl'))
    assert len(paths) == 1
    for line in paths[0].open():
        obj = json.loads(line)
        if obj['type'] == 'turn_context':
            data = obj['payload']
            assert (data['model'], data['effort']) == ('gpt-6.1-sol', 'xhigh')
            return {'model': data['model'], 'effort': data['effort'], 'native_session_id': sid,
                    'native_rollout': str(paths[0]), 'turn_id': data['turn_id'],
                    'source': 'own native Codex turn_context',
                    't3_thread_id': os.environ.get('T3CODE_THREAD_ID'),
                    'thread_link': '[Audit GPT-6.3 Astra (medium)](t3-thread://v2/be26fbd3-1b19-4ec5-a479-19a35432c8a1/thread:delegated-task:command%3Amcp%3A00371ecd-f390-42e5-86c4-eaa7c160cc88%3Adelegate-task%3Aaudit-gpt63-astra-medium)',
                    'own_t3_thread_model': 'gpt-6.1-sol', 'own_t3_provider': 'codex'}
    raise RuntimeError('Own native turn metadata absent')


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--offline', action='store_true')
    parser.add_argument('--record', action='store_true')
    parser.add_argument('--engine-only', action='store_true')
    parser.add_argument('--review', action='store_true', help='Pause for PNG inspection before cleanup')
    parser.add_argument('--preview', action='store_true', help='Pause for the shared preview before probes')
    args = parser.parse_args()
    def interrupted(signum, _):
        raise SystemExit(128 + signum)
    signal.signal(signal.SIGINT, interrupted)
    signal.signal(signal.SIGTERM, interrupted)
    saved = json.loads(EVIDENCE.read_text()) if EVIDENCE.exists() else {}
    source = ROOT / RUN_ID
    before = hashes(source)
    data = {}
    with tempfile.TemporaryDirectory(prefix='tetris-gpt63-astra-medium-audit-') as directory:
        temp = Path(directory)
        copy = temp / RUN_ID
        print('Disposable root: ' + directory, flush=True)
        shutil.copytree(source, copy, ignore=shutil.ignore_patterns('node_modules', 'dist', '.git'))
        try:
            ci = run(['npm', 'ci', '--ignore-scripts'] + (['--offline'] if args.offline else []), copy)
            build = run(['npm', 'run', 'build'], copy)
            own = run(['npm', 'test'], copy)
            assert 'pass 7' in own, own
            engine = json.loads(run(['node', str(ROOT / '.audit/gpt63-astra-medium-audit.mjs'), str(copy)], ROOT))
            data = {'run_id': RUN_ID, 'audited': '2026-12-11', 'hashes': before,
                    'workflow': {'install': ci, 'build': build, 'unchanged_npm_test': own}, 'engine': engine}
            if not args.engine_only:
                port = free_port()
                server = copy / 'server.mjs'
                original = server.read_bytes()
                server.write_bytes(original.replace(b'.listen(8321, "localhost"', ('.listen(' + str(port) + ', "127.0.0.1"').encode()))
                log = (temp / 'server.log').open('w')
                process = subprocess.Popen(['node', 'server.mjs'], cwd=copy, stdout=log,
                                           stderr=subprocess.STDOUT, start_new_session=True)
                try:
                    deadline = time.monotonic() + 15
                    while True:
                        if process.poll() is not None:
                            raise RuntimeError((temp / 'server.log').read_text())
                        try:
                            with socket.create_connection(('127.0.0.1', port), timeout=.1):
                                break
                        except OSError:
                            if time.monotonic() > deadline:
                                raise RuntimeError('Server startup timeout')
                            time.sleep(.05)
                    print(f'Server: http://127.0.0.1:{port}/', flush=True)
                    if args.preview:
                        input('Shared preview ready; Enter proceeds: ')
                    screenshots = temp / 'screenshots'
                    screenshots.mkdir()
                    data['browser'] = json.loads(run(['node', str(ROOT / '.audit/gpt63-astra-medium-browser.cjs'),
                                                      f'http://127.0.0.1:{port}/', str(screenshots)], ROOT))
                    for view in data['browser']['views'].values():
                        assert view['engine'] == engine, 'Node/served-Chromium engine divergence'
                    data['screenshots'] = hashes(screenshots)
                    if args.review:
                        input(f'Inspect PNGs in {screenshots}; Enter confirms inspection and removes everything: ')
                        data['screenshots_inspected'] = sorted(hashes(screenshots))
                finally:
                    stop(process)
                    log.close()
                    server.write_bytes(original)
            assert hashes(copy) == before, 'Copied delivery changed beyond restored network binding'
            if args.record:
                if args.engine_only and before == saved.get('hashes') and engine == saved.get('engine'):
                    for key in ['browser', 'screenshots', 'screenshots_inspected']:
                        if key in saved:
                            data[key] = saved[key]
                data['environment'] = {key: subprocess.check_output(command, cwd=ROOT, text=True).strip()
                                       for key, command in {'node': ['node', '--version'], 'npm': ['npm', '--version'],
                                           'python': ['python3', '--version'], 'playwright': ['node', '-p', "require('./node_modules/playwright/package.json').version"]}.items()}
                data['reviewer'] = saved.get('reviewer') or reviewer()
                data['preservation'] = {'delivered_hashes_unchanged': True, 'copied_hashes_unchanged': True,
                                        'excluded': ['STATISTICS.md', 'node_modules/', 'dist/', '.git/'],
                                        'temporary_binding': '8321/localhost -> free 41000-49999/127.0.0.1, restored',
                                        'cleanup': 'All owned browser/server processes closed and temporary copies/logs/PNGs removed'}
                EVIDENCE.write_text(json.dumps(data, indent=2) + '\n')
            else:
                assert before == saved['hashes'], 'Delivery differs from pinned audit'
                assert engine == saved['engine'], 'Engine outcome changed'
                if not args.engine_only:
                    assert data['browser'] == saved['browser'], 'Browser outcome changed'
            print('Locked install, build, unchanged own 7/7, engine' + (' and both Chromium views' if not args.engine_only else '') + ' passed.', flush=True)
        finally:
            assert hashes(source) == before, 'Delivered files changed'
    print('All owned temporary copies, servers, browsers, logs and PNGs removed; hashes unchanged.', flush=True)


if __name__ == '__main__':
    main()
