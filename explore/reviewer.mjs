/* Independent, deterministic acceptance gate. No planner imports, code execution,
   generated prose, network calls, or ability to change the canonical graph. */
import {SCHEMA,LENSES,MAX_QUERY,MAX_TARGETS,initialState} from './model.mjs';
import {retrieve} from './retrieval.mjs';
const fields=['schema','graphHash','programme','revision','query','targetIds','focus','lens'].sort().join(',');
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
export function checkState(ctx,s){
  const errors=[];
  if(!s||typeof s!=='object'||Array.isArray(s)) return ['Not a state object'];
  if(Object.keys(s).sort().join(',')!==fields)errors.push('Unexpected state fields');
  if(s.schema!==SCHEMA||s.graphHash!==ctx.hash||s.programme!==ctx.programme)errors.push('Snapshot or programme mismatch');
  if(!Number.isSafeInteger(s.revision)||s.revision<0)errors.push('Invalid revision');
  if(typeof s.query!=='string'||s.query.length>MAX_QUERY)errors.push('Invalid query');
  if(!LENSES.includes(s.lens))errors.push('Unknown lens');
  if(!Array.isArray(s.targetIds)||s.targetIds.length>MAX_TARGETS||new Set(s.targetIds).size!==s.targetIds.length)errors.push('Invalid record set');
  else {
    if(s.targetIds.some(i=>typeof i!=='string'||!ctx.nodes.has(i)))errors.push('Unknown or out-of-programme record');
    if(s.targetIds.length? !s.targetIds.includes(s.focus): s.focus!==null)errors.push('Focus must be in record set');
  }
  return errors;
}
export function reviewTransition(ctx,prev,action,candidate){
  const errors=[...checkState(ctx,prev),...checkState(ctx,candidate)];
  if(errors.length)return {accepted:false,errors};
  if(candidate.revision!==prev.revision+1)errors.push('Nonsequential revision');
  if(action?.type==='lens'){
    if(candidate.lens!==action.lens||candidate.query!==prev.query||candidate.focus!==prev.focus||!same(candidate.targetIds,prev.targetIds))errors.push('Lens action changed the research context');
  }else if(action?.type==='select'){
    if(candidate.focus!==action.id||candidate.query!==prev.query||candidate.lens!==prev.lens)errors.push('Selection changed unrelated state');
    // Selecting a record outside the current set is permitted only for a real graph connection.
    const related=prev.targetIds.includes(action.id)||prev.targetIds.some(id=>{
      const n=ctx.nodes.get(id);
      return [...(n.requires||[]).flatMap(g=>[...(g.all||[]),...(g.any||[])]),...(n.blockedBy||[]),...(n.blocks||[]),...(n.supports||[]),...(n.derivedRelations?.supportedBy||[]),...(n.derivedRelations?.blockedBy||[]),...(n.evidence||[]).map(e=>e.source)].includes(action.id);
    });
    if(!related)errors.push('Selection is not connected to current context');
    const expected=[...prev.targetIds];if(!expected.includes(action.id)){expected.push(action.id);if(expected.length>MAX_TARGETS)expected.splice(1,1);}
    if(!same(candidate.targetIds,expected))errors.push('Selection changed the record set outside its allowed transition');
  }else if(action?.type==='query'){
    const q=typeof action.query==='string'?action.query.trim().slice(0,MAX_QUERY):'';
    if(!q)errors.push('Empty question');
    if(candidate.query!==q||candidate.lens!=='overview')errors.push('Query action changed the question or initial lens');
    if(!same(candidate.targetIds,retrieve(ctx,q)))errors.push('Candidate departed from canonical retrieval envelope');
  }else errors.push('Unknown action');
  return {accepted:errors.length===0,errors};
}
export function transact(ctx,prev,action,proposal){
  if(checkState(ctx,prev).length) return {state:prev,receipt:{accepted:false,errors:['Current state invalid; restart with current snapshot']}};
  let candidate;
  try{candidate=proposal(ctx,structuredClone(prev),structuredClone(action));}catch{return {state:prev,receipt:{accepted:false,errors:['Planner failed']}};}
  const receipt=reviewTransition(ctx,prev,action,candidate);
  return {state:receipt.accepted?candidate:prev,receipt};
}
export function validateSession(ctx,session){
  if(!session || !Array.isArray(session.history)||!Array.isArray(session.actions)||session.history.length===0||session.history.length>100||session.actions.length!==session.history.length-1||!Number.isInteger(session.cursor)||session.cursor<0||session.cursor>=session.history.length)return false;
  return same(session.history[0],initialState(ctx)) && session.history.every((s,i)=>i===0 || reviewTransition(ctx,session.history[i-1],session.actions[i-1],s).accepted);
}
