// Only the built graph may supply scientific text. Match the build's hash and scope.
import {programmeOf, countsOf, HUMAN, isSpecies} from '../../scripts/lib/species.mjs';

export const unique = xs => [...new Set(xs)];
export const title = n => n.name || n.question || n.title || n.statement || n.id;
export const requires = n => (n.requires || []).flatMap(g => g.all || g.any || []);
const blocked = n => unique([...(n.blockedBy || []), ...(n.derivedRelations?.blockedBy || [])]);

export async function world(graph) {
  const rows = graph.allNodes || graph.nodes;
  const m = graph.manifest;
  const bytes = new TextEncoder().encode(JSON.stringify(rows));
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  const hash = Array.from(new Uint8Array(digest), x => x.toString(16).padStart(2, '0')).join('');
  const human = rows.filter(n => programmeOf(n) === 'human');
  const nodes = new Map(human.map(n => [n.id,n]));
  if (hash !== m.contentHash || rows.length !== m.all.records ||
      new Set(rows.map(n => n.id)).size !== rows.length ||
      nodes.size !== m.records || countsOf(human).humanReviewed !== m.humanReviewed ||
      human.some(n => graph.otherProgramme?.[n.id])) throw Error('Snapshot check failed');
  const claims = human.filter(n => n.type === 'claim');
  const index = human.filter(n => ['goal','capability','question','claim','cell'].includes(n.type))
    .map(n => ({n, primary: tokens(title(n)+' '+n.id), secondary: tokens([n.description, n.why,
      n.grade?.note, n.measurement?.endpoint, n.context?.model, n.system].join(' '))}));
  return {nodes, hash, claims, index, snapshot:m.snapshot};
}

// General concept aliases. No question-specific routes or invented graph edges.
const terms = {
  brain:'neural', cns:'neural', neuron:'neural', neurons:'neural', nervous:'neural',
  ageing:'rejuvenation', aging:'rejuvenation', aged:'rejuvenation', rejuvenate:'rejuvenation',
  scars:'scar', scarless:'scar', scarring:'scar', wounds:'wound', hair:'follicle',
  tumors:'cancer', tumours:'cancer', vision:'visual', senescent:'senescence',
  memory:'memory', memories:'memory', deliver:'delivery', safety:'safe', delivering:'delivery'
};
const stop = new Set(('what how who which is it do does in for of where are a from that and or to about us can we could i you please show me the all would why prevents prevent reversing reverse stop stops has been have this there on with only these those them now back again then first at by any out as was include give keep add put much still same tell more our see which into main both their list').split(' '));
const controls = new Set(('matching records trials trial compare comparison versus side table contrast differences matrix evidence studies study paper papers source sources references citations primary results timeline chronology chronological year years order newest oldest date dates published publication sort dependencies dependency requirements blockers blocks blocked blocking bottlenecks gaps gap missing questions question open unanswered unresolved next needed conflicts conflicting disagreements disagree contradictory contradictions contradictory disputed challenges against opposing counterevidence human humans participants people clinical patient patients animal animals mouse mice rodent rodents models experiments everything together overview map summary summarize summarise explain simplify simpler concise compact short brief detail details expand full detailed plain language research show findings restore filter remove restrict clear across focus compare change switch group supporting linked use display chart graph visualise visualize lay panel panels').split(' '));
export function tokens(text) {
  return unique((text.toLowerCase().match(/[a-z0-9]+/g)||[]).filter(x=>x.length>1&&!stop.has(x)).map(x=>Object.hasOwn(terms,x)?terms[x]:x));
}
export function concepts(text) {
  return tokens(text).filter(x=>!controls.has(x));
}
export const outOfScope = t => /\b(cats?|felis|feline|kitten|9685)\b/i.test(t);
export function retrieve(w, query) {
  const words = concepts(query);
  if (!words.length || outOfScope(query)) return [];
  const ranked = w.index.map(({n,primary,secondary}) => {
    const hits = words.filter(t => primary.includes(t)||secondary.includes(t));
    return {n,hits,score:hits.length*6+words.filter(t=>primary.includes(t)).length*3+(n.type==='goal'?2:0)};
  }).filter(r=>r.hits.length).sort((a,b)=>b.score-a.score||a.n.id.localeCompare(b.n.id));
  if (!ranked.length) return [];
  // A second topic may need a separate graph anchor. Keep every match labelled.
  const anchors = words.map(t=>ranked.find(r=>r.hits.includes(t))?.n.id).filter(Boolean);
  return unique([...anchors,...ranked.map(r=>r.n.id)]).slice(0,8);
}

export function project(w, state) {
  const {nodes} = w;
  const get = id => nodes.get(id);
  const roots = (state.focus ? [state.focus] : state.ids).map(get);
  const related = new Set(roots.map(n=>n.id));
  for (const id of related) {
    const n = get(id);
    for (const child of [...requires(n), ...blocked(n), ...(n.type==='question'?n.blocks||[]:[])])
      if (nodes.has(child)) related.add(child);
  }
  const rows = [...related].map(get);
  const questions = rows.filter(n=>n.type==='question');
  const capabilities = rows.filter(n=>n.type==='capability');
  const relevant = w.claims.filter(c=>related.has(c.id) ||
    [...(c.supports||[]),...(c.contradicts||[])].some(id=>related.has(id)));
  const claims = relevant.filter(c=>state.filter==='all'||(state.filter==='human'?
    isSpecies(c,HUMAN) && (c.evidence||[]).some(e=>['rct','case-series','case-report','cohort','observational'].includes(e.design)) :
    (c.evidence||[]).some(e=>['animal-controlled','animal-observational'].includes(e.design))));
  const sources = unique(claims.flatMap(c=>(c.evidence||[]).map(e=>e.source))).map(get)
    .filter(n=>n?.type==='source').sort((a,b)=>a.year-b.year||a.id.localeCompare(b.id));
  const conflicts = relevant.filter(c=>c.contradicts?.length || c.review?.state==='disputed');
  return {roots,rows,questions,capabilities,relevant,claims,sources,conflicts};
}
