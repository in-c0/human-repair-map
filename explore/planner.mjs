import {MAX_QUERY,MAX_TARGETS} from './model.mjs';
import {retrieve} from './retrieval.mjs';
export function propose(ctx,prior,action){
  const out={...prior,revision:prior.revision+1,targetIds:[...prior.targetIds]};
  if(action.type==='query'){
    const q=String(action.query||'').trim().slice(0,MAX_QUERY);
    out.query=q;out.targetIds=retrieve(ctx,q);out.focus=out.targetIds[0]||null;out.lens='overview';
  }else if(action.type==='select'){
    out.focus=action.id;
    if(!out.targetIds.includes(action.id))out.targetIds.push(action.id);
    if(out.targetIds.length>MAX_TARGETS)out.targetIds.splice(1,1);
  }else if(action.type==='lens')out.lens=action.lens;
  return out;
}
