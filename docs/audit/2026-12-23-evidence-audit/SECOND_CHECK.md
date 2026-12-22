# Second check of the 2026-12-23 evidence audit — eight claims re-opened at source

Reviewer: a second AI session (Claude Code, Anthropic) that wrote neither the records nor the
audit. Start 2026-12-22T22:59Z, end 2026-12-22T23:10Z UTC. Machine-readable verdicts:
`second-check.json` in this folder.

Method, in two passes, so the blind order is provable from git history:

- **Pass 1 (blind).** The eight claim records were read, then their cited sources were opened
  directly (Europe PMC REST core search and `fullTextXML`; NCBI `efetch db=pmc` for NIHPA
  author manuscripts where Europe PMC returned HTTP 500; PubMed `efetch` for abstracts;
  ClinicalTrials.gov API v2), at ≤3 requests/s with a generic User-Agent and no contact
  address. Verdicts were written and committed **before** the audit's `README.md`,
  `results.json` or any `proposals/hrm-audit-2026-12-23-NN.json` was opened. Only
  `METHOD.md` — the preregistered method, which contains no findings — was read first.
- **Pass 2 (compare).** The audit's entries and all ten proposals were then read, and every
  quoted passage, P value, figure number, dose, strain, enrolment count and date in them was
  checked against the retrieved source text.

Full text was obtained for Rinkevich 2015, Driskell 2013, Henderson 2020, Seifert 2012,
Gawriluk 2016, Ocampo 2016, Lu 2020, Mascharak 2021 and Larson 2010. Brant 2016 and Maden 2018
are not in PMC (abstract only). Ferguson 2009 is not open access (structured abstract plus the
three cited registry entries, and the phase 3 entry).

## Agreement table

| Claim | What I opened | My blind verdict (source fidelity) | Audit verdict | Agreement | Notes |
|---|---|---|---|---|---|
| `en1-lineage-fibroblasts-produce-scar` | Rinkevich 2015 full text (PMC5088503, NIHPA); Driskell 2013 full text (PMC3868929) | PARTLY_SUPPORTED | PARTLY_SUPPORTED | **AGREE** | Both sessions landed on the same decisive passage: ablation did not reduce scar size (P = 0.3192, Fig. 5C); the scar-size reduction (P = 0.0003) is the CD26 inhibitor result. Driskell never tests Engrailed-1 (0 hits for `En1`/`Engrailed` in its full text). |
| `no-therapy-reverses-established-fibrosis` | Henderson 2020 full text (PMC8034822, NIHPA) | NOT_SUPPORTED | NOT_SUPPORTED | **AGREE** | The review's Preface argues the opposite emphasis ("Long thought to be relentlessly progressive and irreversible … fibrosis is a highly dynamic process"); pirfenidone and nintedanib are never mentioned; Table 1 is captioned "Drugs tested in phase 2 or phase 3 clinical trials", so no approved antifibrotic is named at all. |
| `acomys-regenerates-full-thickness-skin-without-scar` | Seifert 2012 full text (PMC3480082); Gawriluk 2016 full text (PMC4848467); Brant 2016, Maden 2018 abstracts | PARTLY_SUPPORTED | PARTLY_SUPPORTED | **AGREE** | Comparator strain in the record ("C57BL/6") is contradicted: Seifert used Swiss Webster, Gawriluk CD1, Swiss Webster and MRL/MpJ. Phenotype and tissue list are supported at figure level (Seifert Fig. 4). |
| `cyclic-partial-reprogramming-ameliorates-aging-in-mice` | Ocampo 2016 full text (PMC5679279, NIHPA) | SUPPORTED (with the teratoma condition noted) | PARTLY_SUPPORTED | PARTLY_AGREE | Same fact, different threshold: teratomas did form under cyclic induction in two-copy OSKM mice at 8 weeks (Figs. 3E, 3F). I read the record's existing "narrow safe window" limitation as already carrying that; the audit does not. No factual disagreement. "Aged wild-type" = 12-month-old mice in both of us. |
| `osk-reprogramming-restores-vision-in-mice` | Lu 2020 full text (PMC7752134) | SUPPORTED | SUPPORTED | **AGREE** | "restoring about half of visual acuity in the optomotor response (OMR) assay" confirmed verbatim; TET1/TET2 dependence confirmed (Fig. 2f, Extended Data Figs. 6, 10f). |
| `yap-inhibition-yields-mouse-wound-regeneration` | Mascharak 2021 full text (PMC9008875, NIHPA) | SUPPORTED | PARTLY_SUPPORTED | PARTLY_AGREE | **The audit is right and I was wrong**: "electron microscopy" occurs nowhere in the retrieved manuscript; ultrastructure came from Picrosirius Red histology with a machine-learning algorithm profiling 26 features (Fig. 4H, Methods). My verdict should move to PARTLY_SUPPORTED. Caveat: the Science supplementary materials were not retrieved. |
| `fetal-skin-heals-without-scar` | Larson 2010 full text (PMC4229131, NIHPA) | PARTLY_SUPPORTED | SUPPORTED | PARTLY_AGREE | We agree the L5 rung and `independentGroups: 2` rest on one review from one group. I am stricter on fidelity: the record drops the review's size qualifier ("in fetal lambs, over 50% of wounds >4 mm in diameter heal with scar") and "full-thickness" is the record's word, not the review's. |
| `avotermin-improved-scar-appearance-phase-1-2` | Ferguson 2009 abstract; NCT00847925, NCT00847795, NCT00629811 (and NCT00742443) registry entries | PARTLY_SUPPORTED | PARTLY_SUPPORTED | **AGREE** | Every number in the record matches the abstract exactly. Audit's extra findings (third study ran week 6 to month 7; NCT00847795 enrolled subjects 60+; phase 3 NCT00742443, 350 planned, no posted results) all confirmed in the registry. |

