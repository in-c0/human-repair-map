/* Find papers the map has not seen that cite the sources it already holds.

   The map missed two studies on its own top-ranked question (the 2025 porcine
   verteporfin study and the Danish trial). That is a method problem, not two missing
   rows: every source here was found once, by keyword, on the day its record was
   written, and nothing looks again. The literature keeps moving; the record does not.

   Forward citation does the looking. A paper that answers a question almost always
   cites the work that raised it, so the papers citing a question's own sources are
   where its answer tends to appear first. Europe PMC serves that edge for free, no key.

     node scripts/find-newer-evidence.mjs .                  the top ten ranked questions
     node scripts/find-newer-evidence.mjs . --top 10 --out f more per question, save JSON

   What it prints is a reading list, never a record. Nothing here writes to the graph:
   a human, or a reviewed proposal, adds a source. Scoring is rarity-weighted word overlap
   with the question, its known unknowns and what would resolve it, plus a bonus for citing
   several of that question's sources, minus a penalty for reviews.

   Measured on 2027-01-02 against the graph as it then stood: the missed porcine study comes
   back FIRST on its own question, out of 1671 citing papers. Backtest, 50 known sources
   hidden one at a time: 16 reachable at all, 8 in the first 30, 6 in the first 10. So it is
   a good net for the question that raised a paper and a poor one for the rest, mostly
   because a source cited by a single record has no second edge to arrive along. */

import fs from 'node:fs'; import path from 'node:path';
const repo = process.argv[2], arg = (n, d) => { const i = process.argv.indexOf(n); return i < 0 ? d : process.argv[i + 1]; }, TOP = +arg('--top', 10), OUT = arg('--out', null);
const G = path.join(repo, 'records/graph'), all = {}; for (const d of fs.readdirSync(G)) for (const f of fs.readdirSync(path.join(G, d))) { const r = JSON.parse(fs.readFileSync(path.join(G, d, f))); all[r.id] = r; }
const refs = r => [...new Set(JSON.stringify(r).match(/hrm:[a-z]+\/[a-z0-9-]+/g) || [])].filter(x => x !== r.id);
const isSrc = id => id.startsWith('hrm:source/'), doi = s => (JSON.stringify(s).match(/10\.\d{4,9}\/[^"\s\\]+/) || [])[0]?.toLowerCase();
const wait = ms => new Promise(r => setTimeout(r, ms)), cache = {};
async function get(u) { if (cache[u]) return cache[u]; for (let k = 0; k < 4; k++) { try { const r = await fetch(u); if (r.ok) { await wait(120); return cache[u] = await r.json(); } } catch {} await wait(1500 * (k + 1)); } return null; }
const E = 'https://www.ebi.ac.uk/europepmc/webservices/rest/';
const byDoi = async d => (await get(`${E}search?query=${encodeURIComponent(`DOI:"${d}"`)}&format=json&resultType=lite&pageSize=1`))?.resultList.result[0];
// newest first, up to 400 papers that cite this one, with abstracts
const citing = async pmid => { const out = []; let cur = '*'; for (let p = 0; p < 4; p++) { const j = await get(`${E}search?query=${encodeURIComponent(`cites:${pmid}_MED sort_date:y`)}&format=json&resultType=core&pageSize=100&cursorMark=${encodeURIComponent(cur)}`); if (!j) break; out.push(...j.resultList.result); if (!j.nextCursorMark || j.nextCursorMark === cur || j.resultList.result.length < 100) break; cur = j.nextCursorMark; } return out; };
const STOP = new Set('the a an of in on to and or is are be it its by with for from as at that this does do can what which whether not without than into same way happen happens else something one their his her has have been between after during under through beyond five years other produce'.split(' '));
const stem = w => w.replace(/(ations?|ating|ated|ates?|ing|ed|es|s|ion|al|ic)$/, ''), words = s => (s || '').toLowerCase().replace(/<[^>]+>/g, ' ').match(/[a-z0-9-]{3,}/g)?.filter(w => !STOP.has(w)).map(stem) || [];
export async function candidates(q, hide = new Set()) {
  const near = [q, ...refs(q).map(i => all[i])].filter(Boolean), S = [...new Set(near.flatMap(r => refs(r).filter(isSrc)))].map(i => all[i]).filter(Boolean).filter(s => !hide.has(doi(s)));
  const known = new Set(Object.values(all).filter(r => isSrc(r.id)).map(doi).filter(d => d && !hide.has(d))), C = new Map();
  const want = new Set(words([q.question, q.whatWouldResolve, ...(q.knownUnknowns || [])].join(' ')));
  for (const s of S) { const d = doi(s); if (!d) continue; const m = await byDoi(d); if (!m?.pmid) continue; for (const c of await citing(m.pmid)) { const e = C.get(c.id) || { id: c.id, doi: (c.doi || '').toLowerCase(), title: c.title, year: +c.pubYear, date: c.firstPublicationDate, journal: c.journalInfo?.journal?.title, review: /review/i.test(JSON.stringify(c.pubTypeList || '')), abs: c.abstractText || '', shared: 0 }; e.shared++; C.set(c.id, e); } }
  const L = [...C.values()].filter(c => !known.has(c.doi)), df = {}; for (const c of L) { c.w = new Set(words(c.title + ' ' + c.abs)); for (const w of want) if (c.w.has(w)) df[w] = (df[w] || 0) + 1; }
  for (const c of L) { c.score = [...want].reduce((n, w) => n + (c.w.has(w) ? Math.log(1 + L.length / df[w]) : 0), 0) + Math.log2(c.shared + 1) * 2 - (c.review ? 8 : 0); c.hit = [...want].filter(w => c.w.has(w)); delete c.w; }
  return { sources: S.length, pool: L.length, list: L.sort((a, b) => b.score - a.score) };
}
const A = JSON.parse(fs.readFileSync('/tmp/hrm.json')).rankedQuestions.slice(0, 10).map(x => all[x.id]);
const res = [];
for (const q of A) { const r = await candidates(q); res.push({ id: q.id, ...r, list: r.list.slice(0, 40) }); console.log(`\n${q.id}  sources ${r.sources}, citing papers ${r.pool}`); for (const c of r.list.slice(0, TOP)) console.log(`  ${c.score.toFixed(1)} ${c.date} ${c.title.slice(0, 120)} | ${c.doi}`); if (q.id.includes('en1-')) console.log('  >> rank of the missed pig study:', r.list.findIndex(c => c.doi === '10.1126/scitranslmed.adt6387') + 1); }
// how often would it have found a paper the map already holds? hide each source newer than another one beside it and look for it
let n = 0, hit10 = 0, hit30 = 0, reach = 0; const rows = [];
for (const q of Object.values(all).filter(r => r.type === 'question')) { const near = [q, ...refs(q).map(i => all[i])].filter(Boolean), S = [...new Set(near.flatMap(r => refs(r).filter(isSrc)))].map(i => all[i]).filter(s => s && doi(s)); if (S.length < 2) continue; for (const s of S) { const d = doi(s), r = await candidates(q, new Set([d])), k = r.list.findIndex(c => c.doi === d) + 1; n++; if (k) reach++; if (k && k <= 10) hit10++; if (k && k <= 30) hit30++; rows.push([q.id, d, k, r.pool]); } }
console.log(`\nhidden sources ${n}: reachable ${reach}, in first 30 ${hit30}, in first 10 ${hit10}`);
if (OUT) fs.writeFileSync(OUT, JSON.stringify({ res, rows, n, reach, hit30, hit10 }, null, 1));
