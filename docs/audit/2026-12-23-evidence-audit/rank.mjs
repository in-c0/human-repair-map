#!/usr/bin/env node
/* Preregistered ranking of claim records for the 2026-12-23 evidence audit.
 * Reads records/graph only. No source is opened. Usage: node docs/audit/2026-12-23-evidence-audit/rank.mjs [--json] */
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
const ROOT = new URL("../../../records/graph/", import.meta.url).pathname;
const load = (d) => readdirSync(join(ROOT, d)).filter((f) => f.endsWith(".json")).map((f) => JSON.parse(readFileSync(join(ROOT, d, f), "utf8")));
const claims = load("claims"), caps = load("capabilities"), goals = load("goals");
const nodes = new Map([...caps, ...goals].map((n) => [n.id, n]));
// ENABLES: requirement -> dependents (goal.requires / capability.requires groups; goal.parent counts as a dependent edge too)
const up = new Map();
const add = (a, b) => { if (!up.has(a)) up.set(a, new Set()); up.get(a).add(b); };
for (const n of nodes.values()) {
  for (const g of n.requires || []) for (const id of [...(g.all || []), ...(g.any || [])]) add(id, n.id);
  if (n.type === "goal" && n.parent) add(n.id, n.parent);
}
const reach = (starts) => { const seen = new Set(); const q = [...starts]; while (q.length) { const x = q.pop(); for (const y of up.get(x) || []) if (!seen.has(y) && !starts.includes(y)) { seen.add(y); q.push(y); } } return seen; };
const RUNG = { L0: 0, L1: 1, L2: 2, L3: 3, L4: 4, L5: 5 };
const rows = claims.map((c) => {
  const direct = (c.supports || []).length;
  const trans = reach(c.supports || []).size;
  const edges = (c.contradicts || []).length + (c.replicates || []).length;
  const rung = RUNG[c.rung];
  const determines = (c.supports || []).filter((id) => nodes.get(id)?.grade?.rung === c.rung).length; // claim rung equals the grade it supports
  const groups = c.replication?.independentGroups ?? 0;
  const single = groups <= 1 ? 2 : 0;
  const human = /human/i.test(c.context?.species || "") && !/cells/i.test(c.context?.species || "");
  const clinical = human ? (c.measurement?.measured === "function" ? 3 : 2) : 0;
  const score = 3 * rung + 2 * direct + Math.min(trans, 10) + 2 * determines + edges + single + clinical;
  return { id: c.id, rung: c.rung, direct, transitive: trans, determines, edges, independentGroups: groups, single, clinical, score, sources: c.evidence.map((e) => e.source) };
}).sort((a, b) => b.score - a.score || b.rung.localeCompare(a.rung) || a.id.localeCompare(b.id));
rows.forEach((r, i) => (r.rank = i + 1));
if (process.argv.includes("--json")) console.log(JSON.stringify(rows, null, 2));
else { console.log("| rank | claim | rung | direct | transitive | determines grade | edges | indep. groups | clinical | score |\n|---:|---|---|---:|---:|---:|---:|---:|---:|---:|"); for (const r of rows) console.log(`| ${r.rank} | \`${r.id.replace("hrm:claim/", "")}\` | ${r.rung} | ${r.direct} | ${r.transitive} | ${r.determines} | ${r.edges} | ${r.independentGroups} | ${r.clinical} | ${r.score} |`); }
