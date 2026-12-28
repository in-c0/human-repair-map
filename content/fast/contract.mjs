import {concepts, outOfScope, project, retrieve, unique} from './world.mjs';

export const blocks = ['requirements','questions','comparison','evidence','sources','conflicts','matches'];
const exact = (a,b) => JSON.stringify(a)===JSON.stringify(b);
export const empty = w => ({hash:w.hash,revision:0,topic:'',ids:[],focus:null,filter:'all',blocks:[]});
export const fresh = w => ({v:1,hash:w.hash,steps:[],cursor:0});
const signal = [
  ['matches',/\bmatching records\b/],
  ['comparison',/\b(compar\w*|differences?|versus|side by side|contrast|matrix|table)\b/],
  ['sources',/\b(sources?|references?|papers?|citations?|bibliography|timeline|chronolog\w*|years?)\b/],
  ['conflicts',/\b(disput\w*|oppos\w*|conflict\w*|contradict\w*|disagree\w*|counterevidence)\b/],
  ['questions',/\b(gaps?|block\w*|missing|unresolved|questions?|unknowns?|bottlenecks?|prevents?|unanswered)\b/],
  ['requirements',/\b(requirements?|prerequisites?|dependencies|dependenc[y]|needed)\b/],
  ['evidence',/\b(stud(y|ies)|evidence|findings?|measured|experiments?|results?|trials?)\b/]
];

// Resolve scope and permissible actions before asking a model for a composition.
export function contract(w,prev,action) {
  if (!action || typeof action!=='object') throw Error('Invalid interaction');
  let s={...prev,revision:prev.revision+1};
  let requested=[];
  if (action.type==='focus') {
    if (!project(w,prev).rows.some(n=>n.id===action.id)) throw Error('Unrelated selection');
    s.focus=action.id;
  } else if (action.type==='ask') {
    if (typeof action.text!=='string'||!action.text.trim()||action.text.length>280) throw Error('Enter a shorter question.');
    const q=action.text.trim().toLowerCase();
    if (outOfScope(q)) throw Error('This map covers human research. Feline records are kept separate.');
    requested=signal.filter(([,re])=>re.test(q)).map(([kind])=>kind);
    const f=/\b(?:include|restore|bring back|add|with|both)\b.*\b(?:animal|mice|mouse|rodent)|\b(?:all (?:models|studies|species|evidence)|clear (?:the )?filter|both species)\b/.test(q)?'all':
      /(?:only|just|restrict|filter).{0,20}\b(?:human|people|clinical)|\bhuman(?:[- ](?:studies|evidence|trials))?[- ]only|(?:exclude|without) animal/.test(q)?'human':
      /(?:only|just|restrict|filter).{0,20}\b(?:animal|mouse|mice|rodent)|(?:animal|mouse|mice|rodent)s?(?:[- ](?:studies|evidence|trials))?[- ]only/.test(q)?'animal':null;
    const aspect=prev.ids.length && /\b(safety|risks?|side effects?|harms?|limitations?)\b/.test(q) &&
      concepts(q).every(t=>['safe','risk','risks','side','effects','effect','harms','harm','limitations','limitation'].includes(t));
    if(aspect)requested=['questions','evidence'];
    const matches=retrieve(w,q);
    const hasTopic=concepts(q).some(t=>w.index.some(r=>r.primary.includes(t)));
    const continueView=prev.ids.length && (aspect || !hasTopic) && (requested.length||f||/\b(overview|summary|simplify|brief|explain|expand)\b/.test(q));
    if(!continueView){
      if(!matches.length) throw Error('No matching records. Try a specific tissue or research term.');
      s={...empty(w),topic:action.text.trim(),ids:matches,revision:s.revision};
    }
    s.aspect=aspect?'Safety and risks':null;
    if(f) s.filter=f;
    if(f&&!requested.length)requested=['evidence'];
    if(requested.includes('comparison')) requested=requested.filter(k=>k!=='evidence');
  } else throw Error('Unknown interaction');
  const view=project(w,s);
  const available=blocks.filter(k=>k!=='requirements'||view.rows.some(n=>n.requires?.length)||view.capabilities.length);
  if(!requested.length)requested=[view.questions.length?'questions':view.claims.length?'evidence':'matches'];
  const required=unique(requested.filter(k=>available.includes(k))).slice(0,4);
  if(!required.length)required.push('matches');
  // Always expose contrary evidence alongside results, including after a filter.
  if(view.conflicts.length&&!required.includes('conflicts'))required.push('conflicts');
  return {s,view,available,required};
}

export function admit(spec,plan) {
  if(!plan||Object.keys(plan).join()!=='blocks'||!Array.isArray(plan.blocks)||
     !plan.blocks.length||plan.blocks.length>5||unique(plan.blocks).length!==plan.blocks.length||
     plan.blocks.some(k=>!spec.available.includes(k))||spec.required.some(k=>!plan.blocks.includes(k)))
    throw Error('The proposed view failed review.');
  return {...spec.s,blocks:[...plan.blocks]};
}

export function replay(w,log) {
  if(log?.v!==1||log.hash!==w.hash||!Array.isArray(log.steps)||log.steps.length>100||
     !Number.isInteger(log.cursor)||log.cursor<0||log.cursor>log.steps.length)throw Error('History mismatch');
  let s=empty(w),active=s;
  for (let i=0;i<log.steps.length;i++){
    const {action,plan}=log.steps[i];
    s=admit(contract(w,s,action),plan);
    if(i+1===log.cursor)active=s;
  }
  return active;
}

export function commit(log,base,action,spec,plan,mode='rules'){
  if(log.hash!==spec.s.hash || log.cursor>=100 || !exact(log,base) || log.cursor+1!==spec.s.revision)
    throw Error('This answer belongs to an earlier view.');
  const state=admit(spec,plan);
  return {state,log:{...log,cursor:log.cursor+1,steps:[...log.steps.slice(0,log.cursor),{action,mode,plan:{blocks:state.blocks}}]}};
}

// Re-evaluate each action against the new snapshot; never transfer model verdicts.
export function rebase(w,old,makePlan){
  if(old?.v!==1 || !Array.isArray(old.steps)||old.steps.length>100 ||
     !Number.isInteger(old.cursor)||old.cursor<0||old.cursor>old.steps.length) throw Error('History mismatch');
  let log=fresh(w),state=empty(w);
  for(const {action,mode} of old.steps){
    if(mode!=='rules')throw Error('New model review required');
    const spec=contract(w,state,action);
    ({log,state}=commit(log,log,action,spec,makePlan(spec)));
  }
  log.cursor=old.cursor;
  return {log,state:replay(w,log)};
}