Two proposals outside the eight, sanity-checked on their central assertion:

| Proposal | Central assertion | Status |
|---|---|---|
| `hrm-audit-2026-12-23-01` (cultured epithelial autografts) | Neither Gallico 1984 nor Sood 2000 is retrievable; PubMed holds no abstract for Gallico and Sood is a supplement abstract absent from PubMed/Europe PMC | **Confirmed.** PubMed efetch for PMID 6379456 returns the citation only; Europe PMC search for DOI `10.1097/00004630-200001001-00061` returns `hitCount 0`. |
| `hrm-audit-2026-12-23-09` (neurotrophins / angiogenesis) | The `supports` edge points at sensory reinnervation while the endpoint is capillary-like tube formation | **Central assertion confirmed** (quotes verbatim from the Blais 2013 abstract, record's endpoint is "angiogenesis in the construct"), **but one assertion in it is wrong** — see below. |

## Audit assertions that are wrong or unconfirmed (most important first)

1. **WRONG — proposal 09.** It states "the record has no replication object at all (the field
   is absent)" and proposes adding one. `records/graph/claims/neurotrophins-enhance-angiogenesis-in-engineered-skin.json`
   does carry `"replication": {"independentGroups": 0}`. The proposed addition already exists,
   and the stated defect is not real. Outside my eight, found while sanity-checking.
2. **Presentational slip — proposal 07.** The Seifert strength figures are quoted correctly
   ("2.3 MPa ± 0.19 versus 0.11 MPa ± 0.03") but introduced as "unwounded Acomys versus Mus
   skin"; 2.3 ± 0.19 MPa is *Mus*, 0.11 ± 0.03 MPa is *Acomys* (both species pooled). The
   numbers are Seifert's descriptive statistics verbatim; only the order of the two species in
   the sentence is reversed.
3. **Scope caveat — proposal 02.** "No electron microscopy appears in the paper" is confirmed
   for everything retrieved (main text, methods summary, figure legends: zero occurrences) but
   the Science supplementary materials were not retrieved, so the statement is not established
   for the supplement. The substantive point — ultrastructure was measured by Picrosirius Red
   histology plus a machine-learning algorithm, not EM — stands.
4. **Corrects nothing — proposal 05.** "The progeroid model is the LAKI *Lmna* G609G mouse,
   not G608G" is factually right (G609G appears in the paper), but the record never asserts
   G608G, so as a correction it has no target.
5. **Omission — proposal 04.** Not wrong, but it misses a fidelity gap I found: the record
   says avotermin was given "before and 24 h after wounding" in all three studies, while
   NCT00629811 records that its Group 2 received the second dose on Day 0, "10 to 30 minutes
   after wound closure".

Nothing else came back UNCONFIRMED. Every quoted passage, P value, figure number, dose,
strain, enrolment count and date in the eight audited entries and the ten proposals that could
be checked against a retrieved source matched that source; no invented quote or number was
found. The audit's own COULD_NOT_CHECK labels for non-retrievable sources were honest in the
two cases I tested.

## What this second check does and does not establish

This is a second AI session reading the same primary sources, nothing more. Where the two
sessions independently reach the same verdict on the same decisive passage — on six of the
eight claims, including the two with real defects (`no-therapy-reverses-established-fibrosis`,
whose cited review does not support it, and the wrong Acomys comparator strain) — it raises
confidence that the audit's source-fidelity findings describe what the sources actually say,
because two sessions that did not see each other's work fetched the same text and quoted the
same lines. It does not make any finding true, it does not test anything neither session
retrieved (publisher-locked full texts, supplementary materials, the unpublished avotermin
phase 3), and two AI sessions sharing a model family can share a blind spot — I missed the
"electron microscopy" error that the audit caught, which is exactly the asymmetry a single
session cannot detect in itself. This is **not human review**: no record's `review.state`
changes, every audited record stays `ai-proposed`, and accepting, amending or rejecting any
proposal remains a named human steward's decision.
