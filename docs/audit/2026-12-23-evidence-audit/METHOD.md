# Evidence audit 2026-12-23 — method (written before any source was opened)

Auditor: an AI session (Claude Fable 5.2, Anthropic) that did not author the records.
Start: 2026-12-22T22:43:22Z. Repository state: `claude/hrm-evidence-audit` at `9fdaa54`.

This file is committed on its own, before the first source request, so the audit order
and the verdict rules are fixed in advance. Nothing in this audit makes a record
human-reviewed or independently verified. Every record stays `ai-proposed`; the audit only
produces machine-readable findings and proposals for a human steward.

## 1. Inventory (from `records/`, no source opened)

`node scripts/build.mjs` reports 326 graph nodes: 185 capability (30 files in
`records/graph/capabilities/` + 155 derived from the 31 cells), 31 cell, 24 claim,
6 experiment, 10 goal, 20 question, 16 route, 34 source.

There are **24 claim records**, citing 34 source records (33 with a DOI, 1 regulatory URL).
The brief asked for at least 25 audited claims; only 24 exist, so the target is all 24, in
the ranked order below. If time runs out, the unaudited tail is reported as unaudited.

Out of scope: the 16 CNS-delivery routes and 5 v0.1 capabilities (they carry evidence
statements of their own but are not `claim` records), capability grade notes, questions,
experiments and goals — except where a claim finding bears directly on a capability grade,
which is reported under "capability implication".

## 2. Ranking (preregistered)

Computed by `rank.mjs` in this folder from the records alone:

    score = 3 x rung            (L0..L5 -> 0..5: a higher asserted rung costs more if wrong)
          + 2 x direct          (capabilities/goals in claim.supports)
          + min(transitive, 10) (distinct goals/capabilities reachable upward from those
                                 through requires groups and goal.parent)
          + 2 x determines      (supported capabilities whose grade.rung equals the claim's rung,
                                 i.e. the claim can be the one that sets the grade)
          + edges               (contradicts + replicates edges stored on the claim)
          + 2 if replication.independentGroups <= 1 (single-group result)
          + clinical            (3 = human participants and measured "function";
                                 2 = human, other measure; 0 = animal / in vitro)

Ties: higher rung first, then id. The weights are a judgment, not a measurement; they are
stated so that someone who disagrees can recompute the order.

| rank | claim | rung | direct | transitive | determines grade | edges | indep. groups | clinical | score |
|---:|---|---|---:|---:|---:|---:|---:|---:|---:|
| 1 | `cultured-epithelial-autografts-permanently-cover-large-burns` | L5 | 1 | 3 | 1 | 0 | 2 | 3 | 25 |
| 2 | `yap-inhibition-yields-mouse-wound-regeneration` | L2 | 3 | 5 | 3 | 0 | 0 | 0 | 25 |
| 3 | `fetal-skin-heals-without-scar` | L5 | 1 | 3 | 1 | 0 | 2 | 2 | 24 |
| 4 | `avotermin-phase-2-surgical-scar-improvement` | L4 | 1 | 3 | 1 | 1 | 0 | 2 | 24 |
| 5 | `b-vec-topical-gene-therapy-closes-deb-wounds` | L4 | 1 | 3 | 1 | 0 | 0 | 3 | 24 |
| 6 | `fda-approved-b-vec-2023` | L4 | 1 | 3 | 1 | 0 | 0 | 3 | 24 |
| 7 | `transgenic-epidermal-stem-cells-regenerate-functional-epidermis-jeb` | L4 | 1 | 3 | 1 | 0 | 0 | 3 | 24 |
| 8 | `avotermin-improved-scar-appearance-phase-1-2` | L4 | 1 | 3 | 1 | 0 | 0 | 2 | 23 |
| 9 | `iv-aav9-human-cns-transduction-rests-on-two-autopsies` | L4 | 1 | 2 | 1 | 0 | 0 | 2 | 22 |
| 10 | `myofibroblasts-regenerate-adipocytes-in-mouse-wounds` | L2 | 2 | 4 | 2 | 0 | 0 | 0 | 20 |
| 11 | `dermagraft-raises-diabetic-ulcer-closure` | L4 | 1 | 0 | 0 | 0 | 0 | 3 | 19 |
| 12 | `graftskin-raises-diabetic-ulcer-closure` | L4 | 1 | 0 | 0 | 0 | 0 | 3 | 19 |
| 13 | `adult-mammalian-wounds-heal-by-scar` | L5 | 0 | 0 | 0 | 1 | 2 | 2 | 18 |
| 14 | `cyclic-partial-reprogramming-ameliorates-aging-in-mice` | L2 | 2 | 2 | 2 | 0 | 0 | 0 | 18 |
| 15 | `hpsc-skin-organoids-form-hair-bearing-skin-in-mice` | L2 | 2 | 4 | 1 | 0 | 0 | 0 | 18 |
| 16 | `osk-reprogramming-restores-vision-in-mice` | L2 | 2 | 2 | 2 | 0 | 0 | 0 | 18 |
| 17 | `acomys-ear-regeneration-independent-replication` | L2 | 1 | 3 | 1 | 1 | 1 | 0 | 16 |
| 18 | `wound-induced-hair-neogenesis-in-adult-mice` | L2 | 1 | 4 | 1 | 0 | 1 | 0 | 16 |
| 19 | `acomys-regenerates-full-thickness-skin-without-scar` | L2 | 1 | 3 | 1 | 0 | 1 | 0 | 15 |
| 20 | `en1-lineage-fibroblasts-produce-scar` | L2 | 1 | 3 | 1 | 0 | 2 | 0 | 13 |
| 21 | `neurotrophins-enhance-angiogenesis-in-engineered-skin` | L1 | 1 | 4 | 1 | 0 | 0 | 0 | 13 |
| 22 | `synthetic-fibrin-crosslinker-induces-haemostasis-in-rodents` | L2 | 1 | 0 | 1 | 0 | 0 | 0 | 12 |
| 23 | `thick-engineered-tissue-vascularisation-unsolved` | L2 | 0 | 0 | 0 | 1 | 2 | 0 | 7 |
| 24 | `no-therapy-reverses-established-fibrosis` | L0 | 0 | 0 | 0 | 1 | 1 | 2 | 5 |

