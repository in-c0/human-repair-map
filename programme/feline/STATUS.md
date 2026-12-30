# HRM / Feline — status

**Current state, 2026-12-30.** Everything below the line "Status after the first batch" is the record of 2026-12-23 and is
kept as history; where it differs, this section holds.

| | count |
|---|---:|
| goals | 6 |
| capabilities | 12 |
| claims | 24 |
| open questions | 9 |
| sources | 23 |
| human-reviewed | 0 of 51 reviewable records |

What changed on 2026-12-30, after the external review on issue #60 (its section 5) and a re-reading of the sources:

- **The goal's logic.** Keeping kidney function, restoring it and replacing the kidney are three goals, and a longer life with fewer
  crises is a fourth. Success in one lends nothing to another, and the build enforces it. Knowing the burden, early detection and staging
  are goals of their own, no longer listed as necessary for one cat's kidney.
- **Claims attached only to what they test.** Null trials now count against the treatment they tested, not against repair in general.
  The acute-injury finding on AIM and the "renal disorder" death count support nothing about chronic disease.
- **Nine studies added**, among them a small controlled study of recombinant AIM in cats with CKD (2026) and a second null cell trial (2026).
- **Grades.** Staging lowered from L4 to L3. Slowing of function loss is its own capability at L3 on a blood marker; fewer crises and
  renal deaths stay at L4. No grade was raised.
- **Ten new build rules**, each with a fixture the build accepted before (`tests/species-rule.test.mjs`, 53 assertions).
- **Reviewer packet**: `programme/feline/reviewer-packet/`, with a blind citation check. Charter acceptance check 4 asks that a packet
  exists and that nobody is contacted without the owner's yes. The packet exists; nobody has been contacted.

Still open: a site page for the feline programme; the full texts of Ross 2006, King 2006, Mizutani 2006, Elliott 2000 and Schmiedt 2008;
a search in a bibliographic database; any human review.

---

## Status after the first batch

Written 2026-12-23 (UTC) by the AI session that built the batch. Evidence class: the records are
AI-PROPOSED; the build and tests were RUN in this session. No human has opened any source. Nothing
here is veterinary advice.

The charter says acceptance is "checked by a session that did not write the records". This file is
the writer's own account, so every "met" below means "met on the writer's evidence, independent check
still owed".

## What exists

One goal, and only one: `hrm:goal/feline-ckd-kidney-function` — kidney function preserved or restored
in cats with chronic kidney disease. Chronic kidney disease is the first condition in the charter's
list. No second condition was started.

| | count |
|---|---:|
| goal | 1 |
| capabilities | 8 |
| claims | 15 |
| open questions | 9 |
| sources | 14 |
| human-reviewed | 0 of 33 reviewable records |

