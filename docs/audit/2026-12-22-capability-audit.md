# HRM capability audit — 2026-12-22

Independent executable audit of what Human Repair Map actually does today. Run from a session that did
not author any of the work being checked, on a different machine and a different Python/NumPy build than
the original runs. USH policy revision `6d19eb9305d9`.

**Repository state audited:** `in-c0/human-repair-map` @ `e68f5cd0433c02e27ffb8f8c386e591cf3140d11` (main),
20 remote branches, 10 open PRs, 18 open issues.
**Environment:** macOS 24.6.0 (darwin), Node v26.5.0, Python 3.15 / NumPy 2.5.5.

This document records what was executed and what was observed. It is not a scientific result and it does
not verify any biological claim. Nothing here is human-reviewed science; the graph remains
`HUMAN REVIEW: NONE` at 0/326 records.

---

## 1. Capability tiering

Each capability is placed in exactly one tier by what was actually executed, not by what is written down.

| Capability | Tier | How it was established |
|---|---|---|
| Deterministic graph build (326 records) | **REPRODUCED** | `node scripts/build.mjs` rebuilt all generated artifacts; `git status` clean afterwards, i.e. committed artifacts are byte-identical to a fresh build. Content hash `6c6db5f42d33`. |
| Schema / reference / cycle validation | **EXECUTED** | Build rejects dangling references, dependency cycles and unsupported grade structure; ran clean on current records. |
| MCP + REST server | **REPRODUCED** | `node mcp/test.mjs` → **56/56 passed**, including the prediction hash-chain tamper negative control. |
| Live deployment integrity | **REPRODUCED** | `https://humanrepairmap.com/api` and `/graph/manifest.json` report content hash `6c6db5f42d339ed08f70417b3e05726bb9e911aa69645fd82bcc7c4808a02187`, matching the local rebuild exactly. The deployed graph is the graph in this repository. |
| Graph answers "what blocks this / what next" | **EXECUTED (live)** | Live `POST /mcp` calls to `rank_research_questions` and `find_blockers` returned structurally ranked open questions and direct + transitive blockers for `hrm:goal/scarless-skin-repair`, each with the no-probabilities caveat attached. |
| Public contribution path | **EXECUTED** | 10 open PRs were filed through `propose_change`; `/api/stats` reports 8 submitted proposals, 26 open predictions, 35 chain events. End-to-end path works — **but see §3, no external operator has used it.** |
| Observability experiment 01 | **REPRODUCED** | See §2. |
| Observability experiment v2 (domain shift) | **REPRODUCED** | See §2. |
| Post-impact identifiability 01 | **EXECUTED** | `identifiability_01.py` → A only R²=0.482, A+B R²=0.981. No prior published table in-repo to compare against, so reproduction of a *recorded* value is not claimed. |
| Participant-overlap audit test | **NOT RUN** | `test_participant_overlap_audit.py` requires `pytest`, absent from the audit environment. Not a defect in the code; not executed, so not claimed. |
| HRM / Feline | **ABSENT** | See §3. |
| Genesis (Human or Feline) | **ABSENT** | See §3. |
| RSI loop | **ABSENT** | No versioned performance history, no acceptance-test harness, no rollback mechanism found in the repository. |
| Product benchmark vs alternatives | **ABSENT** | No benchmark harness, no baseline configuration, no recorded comparison. |
| Parallel-scaling measurement | **ABSENT** | No concurrency instrumentation or throughput record. |

## 2. Independently reproduced computational results

Both are **SYNTHETIC** experiments — Gaussian latent states and linear/`tanh` sensors. They demonstrate a
structural identifiability property of a toy forward model. They say nothing about whether any real EEG,
fNIRS, blood or ultrasound sensor observes an independent brain-injury variable, and R² is not
sensitivity, specificity or diagnostic accuracy.

**`research/post-impact-brain/observability_experiment.py`** — original run 2026-11-15, seed 20261115.
Re-run 2026-12-22 on different hardware and a different NumPy build:

| Measurements | Recorded R² | Re-run R² |
|---|---:|---:|
| A only | 0.4789 | **0.4789** |
| A + redundant C | 0.4787 | **0.4787** |
| A + independent B | 0.9561 | **0.9561** |
| A + B + C | 0.9561 | **0.9561** |

**`research/post-impact-brain/observability_shift.py`** — all seven rows of the recorded IID/OOD table in
`OBSERVABILITY_V2.md` reproduced to the stated precision, including the sign reversals that carry the
finding (A + independent B: IID S1 `+0.819` → OOD S1 `-0.673`). The in-script sanity assertion passed.

