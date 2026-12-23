/* Genesis — a computed view over existing HRM records.

   Genesis is a conceptual future technology. No Genesis system exists. This
   module adds no science: it reads records/genesis/<species>.json (a list of
   requirements, each pointing at existing capability or question records) and
   computes, for each requirement, what those records say today.

   Rules (programme/genesis/CHARTER.md):
   1. Status is computed from the anchors; the weakest anchor decides. A
      requirement with no anchor is a gap. No status is ever hand-written — the
      build rejects a requirement that carries one.
   2. Human and feline are separate graphs over species-separate anchors. An
      anchor of another species is rejected, in either direction.
   3. The open questions behind "Can we restore the body without losing the
      person?" are requirements like any other: with no anchor they are gaps.

   Ordering. records/rubrics.json orders the rungs (ladder: L0 … L5, weakest
   first) and that order is used as is. Two anchor states carry no rung, so the
   rubric does not place them; this module places both below L0, which can only
   make a requirement look weaker, never stronger:
     open-question  an anchor that is an open question — the weakest
     ungraded       a capability whose grade.basis is "ungraded" (it has no rung)
   A resolved or superseded question contributes no rung and does not decide. */

import fs from "node:fs";
import path from "node:path";
import { requiredClosure } from "./graph-analysis.mjs";

export const NOTICE = "Genesis is a conceptual future technology. No Genesis system exists. This view lists what such a system would require and what exists today.";
export const SCHEMA = "genesis-requirement.schema.json";
export const SPECIES = { human: "NCBITaxon:9606", feline: "NCBITaxon:9685" };
export const CLASSES = ["sensing", "target-state", "delivery", "intervention", "monitoring-verification", "safety-reversibility"];
const DEFAULT_SPECIES = SPECIES.human; // capability.schema.json: target.species "Default human (9606)"
const FORBIDDEN = ["status", "satisfied", "met", "state", "computed", "weakest", "weakestRung", "rung", "grade", "gap"];
const ANCHOR_TYPES = ["capability", "question"];
// A statement names a requirement. It may not date, validate or assert a device.
const STOP = /\b(19|20)\d\d(s\b|\b)|\bnext year\b|\bvalidated\b|\bproven\b|\bapproved\b|\bavailable\b|\bplanned\b|\bin (routine )?clinical use\b|\bchamber\b|\bGenesis (system|pod|unit|device|machine)\b/i;
// Every statement has the same opening, so it reads as a requirement and cannot be phrased as a fact.
const OPENING = "A complete-repair system would have to ";
// Prose cannot carry a status either: status is computed, never written.
const PROSE_STATUS = /\bsatisfied\b|\bstatus\b|\bdemonstrated\b|\bis met\b|\bL[0-5]\b/i;

/* The species a record belongs to. Records that do not state one are human. */
export function speciesOf(n) {
  const raw = (n.target && n.target.species) || (n.context && n.context.species) || n.species;
  if (!raw) return DEFAULT_SPECIES;
  const m = /NCBITaxon:\d+/.exec(String(raw));
  if (m) return m[0];
  return String(raw).trim().toLowerCase() === "human" ? DEFAULT_SPECIES : String(raw);
}

function levelOf(n) {
  if (n.type === "question") return n.state === "open" ? "open-question" : null;
  return n.grade && n.grade.rung !== undefined ? n.grade.rung : "ungraded";
}

