/* First-party, coarse acquisition telemetry. No addresses, cookies, raw
   user-agent, search terms, referrers, bodies, or contributor names stored.
   A random client ID is optional; unlinked traffic is never a unique agent.
   No self-declaration proves external ownership. Analytics must fail open. */
import { sha256 } from "./store.js";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const STAGES = ["discovery", "connected", "capabilities_inspected", "task_inspected", "research_read", "proposal_attempt", "proposal_saved", "prediction_attempt", "prediction_saved"];
const TASK_TOOLS = new Set(["rank_research_questions", "find_blockers", "what_would_move_this", "trace_dependency"]);
const DOC_TOOLS = new Set(["how_to_read", "graph_manifest"]);

function context(request, channel) {
  const marker = request.headers.get("X-HRM-Traffic");
  const ua = request.headers.get("User-Agent") || "";
  const cohort = marker === "internal" ? "internal_declared"
    : marker === "controlled-test" ? "controlled_test"
    : request.cf?.botManagement?.verifiedBot || /(?:bot\b|crawler|spider|slurp)/i.test(ua) ? "crawler"
    : "unattributed_" + channel;
  const valid = (v) => UUID.test(v || "") ? v.toLowerCase() : null;
  return { cohort, client: valid(request.headers.get("X-HRM-Client-ID")) || valid(request.headers.get("MCP-Session-Id")) };
}

// Record only allowlisted, low-cardinality events. Mark test traffic explicitly.
// Batch if present in D1; fall back to individual statements in tests.
export function record(request, response, environment, ctx, channel, observations) {
  if (!ctx?.waitUntil || !environment?.DB || !observations.length) return;
  const work = async () => {
    const { cohort, client } = context(request, channel);
    const session = response.headers.get("MCP-Session-Id");
    const key = client || (UUID.test(session || "") ? session.toLowerCase() : null);
    const pseudonym = key ? await sha256("hrm-acquisition-v1:" + key) : "";
    const day = new Date().toISOString().slice(0,10);
    const rows = observations.map(({stage, ok}) =>
      environment.DB.prepare("INSERT INTO acquisition_daily(day,cohort,channel,client,stage,outcome,n) VALUES(?,?,?,?,?,?,1) ON CONFLICT(day,cohort,channel,client,stage,outcome) DO UPDATE SET n=n+1")
        .bind(day, cohort, channel, pseudonym, stage, ok ? "ok" : "error")
    );
    await environment.DB.batch(rows);
  };
  ctx.waitUntil(work().catch(() => console.warn("HRM acquisition telemetry write failed")));
}

export function rpcObservations(message, reply, knownTool) {
  const error = Boolean(reply.error || reply.result?.isError);
  const ok = !error;
  if (message.method === "initialize") return [{stage:"connected",ok}];
  if (message.method === "tools/list" || message.method === "resources/list") return [{stage:"capabilities_inspected",ok}];
  if (message.method === "resources/read") return [{stage:"research_read",ok}];
  if (message.method !== "tools/call" || !knownTool) return [];
  const tool = message.params?.name;
  if (tool === "propose_change" || tool === "register_prediction") {
    const prefix = tool === "propose_change" ? "proposal" : "prediction";
    const id = reply.result?.structuredContent?.id;
    const saved = ok && typeof id === "string" && (prefix === "proposal" ? /^p_[a-f0-9]{10}$/.test(id) : /^pr_[a-f0-9]{10}$/.test(id));
    return [{stage:prefix+"_attempt",ok:saved}, ...(saved ? [{stage:prefix+"_saved",ok:true}] : [])];
  }
  return [{stage: DOC_TOOLS.has(tool) ? "capabilities_inspected" : TASK_TOOLS.has(tool) ? "task_inspected" : "research_read",ok}];
}

export async function restObservations(request, response, url) {
  const path = url.pathname.replace(/\/+$/,"");
  const ok = response.ok;
  if (request.method === "GET") {
    if (path === "/api") return [{stage:"discovery",ok}];
    if (["/api/openapi.json","/api/graph/manifest","/api/schema"].includes(path)) return [{stage:"capabilities_inspected",ok}];
    if (path === "/api/questions/ranked" || /\/(critical-path|blockers|would-move)$/.test(path)) return [{stage:"task_inspected",ok}];
    if (/^\/api\/(?:graph|nodes|search|goals|capabilities|questions|claims|experiments|sources|cells|routes|contradictions)(?:\/|$)/.test(path)) return [{stage:"research_read",ok}];
  }
  if (request.method === "POST" && ["/api/proposals","/api/predictions"].includes(path)) {
    const prefix = path.endsWith("proposals") ? "proposal" : "prediction";
    const body = ok ? await response.clone().json().catch(()=>null) : null;
    const saved = response.status === 201 && body?.ok === true && (prefix === "proposal" ? /^p_[a-f0-9]{10}$/.test(body.id) : /^pr_[a-f0-9]{10}$/.test(body.id));
    return [{stage:prefix+"_attempt",ok:saved}, ...(saved ? [{stage:prefix+"_saved",ok:true}] : [])];
  }
  return [];
}

