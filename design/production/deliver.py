"""Assemble the private deliver folder from finished render runs. Silent h264 only.

    python3 deliver.py <render-root> <deliver-dir>

<render-root>/preview, /preview-vertical and /hiprev are the --out folders of run.py.
Every source frame is checked for the burned-in slate before anything is encoded or copied;
a frame without it stops the step. Writes <deliver-dir>/manifest.json (sha256, sizes, timings).
The deliver folder is never committed: renders stay out of the public repository."""
import hashlib, json, os, shutil, subprocess, sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import previs_gate, verify

def sha(p): return hashlib.sha256(open(p, 'rb').read()).hexdigest()

def png_gray(path, w, h):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-f', 'rawvideo', '-pix_fmt', 'gray', '-'], capture_output=True).stdout
    assert len(raw) == w * h, f'{path}: unexpected size'
    return raw

def assert_slated(paths, mode, S):
    sc = json.load(open(os.path.join(HERE, 'evidence', f'slatecheck-{mode}.json'))); w, h = S['modes'][mode]['size']
    ref = None
    for p in paths:
        st = verify.slate_stats(png_gray(p, w, h), w, sc['slate_bbox_xyxy_topleft'])
        ref = ref or st['mask']
        same = sum(a == b for a, b in zip(ref, st['mask'])) / len(ref)
        if st['dark'] < 0.5 or abs(st['white'] - sc['slate_white_fraction']) > 0.02 or same < 0.995:
            raise SystemExit(f'STOP: {p} does not carry the slate (dark {st["dark"]:.2f}, white {st["white"]:.3f}, same {same:.3f}); nothing delivered for {mode}')

def main():
    root, out = sys.argv[1:3]
    S = json.load(open(os.path.join(HERE, 'scene.json'))); previs_gate.assert_previs_allowed(S.get('previs'))
    os.makedirs(out, exist_ok=True); items = []
    def record(path, **kw): items.append(dict(file=os.path.basename(path), bytes=os.path.getsize(path), sha256=sha(path), **kw))
    for mode, name, tag in (('preview', 'previs-16x9.mp4', '16x9'), ('preview-vertical', 'previs-9x16.mp4', '9x16')):
        src = os.path.join(root, mode); frames = [os.path.join(src, f'f{f:04d}.png') for f in range(1, S['frames'] + 1)]
        assert_slated(frames, mode, S)
        dst = os.path.join(out, name)
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-framerate', str(S['fps']), '-start_number', '1', '-i', os.path.join(src, 'f%04d.png'), '-frames:v', str(S['frames']),
                        '-an', '-c:v', 'libx264', '-preset', 'slow', '-crf', '18', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', '-map_metadata', '-1', dst], check=True)
        p = verify.probe(dst); v = p['streams'][0]
        record(dst, kind='silent h264 previs, slate burned in', mode=mode, width=v['width'], height=v['height'], duration_seconds=float(p['format']['duration']),
               streams=[s['codec_type'] for s in p['streams']], audio=False, source_frames_manifest_sha256=json.load(open(os.path.join(src, 'run-receipt.json')))['output_manifest_sha256'])
        for sh in S['shots']:
            f = (sh['frames'][0] + sh['frames'][1]) // 2; d = os.path.join(out, f'frame-{tag}-{sh["id"]}-f{f:04d}.png')
            shutil.copyfile(os.path.join(src, f'f{f:04d}.png'), d); record(d, kind='preview frame, slate burned in', mode=mode, shot=sh['id'], frame=f)
    hp = [os.path.join(root, 'hiprev', f'f{f:04d}.png') for f in S['modes']['hiprev']['frames']]
    assert_slated(hp, 'hiprev', S)
    for p in hp:
        d = os.path.join(out, 'hiprev-' + os.path.basename(p)); shutil.copyfile(p, d); record(d, kind='hiprev frame, slate burned in', mode='hiprev')
    fp = sorted({json.load(open(os.path.join(root, m, 'run-receipt.json')))['fingerprint'] for m in ('preview', 'preview-vertical', 'hiprev')})
    man = dict(previs=S['previs'], fingerprint=fp[0] if len(fp) == 1 else fp, committed_to_git=False, published=False, items=items)
    json.dump(man, open(os.path.join(out, 'manifest.json'), 'w'), indent=1)
    print(json.dumps(man, indent=1))

if __name__ == '__main__': main()