## 3. What is checked for each claim

For every source in `claim.evidence`:

1. **Citation metadata** — the DOI in the source record is resolved at Crossref
   (`api.crossref.org/works/<doi>`); title, first author, journal, year are compared with the
   source record. PMID checked through Europe PMC / PubMed where the record gives one.
2. **Content** — abstract from Europe PMC REST (`search?query=DOI:...&resultType=core`) or
   PubMed efetch; full text from Europe PMC `/{PMCID}/fullTextXML` when the paper is in the
   open-access subset; ClinicalTrials.gov API v2 for NCT ids named in a record; the FDA page
   for the regulatory source.
3. Against what was read: species, model, intervention, comparator, endpoint, direction and
   size of the result, every number quoted in the record, design label, peer-review status,
   and whether the asserted rung and replication statement follow from it.

What was opened is recorded per source as one of `full text`, `abstract`,
`registry entry`, `metadata only`, `not retrieved (HTTP <status>)`.

## 4. Verdicts

Three separate judgments per claim, as CONTRIBUTING.md requires:

- **source fidelity** — does the source say what the record says it says?
- **interpretation** — is the inference warranted under the stated experimental context
  (species, model, design label, rung, replication statement)?
- **capability implication** — does this evidence justify the `supports` edge and the grade of
  the capability it points to?

Each is one of `SUPPORTED`, `PARTLY_SUPPORTED`, `NOT_SUPPORTED`, `COULD_NOT_CHECK`, with a
reason that quotes or closely paraphrases the decisive passage and gives its locator.

Rules fixed in advance:

- **Abstract cap.** If only an abstract was read, a verdict of SUPPORTED means "the abstract
  supports it". Any element of the record that is not in the abstract (a number, a tissue
  list, a comparator) is COULD_NOT_CHECK for that element, and source fidelity is at most
  PARTLY_SUPPORTED when such an element is part of the claim's statement or effect.
  The evidence status label is `SOURCE_CHECKED (abstract)` or `SOURCE_CHECKED (full text)`;
  a claim gets the full-text label only if full text was read for every source that carries
  a checked element. Mixed cases are labelled abstract and the per-source access is listed.
- **Not retrieved.** If a source cannot be retrieved, the verdict is COULD_NOT_CHECK with the
  HTTP status. No verdict is inferred from memory of the paper.
- **No invention.** Every quoted passage, number, DOI and identifier in the results comes from
  a response fetched in this audit and saved under the scratch directory; URLs are listed in
  `results.json`.
- **Knowledge outside the fetched sources** (for example a later replication the auditor
  believes exists) is not used for a verdict. It may be mentioned as an unverified lead,
  labelled as such.
- **Discrepancy threshold for a proposal.** A proposal file is written when a fetched source
  contradicts a specific element of a record (number, species, design, date, identifier,
  rung/replication logic by the map's own rubric). Elements that merely could not be checked
  from an abstract do not get a proposal; they are listed in the README.
- Records under `records/` are not edited. Acceptance is a human steward's decision.

## 5. Request etiquette

At most 3 requests per second, generic User-Agent, no contact address, responses cached in the
scratch directory so nothing is fetched twice.
