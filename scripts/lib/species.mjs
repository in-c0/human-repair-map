/* Species rule for programmes that are not about humans (first: HRM / Feline).

   programme/feline/CHARTER.md, species rules 1 and 2: a claim about cats cites
   sources whose subjects are cats, and nothing shown in another species may be
   carried over to cats (or from cats to another species) by a support edge.
   Cross-species material enters the map only as an open question.

   This file is used twice: scripts/build.mjs calls checkSpecies() so a record
   that breaks the rule cannot be built, and mcp/src/graph.js uses speciesOf()
   so the API and MCP can return one species' records only. Dependency-free and
   pure, like graph-analysis.mjs. */

export const FELINE = "NCBITaxon:9685";

/* Species that have their own programme, i.e. where the rule is enforced. */
export const PROGRAMME_SPECIES = {
  [FELINE]: { key: "feline", label: "Felis catus (domestic cat)", charter: "programme/feline/CHARTER.md" }
};

const RUNGS = ["L0", "L1", "L2", "L3", "L4", "L5"]; // records/rubrics.json ladder, weakest first

const ALIASES = {
  cat: FELINE, cats: FELINE, feline: FELINE, "felis catus": FELINE, "felis silvestris catus": FELINE, "domestic cat": FELINE, "9685": FELINE,
  human: "NCBITaxon:9606", humans: "NCBITaxon:9606", "homo sapiens": "NCBITaxon:9606", "9606": "NCBITaxon:9606",
  mouse: "NCBITaxon:10090", mice: "NCBITaxon:10090", "mus musculus": "NCBITaxon:10090", "10090": "NCBITaxon:10090",
  rat: "NCBITaxon:10116", dog: "NCBITaxon:9615", "canis lupus familiaris": "NCBITaxon:9615"
};

/* One canonical spelling per species, so writing "cat" cannot step around the rule. */
export function normaliseSpecies(raw) {
  if (raw === undefined || raw === null) return null;
  const s = String(raw).trim();
  if (!s) return null;
  const m = /^ncbitaxon:(\d+)$/i.exec(s);
  if (m) return "NCBITaxon:" + m[1];
  return ALIASES[s.toLowerCase()] || s;
}

/* Free-text species values written in human-programme claims before this check existed
   (claim.schema.json allowed 'human'/'mouse'/…/'multiple'). They are frozen here, spelled
   exactly, so that the 326 earlier records still build unchanged. None of them names a
   programme species. Nothing may be added to this list: a new record writes a taxon id. */
const LEGACY_SPECIES_TEXT = new Set([
  "Acomys cahirinus (NCBITaxon:10068)",
  "Acomys (NCBITaxon:10068 and relatives)",
  "mouse (NCBITaxon:10090)",
  "human and mammals generally",
  "human and mammalian fetus",
  "human cells; nude mouse host",
  "human cells in vitro",
  "rodent",
  "multiple"
]);

/* A species value the build can place: a taxon id, a name that maps to exactly one, or one
   of the frozen legacy strings. Anything else ('domestic cats', 'kitten', a taxon id inside
   other text) is unplaceable, and an unplaceable value must stop the build: treating it as
   "not feline" would let a claim about cats step around the rule by its spelling. */
export function isRecognisedSpecies(raw) {
  if (typeof raw !== "string") return false;
  if (LEGACY_SPECIES_TEXT.has(raw)) return true;
  return /^NCBITaxon:\d+$/.test(normaliseSpecies(raw) || "");
}

/* The raw species value a goal, capability, question or claim carries, if any. */
function rawSpeciesOf(n) {
  if (n.type === "claim") return n.context && n.context.species;
  if (n.type === "capability") return n.target && n.target.species;
  if (n.type === "goal" || n.type === "question") return n.species;
  return undefined;
}

/* The species a record says it is about. A source may list several. */
export function speciesOf(n) {
  if (!n) return [];
  let raw = [];
  if (n.type === "claim") raw = [n.context && n.context.species];
  else if (n.type === "capability") raw = [n.target && n.target.species];
  else if (n.type === "goal" || n.type === "question") raw = [n.species];
  else if (n.type === "source") raw = (n.subjects && n.subjects.species) || [];
  return [...new Set(raw.map(normaliseSpecies).filter(Boolean))];
}

