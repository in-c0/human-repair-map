// Optional smoke test on a disposable host using public graph records only.
import {world} from '../content/fast/world.mjs';
import {contract,empty,admit} from '../content/fast/contract.mjs';
import {compose} from '../content/fast/compose.mjs';
import {readFileSync} from 'node:fs';
const w=await world(JSON.parse(readFileSync('public/graph/graph.json')));
const models=['qwen2.5:0.5b','smollm2:1.7b'];
const installed=(await (await fetch('http://127.0.0.1:11434/api/tags')).json()).models;
console.log(installed.map(m=>[m.name,m.digest]));
let s=empty(w);
for (const text of ['What prevents us from reversing brain ageing?', 'Compare evidence', 'Human studies only']) {
  const action={type:'ask',text};
  const spec=contract(w,s,action);
  const start=performance.now();
  try {
    const plan=await compose(spec,s,action,models,AbortSignal.timeout(30000));
    s=admit(spec,plan);
    console.log(text, 'accepted',s.blocks,s.filter,Math.round(performance.now()-start),'ms');
  }catch(e){
    console.error(text,'retained revision',s.revision,e.message,Math.round(performance.now()-start),'ms');
    process.exitCode=1;
    if(!s.revision)break;
  }
}
