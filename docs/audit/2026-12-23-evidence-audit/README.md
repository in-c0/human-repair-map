# Evidence audit 2026-12-23 — claim records against their primary sources

**What this is.** Every one of the 24 claim records in `records/graph/claims/` was checked against the
sources it cites, by an AI session that did not author any of them. Ranking and verdict rules were
written down first in [METHOD.md](METHOD.md) and committed before the first source was fetched.
Machine-readable results, with every URL fetched, are in [results.json](results.json).

**What this is not.** Nothing here makes a record human-reviewed or independently verified. All 24
claims remain `review.state: "ai-proposed"`, as do all 326 records in the graph. No canonical record
was edited: each real discrepancy is filed as a proposal under `proposals/` for a human steward, who
decides accept / dispute / decline (CONTRIBUTING.md, "Two doors, one queue").

## Counts

| | |
|---|---:|
| Claim records in the graph | 24 |
| Audited | 24 |
| Evidence status `SOURCE_CHECKED (full text)` | 14 |
| Evidence status `SOURCE_CHECKED (abstract)` | 10 |
| Sources opened at full text | 15 |
| Sources opened at abstract only | 14 (+1 whose PMC XML carries front matter only) |
| Sources opened as registry entries (ClinicalTrials.gov v2) | 6 NCT records |
| Sources not retrievable beyond metadata | 2 (Gallico 1984, Sood 2000 — both HTTP 403 at the publisher) |
| Regulatory sources read in full | 1 (FDA Vyjuvek announcement, plus the openFDA label) |

Verdicts, kept as three separate judgments per claim:

| judgment | SUPPORTED | PARTLY_SUPPORTED | NOT_SUPPORTED | COULD_NOT_CHECK |
|---|---:|---:|---:|---:|
| source fidelity | 15 | 7 | 1 | 1 |
| scientific interpretation | 9 | 15 | 0 | 0 |
| capability implication | 11 | 12 | 1 | 0 |

No claim was found to misattribute a source: every DOI resolved at Crossref to the paper the source
record names, and authors, journal and year matched in all 32 DOI-bearing source records. No source
carried a retraction or correction notice in Europe PMC. The problems are elsewhere — in effect
clauses that go past the measurement, in replication counts, and in two negative "nothing works yet"
claims whose cited reviews say something weaker.

## Most consequential discrepancies, worst first

1. **`hrm:claim/en1-lineage-fibroblasts-produce-scar`** (rank 20, but it co-determines the grade of
   `fibrogenic-fibroblast-lineage-control`) — the record's effect says "its ablation reduces
   scarring". Rinkevich 2015 full text, Fig. 5C: "Scar size, measured as a percentage of initial
   wound size, was not significantly different in DT-treated as compared with control wounds
   (P = 0.3192)." Ablation reduced lineage-derived matrix and delayed closure by six days; the
   significant scar-size reduction (P = 0.0003) came from CD26/DPP4 inhibition instead.
   `replication.independentGroups: 2` also counts Driskell 2013, which never tests Engrailed-1.
   → `proposals/hrm-audit-2026-12-23-08.json`
2. **`hrm:claim/no-therapy-reverses-established-fibrosis`** (NOT_SUPPORTED on fidelity) — Henderson
   2020 is cited for "no approved therapy reverses established organ fibrosis; current antifibrotic
   drugs slow progression". The review's own preface says the opposite emphasis: "Long thought to be
   relentlessly progressive and irreversible, both pre-clinical models and clinical trials in various
   organ systems have shown that fibrosis is a highly dynamic process", and it describes fibrosis
   regression in preclinical models. Pirfenidone and nintedanib are never mentioned.
   → `proposals/hrm-audit-2026-12-23-10.json`
