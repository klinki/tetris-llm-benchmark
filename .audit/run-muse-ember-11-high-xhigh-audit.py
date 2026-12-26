#!/usr/bin/env python3
"""Fresh-copy replay; known-defect expectations are distinct from conformance."""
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
from concurrent.futures import ThreadPoolExecutor

ROOT = Path(__file__).resolve().parents[1]
SLUG = 'muse-ember-11-high-xhigh'
EVIDENCE = ROOT / ('.audit/' + SLUG + '-evidence.json')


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
                sock.bind(('localhost', port))
                return port
            except PermissionError as error:
                raise RuntimeError('Local audit port binding is denied by the execution sandbox') from error
            except OSError:
                pass
    raise RuntimeError('No free audit port')


def reviewer():
    sid = os.environ.get('CODEX_THREAD_ID') or os.environ['CODEX_SESSION_ID']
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
                    't3_thread_id': os.environ.get('T3CODE_THREAD_ID')}
    raise RuntimeError('Own turn_context absent')


def prepare(effort, offline):
    run_id = 'muse-ember-1.1-' + effort
    temp = Path(tempfile.mkdtemp(prefix='tetris-' + SLUG + '-'))
    copy = temp / run_id
    before = hashes(ROOT / run_id)
    shutil.copytree(ROOT / run_id, copy, ignore=shutil.ignore_patterns('node_modules','dist','.git'))
    try:
        ci = run(['npm','ci','--ignore-scripts'] + (['--offline'] if offline else []), copy)
        build = run(['npm','run','build'], copy)
        own = run(['npm','test'], copy)
        return temp, copy, before, ci, build, own
    except BaseException:
        shutil.rmtree(temp)
        raise


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--offline', action='store_true')
    parser.add_argument('--record', action='store_true')
    parser.add_argument('--engine-only', action='store_true')
    parser.add_argument('--effort', choices=['high','xhigh'])
    parser.add_argument('--review', action='store_true', help='Pause for PNG inspection before cleanup')
    args = parser.parse_args()
    def interrupted(signum, _):
        raise SystemExit(128 + signum)
    signal.signal(signal.SIGINT, interrupted)
    signal.signal(signal.SIGTERM, interrupted)
    saved = json.loads(EVIDENCE.read_text()) if EVIDENCE.exists() else {}
    result = {'audited': '2026-12-26', 'reviewer': saved.get('reviewer') or reviewer(),
              'runs': saved.get('runs', {}), **{key: saved[key] for key in ['inspection', 'validation', 'model_revision', 'review_artifact', 'audit_artifacts', 'quality', 'findings', 'scope'] if key in saved}}
    efforts = [args.effort] if args.effort else ['high','xhigh']
    with ThreadPoolExecutor(max_workers=2) as pool:
        futures = {effort: pool.submit(prepare, effort, args.offline) for effort in efforts}
        prepared, preparation_errors = {}, []
        for effort, future in futures.items():
            try:
                prepared[effort] = future.result()
            except BaseException as error:
                preparation_errors.append(error)
        if preparation_errors:
            for temp, *_ in prepared.values():
                shutil.rmtree(temp, ignore_errors=True)
            raise preparation_errors[0]
    # Pure deterministic engine probes are independent and run concurrently.
    # Browser callbacks and focus/timing checks below remain serial.
    try:
        with ThreadPoolExecutor(max_workers=2) as pool:
            engines = {effort: pool.submit(run, ['node', str(ROOT / ('.audit/' + SLUG + '-audit.mjs')), str(prepared[effort][1]), effort], ROOT) for effort in efforts}
            engine_results = {effort: json.loads(future.result()) for effort, future in engines.items()}
        for effort in efforts:
            temp, copy, before, ci, build, own = prepared[effort]
            run_id = 'muse-ember-1.1-' + effort
            source = ROOT / run_id
            print('Disposable root: ' + str(temp), flush=True)
            try:
                assert 'passed' in own, own
                engine = engine_results[effort]
                data = {'run_id': run_id, 'hashes': before,
                        'workflow': {'install': ci, 'build': build, 'unchanged_npm_test': own}, 'engine': engine}
                if not args.engine_only:
                    port = free_port()
                    data['port'] = port
                    server = copy / 'server.mjs'
                    original = server.read_bytes()
                    if original is not None:
                        server.write_text(original.decode().replace('8321', str(port)))
                    log = (temp / 'server.log').open('w')
                    process = subprocess.Popen(['npm', 'start'], cwd=copy, env={**os.environ, 'PORT': str(port)}, stdout=log,
                                               stderr=subprocess.STDOUT, start_new_session=True)
                    try:
                        deadline = time.monotonic() + 15
                        while True:
                            if process.poll() is not None:
                                raise RuntimeError((temp / 'server.log').read_text())
                            try:
                                with socket.create_connection(('localhost', port), timeout=.1):
                                    break
                            except OSError:
                                if time.monotonic() > deadline:
                                    raise RuntimeError('Server startup timeout')
                                time.sleep(.05)
                        screenshots = temp / 'screenshots'
                        screenshots.mkdir()
                        data['browser'] = json.loads(run(['node', str(ROOT / ('.audit/' + SLUG + '-browser.cjs')),
                                                         f'http://localhost:{port}/', str(screenshots), effort], ROOT))
                        for view in data['browser']['views'].values():
                            assert view['engine'] == engine, 'Node/served-Chromium engine divergence'
                        data['screenshots'] = hashes(screenshots)
                        if args.review:
                            input(f'Inspect PNGs in {screenshots}; Enter confirms inspection and cleanup: ')
                            data['screenshots_inspected'] = sorted(hashes(screenshots))
                    finally:
                        stop(process)
                        log.close()
                        if original is not None:
                            server.write_bytes(original)
                assert hashes(copy) == before, 'Copied delivery changed'
                old = saved.get('runs', {}).get(effort, {})
                if args.record:
                    if not args.engine_only and data.get('screenshots') == old.get('screenshots') and old.get('screenshots_inspected'):
                        data['screenshots_inspected'] = old['screenshots_inspected']
                    if args.engine_only and before == old.get('hashes') and engine == old.get('engine'):
                        for key in ['browser', 'screenshots', 'screenshots_inspected']:
                            if key in old:
                                data[key] = old[key]
                    result['runs'][effort] = data
                else:
                    assert before == old['hashes'], 'Delivery differs from pinned audit'
                    assert engine == old['engine'], 'Engine outcome changed'
                    if not args.engine_only:
                        assert data['browser'] == old['browser'], 'Browser outcome changed'
                print(effort + ': fresh install/build, unchanged own suite passed; audit outcomes recorded or matched (including known defects).', flush=True)
            finally:
                assert hashes(source) == before, 'Delivered files changed'
            shutil.rmtree(temp)
            print('Temporary copy, server, browser, logs and PNGs removed; hashes unchanged.', flush=True)
    finally:
        for temp, *_ in prepared.values():
            shutil.rmtree(temp, ignore_errors=True)
    if args.record:
        result['environment'] = {key: subprocess.check_output(command, cwd=ROOT, text=True).strip()
                                 for key, command in {'node': ['node', '--version'], 'npm': ['npm', '--version'],
                                   'python': ['python3', '--version'], 'playwright': ['node', '-p', "require('./node_modules/playwright/package.json').version"]}.items()}
        result['preservation'] = {'delivered_hashes_unchanged': True, 'copied_hashes_unchanged': True,
                                  'excluded': ['STATISTICS.md', 'node_modules/', 'dist/', '.git/'],
                                  'temporary_binding': 'Only copied server port literals changed and restored',
                                  'cleanup': 'All owned browser/server processes closed and temp copies/logs/PNGs removed'}
        EVIDENCE.write_text(json.dumps(result, indent=2) + '\n')


if __name__ == '__main__':
    main()
