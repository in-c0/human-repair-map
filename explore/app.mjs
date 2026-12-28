import {verifyGraph,graphContext,initialState,titleOf,reviewOf,gradeOf,blockersFor,evidenceFor} from './model.mjs';
import {felineQuestion} from './retrieval.mjs';
import {propose} from './planner.mjs';
import {transact,validateSession} from './reviewer.mjs';
const $=id=>document.getElementById(id);
const key='hrm-explore-session-v1';
let ctx,session;
const h=(tag,text,cls)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=String(text);if(cls)e.className=cls;return e;};
function section(title,...children){const e=h('section',undefined,'part');e.append(h('h3',title),...children);return e;}
function link(text,url){const a=h('a',text);try{const u=new URL(url,location.href);if(u.protocol==='https:'||u.origin===location.origin){a.href=u.href;a.rel='noopener noreferrer';}}catch{}return a;}
function list(items,fn){const el=h('div',undefined,'record-list');for(const item of items)el.append(fn(item));return el;}
const current=()=>session.history[session.cursor];
function save(){try{sessionStorage.setItem(key,JSON.stringify(session));}catch{ /* still usable in memory */ }}
function status(s){$('status').textContent=s;}
function dispatch(action){
  if(session.cursor>=99){status('This tab has reached 99 exploration steps. Clear session to start again.');return;}
  const r=transact(ctx,current(),action,propose);
  if(!r.receipt.accepted){status('Navigation rejected — previous verified state preserved. '+r.receipt.errors.join('; '));return;}
  session.history.splice(session.cursor+1);session.actions.splice(session.cursor);
  session.history.push(r.state);session.actions.push(action);session.cursor++;
  save();render();status('Navigation checks passed. Scientific review status is unchanged.');
}
function reset(){session={history:[initialState(ctx)],actions:[],cursor:0};save();render();status('New local session.');}
function ask(query){
  const q=query.trim();if(!q)return;
  const stripped=q.toLowerCase().replace(/[?.!]+$/,'');
  const followup=[
    [/^(show (me )?(the )?)?(supporting )?(evidence|sources|claims)( please)?$/,'evidence'],
    [/^(show (me )?(the )?)?(what are (the )?)?(blockers|dependencies|prerequisites)( please)?$/,'blockers'],
    [/^(go (back )?to |show (the )?)?overview$/,'overview']
  ].find(([re])=>re.test(stripped));
  if(followup&&current().focus) dispatch({type:'lens',lens:followup[1]});
  else dispatch({type:'query',query:q});
}
function nodeButton(n,aside=false){
  const b=h('button',undefined,aside?'node-button':'linked');b.type='button';
  if(aside){b.append(h('small',n.type+' · '+(gradeOf(n)||'not graded')),h('span',titleOf(n)));
    b.setAttribute('aria-current',String(n.id===current().focus));
  }else{b.append(h('span',titleOf(n)),h('small',n.type+' · '+(gradeOf(n)||'no rung')+' · '+reviewOf(n)));}
  b.addEventListener('click',()=>dispatch({type:'select',id:n.id}));return b;
}
function recordHeader(n){const box=h('div',undefined,'record-head');box.append(h('div',n.type+' / '+n.id.split('/').slice(1).join('/'),'label'),h('h2',titleOf(n)));
  const body=n.description||n.why||n.title||'';
  if(body&&body!==titleOf(n))box.append(h('p',body,'lede'));
  const f=h('div',undefined,'facts');
  for(const [k,v] of [['Rung',gradeOf(n)||'Not graded'],['Measured',n.grade?.measured||n.measurement?.measured||'Not specified'],['Review state',reviewOf(n)]]){const el=h('div',undefined,'fact');el.append(h('div',k,'label'),h('b',v));f.append(el);}
  box.append(f);
  if(reviewOf(n)!=='reviewed')box.append(h('div','This is a canonical research record, not a validated conclusion. AI-proposed or disputed material is unreviewed by a named human. Rung describes the asserted demonstration level, not truth or completeness.','warning'));
  return box;
}
function sourceLinks(n){const e=h('div',undefined,'sources');for(const ev of n.evidence||[]){const s=ctx.nodes.get(ev.source);if(s)e.append(link(s.citation||s.title,s.url),h('span','Recorded locator: '+(ev.locator||'not supplied'),'muted'));}
  if(!e.childNodes.length)e.append(h('p','No source links attached to this record.','muted'));return e;
}
function auditBlock(n){
  const a=ctx.audits.get(n.id), b=ctx.second.get(n.id), el=h('div',undefined,'audit');
  el.append(h('h4','Historical AI evidence audit · 23 Dec 2026'));
  if(!a){el.append(h('p',ctx.auditAvailable?'No audit entry for this claim.':'Audit file unavailable; no verdict inferred.'));return el;}
  for(const [label,k] of [['Source fidelity','sourceFidelity'],['Scientific interpretation','interpretation'],['Capability implication','capabilityImplication']]){
    const v=a.verdicts?.[k];if(v)el.append(h('p',label+': '+v.verdict.replaceAll('_',' ')));
  }
  if(a.proposedCorrection)el.append(h('p','Proposed correction (not applied by Explore): '+a.proposedCorrection));
  if(b?.blindVerdict?.sourceFidelity)el.append(h('p','Second AI session, blind source-fidelity verdict: '+b.blindVerdict.sourceFidelity.replaceAll('_',' ')));
  else el.append(h('p',ctx.secondAvailable?'No second-check entry for this claim.':'Second-check file unavailable.'));
  el.append(h('p','Historical audit of the cited record; does not establish current-source validity or human review.','muted'),
    link('Full audit and sources ↗','https://github.com/in-c0/human-repair-map/tree/main/docs/audit/2026-12-23-evidence-audit'));
  return el;
}
function claimDetail(n){
  const e=h('section',undefined,'part');e.append(h('h3','Canonical claim (assertion)'),h('p',n.statement));
  if(n.context?.species)e.append(h('p','Study population / model: '+n.context.species,'muted'));
  if(n.measurement?.endpoint)e.append(h('p','Recorded endpoint: '+n.measurement.endpoint));
  e.append(auditBlock(n),h('h3','Primary sources'),sourceLinks(n));return e;
}
function overview(n){
  const frag=document.createDocumentFragment();
  const supporting=evidenceFor(ctx,n.id);
  if(n.type==='claim'){frag.append(claimDetail(n));return frag;}
  if(n.grade?.note){const check=supporting.some(c=>{const a=ctx.audits.get(c.id);return a&&Object.values(a.verdicts||{}).some(v=>v.verdict!=='SUPPORTED');});
    const elements=[h('p',n.grade.note)];
    if(check)elements.unshift(h('div','At least one linked claim has an audit qualification. Read its historical verdict before relying on this assertion.','warning'));
    frag.append(section('Recorded grade rationale (unverified)',...elements));
  }
  if(n.requires?.length){const group=h('div',undefined,'record-list');for(const g of n.requires){const ids=g.all||g.any||[];group.append(h('div',g.all?'ALL required':'ANY one of these routes','label'),list(ids.map(i=>ctx.nodes.get(i)).filter(Boolean),v=>nodeButton(v)));if(g.note)group.append(h('p',g.note,'muted'));}
    frag.append(section('Required capabilities',group));}
  if(n.question&&n.whatWouldResolve)frag.append(section('What would resolve the question',h('p',n.whatWouldResolve)));
  const blockers=blockersFor(ctx,n.id).filter(v=>v.type==='question');
  if(blockers.length)frag.append(section('Unresolved questions',list(blockers,v=>nodeButton(v))));
  if(n.type==='source'){frag.append(section('Source record',link(n.citation||n.title,n.url),h('p','Metadata resolution: '+String(n.resolution?.resolved??'not recorded'),'muted')));}
  if(supporting.length)frag.append(section('Linked evidence',h('p','A link does not establish that the study proves the capability.','section-caption'),list(supporting,v=>nodeButton(v))));
  return frag;
}
function evidenceView(n){
  const f=document.createDocumentFragment(),claims=evidenceFor(ctx,n.id);
  if(n.type==='claim'){f.append(claimDetail(n));return f;}
  if(n.type==='source'){f.append(section('Primary source',link(n.citation||n.title,n.url)));return f;}
  if(!claims.length){f.append(section('Evidence coverage',h('p','No directly linked claim was found for this record. This is a gap in the map, not proof that no research exists.')));return f;}
  for(const c of claims){const b=h('div',undefined,'part');b.append(nodeButton(c),h('p','Canonical claim (assertion): '+c.statement),h('p','Study species: '+(c.context?.species||'not specified')+' · '+(gradeOf(c)||'no rung')+' · '+reviewOf(c),'muted'),auditBlock(c),sourceLinks(c));f.append(b);}
  return f;
}
function blockersView(n){
  const f=document.createDocumentFragment(),b=blockersFor(ctx,n.id);
  if(n.requires?.length){for(const g of n.requires){const ns=(g.all||g.any||[]).map(i=>ctx.nodes.get(i)).filter(Boolean);f.append(section(g.all?'All required':'Alternative requirements (any one)',list(ns,v=>nodeButton(v))));}}
  const questions=b.filter(x=>x.type==='question');if(questions.length)f.append(section('Unresolved questions',list(questions,v=>nodeButton(v))));
  const other=b.filter(x=>x.type!=='question'&&!n.requires?.some(g=>(g.all||g.any||[]).includes(x.id)));
  if(other.length)f.append(section('Related dependencies',list(other,v=>nodeButton(v))));
  if(!b.length)f.append(section('Dependency coverage',h('p','No explicit dependencies attached to this record. Missing links are not proof that the capability is solved.')));
  return f;
}
function render(){
  const s=current();$('workspace').hidden=false;
  const m=ctx.graph.manifest; $('snapshot').textContent='Snapshot '+m.snapshot+' · graph v'+m.version+' · '+ctx.hash.slice(0,12)+' · '+m.humanReviewed+'/'+m.records+' human-reviewed';
  $('back').disabled=session.cursor===0;$('forward').disabled=session.cursor===session.history.length-1;
  $('context').replaceChildren();$('nodes').replaceChildren();$('detail').replaceChildren();
  $('context').append(h('strong',s.query||'Start an exploration'),h('div',s.targetIds.length+' mapped records · revision '+s.revision));
  for(const id of s.targetIds)$('nodes').append(nodeButton(ctx.nodes.get(id),true));
  for(const b of document.querySelectorAll('[data-lens]')){b.setAttribute('aria-pressed',String(b.dataset.lens===s.lens));b.disabled=!s.focus;}
  if(!s.focus){$('detail').append(h('h2',s.query?'No matching records':'Ask a question to begin'),h('p',s.query?(felineQuestion(s.query)?'This explorer is scoped to the human programme. Feline research is separate; use the HRM Feline API, not human evidence.':'No matching canonical record was found. Try different research terms. The map is incomplete; this does not answer whether such research exists.'):'The explorer builds a context from the current graph and lets you follow its documented links.','muted'));return;}
  const n=ctx.nodes.get(s.focus);
  if(/\b(brain|neuron|neural|cns)\b/i.test(s.query)&&/\b(ageing|aging|rejuvenat\w*|reverse|reversing)\b/i.test(s.query)&&!Array.from(ctx.nodes.values()).some(v=>v.type==='goal'&&/brain.{0,15}(ageing|aging|rejuvenation)/i.test(titleOf(v)))){
    $('detail').append(h('div','Coverage gap: HRM has no dedicated brain-ageing goal in this snapshot. This exploration connects systemic rejuvenation to central-neuron capabilities; it is not a comprehensive answer for the brain.','warning'));
  }
  $('detail').append(recordHeader(n),s.lens==='overview'?overview(n):s.lens==='blockers'?blockersView(n):evidenceView(n));
}
async function getJSON(url){const res=await fetch(url,{cache:'no-store',credentials:'same-origin',signal:AbortSignal.timeout(10000)});if(!res.ok)throw Error('HTTP '+res.status);return res.json();}
async function load(){
  try{
    let graph;try{graph=await getJSON('../graph/graph.json');}catch{graph=await getJSON('../public/graph/graph.json');}
    const [audit,second]=await Promise.all(['results.json','second-check.json'].map(f=>getJSON('../docs/audit/2026-12-23-evidence-audit/'+f).catch(()=>null)));
    await verifyGraph(graph);
    ctx=graphContext(graph,audit,second);
    let restored=null;try{restored=JSON.parse(sessionStorage.getItem(key)||'null');}catch{}
    if(validateSession(ctx,restored)){session=restored;render();status('Restored local session on the same graph snapshot.');}
    else {session={history:[initialState(ctx)],actions:[],cursor:0};render();ask('What prevents us from reversing brain ageing?');if(restored)status('Graph snapshot or stored state changed. Started a fresh exploration; previous state was not silently migrated.');}
    $('query').disabled=false;$('ask').querySelector('button').disabled=false;
    $('ask').addEventListener('submit',e=>{e.preventDefault();ask($('query').value);$('query').value='';});
    for(const b of document.querySelectorAll('[data-lens]'))b.addEventListener('click',()=>dispatch({type:'lens',lens:b.dataset.lens}));
    $('back').addEventListener('click',()=>{if(session.cursor>0){session.cursor--;save();render();status('Restored previous exploration.');}});
    $('forward').addEventListener('click',()=>{if(session.cursor<session.history.length-1){session.cursor++;save();render();status('Restored next exploration.');}});
    $('reset').addEventListener('click',reset);
  }catch{status('The canonical graph is unavailable or invalid. No scientific record will be generated. Reload to try again.');$('query').disabled=true;$('ask').querySelector('button').disabled=true;}
}
load();
