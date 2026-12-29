import {project,title,requires,concepts,tokens,unique} from './world.mjs';

const el=(tag,text,cls)=>{
  const n=document.createElement(tag);
  if(text!=null)n.textContent=text;
  if(cls)n.className=cls;
  return n;
};
function record(n,label=title(n)) {
  const a=el('a',label);
  a.href='#/node/'+n.id.slice(4);
  return a;
}
const labels={requirements:'What repair would require',questions:'Unresolved questions',comparison:'Compare the evidence',
  sources:'Sources by publication year',evidence:'What the studies measured',conflicts:'Conflicting evidence',matches:'Matching records'};
const filters={human:'Human studies only',animal:'Animal studies only',all:'All study populations'};
const state=n=>n.review?.state||'Review unspecified';
function citation(source){
  const a=el('a',source.citation||title(source));
  const url=source.url||'';
  if(/^https:\/\/(?:doi\.org|pubmed\.ncbi\.nlm\.nih\.gov|clinicaltrials\.gov|www\.fda\.gov)\//i.test(url)){
    a.href=url;a.target='_blank';a.rel='noopener noreferrer';
  }else return record(source);
  return a;
}
function audit(c,checks){
  const box=el('div',null,'fp-audit');
  const first=checks[0]?.get(c.id), second=checks[1]?.get(c.id);
  const humanize=v=>v?.replaceAll('_',' ').toLowerCase()||'unavailable';
  const file=el('a','AI audit · 23 Dec 2026');
  file.href='https://github.com/in-c0/human-repair-map/tree/eb4790c697a2d6bd9db1694e9abe511e1272b9f4/docs/audit/2026-12-23-evidence-audit';
  file.target='_blank';file.rel='noopener noreferrer';
  box.append(file,document.createTextNode(' · Source fidelity '+humanize(first?.verdicts?.sourceFidelity?.verdict)+
    ' · Interpretation '+humanize(first?.verdicts?.interpretation?.verdict)+' · Second check '+humanize(second?.blindVerdict?.sourceFidelity)));
  if(first?.proposedCorrection)box.append(el('p','Proposed correction — '+first.proposedCorrection));
  return box;
}
function study(c,w,checks,detailed) {
  const row=el('div',null,'fp-study');
  const description=el('div');
  description.append(el('small',[c.context?.species,c.rung,state(c)].filter(Boolean).join(' · ')),
    el('h4',c.measurement?.endpoint||'Endpoint unspecified'),el('p',c.context?.model));
  const support=el('div');
  for(const ev of c.evidence||[]){
    const src=w.nodes.get(ev.source);
    if(!src)continue;
    const line=el('p');line.append(citation(src),document.createTextNode(' · '+(ev.locator||'No locator')));
    support.append(line);
  }
  support.append(record(c,c.id));
  const caveat=el('div');
  if(w.hash==='39fda69f916fefd9b24af8899a006ac212f734dfec1bafd2cb764136748bd006')caveat.append(audit(c,checks));
  else caveat.append(el('p','No audit linked to this snapshot.'));
  if(detailed){
    const detail=el('details');
    detail.append(el('summary','Read the recorded assertion'),el('p',c.statement));
    caveat.append(detail);
  }
  row.append(description,support,caveat);
  return row;
}
export function render(w,s,checks) {
  const v=project(w,s);
  const out=el('div');
  const heading=el('header');
  heading.append(el('small',w.snapshot+'   /   '+w.hash.slice(0,12)+'   /   '+filters[s.filter]+' · evidence filter'),
    el('h2',s.topic));
  if(s.aspect)heading.append(el('p','Safety and risks · The linked questions and study endpoints below cannot establish overall safety.', 'fp-limit'));
  if(s.focus)heading.append(el('p','Focus · '+title(w.nodes.get(s.focus))));
  const words=concepts(s.topic);
  const direct=v.roots.some(n=>n.type==='goal'&&words.every(x=>tokens(title(n)).includes(x)));
  if(!direct)heading.append(el('p','Coverage gap — no exact goal match in this selection. These related records address parts of the question.', 'fp-limit'));
  heading.append(el('p','Research map · '+v.claims.length+' of '+v.relevant.length+' linked claims in scope. AI-proposed records are unreviewed. Study results do not establish the larger goal.','fp-note'));
  out.append(heading);
  const body=el('div',null,'fp-layout');
  const focus=(n)=>{
    const b=el('button','Focus');b.type='button';b.dataset.focus=n.id;
    b.setAttribute('aria-label','Focus on '+title(n));return b;
  };
  for(const block of s.blocks) {
    const section=el('section');section.dataset.block=block;section.append(el('h3',labels[block]));
    if(block==='questions'){
      for(const n of v.questions){
        const row=el('div',null,'fp-row');
        row.append(record(n),el('small',state(n)),focus(n));section.append(row);
      }
    }
    if(block==='matches')for(const n of v.roots){
      const row=el('div',null,'fp-row');row.append(record(n),el('small',state(n)),focus(n));section.append(row);
    }
    if(block==='requirements'){
      const displayed=new Set();
      const add=n=>{
        if(!n)return;
        displayed.add(n.id);
        const row=el('div',null,'fp-row');
        row.append(record(n),el('small',[n.grade?.rung||'Ungraded',n.grade?.measured,state(n)].filter(Boolean).join(' · ')),focus(n));section.append(row);
      };
      for(const n of v.rows.filter(n=>requires(n).length)){
        const group=el('h4');group.append(record(n));section.append(group);
        for(const g of n.requires){
          section.append(el('small',g.all?'All required':'One alternative required'));
          (g.all||g.any).forEach(id=>add(w.nodes.get(id)));
        }
      }
      const rest=v.capabilities.filter(n=>!displayed.has(n.id));
      if(rest.length)section.append(el('h4','Related capabilities'));
      rest.forEach(add);
    }
    if(block==='comparison'||block==='evidence'){
      for(const c of v.claims)section.append(study(c,w,checks,block==='evidence'));
    }
    if(block==='conflicts'){
      for(const c of v.conflicts){
        if(v.claims.includes(c))section.append(study(c,w,checks,true));
        else section.append(el('p','A contrary record falls outside the evidence filter.'));
        for(const id of c.contradicts||[]){
          const target=w.nodes.get(id);if(!target)continue;
          const p=el('p','Challenges ');p.append(record(target));section.append(p);
        }
      }
    }
    if(block==='sources')for(const n of v.sources){
      const row=el('div',null,'fp-source');const info=el('div');
      info.append(citation(n),el('p',n.title),record(n,'Source record'));
      row.append(el('span',n.year||'—'),info);section.append(row);
    }
    if(section.childElementCount===1)section.append(el('p','No linked records for this view. Coverage is incomplete.'));
    body.append(section);
  }
  out.append(body);
  const nav=el('div',null,'fp-tools');
  for(const prompt of unique(['Compare evidence','Human studies only','Include animal studies again','Sources by year','Open questions','Show conflicts','Matching records'])){
    const b=el('button',prompt);b.type='button';b.dataset.ask=prompt;nav.append(b);
  }
  out.insertBefore(nav,body);
  return out;
}
