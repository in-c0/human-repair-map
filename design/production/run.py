"""Run one render mode as 1..N concurrent Blender processes and write a run receipt.

    python3 run.py --blender /path/to/blender --mode preview --out <dir> [--procs 2] [--frames 97-144]
                   [--receipt evidence/x.json]

Measures wall time, peak total RSS of the process tree (sampled from /proc every 0.25 s),
CPU seconds of all children and the sha256/size of every frame written. Linux only (/proc).
Refuses to start unless scene.json carries a valid greybox-previs declaration."""
import argparse, datetime, hashlib, json, os, platform, subprocess, sys, threading, time

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import previs_gate

def utc(): return datetime.datetime.now(datetime.timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ')

def tree_rss_kb(root):
    kids = {}
    for p in filter(str.isdigit, os.listdir('/proc')):
        try: kids.setdefault(int(open(f'/proc/{p}/stat').read().rsplit(')', 1)[1].split()[1]), []).append(int(p))
        except OSError: pass
    total, todo = 0, list(kids.get(root, []))
    while todo:
        p = todo.pop(); todo += kids.get(p, [])
        try: total += next(int(l.split()[1]) for l in open(f'/proc/{p}/status') if l.startswith('VmRSS:'))
        except (OSError, StopIteration): pass
    return total

def machine():
    cpu = next((l.split(':', 1)[1].strip() for l in open('/proc/cpuinfo') if l.startswith('model name')), platform.processor())
    mem = next(int(l.split()[1]) for l in open('/proc/meminfo') if l.startswith('MemTotal:'))
    return dict(os=platform.platform(), cpu=cpu, logical_cpus=os.cpu_count(), ram_gb=round(mem / 1048576, 1), gpu='none', kind='Linux container')

def sha(path):
    h = hashlib.sha256()
    with open(path, 'rb') as f:
        for b in iter(lambda: f.read(1 << 20), b''): h.update(b)
    return h.hexdigest()

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--blender', required=True); ap.add_argument('--mode', required=True); ap.add_argument('--out', required=True)
    ap.add_argument('--procs', type=int, default=1); ap.add_argument('--frames'); ap.add_argument('--receipt')
    a = ap.parse_args()
    S = json.load(open(os.path.join(HERE, 'scene.json')))
    previs_gate.assert_previs_allowed(S.get('previs'))
    M = S['modes'][a.mode]
    frames = list(range(1, S['frames'] + 1)) if M['frames'] == 'all' else list(M['frames'])
    if a.frames:
        lo, hi = map(int, a.frames.split('-')); frames = [f for f in frames if lo <= f <= hi]
    n = len(frames) // a.procs
    assert n * a.procs == len(frames), 'frame count must divide evenly by --procs'
    chunks = [frames[i * n:(i + 1) * n] for i in range(a.procs)]
    os.makedirs(a.out, exist_ok=True)
    cmds = [[a.blender, '-b', '--factory-startup', '-P', os.path.join(HERE, 'render.py'), '--', a.mode, a.out, f'{c[0]}-{c[-1]}'] for c in chunks]
    peak = [0]; stop = threading.Event()
    def sample():
        while not stop.is_set():
            peak[0] = max(peak[0], tree_rss_kb(os.getpid())); stop.wait(0.25)
    t_cpu = os.times(); start = utc(); t0 = time.time()
    procs = [subprocess.Popen(c, stdout=open(os.path.join(a.out, f'log-{i}.txt'), 'w'), stderr=subprocess.STDOUT) for i, c in enumerate(cmds)]
    th = threading.Thread(target=sample); th.start()
    codes = [p.wait() for p in procs]
    wall = time.time() - t0; end = utc(); stop.set(); th.join(); t1 = os.times()
    cpu_s = (t1.children_user - t_cpu.children_user) + (t1.children_system - t_cpu.children_system)
    files = [os.path.join(a.out, f'f{f:04d}.png') for f in frames]
    missing = [os.path.basename(f) for f in files if not os.path.exists(f)]
    outs = [dict(file=os.path.basename(f), bytes=os.path.getsize(f), sha256=sha(f)) for f in files if os.path.exists(f)]
    parts = [json.load(open(os.path.join(a.out, f'receipt-{c[0]}-{c[-1]}.json'))) for c in chunks if os.path.exists(os.path.join(a.out, f'receipt-{c[0]}-{c[-1]}.json'))]
    fps = sorted({p['fingerprint'] for p in parts}); first = parts[0] if parts else {}
    r = dict(
        mode=a.mode, fingerprint=fps[0] if len(fps) == 1 else fps, previs=S['previs'], settings=M,
        command=' '.join(['python3', 'run.py'] + ['<blender>' if x == a.blender else x for x in sys.argv[1:]]),
        process_commands=[' '.join(['blender', '-b', '--factory-startup', '-P', 'render.py', '--', a.mode, '<out>', c[-1]]) for c in cmds],
        processes=a.procs, frames=len(frames), frame_first=frames[0], frame_last=frames[-1], exit_codes=codes, missing_frames=missing,
        start_utc=start, end_utc=end, wall_seconds=round(wall, 1), frames_per_second=round(len(outs) / wall, 4),
        cpu_seconds=round(cpu_s, 1), cpu_utilisation_of_all_cores=round(cpu_s / (wall * os.cpu_count()), 3),
        peak_total_rss_mb=round(peak[0] / 1024, 1), rss_method='sum of VmRSS over the process tree, sampled every 0.25 s (shared pages counted once per process)',
        per_process=[dict(frame_range=p['frame_range'], rendered=p['rendered'], build_seconds=p['build_seconds'], render_seconds=p['total_seconds'], mean_frame_seconds=p['mean_frame_seconds']) for p in parts],
        blender=first.get('blender'), engine_requested=M['engine'], engine_used=first.get('engine_used'), device=first.get('device'), gl=first.get('gl'), lighting=first.get('lighting'),
        slate_lines=first.get('slate_lines'), nodes=first.get('nodes'), edges=first.get('edges'), machine=machine(),
        output_count=len(outs), output_bytes=sum(o['bytes'] for o in outs),
        output_manifest_sha256=hashlib.sha256('\n'.join(f"{o['sha256']}  {o['file']}" for o in outs).encode()).hexdigest(),
        outputs=outs if len(outs) <= 12 else 'omitted (more than 12 files); output_manifest_sha256 is the sha256 of the sorted "sha256  name" list',
        measured='n=1')
    json.dump(r, open(os.path.join(a.out, 'run-receipt.json'), 'w'), indent=1)
    if a.receipt: json.dump(r, open(a.receipt, 'w'), indent=1)
    print(json.dumps({k: r[k] for k in ('mode', 'fingerprint', 'processes', 'frames', 'wall_seconds', 'frames_per_second', 'cpu_utilisation_of_all_cores', 'peak_total_rss_mb', 'exit_codes', 'missing_frames')}))
    sys.exit(0 if not missing and not any(codes) else 1)

if __name__ == '__main__': main()
