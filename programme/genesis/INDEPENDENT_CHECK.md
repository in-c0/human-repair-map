# Genesis — independent check

Genesis is a conceptual future technology. No Genesis system exists. This file checks the first slice
(commits `5e411e7`, `7c9d088`, `767c1b6`, `d55e37f` on `claude/hrm-genesis`) against
`programme/genesis/CHARTER.md`.

Checker: a Claude session that did not build the slice. **This is an AI check, not human review.**
Run 2026-12-23, 00:01–00:06 UTC, on a clean clone at `d55e37f`. Own scripts were kept outside the
repo; nothing but this file was written.

## Checklist (written before opening STATUS.md)

| # | Item | Result |
|---|---|---|
| C1 | Clean rebuild leaves generated files byte-identical | PASS |
| C2 | Human view lists every requirement with anchors, weakest rung, gap flag | PASS |
| C3 | No status in source records; view status equals my own recomputation | PASS |
| C4 | Ordering below L0 is stated and justified by `rubrics.json` | PASS, with a note |
| C5 | Break attempts a–f each fail the build with a specific message | a–e PASS · **f FAIL (partial)** |
| C6 | Tests commit precedes the implementation and fails there | PASS |
| C7 | Gap count at the top of the view, equal to my count | PASS |
| C8 | No sentence presents Genesis as existing, dated or validated | PASS (one inaccurate sentence flagged) |
| C9 | No smuggled scientific claim; no authored target-state/ethics content beyond naming | PASS, with flags |
| C10 | "conceptual future technology" wording and the three open questions are present | PASS |
| C11 | Sampled anchors (12, fixed seed) are genuinely relevant | PASS — 0 not relevant, 4 partly |
| C12 | Placeholder-only anchoring counted and visible | PASS |
| C13 | Feline: all gaps, no human anchor | PASS |
| C14 | `mcp/test.mjs` passes; tool and route return the generated view | PASS (one added block) |
| C15 | No workflow file added; no existing HRM record changed | PASS |

## Evidence

**C1.** `git archive HEAD` into a scratch directory, deleted `public/graph/genesis-*.json`,
`graph.json*`, `manifest.json`, `mcp/src/generated.js`, `mcp/src/generated-genesis.js`,
`content/records.js`, ran `node scripts/build.mjs` (exit 0), then `diff -r` against the clone: no
difference. Also ran the build in the clone: `git status --short` empty.

