/* Genesis build tests. `node scripts/test-genesis.mjs` — exits non-zero on any failure.

   Each case copies the repo's records/schema/ontology/scripts into a temporary
   directory, swaps in ONE fixture as records/genesis/<species>.json, and runs the
   real scripts/build.mjs there. Nothing under records/ in the repo is touched, and
   the feline-anchor case brings its own fixture record, so it does not depend on
   any feline record existing.

   The charter's negative test (programme/genesis/CHARTER.md): a requirement with
   no anchor renders as a gap and fails the build if marked satisfied. */

import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const FIX = path.join(root, "scripts", "fixtures", "genesis");
const NOTICE = "Genesis is a conceptual future technology. No Genesis system exists. This view lists what such a system would require and what exists today.";

let n = 0, failed = 0;
const ok = (cond, msg) => { n++; if (!cond) { failed++; console.error("  ✕ " + msg); } else console.log("  ✓ " + msg); };

function run(fixture, species, extra = []) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "hrm-genesis-"));
  for (const d of ["records", "schema", "ontology", "scripts"]) fs.cpSync(path.join(root, d), path.join(dir, d), { recursive: true });
  for (const d of ["content", path.join("mcp", "src"), path.join("public", "graph")]) fs.mkdirSync(path.join(dir, d), { recursive: true });
  fs.rmSync(path.join(dir, "records", "genesis"), { recursive: true, force: true });
  fs.mkdirSync(path.join(dir, "records", "genesis"), { recursive: true });
  fs.copyFileSync(path.join(FIX, fixture), path.join(dir, "records", "genesis", `${species}.json`));
  for (const e of extra) fs.copyFileSync(path.join(FIX, "extra", e), path.join(dir, "records", "graph", "capabilities", e));
  const r = spawnSync(process.execPath, [path.join(dir, "scripts", "build.mjs")], { encoding: "utf8" });
  const viewPath = path.join(dir, "public", "graph", `genesis-${species}.json`);
  const view = fs.existsSync(viewPath) ? JSON.parse(fs.readFileSync(viewPath, "utf8")) : null;
  const wroteGraph = fs.existsSync(path.join(dir, "public", "graph", "graph.json"));
  fs.rmSync(dir, { recursive: true, force: true });
  return { status: r.status, out: r.stdout + r.stderr, view, wroteGraph };
}

console.log("Genesis — negative tests (the build must reject these)");
{
  const a = run("no-anchor-marked-satisfied.json", "human");
  ok(a.status !== 0, "(a) requirement with no anchor marked satisfied → build exits non-zero");
  ok(/fixture-no-anchor-marked-satisfied.*hand-written "status"/.test(a.out), '(a) the error names the requirement and the hand-written "status" field');
  ok(/fixture-no-anchor-satisfied-flag.*hand-written "satisfied"/.test(a.out), '(a) a hand-written "satisfied" flag is rejected too');
  ok(!a.view && !a.wroteGraph, "(a) nothing is emitted when the build rejects");

  const b = run("dangling-anchor.json", "human");
  ok(b.status !== 0, "(b) dangling anchor id → build exits non-zero");
  ok(/fixture-dangling-anchor.*hrm:capability\/fixture-record-that-does-not-exist.*does not exist/.test(b.out), "(b) the error names the missing record");

  const c = run("feline-anchor-in-human-graph.json", "human", ["fixture-feline-capability.json"]);
  ok(c.status !== 0, "(c) feline-species anchor in the human graph → build exits non-zero");
  ok(/fixture-feline-anchor.*NCBITaxon:9685.*NCBITaxon:9606/.test(c.out), "(c) the error names both species");

  const e = run("overclaim-prose.json", "human");
  ok(e.status !== 0 && !e.view, "(e) overclaim or status written as prose → build exits non-zero and emits nothing");
  ok(/fixture-fact-not-requirement.*must begin/.test(e.out), "(e) a statement phrased as a fact about a Genesis system is rejected");
  ok(/fixture-planned.*dates, validates or asserts/.test(e.out), "(e) a planned decade is rejected");
  ok(/fixture-proven.*dates, validates or asserts/.test(e.out), "(e) 'clinically proven' and a named Genesis device are rejected");
  ok(/fixture-clinical-use.*dates, validates or asserts/.test(e.out), "(e) 'in routine clinical use' is rejected");
  ok(/fixture-note-status.*note states a status in prose/.test(e.out), "(e) a status written in a note is rejected");
  ok(/fixture-question-date.*openQuestion dates/.test(e.out), "(e) a date in an openQuestion is rejected");

  const d = run("human-anchor-in-feline-graph.json", "feline");
  ok(d.status !== 0, "(d) human-programme anchor in the feline graph → build exits non-zero");
  ok(/fixture-human-anchor.*NCBITaxon:9606.*NCBITaxon:9685/.test(d.out), "(d) the error names both species");
}

console.log("Genesis — computed view (the build must accept this and compute, not copy)");
{
  const v = run("valid-with-gap.json", "human");
  ok(v.status === 0, "valid fixture builds");
  const view = v.view || { totals: {}, requirements: [] };
  const req = (slug) => view.requirements.find((r) => r.id === `hrm:genesis/human/${slug}`) || { status: {}, anchorCounts: {} };
  ok(view.notice === NOTICE, "the view carries the fixed conceptual-technology sentence");
  ok(view.totals.requirements === 5 && view.totals.gaps === 1, "totals at the top: 5 requirements, 1 gap");
  ok(view.totals.placeholderOnly === 1, "totals: 1 requirement rests only on grid-derived placeholders");
  ok(view.totals.anchorsHumanReviewed === 0, "totals: human-reviewed anchors shown as zero");
  ok(req("fixture-gap").status.weakest === "gap" && req("fixture-gap").anchors.length === 0, "a requirement with no anchor renders as a gap");
  ok(req("fixture-weakest-rung").status.weakest === "L1", "weakest anchor decides: L5 + L1 → L1");
  ok(req("fixture-weakest-rung").anchorCounts.placeholder === 1 && req("fixture-weakest-rung").anchorCounts.handAuthored === 1, "placeholder and hand-authored anchors are counted separately");
  ok(req("fixture-placeholder-only").placeholderOnly === true && req("fixture-placeholder-only").status.weakest === "L5", "placeholder-only requirement is flagged, with its rung");
  ok(req("fixture-open-question").status.weakest === "open-question", "an open question is the weakest anchor: L5 + open question → open-question");
  ok(req("fixture-ungraded").status.weakest === "ungraded", "an ungraded capability sits below every rung: L5 + ungraded → ungraded");
  ok(view.requirements.length === 5 && view.requirements.every((r) => r.review && r.review.humanReviewed === 0), "every requirement reports zero human-reviewed anchors");
}

console.log(`\n${n - failed}/${n} passed`);
process.exit(failed ? 1 : 0);