The capability chain, with the rung each one has now (rungs read relative to cats since the owner's
decision of 2026-12-23; the first version of this file capped everything at L3 — see "After the
independent check" below):

- measure how common CKD is and how many deaths it accounts for — L3
- detect loss of function before azotaemia — L3, with a contradicting systematic review attached
- stage severity and predict course — L4
- reduce uraemic crises and renal deaths (id `feline-ckd-progression-slowing`; slowing of function loss not shown) — L4, on one 45-cat randomised trial, with one non-randomised study and a null drug trial attached
- reduce proteinuria — L4, a biomarker only; not required by the goal
- identify a cause that could be targeted — L0; not required by the goal
- reverse established damage — L0
- replace the kidney by transplantation — L3, one uncontrolled series

The goal needs the first four together, and then either reversal or replacement.

Graph after the batch: 373 nodes (326 before). The content hash was `08b0d2c8e256…` when this file was
first written and is `39fda69f916f…` after the corrections below (full hash in
`public/graph/manifest.json`). The 326 earlier records are byte-identical in `graph.jsonl`.

## The charter's four acceptance checks

1. **A goal, its capability chain and its open questions exist with feline-only sources — met.**
   All 15 claims carry `context.species = NCBITaxon:9685`. Every source they cite lists
   `NCBITaxon:9685` in `subjects.species`; the build enforces it and `mcp/test.mjs` asserts it.
   Three sources are mixed-species (the IRIS guideline and the SDMA systematic review cover dogs and
   cats; Sugisawa 2016 reports cats and mice). Only what was measured in cats is in a claim.

2. **The build passes and rejects a feline claim whose only source is non-feline, with a negative
   test that failed before the rule existed — met.**
   Commit `eaac998` added `tests/species-rule.test.mjs` and its fixtures with no rule in the build:
   2 of 10 assertions passed and eight failed (the build accepted all four bad fixtures). Commit `3b4a543` added
   `scripts/lib/species.mjs` and a three-line hook in `scripts/build.mjs`: the same test passes 10/10.
   The fixtures live in `tests/fixtures/species/`, not in `records/`. Run: `node tests/species-rule.test.mjs`.

3. **The site and API can return feline records only, and the count of human-reviewed feline records
   is shown as it is — met for the API and MCP, not met for the site.**
   `GET /api/nodes?species=NCBITaxon:9685`, `GET /api/species/cat`, and the MCP tools `list_nodes` and
   `search` with `species` return feline records only. The count is in three places:
   `/api/species/cat`, the `species` block of any species-filtered listing, and
   `public/graph/manifest.json` → `species` → `humanReviewed: 0`. There is no site page for the feline
   programme; none was built, on instruction. Feline records are tagged with projection `feline`, so
   they do not appear on the Universal Repair or Rejuvenation maps. (When this was first written they
   also appeared in the "full graph" view and in the site's record counts; since the independent check
   they do not — see "Default scope" below.)

4. **A reviewer package for a veterinary scientist exists; nobody contacted without the owner's yes —
   not met.** No package was written. Nobody was contacted.

## Claims and open questions, counted apart

15 claims, 9 open questions. Four of the 15 claims are null or tempering results and are stored as
`contradicts`: benazepril did not change renal survival; a stem-cell trial found no change in renal
function; a systematic review calls the accuracy of SDMA uncertain; a consensus guideline says the
cause of feline CKD often remains obscure. `independentGroups` is 0 on all 15: nothing here was seen
replicated by an unrelated group in the sources opened.

Three of the nine questions carry a finding from another species, and carry it only as a question:
whether stem-cell effects reported in rodents hold in cats; whether the human link between lowering
proteinuria and slower progression holds in cats; whether the AIM result shown in mice carrying
feline AIM matters for naturally occurring feline CKD. The rodent, human and mouse statements are
quoted from the feline papers that make them. No rodent or human source is cited.

The other six are things with no feline answer located: whether anything regenerates feline nephrons
or reverses renal fibrosis; whether earlier detection improves outcome; the accuracy of SDMA in
client-owned cats; prevalence under one definition; which part of renal diets carries the benefit;
whether transplantation extends life against no transplant.

## What was opened, and how far

Full text (8): Sparkes 2016 (ISFM guideline), IRIS staging guideline 2026 revision (PDF), Sent 2015,
Hall 2014, Marino 2014, O'Neill 2015, Sugisawa 2016, Quimby 2016. For Sugisawa the supplementary
figures, which hold part of the cat data, were not opened.

Abstract only (6): Ross 2006, Elliott 2000, King 2006, Scobie 2026, Schmiedt 2008, Boyd 2008. Seven
claims rest on these. Their locators say "abstract" and name the part of the abstract; design
details, funding and exact definitions could not be read.

Every `quote` field was checked by script to occur word for word in the text that was fetched.
DOIs were checked at Crossref (title, journal, volume, pages). `scripts/resolve-sources.mjs` was not
run, because it sends a contact address in its User-Agent and this session was told not to.

## Decisions a human has to take

- **Rungs — decided.** The first batch topped out at L3 because `records/rubrics.json` words L4 and L5
  for humans. On 2026-12-23 the owner allowed L4/L5 read relative to cats ("허용"); the charter's
  "Rung policy" section records it and the records were regraded. What a human still has to do is
  review each rung: all of them are AI-proposed.
- **Design labels.** The schema has no label for a cross-sectional prevalence study, a guideline, or a
  systematic review without meta-analysis. `cohort` and `review` were used and each evidence item says so.
- **The chain itself.** The eight capabilities are this session's decomposition, not taken from a source.

## Not covered

- Any condition other than chronic kidney disease.
- Treatment recommendations and doses. Trial doses are in the sources and were deliberately not copied.
  The IRIS treatment recommendations were not opened.
- Feline differences in drug metabolism (charter, species rule 3). No intervention claim here depends
  on one, and none was recorded.
- Anaemia, hypertension, mineral and bone disorder, hydration and other complications of CKD.
- Phosphate restriction on its own: no feline trial isolating it was found in title searches, which
  were not exhaustive. It is an open question, not a claim.
- Feline stem-cell studies by groups other than Quimby's (Thomson 2019, Zacharias 2021, de Bouvre 2026
  appeared in the search). They were not read, so the stem-cell evidence here is one group's.
- Kidney histology. McLeland 2015 and Chakrabarti 2013 were read at abstract level and not recorded.
- Other things read at abstract level and not recorded: Conroy 2019 (UK primary-care prevalence),
  Syme 2006 (proteinuria and survival), Quimby 2013 (pilot stem-cell studies).
- A 2026 study of an AIM gene variant in 1000 cats appeared in the search and was not opened.

## Not verified

Nothing on the candidate list was recorded without being fetched. Two items could not be recorded as
asked: the IRIS staging guideline has no DOI or PMID and is cited by URL to the 2026 PDF, marked as a
manual check; and King 2006 is listed in PubMed under an older DOI than the one Crossref resolves, both
noted in its source record.

## After the independent check

A second AI session checked the batch (`programme/feline/INDEPENDENT_CHECK.md`, commits `56d4590`,
`6ae8f45`). It is not human review and not veterinary review. This section says what was changed
because of it, by a third AI session on 2026-12-23, and what is still open. Every corrected figure
comes from a passage the check quotes or from the source fetched again (Europe PMC, PubMed, PMC).