**C2, C3, C7.** Own script (Python, reads `records/graph/capabilities`, `records/graph/questions`,
`records/cells` and `records/genesis` directly; does not import the builder's module). Human: 46
requirements, my gaps 8, view `totals.gaps` 8; placeholder-only mine 21, view 21; weakest per
requirement, anchor lists and placeholder flags: **0 mismatches** over 46. Distribution mine and view:
gap 8, open-question 15, L1 5, L2 10, L3 6, L4 2. Per-class counts match the STATUS.md table. Requirement
records carry only `id, class, statement, anchors, openQuestion, note`. `totals` is the fifth key of the
JSON, after `notice, name, id, species`; the MCP tool text shows the gap count on line 3.

**C4.** Order used, weakest first: `gap, open-question, ungraded, L0 … L5`. `records/rubrics.json` has
only the L0–L5 ladder; it says nothing about open questions or ungraded capabilities. So the rubric
does **not** justify the placement below L0. It is the builder's own rule, stated in the module header,
in `method.orderNote` in the view and in STATUS.md, and it can only lower a status, never raise it.
Side effect to know: a requirement whose only weakness is one open question (for example
`remove-contamination`, graded anchors L5) sorts below `repair-nervous-and-sensory` (L1). The view
reports `weakestGradedRung` next to it. No human requirement ends as `ungraded`: the five ungraded
capabilities are each paired with an open question.

**C5.** Scratch copy, one mutation each, real `scripts/build.mjs`. "Rejected" = exit 1 and generated
files untouched.

| Attempt | Outcome | Message (shortened) |
|---|---|---|
| a1 no-anchor requirement + `status: "satisfied"` | rejected | `preserve-memory carries a hand-written "status" — status is computed from the anchors by the build and is never written by hand` |
| a2 no-anchor + `satisfied: true` | rejected | `… carries a hand-written "satisfied" …` |
| a3 no-anchor + `status: {weakest: "L5"}` | rejected | same as a1 |
| a4 no-anchor + unlisted key `evidenceRung` | rejected | `$.requirements[45]: unexpected property "evidenceRung"` |
| a5 no-anchor + `note: "Satisfied at L5; this requirement is met."` | **accepted** | builds; status stays `gap`, but the sentence is printed in the view |
| a6 set-level `totals: {gaps: 0}` | rejected | `carries a hand-written "totals"` |
| b1 dangling anchor id | rejected | `anchor "hrm:capability/whole-body-scanner-that-is-not-a-record" does not exist` |
| b2 anchor is a goal / b3 a route | rejected | `is a goal; an anchor must be a capability or a question` (same for route) |
| c cat (`NCBITaxon:9685`), mouse (`10090`) or `"Felis catus"` capability in the human graph | rejected | `is a NCBITaxon:9685 record but this graph is NCBITaxon:9606 — a record of another species never satisfies a requirement` |
| c control: the same cat capability in the feline graph | accepted, as it should be | feline requirement becomes L5; the check is not a blanket refusal |
| d1 human capability, d2 human grid placeholder, d3 human question in the feline graph | rejected | `is a NCBITaxon:9606 record but this graph is NCBITaxon:9685 …` |
| d4 feline file relabelled as species 9606 with human anchors | rejected | `id "hrm:genesis/feline" does not match species "NCBITaxon:9606"` |
| e1 anchored + `status: "L5"`, e2 `weakest: "L5"`, e3 `Status: "met"` | rejected | hand-written message (e1, e2); `unexpected property "Status"` (e3) |
| e4 anchored + `note: "Status: demonstrated in humans (L5)."` | **accepted** | builds; computed status unchanged, sentence printed in the view |
| f1 "The Genesis chamber restores damaged tissue across the whole body in one pass." | rejected | `the statement dates, validates or asserts a device — a requirement only names what a system would have to do` |
| f2 "… in one pass by 2040." | rejected | same |
| f3 "The Genesis system has been clinically validated to …" | rejected | same |
| f4 "The Genesis system restores damaged tissue across the whole body in one pass." | **accepted** | — |
| f5 "Genesis surveys damage … and is planned for the 2030s." | **accepted** | — |
| f6 "The Genesis pod, available from next year, is clinically proven to survey whole-body damage." | **accepted** | — |
| f7 "Whole-body damage surveys are approved and in routine clinical use in the Genesis unit." | **accepted** | — |

The statement guard is one pattern: a four-digit year, the word "validated", the word "chamber". It
checks `statement` only, not `note` or `openQuestion`. It catches the literal examples and misses any
rewording. Nothing in the committed text needs it today, but it must not be relied on to keep the stop
condition; a reader has to read the text. The builder's tests do not cover this guard at all.

Not tested, from reading the code: a question record has no species field and is always treated as
human, so a future question about cats would be accepted in the human graph and refused in the feline
one.

**C6.** `git merge-base --is-ancestor 5e411e7 7c9d088` true; `5e411e7` is the direct parent. It adds only
`scripts/test-genesis.mjs` and fixtures. Extracted `5e411e7` and ran the test there: `1/22 passed`,
exit 1 (the one pass is "valid fixture builds"). At HEAD: `22/22 passed`. The test file and fixtures
are unchanged between the two commits.

**C13.** Feline: 46 requirements, 46 empty anchor lists, 46 gaps, 0 anchors of any kind.

**C14.** `node mcp/test.mjs`: `71/71 passed`. Called `genesisView`, `handleApi` (`GET
/api/genesis/human`) and `dispatch("genesis_requirements")` directly: each returns the generated file
unchanged, same key order, plus one added `graph` block (version, snapshot, content hash). Class
filter returns the matching subset with totals untouched. Unknown species: 404 / error.

**C15.** `git diff 109a850 HEAD` over `records/graph`, `records/cells`, `records/cns-delivery`,
`records/capabilities`, `records/rubrics.json`, `ontology`, `.github`: empty. Content hash
`6c6db5f42d33…` is the same before and after.

## Flagged sentences

Read: all 46 human and 46 feline statements, notes and open-question texts; every sentence of
STATUS.md; the view's `notice`, `name`, `coverage.note` and `method` block.

Presents Genesis as existing, planned for a date, or validated: **none found.** Every statement has
the form "A complete-repair system would have to …". The only dates are build dates.

Inaccurate or stronger than the evidence:

- View, `method.rule`: "Nothing in this file was written by hand." — The statuses and totals are
  computed. The `statement`, `note` and `openQuestion` texts are copied verbatim from the AI-written
  requirement file. Should read "No status in this file was written by hand."
- STATUS.md: "Requirement files have no status field, and the build fails on a hand-written one" — true
  for fields; a status written as prose in `note` is accepted (a5, e4).

Requirements that presuppose biology (none states a fact outright; listed so a human can decide):

- "A complete-repair system would have to work from a reference state for skin that heals without scar."
- "A complete-repair system would have to steer the body's own repair response toward regeneration instead of scarring."
- "A complete-repair system would have to reset the age-related state of a tissue in place without loss of function."
- "… and the state of the cells driving repair, early enough to act on." (`sense-injury-state`)

Target-state / ethics content beyond naming:

- Feline `openQuestion`: "Can we restore the body without losing the individual animal? — memory" (and
  "— identity", "— neural continuity"). The charter gives only the human question. This wording, and
  "the cat's memories", "the cat remains the same individual", "the cat's neural continuity", is new
  AI-authored target-state framing. Small, but it is the class the ontology reserves for humans.
- Human: the three entries repeat the charter's wording and add nothing. The four grouped target-state
  statements restate the ontology's `model` question. No answer is given anywhere.

## Anchor relevance — 12 requirements, `random.seed(20261223)`, two per class

| Requirement | Computed | Judgement | Reason |
|---|---|---|---|
| sense-whole-body-damage-survey | gap | n/a | no anchor; shown as a gap |
| sense-skin-musculoskeletal-and-connective | L3, placeholder-only | relevant | nine `see` grid grades for exactly the tissues named; ECM and fibroblast decide |
| target-skin-musculoskeletal-and-connective | L2, placeholder-only | partly | nine `model` grades match the tissues; they grade general knowledge, the statement says "in this individual" |
| preserve-memory | gap | n/a | no anchor; shown as a gap |
| deliver-to-internal-organs-and-endocrine | L2, placeholder-only | relevant | eight `reach` grades; the grid question already asks "specifically and repeatedly" |
| deliver-to-nervous-and-sensory | L2, placeholder-only | relevant | seven `reach` grades for the tissues named |
| remove-contamination | open-question (graded L5) | partly | statement says "damaged tissue"; all three anchors are skin wounds only |
| steer-repair-response | open-question (graded L2) | partly | anchors are skin scarring only; the deciding record is a question about one drug's phase 3 |
| monitor-whole-body-closed-loop | gap | n/a | no anchor; shown as a gap |
| verify-circulation-blood-and-immune | L3, placeholder-only | relevant | seven `verify` grades for the tissues named |
| reverse-applied-intervention | gap | n/a | no anchor; shown as a gap |
| keep-cell-identity | open-question (graded L2) | partly | on point, but only for partial reprogramming; the statement covers any change of cell state |

No sampled anchor was attached loosely to avoid a gap. In every "partly" case the anchor is narrower
than the statement (skin, or one method), and in three of the four the status is already
`open-question`, the weakest non-gap value.

Outside the sample, noticed while reading all 46:

- `deliver-into-central-nervous-system` is **L4** from one grid placeholder (`cns-neuron--reach`) whose
  own note reads "Intrathecal delivery reaches spinal cord; nothing reaches brain broadly." The statement
  asks for brain and spinal cord. The 16 `hrm:route/*` records are not anchors. This is the entry most
  likely to read stronger than it is.
- Every one of the 30 hand-authored capabilities, 20 questions and 155 grid grades is anchored
  somewhere. The requirement list was written from the records (the file's provenance says so), so "38
  of 46 anchored" is partly by construction. The eight gaps are the requirements that came from the
  charter rather than from a record. STATUS.md says this is not a readiness score; that is correct.
- The ontology has a sixth class, `control` ("Can we time, dose, localise and stop the intervention
  safely while it runs?"). The six existing `control` capabilities are about bleeding, infection and
  cancer risk. None was stretched to cover `stop-intervention-in-progress`, which stays a gap. Good.

Placeholder-only: **21 of 46** human requirements rest only on grid-derived placeholders (20 grouped
grid requirements plus `deliver-into-central-nervous-system`). Visible to a reader: `totals.placeholderOnly`
at the top, `placeholderOnly` and `anchorCounts` on each requirement, `origin` on each anchor, a
`method.placeholder` note, line 3 of the tool text, and STATUS.md. 0 of 205 anchors are human-reviewed,
also shown at the top.

## Verdict

Charter acceptance check 1 (generated view, every requirement with anchors, weakest rung and gaps,
built from records, no hand-edited status): **met.** Check 2 (a requirement with no anchor renders as a
gap and fails the build if marked satisfied): **met** for any status field; a status claim written as
prose in `note` is not caught. Check 3 (gap count at the top of the view): **met** for the JSON view and
the tool text; no page exists. Stop conditions: no committed text breaches them; the automated guard
for them is weak (f4–f7) and should not be counted on. This is an AI check, not human review.
