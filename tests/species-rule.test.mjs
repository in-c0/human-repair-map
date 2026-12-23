/* Negative test for the species rule (programme/feline/CHARTER.md, acceptance check 2).

   The fixtures under tests/fixtures/species/ are NOT records: they are never read
   by scripts/build.mjs from where they sit. For each case this test copies
   records/, schema/, ontology/ and scripts/ into a temporary directory, drops the
   case's fixture files into that copy's records/graph/, and runs the copy's own
   scripts/build.mjs. The real records and the real generated files are untouched.

   A "reject" case passes only if the build exits non-zero AND names the species
   rule as the reason, so a build that fails for an unrelated reason (a schema
   error, a dangling reference) cannot make this test green by accident.

   node tests/species-rule.test.mjs — exits non-zero on any failing assertion. */

import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const fixtures = path.join(root, "tests", "fixtures", "species");
let n = 0, failed = 0;
const ok = (cond, msg) => { n++; if (!cond) { failed++; console.error("  ✕ " + msg); } else console.log("  ✓ " + msg); };

function sandbox(caseDir) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "hrm-species-"));
  for (const d of ["records", "schema", "ontology", "scripts"]) fs.cpSync(path.join(root, d), path.join(tmp, d), { recursive: true });
  for (const d of ["content", path.join("mcp", "src"), path.join("public", "graph")]) fs.mkdirSync(path.join(tmp, d), { recursive: true });
  if (caseDir) {
    for (const kind of fs.readdirSync(caseDir, { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name)) {
      for (const f of fs.readdirSync(path.join(caseDir, kind))) {
        const to = path.join(tmp, "records", "graph", kind, f);
        if (fs.existsSync(to)) throw new Error(`fixture ${kind}/${f} collides with a real record`);
        fs.copyFileSync(path.join(caseDir, kind, f), to);
      }
    }
  }
  const r = spawnSync(process.execPath, [path.join(tmp, "scripts", "build.mjs")], { encoding: "utf8" });
  fs.rmSync(tmp, { recursive: true, force: true });
  return { status: r.status, out: (r.stdout || "") + (r.stderr || "") };
}

console.log("species rule");
const base = sandbox(null);
ok(base.status === 0, "control: the unmodified records build in the sandbox (so a later failure is caused by the fixture)");

const SPECIES_RULE = /species rule/i;
for (const name of fs.readdirSync(fixtures).sort()) {
  const dir = path.join(fixtures, name);
  if (!fs.statSync(dir).isDirectory()) continue;
  const spec = JSON.parse(fs.readFileSync(path.join(dir, "case.json"), "utf8"));
  const r = sandbox(dir);
  const lines = r.out.split("\n").filter((l) => /✕/.test(l));
  if (spec.expect === "reject") {
    ok(r.status !== 0, `${name}: build exits non-zero — ${spec.why}`);
    ok(lines.length > 0 && lines.every((l) => SPECIES_RULE.test(l)), `${name}: every reported problem is the species rule (${lines.length} problem line(s))`);
  } else {
    ok(r.status === 0, `${name}: build passes — ${spec.why}` + (r.status ? "\n" + lines.join("\n") : ""));
  }
}

console.log(`\n${n - failed}/${n} passed`);
process.exit(failed ? 1 : 0);