/* Pure: (requirement set, node index, rubrics) -> { errors, view }. */
export function computeGenesis(set, nodes, rubrics, file = "genesis") {
  const errors = [];
  const fail = (msg) => errors.push(`${file}: ${msg}`);
  const ladder = rubrics.ladder.map((l) => l.id);
  const ORDER = ["open-question", "ungraded", ...ladder]; // weakest first
  const key = Object.keys(SPECIES).find((k) => `hrm:genesis/${k}` === set.id);
  const species = set.species;
  if (!key) fail(`id "${set.id}" is not hrm:genesis/human or hrm:genesis/feline`);
  else if (SPECIES[key] !== species) fail(`id "${set.id}" does not match species "${species}"`);
  for (const k of ["totals", ...FORBIDDEN]) if (set[k] !== undefined) fail(`carries a hand-written "${k}" — everything about status is computed by the build`);

  const seen = new Set();
  const requirements = [];
  for (const r of Array.isArray(set.requirements) ? set.requirements : []) {
    const id = r && r.id;
    if (typeof id !== "string") { fail("a requirement has no id"); continue; }
    if (seen.has(id)) fail(`duplicate requirement id "${id}"`);
    seen.add(id);
    if (key && !id.startsWith(`hrm:genesis/${key}/`)) fail(`${id} does not belong to ${set.id}`);
    for (const k of FORBIDDEN) if (r[k] !== undefined) fail(`${id} carries a hand-written "${k}" — status is computed from the anchors by the build and is never written by hand`);
    if (typeof r.statement === "string" && STOP.test(r.statement)) fail(`${id}: the statement dates, validates or asserts a device — a requirement only names what a system would have to do`);
    if (typeof r.statement === "string" && !r.statement.startsWith(OPENING)) fail(`${id}: a statement must begin "${OPENING}…" so that it names a requirement and cannot be read as a fact`);
    for (const k of ["note", "openQuestion"]) {
      if (typeof r[k] !== "string") continue;
      if (STOP.test(r[k])) fail(`${id}: the ${k} dates, validates or asserts a device — Genesis is conceptual`);
      if (PROSE_STATUS.test(r[k])) fail(`${id}: the ${k} states a status in prose — status is computed from the anchors by the build and is never written by hand`);
    }

    const anchors = [];
    for (const a of Array.isArray(r.anchors) ? r.anchors : []) {
      const n = nodes.get(a);
      if (!n) { fail(`${id}: anchor "${a}" does not exist`); continue; }
      if (!ANCHOR_TYPES.includes(n.type)) { fail(`${id}: anchor "${a}" is a ${n.type}; an anchor must be a capability or a question`); continue; }
      const sp = speciesOf(n);
      if (sp !== species) { fail(`${id}: anchor "${a}" is a ${sp} record but this graph is ${species} — a record of another species never satisfies a requirement`); continue; }
      const placeholder = n.derived === true;
      anchors.push({
        id: n.id,
        type: n.type,
        name: n.name || n.question,
        origin: placeholder ? "grid-derived placeholder" : "hand-authored",
        ...(n.type === "capability" ? { basis: n.grade.basis, ...(n.grade.rung ? { rung: n.grade.rung } : {}), ...(n.grade.blocked ? { blocked: n.grade.blocked } : {}) } : { state: n.state }),
        level: levelOf(n),
        species: sp,
        review: (n.review && n.review.state) || "n/a"
      });
    }

    const deciding = anchors.filter((a) => a.level !== null);
    let weakest = "gap";
    if (anchors.length) {
      weakest = deciding.length ? deciding.reduce((w, a) => (ORDER.indexOf(a.level) < ORDER.indexOf(w) ? a.level : w), deciding[0].level) : "ungraded";
    }
    const rungs = anchors.filter((a) => a.rung).map((a) => a.rung);
    const placeholderN = anchors.filter((a) => a.origin === "grid-derived placeholder").length;
    const states = {};
    for (const a of anchors) states[a.review] = (states[a.review] || 0) + 1;
    requirements.push({
      id,
      class: r.class,
      statement: r.statement,
      ...(r.openQuestion ? { openQuestion: r.openQuestion } : {}),
      ...(r.note ? { note: r.note } : {}),
      status: {
        computed: true,
        weakest,
        kind: weakest === "gap" ? "gap" : ladder.includes(weakest) ? "rung" : weakest,
        decidedBy: anchors.filter((a) => a.level === weakest).map((a) => a.id)
      },
      // The lowest rung among the graded capability anchors, reported even when an
      // open question or an ungraded capability decides the status.
      weakestGradedRung: rungs.length ? rungs.reduce((w, x) => (ladder.indexOf(x) < ladder.indexOf(w) ? x : w)) : null,
      anchorCounts: { total: anchors.length, placeholder: placeholderN, handAuthored: anchors.length - placeholderN, capabilities: anchors.filter((a) => a.type === "capability").length, questions: anchors.filter((a) => a.type === "question").length },
      placeholderOnly: anchors.length > 0 && placeholderN === anchors.length,
      review: { states, humanReviewed: states.reviewed || 0 },
      anchors
    });
  }

  /* ---- totals, shown at the top ---- */
  const distinct = new Map();
  for (const r of requirements) for (const a of r.anchors) distinct.set(a.id, a);
  const tally = (list, f, keys) => {
    const m = Object.fromEntries((keys || []).map((k) => [k, 0]));
    for (const x of list) { const k = f(x); m[k] = (m[k] || 0) + 1; }
    return m;
  };
  const LEVELS = ["gap", ...ORDER];
  const byClass = {};
  for (const c of CLASSES) {
    const rs = requirements.filter((r) => r.class === c);
    byClass[c] = {
      requirements: rs.length,
      gaps: rs.filter((r) => r.status.weakest === "gap").length,
      placeholderOnly: rs.filter((r) => r.placeholderOnly).length,
      weakest: tally(rs, (r) => r.status.weakest)
    };
  }

  /* ---- coverage of the body grid and the goals of this species ---- */
  const mine = [...nodes.values()].filter((n) => speciesOf(n) === species);
  const cells = mine.filter((n) => n.type === "cell").map((n) => n.id).sort();
  const goals = mine.filter((n) => n.type === "goal").map((n) => n.id).sort();
  const cellsHit = new Set();
  for (const a of distinct.keys()) { const n = nodes.get(a); if (n.target && n.target.node) cellsHit.add(n.target.node); }
  const goalsHit = goals.filter((g) => {
    const need = requiredClosure(nodes, g);
    for (const a of distinct.keys()) {
      if (need.has(a)) return true;
      const n = nodes.get(a);
      if (n.type === "question" && (n.blocks || []).some((b) => b === g || need.has(b))) return true;
    }
    return false;
  });

  const view = {
    notice: NOTICE,
    name: key === "feline" ? "Genesis Feline — requirements view" : "Genesis Human — requirements view",
    id: set.id,
    species,
    totals: {
      requirements: requirements.length,
      gaps: requirements.filter((r) => r.status.weakest === "gap").length,
      placeholderOnly: requirements.filter((r) => r.placeholderOnly).length,
      anchorsHumanReviewed: [...distinct.values()].filter((a) => a.review === "reviewed").length,
      anchors: distinct.size,
      anchorsPlaceholder: [...distinct.values()].filter((a) => a.origin === "grid-derived placeholder").length,
      anchorsHandAuthored: [...distinct.values()].filter((a) => a.origin === "hand-authored").length,
      anchorReviewStates: tally([...distinct.values()], (a) => a.review)
    },
    weakestDistribution: tally(requirements, (r) => r.status.weakest, LEVELS),
    byClass,
    coverage: {
      note: "How much of this species' body grid and goals the anchors touch. Touching a cell says a record about it is cited, not that the cell can be repaired.",
      gridCells: { total: cells.length, anchored: cells.filter((c) => cellsHit.has(c)).length, notAnchored: cells.filter((c) => !cellsHit.has(c)) },
      goals: { total: goals.length, anchored: goalsHit.length, notAnchored: goals.filter((g) => !goalsHit.includes(g)) }
    },
    openQuestions: requirements.filter((r) => r.openQuestion).map((r) => ({ requirement: r.id, question: r.openQuestion, status: r.status.weakest })),
    method: {
      rule: "Status is computed by scripts/lib/genesis.mjs from the anchors; the weakest anchor decides and a requirement with no anchor is a gap. Status, weakest rung and totals in this file are computed; the statement, note and openQuestion texts are copied from the AI-written requirement files.",
      order: LEVELS,
      orderNote: "Weakest first. L0–L5 is the ladder of records/rubrics.json. 'gap' (no anchor), 'open-question' (an anchor that is an open question) and 'ungraded' (a capability with no rung) carry no rung and sit below L0.",
      placeholder: "A grid-derived placeholder is a capability the build derives from a records/cells file (one grade per cell and class, with a one-line note). A hand-authored anchor is a record under records/graph/.",
      species: "Every anchor is a record of this graph's species. A record that states no species is human (NCBITaxon:9606).",
      humanGated: "Target-state and ethics content is authored by humans only (ontology/review-states.json). The requirements name what would be needed; they do not answer it."
    },
    requirementSet: { source: `records/genesis/${key || "?"}.json`, review: set.review, provenance: set.provenance },
    requirements
  };
  return { errors, view };
}

