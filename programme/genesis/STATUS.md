# Genesis — status of the first slice

Genesis is a conceptual future technology. No Genesis system exists. This file reports what the
computed requirements view says today. Evidence class: DESIGN_ONLY. Nothing here is a device, a plan
with a date, or a clinical claim.

Numbers below are copied from `public/graph/genesis-human.json` and `genesis-feline.json` as built on
2026-12-22 (UTC) against graph content hash `6c6db5f42d33` (326 nodes, unchanged by this work).
Regenerate with `node scripts/build.mjs`; if this file and the view disagree, the view is right.

## Genesis Human

46 requirements. **8 are gaps** (no HRM record to point at). 21 rest only on grid-derived placeholder
anchors. Human-reviewed anchors: **0 of 205** (every anchor is `ai-proposed`).

| Class | Requirements | Gaps | Placeholder-only | Weakest anchor (count) |
|---|---|---|---|---|
| Sensing | 6 | 1 | 4 | gap 1 · open question 1 · L2 1 · L3 3 |
| Target state | 9 | 3 | 4 | gap 3 · open question 2 · L1 1 · L2 2 · L3 1 |
| Delivery | 7 | 0 | 5 | open question 2 · L1 1 · L2 2 · L3 1 · L4 1 |
| Intervention | 11 | 0 | 4 | open question 5 · L1 3 · L2 2 · L4 1 |
| Monitoring and verification | 7 | 1 | 4 | gap 1 · open question 2 · L2 3 · L3 1 |
| Safety and reversibility | 6 | 3 | 0 | gap 3 · open question 3 |

Weakest-anchor distribution, weakest first: gap 8 · open question 15 · ungraded 0 · L0 0 · L1 5 · L2 10 ·
L3 6 · L4 2 · L5 0. No requirement reaches L5. Half of all requirements (23 of 46) have no rung at all.

The eight gaps: a whole-body damage survey; memory, identity and neural continuity (the three open
questions behind "Can we restore the body without losing the person?" — no question record exists for
any of them); whole-body closed-loop monitoring; stopping an intervention in progress; reversing an
applied intervention; bounding off-target harm.

Anchors: 205 distinct records — 155 grid-derived placeholders and 50 hand-authored (30 capabilities,
20 questions). They touch all 31 grid nodes and all 10 goals. Touching a node means a record about it is
cited. It does not mean the node can be repaired.

## Genesis Feline

46 requirements, the same classes and slugs. **46 are gaps.** No feline record exists on this graph, so
every anchors list is empty; no human anchor was copied, and the build rejects one.

## How status is computed

`scripts/lib/genesis.mjs`, called from `scripts/build.mjs`. No anchor is a gap. Otherwise the weakest
anchor decides, using the L0–L5 order of `records/rubrics.json`. An open question, and a capability
with no rung (`ungraded`), carry no rung; the rubric does not place them, so the build places both below
L0. That choice can only make a requirement look weaker. Requirement files have no status field, and the
build fails on a hand-written one, on an anchor id that does not exist, and on an anchor of another
species.

## Charter acceptance checks

The charter says these are checked by a session that did not build the slice. The evidence below is the
builder's own. An independent check has **not** been done, so the programme is not yet established.

| Check | Builder's finding | Evidence |
|---|---|---|
| A generated Genesis Human view lists every requirement with its anchors, weakest rung and gaps, built by `scripts/build.mjs` from records, with no hand-edited status | met | `public/graph/genesis-human.json`: 46 of 46 requirements carry `anchors` and `status.weakest`; the schema has no status field |
| Negative test: a requirement with no anchor renders as a gap and fails the build if marked satisfied | met | `node scripts/test-genesis.mjs` — 1 of 22 pass at commit `5e411e7` (tests only), 22 of 22 after the implementation |
| The count of gaps is shown at the top of the view | met for the data view | `totals.gaps` is in the first block of the JSON and in the first lines of the `genesis_requirements` tool text. No page exists, so there is nothing to check on a page |

## What this is not

- Not a device, a design for one, or a plan. No date is attached to anything.
- Not new science. No claim, grade, source or graph node was added; the graph content hash is unchanged.
- Not a readiness score. Requirements were grouped by hand (four body groups by five grid classes, plus
  the hand-authored records), and a different grouping gives different counts.
- Not reviewed. Both requirement sets are `ai-proposed`. 21 human requirements rest only on one-line grid
  grades. Target-state and ethics content is for humans to write (`ontology/review-states.json`); the
  target-state requirements name what would be needed and answer nothing.
- Not a feline programme. Genesis Feline is a list of gaps until feline records exist.

Access: `GET /api/genesis/{human|feline}`, MCP tool `genesis_requirements`, bulk
`/graph/genesis-{human,feline}.json`.

## After the independent check (2026-12-23)

A session that did not build this checked it (`INDEPENDENT_CHECK.md`): its own recomputation matched all 46 statuses, and it found the overclaim guard weak. Fixed since:

- Every statement must begin "A complete-repair system would have to", so it cannot be phrased as a fact.
- `note` and `openQuestion` are checked too; a status written as prose in a note is rejected. Seven new failing cases in `scripts/test-genesis.mjs` (29 of 29 pass).
- The view no longer says nothing was written by hand: status is computed, the statement texts are AI-written.
- The three feline question labels no longer carry AI-written wording.

Still true and not fixed: no word list can catch every overclaim, so a reader still has to read the statements. `deliver-into-central-nervous-system` shows L4 from a single grid placeholder whose own note says nothing reaches the brain broadly; treat that entry as weaker than it reads. Question records have no species field, so a future feline question would be read as human. The ordering below L0 is this programme's own rule, not from `rubrics.json`.