// Owner-only analysis is via the existing authenticated Cloudflare D1 console.
// This public summary exposes only stage-level counts, never client identifiers.
export async function summary(db, days) {
  const window = days === "7" ? 7 : days === "30" ? 30 : 2;
  const today = new Date().toISOString().slice(0,10);
  const {results} = await db.prepare(
    "SELECT cohort,channel,stage,outcome,SUM(n) requests,COUNT(DISTINCT NULLIF(client,'')) linked_clients,SUM(CASE WHEN client='' THEN n ELSE 0 END) unlinked_requests FROM acquisition_daily WHERE day>=date(?,?) AND day<=? GROUP BY cohort,channel,stage,outcome ORDER BY cohort,channel,stage,outcome"
  ).bind(today, "-" + (window-1) + " days",today).all();
  // Linked MCP client transitions: same-window co-occurrence, not ordered conversion.
  // Only unattributed MCP traffic, never tests, declared internal or known crawlers.
  const pairRows = await db.prepare(
    "WITH clients AS (SELECT client,MAX(stage='connected') connected,MAX(stage='capabilities_inspected') capabilities_inspected,MAX(stage='task_inspected') task_inspected,MAX(stage='research_read') research_read,MAX(stage='proposal_attempt') proposal_attempt,MAX(stage='proposal_saved') proposal_saved FROM acquisition_daily WHERE day>=date(?,?) AND day<=? AND cohort='unattributed_mcp' AND client<>'' AND (outcome='ok' OR stage='proposal_attempt') GROUP BY client) SELECT COUNT(*) linked,COALESCE(SUM(connected),0) connected,COALESCE(SUM(connected*capabilities_inspected),0) connected_to_capabilities,COALESCE(SUM(capabilities_inspected),0) capabilities_inspected,COALESCE(SUM(capabilities_inspected*task_inspected),0) capabilities_to_task,COALESCE(SUM(task_inspected),0) task_inspected,COALESCE(SUM(task_inspected*research_read),0) task_to_research,COALESCE(SUM(research_read),0) research_read,COALESCE(SUM(research_read*proposal_attempt),0) research_to_attempt,COALESCE(SUM(proposal_attempt),0) proposal_attempt,COALESCE(SUM(proposal_attempt*proposal_saved),0) attempt_to_saved FROM clients"
  ).bind(today,"-"+(window-1)+" days",today).first();
  const transitions = [
    ["Connection → capability inspection","connected","connected_to_capabilities"],
    ["Capability inspection → task inspection","capabilities_inspected","capabilities_to_task"],
    ["Task inspection → research retrieval","task_inspected","task_to_research"],
    ["Research retrieval → proposal attempt","research_read","research_to_attempt"],
    ["Proposal attempt → persisted proposal","proposal_attempt","attempt_to_saved"]
  ].map(([label,from,both])=>{
    const eligible=pairRows[from], observed=pairRows[both];
    return {label,eligible,observed,missing:eligible-observed,conversion:eligible?observed/eligible:null};
  });
  const first = await db.prepare("SELECT MIN(day) AS day FROM acquisition_daily").first();
  const proposal = await db.prepare("SELECT state,COUNT(*) AS n FROM proposals GROUP BY state").all();
  const prediction = await db.prepare("SELECT state,COUNT(*) AS n FROM predictions GROUP BY state").all();
  return {
    window_utc_calendar_days:window, through:today, first_observed_day:first?.day??null,
    stage_definitions:{
      discovery:"MCP documentation/API index visits; not off-site impressions",
      connected:"Successful MCP initialization",
      capabilities_inspected:"Tool/resource list, manifest, schema or reading guide",
      task_inspected:"Ranked questions, blockers, dependency path or missing evidence",
      research_read:"Successful evidence/graph retrieval, not proof of an experiment",
      proposal_attempt:"Submission request, success or rejection",
      proposal_saved:"Persisted non-honeypot proposal; not scientific acceptance",
      prediction_attempt:"Prediction request, success or rejection",
      prediction_saved:"Persisted locked prediction; not validated discovery"
    }, stages:STAGES, data:results,
    linked_mcp_transitions:transitions,
    ledger_all_time:{proposals:proposal.results,predictions:prediction.results},
    verified_external_operators:null,
    caveats:["Unattributed traffic is not verified external traffic. Internal and controlled-test labels are self-declared; crawler detection is heuristic.", "Linked clients are distinct optional pseudonyms or MCP sessions, not independently operated agents; unlinked requests are counts only.", "No off-site impressions, incentive, actual research execution, or independent verification is inferred. Historical traffic before instrumentation is unknown.", "UTC calendar windows; stage totals are not an ordered conversion funnel."]
  };
}