/* The build hook. Appends its problems to `errors`; writes only when the whole
   build is clean, so a rejected requirement set emits nothing. */
export function runGenesis({ root, nodes, rubrics, validate, errors }) {
  const out = {};
  for (const key of Object.keys(SPECIES)) {
    const rel = `genesis/${key}.json`;
    const p = path.join(root, "records", "genesis", `${key}.json`);
    if (!fs.existsSync(p)) continue;
    let set;
    try { set = JSON.parse(fs.readFileSync(p, "utf8")); }
    catch (e) { errors.push(`${rel}: invalid JSON — ${e.message}`); continue; }
    for (const e of validate(SCHEMA, set)) errors.push(`${rel}: ${e}`);
    if (set.id !== `hrm:genesis/${key}`) errors.push(`${rel}: id "${set.id}" does not match filename "${key}"`);
    const r = computeGenesis(set, nodes, rubrics, rel);
    errors.push(...r.errors);
    out[key] = r.view;
  }
  const manifest = { notice: NOTICE, views: {} };
  if (errors.length) return { manifest: undefined };
  fs.mkdirSync(path.join(root, "public", "graph"), { recursive: true });
  for (const [key, view] of Object.entries(out)) {
    fs.writeFileSync(path.join(root, "public", "graph", `genesis-${key}.json`), JSON.stringify(view, null, 1) + "\n");
    manifest.views[key] = { json: `/graph/genesis-${key}.json`, api: `/api/genesis/${key}`, requirements: view.totals.requirements, gaps: view.totals.gaps, placeholderOnly: view.totals.placeholderOnly, anchorsHumanReviewed: view.totals.anchorsHumanReviewed };
    console.log(`  ✓ genesis ${key} (conceptual; no Genesis system exists): ${view.totals.requirements} requirements — ${view.totals.gaps} gaps, ${view.totals.placeholderOnly} on placeholder anchors only, ${view.totals.anchorsHumanReviewed} human-reviewed anchors → public/graph/genesis-${key}.json`);
  }
  fs.writeFileSync(
    path.join(root, "mcp", "src", "generated-genesis.js"),
    "/* GENERATED by scripts/build.mjs (scripts/lib/genesis.mjs) from records/genesis/. Do not edit by hand. */\n" +
      "export const GENESIS = " + JSON.stringify(out, null, 1) + ";\n"
  );
  return { manifest: Object.keys(out).length ? manifest : undefined };
}