3. **`hrm:claim/cultured-epithelial-autografts-permanently-cover-large-burns`** (rank 1, L5) — the
   two sources carrying the claim could not be read at all. Gallico 1984 has no abstract in PubMed or
   Europe PMC and NEJM returned HTTP 403, while the record's locator is "abstract"; Sood 2000
   resolves in Crossref as *J Burn Care Rehabil* 21:S165, subtitle "61." — a one-page meeting
   abstract in a supplement — is absent from PubMed and Europe PMC, and lww.com returned HTTP 403.
   The L5 "in humans, independently" rung of the top-ranked claim therefore rests on a conference
   abstract nobody can open. → `proposals/hrm-audit-2026-12-23-01.json`
4. **`hrm:claim/neurotrophins-enhance-angiogenesis-in-engineered-skin`** (NOT_SUPPORTED on capability
   implication) — the claim supports `cutaneous-sensory-reinnervation`, but Blais 2013 measures
   capillary-like tube formation ("A 40% to 80% increase in the number of capillary-like tubes").
   No innervation endpoint was measured. (An earlier version said the claim has no `replication` object; it has `independentGroups: 0`. Corrected after the second check.)
   → `proposals/hrm-audit-2026-12-23-09.json`
5. **`hrm:claim/acomys-regenerates-full-thickness-skin-without-scar`** — the comparator is given as
   "Mus musculus C57BL/6", but Seifert 2012 used Swiss Webster mice ("obtained from a local supplier
   in Nairobi and in the United States from Charles River") and Gawriluk 2016 used CD1, Swiss Webster
   and MRL/MpJ. C57BL/6 belongs to the Matias Santos record. Seifert's animals are *A. kempi* and
   *A. percivali*, while the record carries one taxon id (NCBITaxon:10068, *A. cahirinus*). The same
   C57BL/6 wording has propagated into the grade note of
   `hrm:capability/mammalian-scar-free-regeneration-target-state`.
   → `proposals/hrm-audit-2026-12-23-07.json`
6. **`hrm:claim/fetal-skin-heals-without-scar`** (rank 3, L5) — rung L5 and
   `independentGroups: 2` rest on one review by one group (Larson, Longaker, Lorenz), with the record
   itself noting that primary fetal-surgery series are not attached. The review does supply a
   checkable number the record omits: human wounds begin to scar at about 24 weeks of gestation.
   → `proposals/hrm-audit-2026-12-23-03.json`
7. **`hrm:claim/yap-inhibition-yields-mouse-wound-regeneration`** (rank 2) — substance confirmed in
   full text, including tensile strength "did not significantly differ from that of unwounded skin"
   (Fig. 4I), but `measurement.assay` lists electron microscopy, which the paper did not do: the
   ultrastructure result is Picrosirius Red histology quantified by a machine-learning fibre
   algorithm. The paper's dose caveat (four doses delayed closure and reduced hair regrowth,
   fig. S7) is missing from the record. → `proposals/hrm-audit-2026-12-23-02.json`
8. **`hrm:claim/cyclic-partial-reprogramming-ameliorates-aging-in-mice`** — "without teratoma
   formation" is unconditional in the record; in the same paper, "cyclic induction of OSKM for 8
   weeks in mice carrying two copies of the OSKM and rtTA cassettes led to ... teratoma formation in
   the liver, kidney, and pancreas (Figures 3E and 3F)". The safe result is specific to single-copy,
   short-term cycles. → `proposals/hrm-audit-2026-12-23-05.json`
9. **`hrm:claim/avotermin-improved-scar-appearance-phase-1-2`** — the statement puts the 6- and
   12-month endpoint on all three studies; the Lancet abstract gives the third study's window as
   "from week 6 to month 7", and the registry shows one of the three (NCT00847795) enrolled elderly
   subjects. The record's `drift` field is confirmed: the phase 3 scar-revision trial NCT00742443
   (350 planned, completed January 2011) has no posted results.
   → `proposals/hrm-audit-2026-12-23-04.json`
10. **`hrm:claim/osk-reprogramming-restores-vision-in-mice`** — everything checks out in full text;
    only the size of the effect is softened in the record's favour. The paper restores "about half of
    visual acuity in the optomotor response (OMR) assay".
    → `proposals/hrm-audit-2026-12-23-06.json`

