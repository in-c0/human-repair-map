/* The only persisted state contains references, not generated scientific prose. */
export const SCHEMA = 1;
export const LENSES = ['overview','blockers','evidence'];
export const MAX_QUERY = 280;
export const MAX_TARGETS = 18;
const HUMAN = 'NCBITaxon:9606';
// The build hashes JSON.stringify(nodes), sorted by ID. Verify it before use.
export async function verifyGraph(graph){
  if(!Array.isArray(graph?.nodes)||typeof graph.manifest?.contentHash!=='string')throw new Error('Graph missing snapshot');
  const sorted=[...graph.nodes].sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0);
  const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(sorted)));
  const hash=Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('');
  if(hash!==graph.manifest.contentHash)throw new Error('Graph checksum mismatch');
}
export function graphContext(graph, audit, second) {
  if (!graph || !Array.isArray(graph.nodes) || !/^[a-f0-9]{64}$/.test(graph.manifest?.contentHash || '')) throw new Error('Invalid graph snapshot');
  const feline = new Set(graph.manifest.programmes?.feline?.recordIds || []);
  if (graph.manifest.all?.records!==undefined && graph.manifest.all.records!==graph.nodes.length) throw new Error('Graph record count mismatch');
  const nodes = new Map();
  for (const n of graph.nodes) {
    if (!n || typeof n.id !== 'string' || nodes.has(n.id)) throw new Error('Invalid or duplicate record ID');
    nodes.set(n.id,n);
  }
  // Follow the canonical human programme's explicit record membership; do not use claim model species to exclude mouse evidence.
  const human = new Map([...nodes].filter(([id]) => !feline.has(id)));
  const isFeline=n=>{
    const s=n.type==='claim'?[n.context?.species]:n.type==='capability'?[n.target?.species]:n.type==='source'?(n.subjects?.species||[]):[n.species];
    return s.some(v=>['NCBITaxon:9685','cat','cats','feline','felis catus','9685'].includes(v));
  };
  const actualFeline=[...nodes.values()].filter(isFeline).map(n=>n.id);
  if (human.size!==graph.manifest.records || actualFeline.length!==feline.size || actualFeline.some(id=>!feline.has(id))) throw new Error('Programme membership mismatch');
  const humanReviewed=[...human.values()].filter(n=>n.review?.state==='reviewed').length;
  if(humanReviewed!==graph.manifest.humanReviewed)throw new Error('Review count mismatch');
  return { graph, nodes: human, hash: graph.manifest.contentHash, programme: HUMAN,
    audits: new Map((audit?.claims || []).map(a => [a.record,a])),
    second: new Map((second?.claims || []).map(a => [a.claim,a])),
    auditAvailable: Array.isArray(audit?.claims), secondAvailable: Array.isArray(second?.claims) };
}
export const titleOf = n => n?.name || n?.question || n?.statement || n?.title || n?.citation || n?.id || '';
export const reviewOf = n => n?.review?.state || 'not-applicable';
export const gradeOf = n => n?.grade?.rung || n?.rung || null;
export function edges(n) {
  return [...(n?.requires || []).flatMap(g=>[...(g.all||[]),...(g.any||[])]),
    ...(n?.blockedBy||[]), ...(n?.blocks||[]), ...(n?.derivedRelations?.blockedBy||[]),
    ...(n?.derivedRelations?.supportedBy||[]), ...(n?.supports||[]),
    ...(n?.evidence||[]).map(e=>e.source)].filter(x=>typeof x==='string');
}
export function evidenceFor(ctx, id) {
  const n = ctx.nodes.get(id);
  if (!n) return [];
  let ids = n.type==='claim' ? [id] : [...(n.derivedRelations?.supportedBy||[])];
  for (const r of ctx.nodes.values()) if(r.type==='claim' && r.supports?.includes(id)) ids.push(r.id);
  return [...new Set(ids)].map(i=>ctx.nodes.get(i)).filter(n=>n?.type==='claim');
}
export function blockersFor(ctx,id) {
  const n=ctx.nodes.get(id);
  if (!n) return [];
  const found=[...(n.blockedBy||[]),...(n.derivedRelations?.blockedBy||[]),...((n.requires||[]).flatMap(g=>[...(g.all||[]),...(g.any||[])]))];
  return [...new Set(found)].map(i=>ctx.nodes.get(i)).filter(Boolean);
}
export function initialState(ctx) {
  return {schema:SCHEMA, graphHash:ctx.hash, programme:ctx.programme, revision:0, query:'', targetIds:[], focus:null, lens:'overview'};
}
