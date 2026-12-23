# Genesis (Human and Feline) — programme charter

Status: **APPROVED by the owner on 2026-12-23 ("A1도 승인").** Evidence class: DESIGN_ONLY.

Genesis is a **conceptual** integrated regeneration system. No Genesis chamber exists. Nothing in this
programme is a device design, a clinical claim or a description of a demonstrated capability, and every
artifact that shows or names Genesis says so on its face.

## What the programme produces

A requirements graph, derived from HRM, that answers one question: *if complete biological repair were
possible, what would a system have to be able to do, and which of those abilities exist today at what
evidence rung?* Genesis adds no science of its own. It is a view over HRM capabilities.

## Structure

Six capability classes. Each Genesis requirement must point at one or more existing HRM capability or
question records; a requirement with nothing to point at is recorded as a gap, not filled in.

| Class | Question it answers | Typical HRM anchors |
|---|---|---|
| Sensing | What is damaged, where, at what resolution, without causing harm? | sensing capabilities, observability questions |
| Target state | What is the correct state to restore, for this individual? | target-state capabilities; identity-preservation questions |
| Delivery | Can an intervention reach that tissue and cell type, and only that? | delivery capabilities (e.g. CNS delivery records) |
| Intervention | Can the damage be removed, replaced or reprogrammed? | editing, cell, tissue and organ capabilities |
| Monitoring and verification | Did it work, and how would we know it did not? | verification capabilities, endpoints |
| Safety and reversibility | What stops it, undoes it, or bounds its harm? | safety claims (human-gated) |

## Rules

1. Requirement status is computed from its anchors: the weakest anchor decides. No requirement is ever
   stronger than the weakest HRM record under it.
2. Genesis Human and Genesis Feline are separate graphs over species-separate anchors. A human anchor
   never satisfies a feline requirement (see `programme/feline/CHARTER.md`).
3. "Can we restore the body without losing the person?" is carried as explicit open questions under
   Target state (memory, identity, neural continuity). They stay open until evidence exists; target-state
   and ethics content is human-authored only, per `ontology/review-states.json`.
4. Any visual, film or page about Genesis carries the words "conceptual future technology" and links to
   the real status of each requirement it depicts.

## Acceptance for "programme established" (checked by a session that did not build it)

- A generated Genesis Human view lists every requirement with its anchors, weakest rung and gaps, built
  by `scripts/build.mjs` from records, with no hand-edited status.
- A negative test: a requirement with no anchor renders as a gap and fails the build if marked satisfied.
- The count of requirements that are gaps is shown at the top of the view.

## Stop conditions

Any text that presents the chamber as existing, planned for a date, or clinically validated.