### Findings reported but not filed as proposals

- **`dermagraft-raises-diabetic-ulcer-closure`** — all figures verified, but the claim-level
  `replication.note` argues that together with the Graftskin trial it "establishes the capability at
  L5". Under the map's own REPLICATES rule ("same finding, different group"), a different product
  from a different sponsor corroborates the capability, not this claim — which is how the sibling
  Graftskin record words it. The argument belongs in the capability's grade note, where it also
  already sits.
- **`hpsc-skin-organoids-form-hair-bearing-skin-in-mice`** — the graft result is 15 of 27 xenografts
  with outgrowing hairs (22% in-grown, 22% failed); the record reads as categorical. Its edge to
  `cutaneous-sensory-reinnervation` describes neurons forming inside the organoid, not host
  reinnervation.
- **`wound-induced-hair-neogenesis-in-adult-mice`** — ">1 cm", "in the centre of the wound" and the
  small-wound comparator are not in the abstract and the full text is not open access, so they are
  COULD_NOT_CHECK rather than wrong.
- **`thick-engineered-tissue-vascularisation-unsolved`** — the negative ("not achieved") is an
  inference from two review abstracts; neither states it. Two concurrent reviews of the same
  literature are counted as `independentGroups: 2`.
- **`synthetic-fibrin-crosslinker-induces-haemostasis-in-rodents`** — verified in full text, but the
  model is a rat femoral-artery injury, which is a compressible vessel, while the capability it
  supports is about *noncompressible* haemorrhage.
- **Systemic: `replication.independentGroups` is used inconsistently.** Sponsor-run human trials are
  given 0, a single originating animal study 1, reviews 2, and one claim counts a group that did not
  test the finding. The field carries the L5 rung, so a steward may want one written rule for what
  the integer counts (independent groups reporting *this* finding, excluding the originator) and a
  build check that it never exceeds the number of attached independent sources.
- **Locators are almost all the bare word "abstract".** `schema/claim.schema.json` says a locator is
  "Required before a record can be reviewed" and the `quote` field is "the whole point of the
  verification packet"; no audited claim carries a `quote`. Where this audit read full text, the
  decisive passage and its figure number are in `results.json` and can be lifted into the records.

## Per-claim verdicts, in the preregistered priority order

