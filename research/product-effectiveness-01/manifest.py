"""Write download_manifest.json from a fetch.sh download directory."""
import sys, json, hashlib, os, zipfile, datetime
out, dest = sys.argv[1], sys.argv[2]
def sha(p):
    h = hashlib.sha256()
    with open(p, 'rb') as f:
        for b in iter(lambda: f.read(1 << 20), b''): h.update(b)
    return h.hexdigest()
status = {}
for line in open(f'{out}/http_status.tsv'):
    url, path, code = line.rstrip('\n').split('\t'); status[os.path.relpath(path, out)] = (url, code)
m = {'generated_utc': datetime.datetime.now(datetime.timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ'),
     'token_used': False, 'datasets': {}}
for r in ['lab-bench', 'BixBench']:
    api = json.load(open(f'{out}/api_{r}.json'))
    sib = api['siblings']
    zips = [s for s in sib if s['rfilename'].endswith('.zip')]
    m['datasets'][r] = {
        'repo': api['id'], 'sha': api['sha'], 'lastModified': api.get('lastModified'),
        'gated': api.get('gated'), 'private': api.get('private'), 'disabled': api.get('disabled'),
        'license': api.get('cardData', {}).get('license'),
        'refs': json.load(open(f'{out}/refs_{r}.json')),
        'repo_files_total': len(sib), 'repo_bytes_total': sum(s.get('size') or 0 for s in sib),
        'repo_files': [{'path': s['rfilename'], 'bytes': s.get('size')} for s in sib if not s['rfilename'].endswith('.zip')],
        'capsule_zips': {'count': len(zips), 'bytes_total': sum(s['size'] for s in zips),
                         'bytes_min': min((s['size'] for s in zips), default=None),
                         'bytes_max': max((s['size'] for s in zips), default=None),
                         'files': [{'path': s['rfilename'], 'bytes': s['size']} for s in zips]} if zips else None,
    }
dl = []
for rel, (url, code) in sorted(status.items()):
    p = f'{out}/{rel}'
    e = {'local': rel, 'url': url, 'http_status_this_run': code, 'bytes': os.path.getsize(p) if os.path.exists(p) else None,
         'sha256': sha(p) if os.path.exists(p) else None}
    if rel.endswith('.zip') and os.path.exists(p):
        with zipfile.ZipFile(p) as z:
            e['zip_listing'] = [{'name': i.filename.split('/', 1)[-1], 'bytes': i.file_size} for i in z.infolist()]
    dl.append(e)
m['downloaded'] = dl
m['first_download_http_status_note'] = ('All files returned HTTP 200 on first download on 2026-12-22 between 22:47 and 22:51 UTC. '
    'One metadata call (api/datasets/futurehouse/BixBench) first returned HTTP 429 (anonymous rate limit, retryAfter 22 s) '
    'and HTTP 200 on retry. "cached" in http_status_this_run means the file was already present when manifest was regenerated.')
json.dump(m, open(dest, 'w'), indent=1); print('wrote', dest)
