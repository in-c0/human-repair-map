import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {world,project} from '../content/fast/world.mjs';
import {contract,admit,replay,fresh,empty,commit,rebase} from '../content/fast/contract.mjs';
import {compose,localPlan} from '../content/fast/compose.mjs';
const graph=JSON.parse(readFileSync('public/graph/graph.json'));
const w=await world(graph);
const ask=text=>({type:'ask',text});
const topic=ask('What prevents us from reversing brain ageing?');
const spec=contract(w,empty(w),topic),plan=localPlan(spec),start=fresh(w);
const first=commit(start,start,topic,spec,plan);
const step=(prev,action)=>{
  const next=contract(w,prev.state,action);
  return commit(prev.log,prev.log,action,next,localPlan(next));
};
test('canonical graph, programme boundary, digest failure',async()=>{
  assert.equal(w.nodes.size,326);
  const bad=structuredClone(graph);bad.nodes[1].name='changed';
  await assert.rejects(world(bad));
  assert.throws(()=>step(first,ask('show feline studies')));
  assert.throws(()=>step(first,{type:'focus',id:'hrm:goal/skin-immediate-stabilisation'}));
});
test('filter restoration, contextual follow-up and chronology',()=>{
  const mixed=step(first,ask('Compare evidence'));
  const clinical=step(mixed,ask('Human studies only'));
  const safety=step(clinical,ask('What about safety?'));
  assert.deepEqual(safety.state.ids,first.state.ids);
  assert.equal(project(w,safety.state).claims.length,1);
  const animal=step(safety,ask('Animal studies only'));
  assert.equal(project(w,animal.state).claims.length,2);
  const again=step(animal,ask('Include animal evidence again and compare it with the human studies.'));
  assert.deepEqual(project(w,again.state),project(w,mixed.state));
  const years=step(again,ask('Sources by year'));
  assert.deepEqual(project(w,years.state).sources.map(n=>n.year),[2016,2020,2021]);
  assert.equal(project(w,step(years,ask('Open questions')).state).questions.length,5);
});
test('back, divergent branch and invalid saved history',()=>{
  const a=step(first,ask('Compare evidence'));
  const back={...a.log,cursor:1};
  const branch=step({log:back,state:replay(w,back)},ask('Show conflicts'));
  assert.equal(branch.log.steps.length,2);
  assert.deepEqual(replay(w,branch.log),branch.state);
  assert.notDeepEqual(branch.state.blocks,a.state.blocks);
  const broken=structuredClone(branch.log);broken.steps[1].plan.blocks=['sources'];
  assert.throws(()=>replay(w,broken));
  assert.throws(()=>commit(branch.log,start,topic,spec,plan));
});
test('model calls, veto, malformed and out-of-scope suggestions',async()=>{
  let calls=[];
  const verdict={scopePreserved:true,relevant:true,limitsVisible:true};
  const pair=['one','two'];
  const run=(p,v,models=pair)=>compose(spec,empty(w),topic,models,undefined,async name=>{
    calls.push(name);return name==='one'?p:v;
  });
  assert.deepEqual(await run(plan,verdict),plan);assert.deepEqual(calls,pair);
  for(const v of [null,{...verdict,relevant:false},{...verdict,html:'untrusted'}])await assert.rejects(run(plan,v));
  for(const p of [{blocks:['sources']},{...plan,html:'untrusted'},{blocks:['questions','questions']},{blocks:['<script>']}])
    await assert.rejects(run(p,verdict));
  await assert.rejects(run(plan,verdict,['one','one']));
  assert.equal(first.log.cursor,1);
});
test('synthetic conflict cannot be silently filtered from a plan',()=>{
  const record=structuredClone(spec.view.claims[0]);
  record.contradicts=[first.state.ids[0]];
  const conflict=contract({...w,claims:[record]},empty(w),topic);
  assert.ok(conflict.required.includes('conflicts'));
  assert.throws(()=>admit(conflict,plan));
  assert.ok(admit(conflict,localPlan(conflict)).blocks.includes('conflicts'));
});
test('new snapshot, new evidence projection, no reused review',async()=>{
  const next=structuredClone(graph);
  const clinical=step(first,ask('Only human studies'));
  const id=project(w,clinical.state).claims[0].id;
  next.nodes.find(n=>n.id===id).measurement.endpoint='fixture only';
  next.manifest.contentHash=createHash('sha256').update(JSON.stringify(next.nodes)).digest('hex');
  const v=await world(next);
  assert.throws(()=>replay(v,clinical.log));
  const updated=rebase(v,clinical.log,localPlan);
  assert.equal(updated.state.filter,'human');
  assert.equal(updated.log.hash,v.hash);
  assert.equal(project(v,updated.state).claims[0].measurement.endpoint,'fixture only');
  assert.notEqual(project(w,clinical.state).claims[0].measurement.endpoint,'fixture only');
  assert.throws(()=>rebase(v,commit(start,start,topic,spec,plan,'models').log,localPlan));
});
test('report warm planner, projection and commit duration on this host',()=>{
  const t=[];
  for(let j=0;j<250;j++){
    const a=performance.now();
    const s=contract(w,empty(w),topic);
    commit(start,start,topic,s,localPlan(s));
    t.push(performance.now()-a);
  }
  t.sort((a,b)=>a-b);
  console.log('milliseconds, p50',t[124].toFixed(2),'p95',t[237].toFixed(2));
});