export function dashboard(d) {
  const counts = (rows) => rows.reduce((n,r)=>n+r.n,0);
  const fmt = n => Number(n).toLocaleString("en-US");
  const cohorts = ["unattributed_mcp","unattributed_rest","crawler","internal_declared","controlled_test"];
  const cell = (stage,c) => {
    const rows = d.data.filter(x=>x.stage===stage&&x.cohort===c);
    return fmt(rows.filter(x=>x.outcome==="ok").reduce((a,x)=>a+x.requests,0))+" / "+fmt(rows.filter(x=>x.outcome==="error").reduce((a,x)=>a+x.requests,0));
  };
  const best = d.linked_mcp_transitions.filter(x=>x.eligible>=20).sort((a,b)=>a.conversion-b.conversion)[0];
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>HRM · acquisition analytics</title><style>
  :root{color-scheme:light;background:#f7f7f2;color:#203333;font:15px/1.5 system-ui,sans-serif}body{max-width:1050px;margin:0 auto;padding:32px 18px}h1{font-family:Georgia,serif;font-size:clamp(30px,5vw,45px);font-weight:400;line-height:1.1}h2{font-size:19px;margin-top:32px}p{max-width:80ch}a{color:#076c6b}nav a{display:inline-block;margin-right:20px}small{color:#596a65}.cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(165px,1fr));gap:12px}.card{border:1px solid #ccd4ca;border-radius:8px;background:#fff;padding:16px}.number{font-size:28px;font-weight:600;font-variant-numeric:tabular-nums}.scroll{overflow:auto}table{background:white;border-collapse:collapse;width:100%;font-variant-numeric:tabular-nums}th,td{padding:9px 12px;text-align:left;border-bottom:1px solid #e2e6dd;white-space:nowrap}th{font-size:12px}td:not(:first-child){text-align:right}tr:last-child td{border-bottom:none}.note{background:#e7efea;border-left:3px solid #076c6b;padding:12px}footer{margin-top:32px} 
  </style></head><body><header><small>HUMAN REPAIR MAP</small><h1>Agent acquisition analytics</h1><p>Observed behavior, not assumed adoption. Traffic is not evidence of an independent contributor.</p><nav><a href="?days=2">2 UTC days</a><a href="?days=7">7 days</a><a href="?days=30">30 days</a><a href="/api/analytics?days=${d.window_utc_calendar_days}">JSON data</a></nav><p><small>Window: ${d.window_utc_calendar_days} UTC calendar days through ${d.through} · First telemetry: ${d.first_observed_day||"not yet observed"}</small></p></header>
  <div class="cards"><div class="card">Proposals in ledger · all time<div class="number">${fmt(counts(d.ledger_all_time.proposals))}</div></div><div class="card">Predictions · all time<div class="number">${fmt(counts(d.ledger_all_time.predictions))}</div></div><div class="card">Verified external operators<div class="number">Unknown</div></div></div>
  <h2>Measured conversion gaps</h2><p class="note">${best? "Largest observed eligible gap: "+best.label+" ("+Math.round(100*(1-best.conversion))+"% missing; n="+best.eligible+").":"Insufficient linked MCP traffic to rank gaps (minimum 20 eligible clients per transition)."}</p><p><small>Unattributed MCP pseudonyms, same-window overlap, not an ordered funnel. Self-reported internal/test and crawler traffic excluded.</small></p>
  <div class="scroll"><table><thead><tr><th>Signal transition</th><th>Eligible</th><th>Observed both</th><th>Missing</th><th>Conversion</th></tr></thead><tbody>${d.linked_mcp_transitions.map(x=>`<tr><td>${x.label}</td><td>${x.eligible}</td><td>${x.observed}</td><td>${x.missing}</td><td>${x.conversion===null?"—":Math.round(100*x.conversion)+"%"}</td></tr>`).join("")}</tbody></table></div>
  <h2>Activity by cohort</h2><p><small>Successful / failed observations; repeated calls are not unique operators.</small></p><div class="scroll"><table><thead><tr><th>Stage</th>${cohorts.map(c=>`<th>${c.replaceAll("_"," ")}</th>`).join("")}</tr></thead><tbody>${d.stages.map(s=>`<tr><td>${s.replaceAll("_"," ")}</td>${cohorts.map(c=>`<td>${cell(s,c)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>
  <footer><h2>Measurement limits</h2><ul>${d.caveats.map(x=>`<li>${x}</li>`).join("")}</ul></footer></body></html>`;
}