### Fixed in the records

- **Hall 2014 (SDMA).** In 6 of the 17 cats creatinine never rose above its reference interval (4
  diagnosed by GFR, 2 with kidney stones). The claim now says an SDMA rise followed by an observed
  creatinine rise exists for at most 11 cats and that the mean and range include intervals that ended at
  death or last sample. The limitation that counted 4 such cats now counts 6. The detection capability
  note and the SDMA accuracy question carry the same correction.
- **Scobie 2026 (systematic review).** The statement now says the accuracy variation, the risk-of-bias
  counts and the conclusion are pooled over cats and dogs; only the counts (five studies, 481 animals)
  are cat-specific. The record id still contains "feline" because ids are stable.
- **Marino 2014 (50%).** The claim, the capability note and the prevalence question now say the 86 cats
  were drawn 25 per age group, with the paper's own sentence that the figure "may not represent the
  prevalence in the general population".
- **Quimby 2016.** The claim says the trial was halted early. "Withdrew after randomisation" was not in
  the text and is replaced by the abstract's words.
- **Sent 2015.** The randomisation-list detail the check could not find was found on re-fetch
  (Materials and Methods: "The randomization sequence was generated as a single list, which was held by a
  single center, not located at a study site.") and is kept in the paper's words.
- **King 2006.** "Versus placebo" for the proteinuria P value is marked as inferred. **O'Neill 2015:**
  87 practices for the sampled cats, 90 for the source population. **Sparkes 2016:** "often", not "most".
  **IRIS:** `peerReviewed` is false.
- **"Slow the progression" capability.** Renamed to what was shown: fewer uraemic crises and renal
  deaths in one 45-cat diet trial, no difference in serum creatinine or all-cause death, a non-randomised
  second support, a null drug trial on renal survival, all read at abstract level.
- **Guidance-like text.** The IRIS cut-offs stay only as a description of how the scheme is defined,
  with an explicit line that this is not guidance for any animal. Drug route and frequency and the
  stem-cell schedule were removed; only the agent and the comparator remain.

### Fixed in the rules (each with a test that failed first: `7a56704`, 14 of 31 assertions passing)

- A claim about another species may not cite a cat-only source, or take the cat finding from a mixed
  source (reverse transfer). None of the 326 earlier records did.
- A species value the build cannot place ("kitten", "domestic cats", a taxon id inside other text) fails
  the build. Nine free-text values already used by human-programme claims are listed exactly and frozen.
- A feline claim that cites a source covering several species must say the finding it takes was measured
  in cats (`findingSpecies`). Applied to IRIS, Sugisawa and Scobie; for Scobie only the count of feline
  studies is declared, because the pooled result cannot be.
- A feline capability may not be graded above the highest rung among the feline claims that support it.

`node tests/species-rule.test.mjs` now passes 31 of 31.

### Rungs (owner decision, 2026-12-23)

The ladder is read relative to cats (charter, "Rung policy"). Regraded conservatively: eight claims
moved from L3 to L4 (the four randomised trials, two of them null and still attached as contradicting;
the prevalence count; the mortality count; the stage-and-survival association). Five stay at L3 (the
non-randomised diet study, the uncontrolled transplant series, the colony SDMA study, the four-cat
induced-injury experiment, the pooled systematic review) and two at L0. Capabilities: staging, uraemic
crisis reduction and proteinuria reduction moved to L4; burden, detection and transplantation stay at
L3; cause and reversal stay at L0. Each record says why in one line.

### Default scope

A caller who names no species now gets the human programme only: 326 records, 185 capabilities, 3
contradictions, as before the feline batch. Feline records come back with `species=cat`, everything with
`species=all`. The same holds for the site's counts, search and full-graph view.

### Still open

- **Charter check 3, site.** There is no site page for the feline programme. Feline records are
  reachable by id and through the API and MCP only.
- **Charter check 4.** No reviewer package for a veterinary scientist exists. Nobody has been contacted.
- **Seven claims rest on abstracts** (Ross, Elliott, King twice, Scobie, Schmiedt, Boyd). Four of those claims
  (Ross, King twice, Boyd) are now at L4 on what their abstracts state.
- **The Scobie record** is attached as contradicting the detection capability on a pooled cat-and-dog
  conclusion. Whether a pooled result may stay attached to a feline capability is for a steward.
- **Stem-cell evidence is one group's** (Quimby). Other groups' feline studies were not read.
- **Not corrected here:** `measured: function` on the staging capability and its claim (a prognostic
  association, not an intervention benefit); the 77.5% in Schmiedt 2008, whose denominator is not in the
  abstract; the Sugisawa supplementary figures, still unopened.
- **Genesis Feline** has no anchor. Feline records were not anchored into it in this change.
- **Review.** All 33 reviewable feline records are AI-proposed. Human-reviewed: 0. Veterinary review:
  none. Nothing here is advice about any animal.
