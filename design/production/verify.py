"""Check a previs deliver folder. Fails on fake artifacts. No dependencies beyond ffmpeg/ffprobe.

    python3 verify.py <deliver-dir>      # exit 0 and "OK", or a list of problems and exit 1

Checks per mp4: exists, h264/yuv420p, expected resolution, 10.0 s +-0.1, exactly one stream and
no audio, sampled frames are neither black nor constant, and the burned-in slate band is present
and identical in every sampled frame while the picture outside it changes."""
import json, os, subprocess, sys

HERE = os.path.dirname(os.path.abspath(__file__))
EXPECTED = {'previs-16x9.mp4': ('preview', 640, 360), 'previs-9x16.mp4': ('preview-vertical', 360, 640)}
SAMPLES = 8


def load(path):
    with open(path) as f: return json.load(f)


def probe(path):
    out = subprocess.run(['ffprobe', '-v', 'error', '-show_streams', '-show_format', '-of', 'json', path], capture_output=True, text=True)
    return json.loads(out.stdout or '{}') if out.returncode == 0 else {}


def gray_frames(path, w, h, n=SAMPLES):
    """n evenly spaced frames as bytes (8-bit luma, w*h each)."""
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-f', 'rawvideo', '-pix_fmt', 'gray', '-'], capture_output=True).stdout
    total = len(raw) // (w * h)
    if total < n: return []
    idx = [round(i * (total - 1) / (n - 1)) for i in range(n)]
    return [raw[i * w * h:(i + 1) * w * h] for i in idx]


def band(frame, w, box):
    x0, y0, x1, y1 = box
    return b''.join(frame[y * w + x0:y * w + x1] for y in range(y0, y1))


def slate_stats(frame, w, box):
    b = band(frame, w, box); n = len(b)
    return dict(dark=sum(v < 48 for v in b) / n, white=sum(v > 140 for v in b) / n, mask=bytes(v > 140 for v in b))


def outside(frame, w, h, box, step=7):
    x0, y0, x1, y1 = box
    return bytes(frame[y * w + x] for y in range(0, h, step) for x in range(0, w, step) if not (x0 <= x < x1 and y0 <= y < y1))


def check_video(path, w, h, slate, problems, name=None):
    name = name or os.path.basename(path)
    if not os.path.exists(path): problems.append(f'{name}: missing'); return
    p = probe(path); streams = p.get('streams', [])
    video = [s for s in streams if s.get('codec_type') == 'video']
    if any(s.get('codec_type') == 'audio' for s in streams): problems.append(f'{name}: has an audio stream')
    if len(streams) != 1 or len(video) != 1: problems.append(f'{name}: expected exactly one (video) stream, found {[s.get("codec_type") for s in streams]}')
    if not video: return
    v = video[0]
    if v.get('codec_name') != 'h264' or v.get('pix_fmt') != 'yuv420p': problems.append(f'{name}: expected h264/yuv420p, got {v.get("codec_name")}/{v.get("pix_fmt")}')
    if (v.get('width'), v.get('height')) != (w, h): problems.append(f'{name}: expected {w}x{h}, got {v.get("width")}x{v.get("height")}'); return
    dur = float(p.get('format', {}).get('duration', 0))
    if abs(dur - 10.0) > 0.1: problems.append(f'{name}: duration {dur:.3f} s is not 10.0 +-0.1')
    frames = gray_frames(path, w, h)
    if len(frames) < 6: problems.append(f'{name}: could not sample 6 frames'); return
    box = slate['slate_bbox_xyxy_topleft']
    out = [outside(f, w, h, box) for f in frames]
    if max(max(o) - min(o) for o in out) < 40: problems.append(f'{name}: sampled frames are black or flat')
    diffs = [sum(abs(a - b) for a, b in zip(out[i], out[i + 1])) / len(out[i]) for i in range(len(out) - 1)]
    if min(diffs) < 0.5: problems.append(f'{name}: picture is constant between sampled frames (min mean abs diff {min(diffs):.3f})')
    st = [slate_stats(f, w, box) for f in frames]
    want = slate['slate_white_fraction']
    for i, s in enumerate(st):
        if s['dark'] < 0.5 or abs(s['white'] - want) > 0.04:
            problems.append(f'{name}: sampled frame {i} has no slate in the slate band (dark {s["dark"]:.2f}, white {s["white"]:.3f}, expected white {want:.3f})'); break
    agree = min(sum(a == b for a, b in zip(st[0]['mask'], s['mask'])) / len(s['mask']) for s in st)
    if agree < 0.97: problems.append(f'{name}: slate band changes between frames (agreement {agree:.3f})')


def check_receipts(problems, evidence=os.path.join(HERE, 'evidence')):
    fps = {}
    for f in sorted(os.listdir(evidence)):
        if not f.endswith('.json'): continue
        d = load(os.path.join(evidence, f))
        found = set()
        def walk(v):
            if isinstance(v, dict):
                for k, x in v.items():
                    if k == 'fingerprint': found.add(json.dumps(x))
                    else: walk(x)
            elif isinstance(v, list):
                for x in v: walk(x)
        walk(d)
        if 'mode' in d and not found: problems.append(f'evidence/{f}: mode receipt without a fingerprint')
        for x in found: fps.setdefault(x, []).append(f)
    if len(fps) != 1: problems.append(f'scene fingerprints differ across receipts: {fps}')
    return fps


def check_deliver(d, evidence=os.path.join(HERE, 'evidence')):
    problems = []
    for name, (mode, w, h) in EXPECTED.items():
        sc = os.path.join(evidence, f'slatecheck-{mode}.json')
        if not os.path.exists(os.path.join(d, name)): problems.append(f'{name}: missing'); continue
        if not os.path.exists(sc): problems.append(f'evidence/slatecheck-{mode}.json missing'); continue
        check_video(os.path.join(d, name), w, h, load(sc), problems)
    check_receipts(problems, evidence)
    return problems


if __name__ == '__main__':
    bad = check_deliver(sys.argv[1])
    print('\n'.join(bad) if bad else 'OK')
    sys.exit(1 if bad else 0)