Interpretation unchanged from the originals: a second *independent* observation resolves an ambiguity a
*redundant* one cannot, and independence is still not sufficient under out-of-distribution nuisance shift.
Reproducibility here is a property of the code and the seed. It is not evidence about biology.

## 3. Verified gaps

These are the findings that contradict the programme description, each checked rather than assumed.

**HRM / Feline does not exist.** Case-insensitive search for `feline` across the entire repository
(excluding `.git`) returns **zero files and zero matches**. `bertie` returns zero. No record in the graph
carries a `Felis catus` species value. The `species` field is present in the capability, claim and
experiment schemas and is populated for human, mouse, pig, `Acomys` and rodent records, so the
*infrastructure* for species differentiation exists and is used — but there is no feline content to
differentiate. The feline programme is **DESIGN_ONLY**.

**Genesis does not exist.** Every `genesis` match in the repository is the biological suffix in
"hair-follicle neogenesis" and similar terms. There is no Genesis capability dependency graph.
**DESIGN_ONLY**.

**The extra public routes are a catch-all, not pages.** `/`, `/map`, `/feline`, `/feline/map`,
`/questions`, `/experiments`, `/contribute`, `/genesis` and `/genesis/feline` all return HTTP 200 — and all
return the **identical 118,238-byte document**. `index.html` contains no `pushState`, no `popstate` and no
`location.pathname` handling, so there is no client-side router either. The site is one page; the 200s
prove the host's fallback works, not that the routes are implemented. Any report that treats route
liveness as feature coverage is wrong.

**No external contributors.** Of 27 pull requests ever opened, 24 are authored by the owner's account
(`in-c0`) and 3 by `app/github-actions`; all 67 commits are the owner's accounts (`ava kim` / `AvaKim` /
`ji`). All 5 issue comments are the owner's. Independent contributing operators: **0** against a target of 10. The
contribution *path* is proven; its *uptake* is not.

**Scientific coverage is narrow.** 185 of the 326 records are capabilities, but 155 of those are derived
from the 31-node body grid rather than hand-authored, and the 10 goals are 6 skin goals plus
`established-scar-repair`, `rejuvenation`, `systemic-rejuvenation` and `universal-repair`. The grid spans
11 organ-system groups, which gives scaffolding across systems, but hand-authored capability depth exists
only for delivery, editing, sensing, target-state and verification. Most damage domains named in the
programme (oncological, infectious, mitochondrial, metabolic, immunological, developmental, environmental)
have no authored research branch.

## 4. External benchmark availability — verified against primary sources

Checked against the Hugging Face dataset API on 2026-12-22, not from memory:

| Benchmark | Status | License | Notes |
|---|---|---|---|
| `futurehouse/lab-bench` | public, **not gated**, not disabled | CC-BY-SA-4.0 | `sha 5c77cec6`, last modified 2025-09-27, 1K–10K items, parquet, text+image |
| `futurehouse/BixBench` | public, **not gated**, not disabled | Apache-2.0 | `sha f8cc3bdc`, last modified 2025-10-01, <1K items, JSONL + per-capsule zips |

Both are usable without additional expenditure or access negotiation. Suitability for HRM's own tasks is
**not** established by availability; neither has been run here.

## 5. Blockers

1. **Graph extension is spec-gated.** Adding feline or Genesis records is data work under USH, which
   requires an approved, locked specification before implementation. No such spec exists for either
   programme. This audit therefore records the gap rather than filling it. Unblocking needs an owner- or
   ChatGPT-authored high-level spec for the feline programme's scope, species-transfer rules and evidence
   grading, approved before any record is written.
2. **No human reviewer, anywhere.** 0/326 records are human-reviewed, and the v0.4 researcher pilot
   (issue #3) has not run. Every scientific statement in the graph is AI-proposed and unchecked. No amount
   of additional AI criticism changes this number.
3. **`pytest` absent** from the audit environment, so one existing test was not executed.
4. **Benchmark comparison has no baseline configuration.** A product comparison cannot be run until the
   A–E configurations, their matched budgets and their pre-registered acceptance criteria are written down
   and approved; inventing them mid-run would make the result unfalsifiable.

## 6. What this audit does not establish

It does not establish that HRM accelerates research, that any mapped capability is correctly graded, that
any cited source says what the record claims it says, or that any result here bears on human or feline
biology. It establishes that the engine builds deterministically, serves what it builds, passes its own
tests, answers its structural queries live, and that four of the programme's advertised components do not
yet exist.
