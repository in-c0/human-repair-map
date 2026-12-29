// Real SQLite and Worker fetch handler. No network or production data.
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import worker from './src/index.js';
import {createStore} from './src/store.js';
import {MANIFEST} from './src/graph.js';
const sql=new DatabaseSync(':memory:');
sql.exec(readFileSync(new URL('./schema.sql',import.meta.url),'utf8'));
sql.exec(readFileSync(new URL('./analytics.sql',import.meta.url),'utf8'));
const db={
  prepare(query){
    const fn=(args=[])=>({
      bind:(...values)=>fn(values),
      execute(){return sql.prepare(query).run(...args)},
      async all(){return {results:sql.prepare(query).all(...args)}},
      async first(){return sql.prepare(query).get(...args)}
    });return fn();
  },
  async batch(stmts){
    sql.exec('BEGIN IMMEDIATE');
    try {const r=stmts.map(s=>s.execute());sql.exec('COMMIT');return r;}
    catch(e){sql.exec('ROLLBACK');throw e;}
  }
};
const env={DB:db};
const context={waitUntil(){throw Error('Unexpected background tracking')}};
const call=(path,body)=>worker.fetch(new Request('https://humanrepairmap.com'+path,{
  method:body?'POST':'GET',headers:{'Content-Type':'application/json','X-HRM-Client-ID':'test-id','User-Agent':'test-private'},...(body?{body:JSON.stringify(body)}:{})
}),env,context);
const subject='hrm:capability/cutaneous-sensory-reinnervation';
const proposal=i=>({record_id:subject,kind:'question',summary:'Fixture '+i,rationale:'Isolated local test only',proposer:'test-'+i,base_hash:MANIFEST.contentHash});
const before=await call('/api/analytics');
assert.equal(before.status,410);
assert.equal((await call('/api/analytics/dashboard')).status,410);
assert.equal((await call('/mcp',{jsonrpc:'2.0',id:1,method:'tools/list'})).status,200);
assert.equal((await call('/api/graph/manifest')).status,200);
assert.equal((await call('/api/proposals',proposal(0))).status,201);
const store=createStore(db);
const concurrent=await Promise.allSettled(Array.from({length:12},(_,i)=>store.submitProposal(proposal(i+1))));
const accepted=concurrent.filter(r=>r.status==='fulfilled'&&r.value.ok).length;
assert.ok(accepted>=2);
assert.equal(sql.prepare('SELECT COUNT(*) n FROM events').get().n,1+accepted);
assert.equal(sql.prepare('SELECT COUNT(*) n FROM proposals').get().n,1+accepted);
assert.equal((await store.verify()).intact,true);
assert.equal(sql.prepare('SELECT COUNT(*) n FROM acquisition_daily').get().n,0);
const count=sql.prepare('SELECT COUNT(*) n FROM events').get().n;
sql.exec("CREATE TRIGGER fail_proposal BEFORE INSERT ON proposals BEGIN SELECT RAISE(ABORT,'fixture'); END");
await assert.rejects(store.submitProposal(proposal(99)));
assert.equal(sql.prepare('SELECT COUNT(*) n FROM events').get().n,count);
assert.equal((await store.verify()).intact,true);
console.log('SQLite atomic batch + retry: '+accepted+'/12 accepted; remaining failed safely. No orphan rows, intact hash chain, injected rollback, no telemetry rows. PASS');
