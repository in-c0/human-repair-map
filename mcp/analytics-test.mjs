// Local integration against real SQLite, not mocked SQL or fabricated evidence.
import assert from "node:assert/strict";
import {DatabaseSync} from "node:sqlite";
import {readFileSync} from "node:fs";
import worker from "./src/index.js";
const sql=new DatabaseSync(":memory:");
sql.exec(readFileSync(new URL("./schema.sql",import.meta.url),"utf8"));
sql.exec(readFileSync(new URL("./analytics.sql",import.meta.url),"utf8"));
const db={
  prepare(query){const fn=(args=[])=>({
    bind:(...values)=>fn(values),
    async all(){return {results:sql.prepare(query).all(...args)}},
    async first(){return sql.prepare(query).get(...args)},
    async run(){return sql.prepare(query).run(...args)}
  });return fn()},
  async batch(stmts){return Promise.all(stmts.map(x=>x.run()))}
};
const env={DB:db};
const ID="12345678-0000-4000-9000-012345678901";
let last;
async function req(path,body,headers={}){
  const jobs=[];
  const request=new Request("https://humanrepairmap.com"+path,{
    method:body?"POST":"GET",
    headers:{"Content-Type":"application/json",...headers},
    ...(body?{body:JSON.stringify(body)}:{})
  });
  const result=await worker.fetch(request,env,{waitUntil(p){jobs.push(p)}});
  await Promise.all(jobs);
  last=result;
  return result.headers.get("content-type")?.includes("json")?result.json():result.text();
}
const rpc=(method,params,headers={})=>req("/mcp",{jsonrpc:"2.0",id:1,method,params},headers);
const h={"X-HRM-Client-ID":ID};
await rpc("initialize",{protocolVersion:"2025-11-25",clientInfo:{name:"private-name",version:"0"}},h);
await rpc("tools/list",{},h);
await rpc("tools/call",{name:"rank_research_questions",arguments:{}},h);
await rpc("tools/call",{name:"get_primary_evidence",arguments:{id:"hrm:capability/cutaneous-sensory-reinnervation"}},h);
await rpc("tools/call",{name:"propose_change",arguments:{record_id:"hrm:capability/cutaneous-sensory-reinnervation",kind:"question",summary:"LOCAL SYNTHETIC TEST",rationale:"Local isolated test only.",proposer:"PRIVATE-NAME"}},h);
await rpc("tools/call",{name:"propose_change",arguments:{record_id:"hrm:capability/cutaneous-sensory-reinnervation",kind:"question",summary:"",rationale:"Rejected."}},h);
await req("/api/proposals",{record_id:"hrm:capability/cutaneous-sensory-reinnervation",kind:"question",summary:"honeypot",rationale:"not real",website:"spam"},{"X-HRM-Traffic":"controlled-test"});
await req("/api",null,{"User-Agent":"ExampleCrawler","X-HRM-Traffic":"internal"});
await req("/api",null,{"User-Agent":"ExampleCrawler"});
await req("/api",null,{});
const summary=await req("/api/analytics");
assert.equal(summary.verified_external_operators,null);
assert.equal(summary.ledger_all_time.proposals[0].n,1);
assert.equal(summary.linked_mcp_transitions[0].eligible,1);
assert.equal(summary.linked_mcp_transitions[0].observed,1);
assert.equal(summary.linked_mcp_transitions.at(-1).observed,1);
const rows=sql.prepare("SELECT * FROM acquisition_daily").all();
assert.equal(rows.filter(x=>x.stage==="proposal_saved").length,1);
assert.equal(rows.filter(x=>x.stage==="proposal_attempt"&&x.outcome==="error").length,2);
assert.equal(rows.find(x=>x.cohort==="crawler").client,"");
assert.equal(rows.find(x=>x.cohort==="unattributed_rest").client,"");
assert.equal(rows.find(x=>x.cohort==="internal_declared").client,"");
assert(!JSON.stringify(rows).includes(ID));
assert(!JSON.stringify(rows).includes("PRIVATE-NAME"));
assert(!JSON.stringify(summary).includes(rows.find(x=>x.client).client));
const page=await req("/api/analytics/dashboard");
assert(page.includes("Insufficient linked MCP traffic"));
assert(page.includes("Verified external operators"));
assert.equal(sql.prepare("SELECT COUNT(*) n FROM events").get().n,1);
console.log("PASS: real SQLite integration; linked cohort, accepted persistence, rejected and honeypot negatives, internal/crawler segregation, no raw identity, dashboard, unchanged ledger.");
