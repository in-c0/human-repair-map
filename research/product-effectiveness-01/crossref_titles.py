"""Fetch the Crossref title of every distinct source DOI in the benchmark items.
Usage: python3 -I crossref_titles.py <download-dir>   -> <download-dir>/crossref_titles.json
Only the DOI is sent. Failures are stored with their HTTP status, never guessed."""
import sys, json, os, time, urllib.request, urllib.parse, urllib.error
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import LAB, load_lab, load_bix, item_sources
d = sys.argv[1]; cache_p = f'{d}/crossref_titles.json'
cache = json.load(open(cache_p)) if os.path.exists(cache_p) else {}
dois = set()
for n in LAB:
    for r in load_lab(d, n)[0]: dois.update(item_sources(r))
for r in load_bix(d): dois.update(item_sources(r))
todo = sorted(x for x in dois if x not in cache or cache[x]['status'] not in (200, 404))  # retry 429s and errors
print(len(dois), 'distinct DOIs;', len(todo), 'to fetch', flush=True)
for i, doi in enumerate(todo):
    url = 'https://api.crossref.org/works/' + urllib.parse.quote(doi, safe='/')
    try:
        with urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': 'relevance-check/1.0'}), timeout=30) as resp:
            m = json.load(resp)['message']
            cache[doi] = {'status': 200, 'title': (m.get('title') or [''])[0], 'container': (m.get('container-title') or [''])[0]}
    except urllib.error.HTTPError as e:
        cache[doi] = {'status': e.code, 'title': None}
        if e.code == 429: time.sleep(15)
    except Exception as e:
        cache[doi] = {'status': 'error:' + type(e).__name__, 'title': None}
    if i % 25 == 0:
        json.dump(cache, open(cache_p, 'w'), indent=0); print(i, flush=True)
    time.sleep(1.0)
json.dump(cache, open(cache_p, 'w'), indent=0)
from collections import Counter
print(Counter(str(v['status']) for v in cache.values()))
