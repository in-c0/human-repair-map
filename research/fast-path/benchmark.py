"""One fixed retrieval probe. Run from the repository root with Node 22+, numpy and scikit-learn."""
import json
import subprocess
import numpy as np
from sklearn.decomposition import TruncatedSVD
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.preprocessing import normalize

# Written before fitting. One plausible target per probe, not a gold-standard relevance set.
probes = {
    'How can a treatment reach neurons in the brain?': 'cns-neuron--reach',
    'Can we restore sensation to repaired skin?': 'cutaneous-sensory-reinnervation',
    'How long will a rejuvenated state last?': 'rejuvenated-state-persistence',
    'Remove established skin scars': 'established-dermal-scar-reversal',
    'Can wounds grow new hair follicles?': 'hair-follicle-neogenesis-after-wounding',
    'How do we avoid tumours during rejuvenation?': 'cancer-risk-control-under-rejuvenation',
    'How to stop bleeding in damaged skin?': 'skin-haemostasis',
    'Keep a cell identity during partial reprogramming': 'cell-identity-retention-under-partial-reprogramming',
    'How can we clear biofilms from chronic ulcers?': 'chronic-wound-biofilm-eradication',
    'Can we recover the layer of fat under a wound?': 'dermal-adipocyte-regeneration',
    'How do you measure scar recovery with histology?': 'regeneration-verification-histology-and-scar-scales',
    'Repair the skin barrier temporarily': 'temporary-barrier-restoration',
}
script = """
import {world,retrieve,title} from './content/fast/world.mjs';
import {readFileSync} from 'node:fs';
const w=await world(JSON.parse(readFileSync('public/graph/graph.json')));
const queries=JSON.parse(readFileSync(0));
console.log(JSON.stringify({hash:w.hash,rank:queries.map(q=>retrieve(w,q)),
 rows:w.index.map(({n})=>[n.id,[title(n),n.id.replaceAll('-',' '),n.description,n.why,
 n.grade?.note,n.measurement?.endpoint,n.context?.model,n.system].join(' ')])}));
"""
bundle = json.loads(subprocess.check_output(['node','--input-type=module','-e',script],
                                          input=json.dumps(list(probes)).encode()))
ids, texts = zip(*bundle['rows'])
gold = ['hrm:capability/' + suffix for suffix in probes.values()]
assert set(gold) <= set(ids)
tf = TfidfVectorizer(stop_words='english', sublinear_tf=True)
docs = tf.fit_transform(texts)
queries = tf.transform(probes.keys())
lsa = TruncatedSVD(n_components=32, random_state=42).fit(docs)
def rankings(q, d):
    scores = normalize(q) @ normalize(d).T
    if hasattr(scores, 'toarray'):
        scores = scores.toarray()
    return [[ids[j] for j in np.argsort(-row,kind='stable')[:8] if row[j]>0] for row in scores]
runs = {'map':bundle['rank'], 'tfidf':rankings(queries,docs),
        'lsa32':rankings(lsa.transform(queries),lsa.transform(docs))}
print(bundle['hash'], len(ids), 'records')
for name, ranks in runs.items():
    places = [r.index(g)+1 if g in r else 0 for r,g in zip(ranks,gold)]
    print(name, 'hits@8', sum(bool(p) for p in places), '/', len(places), 'ranks (0=miss)', places)
