/* Canonical retrieval envelope. A planner may select a lens or a focus inside
   this envelope; it may not substitute records that the retrieval did not return.
   Lexical retrieval is intentionally bounded, not a scientific relevance oracle. */
import {MAX_TARGETS,titleOf,edges} from './model.mjs';
const stop=new Set(['the','what','which','how','can','does','are','for','from','show','about','with','why','our','that','this','and','reversing','reverse','prevent','prevents','please','human','humans']);
const words=s=>s.toLowerCase().replace(/aging/g,'ageing').replace(/[^a-z0-9]+/g,' ').trim().split(/\s+/).filter(w=>w.length>2&&!stop.has(w));
export const brainQuestion=q=>/\b(brain|neuron|neural|cns)\b/i.test(q)&&/\b(ageing|aging|rejuvenat\w*|reverse|reversing)\b/i.test(q);
export const felineQuestion=q=>/\b(cat|cats|feline|felis)\b/i.test(q);
export function retrieve(ctx,q){
  if(felineQuestion(q))return [];
  if(brainQuestion(q)){
    const goal=ctx.nodes.get('hrm:goal/systemic-rejuvenation');
    const ids=[goal?.id,...(goal?edges(goal).filter(x=>x.startsWith('hrm:capability/')):[]),...Array.from(ctx.nodes.keys()).filter(i=>i.startsWith('hrm:capability/cns-neuron--'))];
    return [...new Set(ids.filter(i=>ctx.nodes.has(i)))].slice(0,MAX_TARGETS);
  }
  const tokenize=s=>String(s||'').toLowerCase().replace(/aging/g,'ageing');
  const t=words(q);if(!t.length)return [];
  return [...ctx.nodes.values()].filter(n=>['goal','capability','question','claim','source','route','cell'].includes(n.type))
    .map(n=>{const a=tokenize(titleOf(n)+' '+n.id),b=tokenize((n.description||'')+' '+(n.grade?.note||'')+' '+(n.why||''));
      return {id:n.id,score:t.reduce((s,w)=>s+(a.includes(w)?3:0)+(b.includes(w)?1:0),0)};})
    .filter(n=>n.score>0).sort((a,b)=>b.score-a.score||a.id.localeCompare(b.id)).slice(0,MAX_TARGETS).map(n=>n.id);
}