| rank | claim | rung | opened | source fidelity | interpretation | capability implication |
|---:|---|---|---|---|---|---|
| 1 | `cultured-epithelial-autografts-permanently-cover-large-burns` | L5 | abstract | COULD_NOT_CHECK | PARTLY | PARTLY |
| 2 | `yap-inhibition-yields-mouse-wound-regeneration` | L2 | full text | PARTLY | PARTLY | SUPPORTED |
| 3 | `fetal-skin-heals-without-scar` | L5 | full text | SUPPORTED | PARTLY | PARTLY |
| 4 | `avotermin-phase-2-surgical-scar-improvement` | L4 | abstract | SUPPORTED | SUPPORTED | PARTLY |
| 5 | `b-vec-topical-gene-therapy-closes-deb-wounds` | L4 | abstract | SUPPORTED | SUPPORTED | SUPPORTED |
| 6 | `fda-approved-b-vec-2023` | L4 | full text | SUPPORTED | SUPPORTED | PARTLY |
| 7 | `transgenic-epidermal-stem-cells-regenerate-functional-epidermis-jeb` | L4 | full text | SUPPORTED | SUPPORTED | SUPPORTED |
| 8 | `avotermin-improved-scar-appearance-phase-1-2` | L4 | abstract | PARTLY | SUPPORTED | SUPPORTED |
| 9 | `iv-aav9-human-cns-transduction-rests-on-two-autopsies` | L4 | abstract | SUPPORTED | SUPPORTED | PARTLY |
| 10 | `myofibroblasts-regenerate-adipocytes-in-mouse-wounds` | L2 | full text | SUPPORTED | SUPPORTED | SUPPORTED |
| 11 | `dermagraft-raises-diabetic-ulcer-closure` | L4 | abstract | SUPPORTED | PARTLY | PARTLY |
| 12 | `graftskin-raises-diabetic-ulcer-closure` | L4 | abstract | SUPPORTED | SUPPORTED | SUPPORTED |
| 13 | `adult-mammalian-wounds-heal-by-scar` | L5 | full text | SUPPORTED | PARTLY | SUPPORTED |
| 14 | `cyclic-partial-reprogramming-ameliorates-aging-in-mice` | L2 | full text | PARTLY | PARTLY | PARTLY |
| 15 | `hpsc-skin-organoids-form-hair-bearing-skin-in-mice` | L2 | full text | SUPPORTED | PARTLY | PARTLY |
| 16 | `osk-reprogramming-restores-vision-in-mice` | L2 | full text | SUPPORTED | PARTLY | SUPPORTED |
| 17 | `acomys-ear-regeneration-independent-replication` | L2 | full text | SUPPORTED | SUPPORTED | PARTLY |
| 18 | `wound-induced-hair-neogenesis-in-adult-mice` | L2 | abstract | PARTLY | PARTLY | SUPPORTED |
| 19 | `acomys-regenerates-full-thickness-skin-without-scar` | L2 | full text | PARTLY | PARTLY | SUPPORTED |
| 20 | `en1-lineage-fibroblasts-produce-scar` | L2 | full text | PARTLY | PARTLY | PARTLY |
| 21 | `neurotrophins-enhance-angiogenesis-in-engineered-skin` | L1 | abstract | SUPPORTED | PARTLY | NOT_SUPPORTED |
| 22 | `synthetic-fibrin-crosslinker-induces-haemostasis-in-rodents` | L2 | full text | SUPPORTED | PARTLY | PARTLY |
| 23 | `thick-engineered-tissue-vascularisation-unsolved` | L2 | abstract | PARTLY | PARTLY | SUPPORTED |
| 24 | `no-therapy-reverses-established-fibrosis` | L0 | full text | NOT_SUPPORTED | PARTLY | PARTLY |
Reasons, with the decisive passage and its locator for each judgment, are in
[results.json](results.json), one entry per claim, together with every URL fetched and what was
opened per source (full text / abstract / registry entry / metadata only, with HTTP status where a
source could not be retrieved).

## How it was done

- Crossref `api.crossref.org/works/<doi>` for metadata on all 32 DOI-bearing sources (6 returned 429
  on the first pass and were retried after a pause).
- Europe PMC `search?query=DOI:"<doi>"&resultType=core` for abstracts, PMCIDs, publication types and
  correction notices; `/<PMCID>/fullTextXML` and PubMed `efetch?db=pmc` for full text where open.
- PubMed `efetch?db=pubmed` for Gallico 1984 (citation only — the record holds no abstract).
- ClinicalTrials.gov API v2 for the five NCT ids named in records plus a sponsor search for
  avotermin (`query.intr=avotermin`).
- fda.gov for the Vyjuvek announcement and openFDA for the approved label.
- Generic User-Agent, no contact address, at most ~1.5 requests/s, responses cached so nothing was
  fetched twice.

## What was not audited

Everything outside `records/graph/claims/`: 30 graph capability records and the 155 cell-derived
capabilities, 31 cells, 16 CNS-delivery routes, 5 v0.1 capabilities, 10 goals, 20 questions and 6
experiments. Capability grade notes were read only where a claim bore on them (one propagated error
is flagged above, in `mammalian-scar-free-regeneration-target-state`). Inside the claims, no
supplementary material, figure source data or deposited dataset was opened, and two sources could not
be read at all (Gallico 1984, Sood 2000). Every unanswered question in the graph stays unanswered.

Research state only. Not a clinical tool. It does not diagnose, recommend treatment, or make any
prediction about any person.