/* The species an evidence item says its cited finding was measured in (claim.schema.json,
   evidence[].findingSpecies). Empty when not declared. */
export const findingSpeciesOf = (e) => [...new Set(((e && e.findingSpecies) || []).map(normaliseSpecies).filter(Boolean))];

export const isSpecies = (n, species) => speciesOf(n).includes(normaliseSpecies(species));

/* ---- Which programme a record belongs to, and what a caller sees by default ----

   The graph holds more than one programme. A caller who names no species must get what
   they got before the feline programme existed: the human programme, and nothing else.
   So the default scope is "human", and it means: every record that does not belong to
   another species' programme. Records with no species tag are human-programme records;
   so are the human programme's animal-model claims (mouse, Acomys, …), which keep their
   own context.species and are evidence inside the human programme.

   A record belongs to a species' programme when it is tagged with that species (a source:
   when it lists that species among its subjects). */
export const HUMAN = "NCBITaxon:9606";
export const DEFAULT_SCOPE = "human";

export function programmeOf(n) {
  for (const [species, prog] of Object.entries(PROGRAMME_SPECIES)) if (isSpecies(n, species)) return prog.key;
  return "human";
}

/* Turn a caller's `species` value into a scope.
     (nothing) | human | NCBITaxon:9606  -> the human programme (the default)
     cat | feline | NCBITaxon:9685       -> the feline programme
     all                                 -> every record of every programme
     any other species (mouse, dog, …)   -> records tagged with exactly that species */
export function parseScope(raw) {
  const text = raw === undefined || raw === null ? "" : String(raw).trim();
  if (!text) return { kind: "programme", key: "human", species: HUMAN, label: "human (default)", isDefault: true };
  if (/^(all|any|\*)$/i.test(text)) return { kind: "all", key: "all", species: "all", label: "all programmes" };
  const species = normaliseSpecies(text);
  if (species === HUMAN) return { kind: "programme", key: "human", species: HUMAN, label: "human" };
  if (PROGRAMME_SPECIES[species]) return { kind: "programme", key: PROGRAMME_SPECIES[species].key, species, label: PROGRAMME_SPECIES[species].key };
  return { kind: "species", key: species, species, label: species };
}

export function inScope(n, scope) {
  if (scope.kind === "all") return true;
  if (scope.kind === "programme") return programmeOf(n) === scope.key;
  return isSpecies(n, scope.species);
}

/* Counts for one set of records, in the shape the manifest uses. */
export function countsOf(rows) {
  const counts = {}, reviewStates = {};
  for (const n of rows) {
    counts[n.type] = (counts[n.type] || 0) + 1;
    const s = (n.review && n.review.state) || "n/a";
    reviewStates[s] = (reviewStates[s] || 0) + 1;
  }
  return { records: rows.length, counts, reviewStates, humanReviewed: rows.filter((n) => n.review && n.review.state === "reviewed").length };
}

/* Build-time check. `fail(file, message)` is build.mjs's error collector. */
export function checkSpecies(nodes, fileOf, fail) {
  const f = (n) => fileOf.get(n.id) || n.id;
  const targetsOf = (n) => [...(n.supports || []).map((id) => ["supports", id]), ...(n.contradicts || []).map((id) => ["contradicts", id])];
  // 0. every species value is one the build can place (charter, species rule 1). Checked for all
  //    records, whatever programme they belong to: an unplaceable value belongs to none.
  for (const n of nodes.values()) {
    const raw = rawSpeciesOf(n);
    if (raw === undefined || raw === null) continue; // no tag: a human-programme record
    if (!isRecognisedSpecies(raw))
      fail(f(n), `species rule (programme/feline/CHARTER.md): ${n.id} gives its species as "${raw}", which is not a recognised taxon id — write the NCBITaxon id (cat: ${FELINE}); a value the build cannot place is not treated as "not feline"`);
  }
  // 0b. a declared finding species must be one the source itself declares
  for (const n of nodes.values()) {
    if (n.type !== "claim") continue;
    for (const e of n.evidence || []) {
      const s = nodes.get(e.source);
      if (!s || !e.findingSpecies) continue;
      const declared = speciesOf(s);
      for (const x of findingSpeciesOf(e)) if (!declared.includes(x))
        fail(f(n), `species rule (programme/feline/CHARTER.md): ${n.id} declares a finding measured in ${x} from ${e.source}, whose declared subjects are ${declared.length ? declared.join(", ") : "not declared"}`);
    }
  }
  for (const [species, prog] of Object.entries(PROGRAMME_SPECIES)) {
    const is = (n) => isSpecies(n, species);
    const rule = `species rule (${prog.charter})`;
    for (const n of nodes.values()) {
      // 1. a claim about this species rests only on sources whose subjects are this species
      if (n.type === "claim" && is(n)) {
        for (const e of n.evidence || []) {
          const s = nodes.get(e.source);
          if (!s) continue; // dangling reference is reported by the build's own check
          if (!is(s)) {
            const declared = speciesOf(s);
            fail(f(n), `${rule}: ${prog.key} claim cites ${e.source}, whose subjects are ${declared.length ? declared.join(", ") : "not declared"} — a claim about ${species} may not rest on a source that did not study ${species}; record a finding from another species as an open question instead`);
          }
          // 1b. a source that studied this species AND another: the evidence item must say the
          //     cited finding was measured in this species, and in this species only. A result
          //     pooled over cats and dogs is not a finding about cats.
          else if (speciesOf(s).length > 1) {
            const finding = findingSpeciesOf(e);
            if (!finding.length)
              fail(f(n), `${rule}: ${prog.key} claim cites ${e.source}, whose subjects are ${speciesOf(s).join(", ")}, without saying which species the cited finding was measured in — add evidence.findingSpecies: ["${species}"] if, and only if, the finding was measured in ${species} alone`);
            else if (!finding.every((x) => x === species))
              fail(f(n), `${rule}: ${prog.key} claim takes from ${e.source} a finding declared as measured in ${finding.join(", ")} — a result from, or pooled with, another species is not a ${prog.key} finding`);
          }
        }
        // 2. ... and is evidence only for records of the same species (no transfer out of the species either)
        for (const [rel, id] of targetsOf(n)) {
          const t = nodes.get(id);
          if (t && !is(t)) fail(f(n), `${rule}: ${prog.key} claim ${rel} ${id}, which is not flagged ${species} — translation between species is never assumed, in either direction`);
        }
      }
      // 3. a capability or goal of this species is graded only on claims of this species
      if ((n.type === "capability" || n.type === "goal") && is(n)) {
        for (const g of n.requires || []) for (const id of g.all || g.any || []) {
          const t = nodes.get(id);
          if (t && !is(t)) fail(f(n), `${rule}: ${prog.key} ${n.type} requires ${id}, which is not flagged ${species} — its grade would rest on evidence from another species`);
        }
      }
      // 2b. reverse transfer: a claim about another species (the human programme included) may not
      //     rest on a finding measured in this species. "Translation is never assumed, in either
      //     direction" covers a claim's own sources, not only its support edges.
      if (n.type === "claim" && !is(n)) {
        for (const e of n.evidence || []) {
          const s = nodes.get(e.source);
          if (!s) continue;
          const declared = speciesOf(s);
          const own = speciesOf(n);
          const finding = findingSpeciesOf(e);
          if (declared.includes(species) && declared.length > 1 && !finding.length)
            fail(f(n), `${rule}: ${n.id} cites ${e.source}, whose subjects are ${declared.join(", ")}, without saying which species the cited finding was measured in — add evidence.findingSpecies; a finding measured in ${species} may not be carried to another species`);
          else if (finding.length > 1 && finding.includes(species))
            fail(f(n), `${rule}: ${n.id} (${own.length ? own.join(", ") : "species not declared"}) takes from ${e.source} a finding pooled over ${finding.join(", ")} — a result pooled with ${species} is not a finding about another species alone; record it as an open question instead`);
          else if (finding.length && finding.every((x) => x === species))
            fail(f(n), `${rule}: ${n.id} (${own.length ? own.join(", ") : "species not declared"}) takes from ${e.source} a finding declared as measured in ${species} — a ${prog.key} result may not be carried to another species as evidence; record it as an open question instead`);
          else if (declared.length && declared.every((x) => x === species))
            fail(f(n), `${rule}: ${n.id} (${own.length ? own.join(", ") : "species not declared"}) cites ${e.source}, whose only subjects are ${species} — a ${prog.key} result may not be carried to another species as evidence; record it as an open question instead`);
        }
      }
      if ((n.type === "claim" || n.type === "route") && !is(n)) {
        for (const [rel, id] of targetsOf(n)) {
          const t = nodes.get(id);
          if (t && (t.type === "capability" || t.type === "goal" || t.type === "claim") && is(t)) {
            const own = speciesOf(n);
            fail(f(n), `${rule}: ${id} is a ${prog.key} ${t.type} but ${n.id} (${own.length ? own.join(", ") : "species not declared"}) ${rel} it — a ${prog.key} record may not be supported or contradicted by a non-${prog.key} claim`);
          }
        }
      }
      // 3f. kinds of outcome are kept apart: a longer life is not a kept kidney, a transplant is not a
      //     repaired one. A goal needs capabilities of its own kind, and one claim lends its evidence to
      //     one kind; a study that shows two kinds gets a claim for each.
      if (n.type === "goal" && is(n)) {
        if (!n.outcomeKind) fail(f(n), `${rule}: ${n.id} does not say which kind of outcome it is — set outcomeKind (support, preservation, restoration, replacement, marker or knowledge)`);
        else for (const g of n.requires || []) for (const id of g.all || g.any || []) {
          const t = nodes.get(id);
          if (t && is(t) && t.outcomeKind !== n.outcomeKind) fail(f(n), `${rule}: ${n.id} is a ${n.outcomeKind} goal and requires ${id}, ${t.outcomeKind ? `whose outcome is ${t.outcomeKind}` : "which does not declare outcomeKind"} — success of one kind may not count towards another; write a goal for each kind`);
        }
      }
      if (n.type === "claim" && is(n)) {
        const kinds = [...new Set((n.supports || []).map((id) => nodes.get(id)).filter((t) => t && t.type === "capability" && is(t)).map((t) => t.outcomeKind || "not declared"))];
        if (kinds.length > 1) fail(f(n), `${rule}: ${n.id} supports capabilities of different kinds (${kinds.join(", ")}) — one result is evidence for one kind of outcome; write a claim for each`);
      }
      // 3a. ... and nothing outside the programme may depend on a capability or goal of this species
      if ((n.type === "capability" || n.type === "goal") && !is(n)) {
        for (const g of n.requires || []) for (const id of g.all || g.any || []) {
          const t = nodes.get(id);
          if (t && is(t)) fail(f(n), `${rule}: ${n.id}, which is not flagged ${species}, requires ${id}, a ${prog.key} ${t.type} — its grade would rest on evidence from ${species}`);
        }
      }
      // 3b. a capability of this species is graded no higher than the best claim of this species
      //     that SUPPORTS it. A contradicting claim lends no rung, and with no supporting claim
      //     the capability can sit at L0 only.
      if (n.type === "capability" && is(n) && n.grade && n.grade.rung !== undefined) {
        const supporting = [...nodes.values()].filter((c) => c.type === "claim" && is(c) && (c.supports || []).includes(n.id));
        const best = supporting.reduce((m, c) => Math.max(m, RUNGS.indexOf(c.rung)), -1);
        if (RUNGS.indexOf(n.grade.rung) > Math.max(best, 0))
          fail(f(n), `${rule}: ${prog.key} capability is graded ${n.grade.rung} but ${supporting.length ? `the highest rung among the ${prog.key} claims that support it is ${RUNGS[best]}` : `no ${prog.key} claim supports it`} — a capability may not be graded above its supporting claims`);
      }
      // 3c. the rung and the kind of measurement come from the same claim. Otherwise a null result at
      //     L4 beside a functional result at L3 would read as "function, L4", which nothing showed.
      if (n.type === "capability" && is(n) && n.grade && n.grade.basis === "claims" && n.grade.rung && n.grade.measured && !["none", "unspecified"].includes(n.grade.measured)) {
        const same = [...nodes.values()].filter((c) => c.type === "claim" && is(c) && (c.supports || []).includes(n.id) && c.measurement && c.measurement.measured === n.grade.measured);
        const best = same.reduce((m, c) => Math.max(m, RUNGS.indexOf(c.rung)), -1);
        if (RUNGS.indexOf(n.grade.rung) > best)
          fail(f(n), `${rule}: ${prog.key} capability is graded ${n.grade.rung} for "${n.grade.measured}" but ${best < 0 ? "no supporting claim measured that" : `the highest rung among the supporting claims that measured it is ${RUNGS[best]}`} — the rung and the measurement have to come from the same claim`);
      }
      // 3d. what a claim can be evidence about: the course of the disease, and the kind of repair
      if (n.type === "claim" && is(n)) {
        const course = n.context && n.context.diseaseCourse;
        for (const [rel, id] of targetsOf(n)) {
          const t = nodes.get(id);
          const wanted = t && t.type === "capability" && t.target && t.target.diseaseCourse;
          if (wanted && course !== wanted)
            fail(f(n), `${rule}: ${n.id} ${rel} ${id}, which is about ${wanted} disease, but ${course ? `its animals had ${course} disease` : "it does not declare context.diseaseCourse"} — a finding in one course of a disease is not evidence about another; record the link as an open question instead`);
          if (rel === "supports" && t && t.type === "capability" && ["regenerate", "repair"].includes(t.primitive) && !["function", "structure"].includes(n.measurement && n.measurement.measured))
            fail(f(n), `${rule}: ${n.id} measured "${n.measurement && n.measurement.measured}" and supports ${id}, which is about repair (${t.primitive}) — only a measured change in structure or function can support a repair capability`);
        }
        // 3e. experimentally induced disease is a model, not the clinical population (charter, rung policy)
        if (n.context && n.context.diseaseOrigin === "induced" && RUNGS.indexOf(n.rung) > RUNGS.indexOf("L3"))
          fail(f(n), `${rule}: ${n.id} is on experimentally induced disease and sits at ${n.rung} — L3 is the highest rung for animals used as a model (rung policy)`);
      }
      // 4. a question of this species gates only records of this species
      if (n.type === "question" && is(n)) {
        for (const id of n.blocks || []) {
          const t = nodes.get(id);
          if (t && !is(t)) fail(f(n), `${rule}: ${prog.key} question blocks ${id}, which is not flagged ${species}`);
        }
      }
    }
  }
}

/* Counts per programme species, so the number of human-reviewed records is
   visible as it is — including zero — and claims are counted apart from open
   questions (charter, species rule 5). */
export function speciesSummary(all) {
  const out = {};
  for (const [species, prog] of Object.entries(PROGRAMME_SPECIES)) {
    const rows = all.filter((n) => isSpecies(n, species));
    const byType = {}, reviewStates = {};
    for (const n of rows) {
      byType[n.type] = (byType[n.type] || 0) + 1;
      if (n.review) reviewStates[n.review.state] = (reviewStates[n.review.state] || 0) + 1;
    }
    out[species] = {
      programme: prog.key,
      label: prog.label,
      charter: prog.charter,
      records: rows.length,
      byType,
      claims: byType.claim || 0,
      openQuestions: rows.filter((n) => n.type === "question" && n.state === "open").length,
      reviewStates,
      reviewable: rows.filter((n) => n.review).length,
      humanReviewed: rows.filter((n) => n.review && n.review.state === "reviewed").length,
      note: "humanReviewed counts records in review state 'reviewed' with a named human, out of `reviewable` (records that carry a review state). Sources carry none; a source is counted in `records` when it lists this species among its subjects."
    };
  }
  return out;
}
