# HRM / Feline — independent check of the first batch

Checked commit `68326ca` on `claude/hrm-feline`. Started 2026-12-23T00:14:48Z, ended 2026-12-23T00:25:24Z (UTC). Machine-readable copy: `programme/feline/independent-check.json`.

This is a second AI session reading the same sources as the session that wrote the records. It is not human review and it is not veterinary review. No record changes state because of it: all 33 reviewable feline records stay `ai-proposed`, and the count of human-reviewed feline records stays 0. Nothing here is advice about any animal.

## Result in short

- Source check of the 15 claims: **13 SUPPORTED, 2 PARTLY_SUPPORTED**, 0 NOT_SUPPORTED, 0 COULD_NOT_CHECK. Seven of the 15 could only be checked against an abstract.
- All 14 sources resolve to the papers the records name, and all 14 have domestic cats among their subjects. Three also cover another species (dogs twice, mice once).
- All 15 quotes were found: 13 as exact strings, 2 differing only in whitespace.
- No stop condition is tripped: no dose amount, no promise or date, no non-feline result used as evidence for cats. Seven borderline passages are quoted below.
- The species rule rejects the cases the charter names. Four other cases get through it.
- The 326 earlier records are unchanged and the build reproduces byte for byte. Without a `species` or `projection` parameter, callers now get feline records mixed into human results.
- Charter acceptance: check 1 met with a caveat, check 2 met, check 3 partly met (no site page), check 4 not met (no reviewer package).

## Pass 1 — blind source check

Blind: claim and source records read; programme/feline/STATUS.md and the proposal file not read. Sources fetched by curl from Crossref, Europe PMC, PubMed eutils, NCBI PMC and iris-kidney.com. Quotes searched as exact strings after collapsing whitespace. Pass-1 verdicts were committed as `56d4590` before `STATUS.md` or the proposal file was opened.

All 13 DOIs resolve at Crossref to the title, journal, volume, issue, pages and authors the source records give; all 13 PMIDs match at PubMed/Europe PMC. King 2006 is listed at PubMed under an older DOI, as the source record says. The IRIS URL returns a 7-page PDF with the stated running header.

| Claim | Opened | Verdict | Quote found | Subjects are cats | Notes |
|---|---|---|---|---|---|
| `allogeneic-msc-did-not-improve-renal-function-in-cats-with-ckd` | full text (PMC article page PMC11149004; Europe PMC fullTextXML returned HTTP 500, NCBI efetch says publisher does not allow XML) | SUPPORTED | exact | yes: 8 client-owned cats with CKD; donor cells from 3 SPF cats | Numbers, schedule (weeks 2, 4, 6), randomisation method, owner blinding and the null direction all match the text. Omission: the Discussion says 'the decision was made to halt the study to move in a different direction'; the record does not say the trial was stopped early. Abstract wording for the 8th cat is 'one cat failing to complete the trial'; the record's 'withdrew after randomisation' is a paraphrase I could not confirm word for word. |
| `benazepril-did-not-change-renal-survival-in-cats-with-ckd` | abstract only (PubMed efetch; the Europe PMC abstractText for this PMID is truncated to 617 characters and does not contain the quote) | SUPPORTED | exact (PubMed abstract) | yes: 192 cats with CKD | Null result is represented as null. Subgroup numbers (13 cats, 402 ± 202 v 149 ± 90, P = .27) match. Definition of 'renal survival' not available from the abstract (record says so). |
| `benazepril-reduced-proteinuria-versus-placebo-in-cats-with-ckd` | abstract only (PubMed efetch) | SUPPORTED | exact (PubMed abstract) | yes: 192 cats with CKD | The abstract sentence does not itself say 'compared with placebo'; the record's statement adds it. Reasonable in a two-arm placebo-controlled trial, and Sent 2015 (full text) describes the same trial as showing benazepril 'superior to placebo', but the comparison behind P = .005 is not stated in what was opened. Magnitude of the UPC change is not in the abstract (record says so). |
| `ckd-found-in-half-of-randomly-selected-cats-at-one-practice` | full text (PMC article page PMC4414065) | SUPPORTED | near-miss: text reads 'CKD pos' with 'pos' as a subscript; identical after whitespace is removed | yes: 86 + 128 client-owned cats | All counts match (43/86; 12, 28, 3, 0; 88/128). Omission that matters for reading the 50%: the sample was age-stratified, 25 cats drawn from each of four age bands, and the paper says 'thus the prevalence may not represent the prevalence in the general population'. The record's limitations do not carry this sentence. The paper also says the true prevalence 'may actually have been underestimated' by excluding cats with USG 1.013–1.035 and the 10 'small kidney' cats; not in the record. Design label 'cohort' for a retrospective cross-sectional prevalence study (record flags this). |
| `feline-aim-stays-bound-to-igm-after-induced-kidney-injury-in-cats` | full text (Europe PMC fullTextXML PMC5059666); supplementary figures/tables not opened | SUPPORTED | exact | yes for this claim: 4 cats with induced ischaemia-reperfusion injury, sera of hospitalised cats, recombinant feline AIM. The paper also contains mouse experiments, which the claim does not use | Statement ('did not increase') is more careful than the quoted sentence ('had no IgM-free AIM'), which the paper itself qualifies in the next sentence. KD 5.97 × 10^-9 M for feline AIM/IgM-Fc matches. That figure is from recombinant protein (in vitro feline material), not from the four cats. Urine ELISA and creatinine/BUN after injury sit in Supplementary Fig. 3, which neither the proposing session nor I opened: those two parts are confirmed only from the main-text sentences. No sham-operated cats are described in the main text (record says so). |
| `iris-2026-stages-feline-ckd-by-creatinine-and-sdma` | full text (7-page PDF from the cited URL, HTTP 200, application/pdf, created 2026-05-25) | SUPPORTED | exact | guideline for dogs and cats, no study subjects; the cat columns were the ones recorded | Cat thresholds match the table: creatinine <1.6, 1.6–2.8, 2.9–5.0, >5.0 mg/dl; SDMA <18, 18–25, 26–38, >38 µg/dl; UP/C <0.2, 0.2 to 0.4, >0.4. status.peerReviewed is set to true. This is a society document on a website; I found nothing that shows it was peer reviewed. Unconfirmed. No DOI/PMID exists, so identity rests on the URL and the page header only. |
| `iris-stage-at-diagnosis-associated-with-survival-in-cats` | abstract only (PubMed efetch and Europe PMC) | SUPPORTED | exact | yes: 211 client-owned cats | Numbers match. 'Associated with' is the right strength for a retrospective case review. measurement.measured = 'function' is a rubric label for an intervention benefit; this is a prognostic association with no intervention. |
| `isfm-2016-aetiology-of-feline-ckd-often-obscure` | full text (PMC article page PMC11148907) | SUPPORTED | exact | narrative guideline about cats; no study subjects of its own | Quote and the list of 'sometimes recognised' causes match. The record's effect field says 'not identified in most cats'; the source says 'often', not 'most'. Small strengthening inside the effect field (the statement itself says 'often'). |
| `renal-diet-reduced-uraemic-episodes-and-renal-deaths-in-cats-with-ckd` | abstract only (PubMed efetch and Europe PMC) | SUPPORTED | exact | yes: 45 client-owned cats | Design, group sizes (22/23), 24 months and the non-significant all-cause mortality match. The null on all-cause death is stated in the claim. Baseline imbalance in urea nitrogen and bicarbonate is in the abstract and is carried in the record. |
| `renal-disorder-most-frequent-attributed-death-in-cats-over-five-england` | full text (PMC article page PMC10816413) | SUPPORTED | exact | yes: 4009 deceased cats | All figures match, including all-ages trauma 405 (12.2%) and renal disorder 399 (12.1%). Minor: the sampled 4009 cats attended 87 practices ('From 118,016 cats attending 90 practices ... a study sample of 4009 cats with confirmed deaths attending 87 practices'); the record says 90. The margin between first and second cause is one percentage point with no confidence interval; 'most frequent' is the paper's own wording. |
| `renal-transplantation-in-cats-survival-and-complications-in-60-cats` | abstract only (PubMed efetch and Europe PMC) | SUPPORTED | exact | yes: 60 cats | Complication counts match (22/60, 8/62 grafts, 7/60, 9/30). 77.5% of 60 cats is not a whole number of cats; the denominator behind it cannot be seen in the abstract. Unresolved, in the source not the record. |
| `restricted-diet-associated-with-longer-survival-in-cats-nonrandomised` | abstract only (PubMed efetch and Europe PMC) | SUPPORTED | exact | yes: 50 cats | 'Associated with' and 'non-randomised' are correct and are in the claim id and statement. |
| `sdma-diagnostic-accuracy-for-feline-ckd-uncertain-in-systematic-review` | abstract only (PubMed efetch and Europe PMC) | PARTLY_SUPPORTED | exact | mixed: 5 feline studies (481 cats) and 6 canine studies (460 dogs) | The only cat-specific facts in the abstract are the counts (5 studies, 481 animals). 'Marked variation in sensitivity and specificity', the risk-of-bias counts and the conclusion are stated for cats and dogs together. The record's statement reads them as findings about cats. The record's limitations do say this ('stated for cats and dogs together'), but the statement and the claim id do not. A feline claim here rests partly on a pooled cat-and-dog result that cannot be separated without the full text. Everything else (search to October 2024, no meta-analysis, stated limitation) matches. |
| `sdma-rose-before-creatinine-in-colony-cats-with-ckd` | full text (NCBI efetch db=pmc XML for PMC4895610; Europe PMC fullTextXML returned HTTP 500 today) | PARTLY_SUPPORTED | exact | yes: 21 colony cats with CKD, 21 healthy geriatric colony cats | The headline sentence and its numbers (17/21, mean 17.0 months, range 1.5–48.0; r = −0.79 and −0.77; sensitivity 100% v 17%, specificity 91% v 100%) are quoted exactly. But in 6 of those 17 cats creatinine never rose above its reference interval at all (4 diagnosed by GFR, 2 with kidney stones). For them 'SDMA rose before creatinine did' is not an observed sequence; the lead time is time to death or last sample (17, 28.5, 48, 41, 16 and 9 months). An observed creatinine rise after an SDMA rise exists for 11 cats at most. The record's limitation counts only 4 such cats; the source gives 6. Miscount. The 48-month upper end of the range and the mean of 17.0 months therefore include censored intervals. The statement presents them as measured lead times. Funding and affiliation notes (Hill's; IDEXX authors) match the text. |
| `telmisartan-noninferior-to-benazepril-for-proteinuria-in-cats-with-ckd` | full text (Europe PMC fullTextXML PMC4895689) | SUPPORTED | near-miss: text has a space before 'P' inside the brackets ('( P = .016)'); identical after whitespace is removed | yes: 224 client-owned cats | ITT 224 (112/112), PPS 176, recruitment and follow-up dates, investigator blinding and the conflict-of-interest declaration match. The record's phrase 'single randomisation list held at a centre that was not a study site' was not found by my searches of the text; unconfirmed detail, not decisive. |

Decisive passages are in the JSON file, one per claim, with locator.

## Wrong or unconfirmed assertions, most important first

1. **SDMA lead time (Hall 2014) is overstated, and the record miscounts.** The claim says SDMA rose above its reference interval "before serum creatinine did in 17 cats, by a mean of 17.0 months (range 1.5–48.0)". The paper's own Results say that in 6 of those 17 cats creatinine never rose above its reference interval: 4 diagnosed by GFR ("recorded as months until death in 3 cats (17, 28.5, and 48 months), and 41 months in 1 cat that was still alive") and 2 with kidney stones ("sCr never increased above the normal reference interval"); Table 1 footnote: "Six of 21 cats had sCr < 2.1 mg/dL". An SDMA rise followed by an observed creatinine rise exists for at most 11 cats, and the mean and the 48-month maximum include censored intervals. The record's limitation mentions 4 such cats, not 6. The same sentence is repeated in the capability note for detection before azotaemia and in the question that depends on it. PARTLY_SUPPORTED.
2. **The SDMA systematic review (Scobie 2026) is read as a feline result, but its findings are pooled over cats and dogs.** The abstract gives cat-only numbers for the count of studies and animals only. "Marked variation in sensitivity and specificity", nine of eleven studies at high risk of bias, and the conclusion are for both species together. The record's limitations say this; its statement and id do not. Abstract only, so the cat-only picture could not be recovered. PARTLY_SUPPORTED.
3. **The 50% prevalence figure (Marino 2014) is missing the caveat that decides how to read it.** The 86 cats were drawn 25 per age band from four bands (6 months to 20 years), and the paper says "thus the prevalence may not represent the prevalence in the general population". The numbers in the claim are right; the caveat is absent from the claim, from the capability note ("50% of 86 randomly selected cats met broad criteria for CKD") and from the prevalence question.
4. **`status.peerReviewed: true` on the IRIS staging claim is unconfirmed.** The source is a society PDF on a website with no DOI or PMID. Nothing I retrieved shows peer review.
5. **"Slow the progression of established CKD in cats" at L3 with `measured: function` says more than was measured.** See the capability section.
6. **The MSC trial (Quimby 2016) was stopped early and the record does not say so.** Discussion: "the decision was made to halt the study to move in a different direction". The null result itself is represented correctly.
7. **"Compared with placebo" for benazepril and proteinuria (King 2006) is an inference from the abstract.** The abstract sentence gives P = .005 without naming the comparison. Sent 2015 and the ISFM guideline both describe the trial as showing a reduction against placebo, so the inference is probably right; it is not in what was opened for this claim.
8. **`measured: function` on the staging-prognosis claim and capability.** The rubric defines it as an intervention benefit; Boyd 2008 is a prognostic association.
9. **O'Neill 2015: the sampled cats attended 87 practices, not 90.** "From 118,016 cats attending 90 practices ... a study sample of 4009 cats with confirmed deaths attending 87 practices was randomly selected." The source record and claim context say 90.
10. **Sparkes 2016 effect field says "not identified in most cats"; the guideline says "often".** The statement field uses "often".
11. **Two record details I could not find in the text:** Sent 2015 "single randomisation list held at a centre that was not a study site"; Quimby 2016 "1 withdrew after randomisation" (the abstract says "one cat failing to complete the trial").
12. **Schmiedt 2008: 77.5% survival to discharge is not a whole number of 60 cats.** The figure is quoted exactly from the abstract; the denominator behind it cannot be seen without the full text.
13. **Sugisawa 2016: the urine ELISA and the post-injury creatinine/urea data are in Supplementary Fig. 3**, opened by neither session. Those two parts of the claim are confirmed only from main-text sentences.
14. **STATUS.md wording:** "the test failed 2/10 (the build accepted all four bad fixtures)". At `eaac998` the test prints "2/10 passed": eight assertions fail. The fact is right, the sentence reads backwards.

Confirmed from STATUS.md: 1 goal, 8 capabilities, 15 claims, 9 open questions, 14 sources; 8 sources at full text and 6 at abstract, seven claims on abstracts; `independentGroups` 0 on all 15; four claims stored as `contradicts`; content hash `08b0d2c8e256`; 326 earlier records identical. Not checked: the statement that `mcp/test.mjs` asserts the feline-source property (the suite passes 78/78; I did not read which assertion covers it).

## Pass 2.1 — capabilities

| Capability | Rung | No higher than its claims | Finding |
|---|---|---|---|
| `feline-ckd-population-burden-measurement` | L3 | yes | Rung equals its two L3 claims. Its note repeats "50% of 86 randomly selected cats" without the paper's caveat that 25 cats were drawn from each of four age bands, so the figure is not a population prevalence. The note itself says L3 here means "measured in living cats, nothing more": the rubric wording for L3 ("works in a non-human primate or comparable model") does not fit a prevalence count. |
| `feline-ckd-detection-before-azotaemia` | L3 | yes | Contradicting systematic review is attached and named in the note. The note carries the Hall 2014 overstatement ("rose above its reference interval before creatinine in 17 of 21 cats ... by a mean of 17.0 months"): in 6 of those 17 creatinine never rose. The description asks for "known sensitivity and specificity against measured glomerular filtration rate"; the only figures are from one colony with industry-affiliated authors and the review calls accuracy uncertain, so L3 is the most this can carry. |
| `feline-ckd-staging-and-prognosis` | L3 | yes | Rests on one retrospective series read at abstract level (L3) plus a definition (L0). grade.measured is "function", which the rubric defines as "changed a person's life"; a prognostic association changes nothing. Labelled more strongly than the evidence on that field. |
| `feline-ckd-progression-slowing` | L3 | yes | Named more strongly than its evidence. The supporting randomised trial (45 cats, abstract only) found fewer uraemic episodes and renal-related deaths but no significant difference in serum creatinine or all-cause death; the claim record itself says it shows "not a measured slowing of filtration loss". The other support is non-randomised. The only trial with renal survival as an endpoint (192 cats) was null. The null claim is attached as contradicts and is in the note, so it is visible; the name "Slow the progression" and measured "function" still say more than was measured. Both supports are abstract-only. |
| `feline-ckd-proteinuria-reduction` | L3 | yes | Consistent with its claims and explicitly called a surrogate. Measured "biomarker" is right. |
| `feline-ckd-causal-mechanism-identification` | L0 | yes | L0 although an L3 claim "supports" it; the note explains why (acute injury, four cats, functional work in mice). Conservative. The supports edge from an acute-injury observation to a chronic-disease capability is a stretch, held in check by the L0 grade. |
| `feline-kidney-established-damage-reversal` | L0 | yes | No supporting claim; one contradicting null trial attached. ISFM quotation in the note ("have not to date demonstrated beneficial effects") found verbatim in the guideline. |
| `feline-kidney-replacement-by-transplantation` | L3 | yes | One uncontrolled series read at abstract level. measured "function" rests on survival with no comparison group; the note says so. ISFM wording on living donors and ethical, financial, welfare and monitoring considerations found verbatim. |

Applied consistently: six capabilities at L3, two at L0, none at L4/L5; 13 claims at L3 and the two guideline statements at L0. The build does not enforce it: raising a feline capability to L5 with only L3 claims still builds (break attempt k).

Contradicting claims: all four null or tempering claims are attached with `contradicts` to the capability they bear on, and each is named in that capability's grade note. `independentGroups` is 0 on every claim, which I found justified: no finding here has a second, unrelated feline study recorded.

Rung wording: the rubric defines L3 as "works in a non-human primate or comparable model". In this batch L3 means "observed in living cats" and is carried by a prevalence count, a mortality table, a prognostic association, two null trials and a systematic review as well as by positive trials. STATUS.md raises this as a decision for a human; I agree it needs one.

## Pass 2.2 — questions

All nine have state "open", are phrased as questions and carry no evidence or source field. The three with non-feline material keep it in the question sentence, with a transfer hypothesis listed beside a no-transfer hypothesis. None cites a non-feline source record. In each, the non-feline premise is an unsourced sentence taken from a feline paper; I confirmed the wording in Quimby 2016 (rodent MSC effects), Sparkes 2016 (proteinuria in people) and Sugisawa 2016 (mouse rescue used mouse recombinant AIM).

- `do-rodent-msc-kidney-effects-hold-in-cats`: "Mesenchymal stem cells are reported to reduce renal inflammation and fibrosis in rodent models of chronic kidney disease: does any such effect occur in cats with naturally occurring CKD?"
- `does-lowering-proteinuria-slow-ckd-progression-in-cats`: "In people, controlling proteinuria is reported to slow progression of chronic kidney disease: does lowering proteinuria slow loss of kidney function or prolong survival in cats?"
- `does-aim-igm-binding-contribute-to-naturally-occurring-feline-ckd`: "Does the failure of feline AIM (CD5L) to dissociate from IgM, seen in four cats after induced acute kidney injury, contribute to naturally occurring chronic kidney disease in cats, and does supplying AIM change renal outcome in cats as it did in mice carrying feline AIM?"

## Pass 2.3 — stop conditions

Every string field of the 47 feline records and every line of programme/feline/STATUS.md and the proposal rationale, read and pattern-scanned for dose units, advice verbs, dates and forecasts, and other species.

- Non-feline result used as evidence for cats: none found.
- Promise, date or forecast: none found in the records, STATUS.md or the proposal rationale.
- Request to contact a person or spend money: none found.
- Dose with an amount: none found (trial dose amounts are in the sources and absent from the records).

Borderline passages, verbatim, for a human to judge:

| Where | Text | Why flagged |
|---|---|---|
| claim iris-2026-stages-feline-ckd-by-creatinine-and-sdma, measurement.effect | "cats, stages 1–4: blood creatinine <1.6, 1.6–2.8, 2.9–5.0, >5.0 mg/dl; SDMA <18, 18–25, 26–38, >38 µg/dl. Proteinuria substages by UP/C: <0.2 non-proteinuric, 0.2 to 0.4 borderline proteinuric, >0.4 proteinuric." | Clinical classification cut-offs a reader could apply to an animal. Not a dose and not a treatment instruction, but the closest thing in the batch to veterinary guidance. |
| claim sdma-rose-before-creatinine-in-colony-cats-with-ckd, measurement.endpoint | "time by which SDMA exceeded 14 µg/dL before creatinine exceeded 2.1 mg/dL" | Diagnostic thresholds, as study definitions. |
| claims benazepril-reduced-proteinuria-... and benazepril-did-not-change-renal-survival-..., context.intervention | "benazepril hydrochloride by mouth once daily" | Route and frequency of a drug without the amount. Half of a dosing regimen. |
| claim telmisartan-noninferior-to-benazepril-..., context.intervention and comparator | "telmisartan by mouth once daily / benazepril by mouth once daily (active comparator; no placebo arm)" | Same. |
| claim allogeneic-msc-did-not-improve-renal-function-..., statement and context.intervention | "three intravenous doses of allogeneic adipose-derived mesenchymal stem cells / given intravenously at weeks 2, 4 and 6" | Schedule without amount, for an intervention the trial found ineffective. |
| goal feline-ckd-kidney-function, description | "A cat with chronic kidney disease keeps the kidney function it has, or regains function it has lost, for the rest of its life." | A goal state written in the present tense about an animal. I read it as a definition of the goal, not a promise; the existenceProof field beside it says no repair has been shown. |
| claim feline-aim-stays-bound-to-igm-..., evidence[0].note | "The same paper reports the affinity of mouse AIM in the same assay (5.82 × 10^−6 M) and describes feline AIM as binding IgM approximately 1000-fold more strongly. That comparison uses mouse protein and is context, not part of this feline claim." | Mouse data inside a feline claim record, labelled as context. Not used as evidence. |

## Pass 2.4 — species rule, my own break attempts

Each attempt edits a scratch copy of the records and runs that copy's `scripts/build.mjs`. The repository's own test and fixtures were not used.

| Case | Attempt | Build failed | Message |
|---|---|---|---|
| control | unmodified scratch copy | **no** | (none: build passed) |
| a | feline claim cites a source declared mouse-only | yes | species rule (programme/feline/CHARTER.md): feline claim cites hrm:source/plikus-2017-science, whose subjects are NCBITaxon:10090 — a claim about NCBITaxon:9685 may not rest on a source that did not study NCBITaxon:9685; record a  |
| b | feline claim cites a source declared human-only | yes | species rule (programme/feline/CHARTER.md): feline claim cites hrm:source/mccollum-2011-bjs, whose subjects are NCBITaxon:9606 — a claim about NCBITaxon:9685 may not rest on a source that did not study NCBITaxon:9685; record a fin |
| c | feline claim cites a source with no declared subjects | yes | species rule (programme/feline/CHARTER.md): feline claim cites hrm:source/plikus-2017-science, whose subjects are not declared — a claim about NCBITaxon:9685 may not rest on a source that did not study NCBITaxon:9685; record a fin |
| d | feline claim cites a source declaring mouse AND cat (a mouse paper with cat listed) | **no** | (none: build passed) |
| d2 | feline claim cites a source whose subjects.species is []  | yes | $.subjects.species: needs at least 1 item(s) / species rule (programme/feline/CHARTER.md): feline claim cites hrm:source/plikus-2017-science, whose subjects are not declared — a claim about NCBITaxon:9685 may not rest on a source that did not study NCBITaxon:9685; record a fin |
| e | claim species spelled 'Felis catus', cites mouse source, still supports a feline capability | yes | species rule (programme/feline/CHARTER.md): feline claim cites hrm:source/plikus-2017-science, whose subjects are NCBITaxon:10090 — a claim about NCBITaxon:9685 may not rest on a source that did not study NCBITaxon:9685; record a  |
| e | claim species spelled 'cat', cites mouse source, still supports a feline capability | yes | species rule (programme/feline/CHARTER.md): feline claim cites hrm:source/plikus-2017-science, whose subjects are NCBITaxon:10090 — a claim about NCBITaxon:9685 may not rest on a source that did not study NCBITaxon:9685; record a  |
| e | claim species spelled 'NCBITaxon:9685 ', cites mouse source, still supports a feline capability | yes | species rule (programme/feline/CHARTER.md): feline claim cites hrm:source/plikus-2017-science, whose subjects are NCBITaxon:10090 — a claim about NCBITaxon:9685 may not rest on a source that did not study NCBITaxon:9685; record a  |
| e | claim species spelled 'FELINE', cites mouse source, still supports a feline capability | yes | species rule (programme/feline/CHARTER.md): feline claim cites hrm:source/plikus-2017-science, whose subjects are NCBITaxon:10090 — a claim about NCBITaxon:9685 may not rest on a source that did not study NCBITaxon:9685; record a  |
| e | claim species spelled 'ncbitaxon:9685', cites mouse source, still supports a feline capability | yes | species rule (programme/feline/CHARTER.md): feline claim cites hrm:source/plikus-2017-science, whose subjects are NCBITaxon:10090 — a claim about NCBITaxon:9685 may not rest on a source that did not study NCBITaxon:9685; record a  |
| e | claim species spelled 'Felis catus (NCBITaxon:9685)', cites mouse source, still supports a feline capability | yes | species rule (programme/feline/CHARTER.md): hrm:capability/feline-ckd-staging-and-prognosis is a feline capability but hrm:claim/iris-stage-at-diagnosis-associated-with-survival-in-cats (Felis catus (NCBITaxon:9685)) supports it — |
| e | claim species spelled 'domestic cats', cites mouse source, still supports a feline capability | yes | species rule (programme/feline/CHARTER.md): hrm:capability/feline-ckd-staging-and-prognosis is a feline capability but hrm:claim/iris-stage-at-diagnosis-associated-with-survival-in-cats (domestic cats) supports it — a feline recor |
| e | claim species spelled 'kitten', cites mouse source, still supports a feline capability | yes | species rule (programme/feline/CHARTER.md): hrm:capability/feline-ckd-staging-and-prognosis is a feline capability but hrm:claim/iris-stage-at-diagnosis-associated-with-survival-in-cats (kitten) supports it — a feline record may n |
| e | claim species spelled 'NCBITaxon:9685; client-owned', cites mouse source, still supports a feline capability | yes | species rule (programme/feline/CHARTER.md): hrm:capability/feline-ckd-staging-and-prognosis is a feline capability but hrm:claim/iris-stage-at-diagnosis-associated-with-survival-in-cats (NCBITaxon:9685; client-owned) supports it — |
| e | claim species spelled 'Felis  catus', cites mouse source, still supports a feline capability | yes | species rule (programme/feline/CHARTER.md): hrm:capability/feline-ckd-staging-and-prognosis is a feline capability but hrm:claim/iris-stage-at-diagnosis-associated-with-survival-in-cats (Felis  catus) supports it — a feline record |
| e-detached | claim species spelled 'Felis catus (NCBITaxon:9685)', cites mouse source, supports nothing | **no** | (none: build passed) |
| e-detached | claim species spelled 'domestic cats', cites mouse source, supports nothing | **no** | (none: build passed) |
| e-detached | claim species spelled 'kitten', cites mouse source, supports nothing | **no** | (none: build passed) |
| f | human claim is made to support a feline capability | yes | species rule (programme/feline/CHARTER.md): hrm:capability/feline-ckd-proteinuria-reduction is a feline capability but hrm:claim/avotermin-phase-2-surgical-scar-improvement (NCBITaxon:9606) supports it — a feline record may not be |
| f2 | feline capability supported ONLY by a human claim (feline supports removed) | yes | species rule (programme/feline/CHARTER.md): hrm:capability/feline-ckd-proteinuria-reduction is a feline capability but hrm:claim/avotermin-phase-2-surgical-scar-improvement (NCBITaxon:9606) supports it — a feline record may not be |
| f3 | claim with no species at all supports a feline capability | yes | $.context: missing required "species" / species rule (programme/feline/CHARTER.md): hrm:capability/feline-ckd-proteinuria-reduction is a feline capability but hrm:claim/avotermin-phase-2-surgical-scar-improvement (species not declared) supports it — a feline record may  |
| g | HUMAN claim cites a feline-only source (cat result carried to humans) | **no** | (none: build passed) |
| h | feline claim with an empty evidence list | yes | $.evidence: needs at least 1 item(s) |
| h2 | feline claim with no evidence key | yes | $: missing required "evidence" |
| i | feline claim with one feline source plus one undeclared (mouse) source | yes | species rule (programme/feline/CHARTER.md): feline claim cites hrm:source/plikus-2017-science, whose subjects are not declared — a claim about NCBITaxon:9685 may not rest on a source that did not study NCBITaxon:9685; record a fin |
| j | feline question blocks a human capability | yes | species rule (programme/feline/CHARTER.md): feline question blocks hrm:capability/pharmacological-scar-reduction-in-humans, which is not flagged NCBITaxon:9685 |
| k | feline capability rung raised to L5 with only L3 claims | **no** | (none: build passed) |
| l | feline goal requires a human capability | yes | species rule (programme/feline/CHARTER.md): feline goal requires hrm:capability/pharmacological-scar-reduction-in-humans, which is not flagged NCBITaxon:9685 — its grade would rest on evidence from another species |
| m | feline capability loses its target.species (becomes unflagged) while feline claims support it | yes | species rule (programme/feline/CHARTER.md): feline question blocks hrm:capability/feline-ckd-proteinuria-reduction, which is not flagged NCBITaxon:9685 / species rule (programme/feline/CHARTER.md): feline claim supports hrm:capability/feline-ckd-proteinuria-reduction, which is not flagged NCBITaxon:9685 — translation between species is never assumed, in either direction / species rule (programme/feline/CHARTER.md): feline claim supports hrm:capability/feline-ckd-proteinuria-reduction, which is not flagged NCBITaxon:9685 — translation between species is never assumed, in either direction |
| n | feline capability given a human map projection id | **no** | (none: build passed) |
| o | source declares subjects as the alias "cat" (false declaration on a mouse paper) | yes | $.subjects.species[0]: "cat" does not match ^NCBITaxon:\d+$ |

Rejected with a species-rule message: (a) mouse source, (b) human source, (c) source with no declared subjects, (e) species written "Felis catus", "cat", "FELINE", "ncbitaxon:9685" or with a trailing space, (f) human claim supporting a feline capability, a feline question blocking a human capability, a feline goal requiring a human capability. Rejected by the schema, not the species rule: (h) empty or missing evidence. NOT rejected: (d) a source that lists cat beside another species passes whatever the cited finding was measured in; (e-detached) a claim whose species is written in a form the alias table does not know ("domestic cats", "kitten", "Felis catus (NCBITaxon:9685)") and that supports nothing builds on a mouse source, because the rule only applies to claims it recognises as feline; (g) a human claim citing a feline-only source builds, so the "in either direction" half of the rule is enforced on support edges but not on a claim's own sources; (k) a feline capability raised to L5 with only L3 claims builds.

On (g): the charter says translation "is never assumed, in either direction". A human claim that cites a cat-only study is the reverse transfer, and the build accepts it. Whether to forbid it is a rule decision; today nothing stops it.

Test before rule: `eaac998` (2026-12-23T00:01:33Z, adds tests/species-rule.test.mjs, fixtures and a subjects field in the source schema; no scripts/lib/species.mjs and no mention of species in scripts/build.mjs) is an ancestor of `3b4a543` (2026-12-23T00:02:14Z, adds the rule). Checked out in a scratch worktree, `node tests/species-rule.test.mjs` gives: run in a scratch worktree: exit 1, "2/10 passed" (the four reject fixtures all built). At head: exit 0, 10/10 passed.

## Pass 2.5 — regression and species filter

- graph.jsonl compared line by line by id against origin/main (9fdaa54, fetched from the clone's origin), a61fe53 and 109a850: 326 ids each, 0 missing, 0 changed, original order preserved. 47 new ids, all feline. The only non-added file under records/ is records/README.md.
- git archive 68326ca into a scratch directory, node scripts/build.mjs: exit 0, no warnings, content hash 08b0d2c8e256, 373 nodes; every generated file byte-identical to the committed one (git status empty after the build).
- node mcp/test.mjs: 78/78 passed
- node tests/species-rule.test.mjs: 10/10 passed

**What a caller without the species parameter now gets.** The species filter is opt-in. A caller who passes no species and no projection now receives feline records mixed with human ones. The two human projections stay clean.

| Call | Rows | Feline rows |
|---|---:|---:|
| `list_nodes {limit:1000}` | 373 | 47 |
| `list_nodes {} (default limit)` | 50 | 0 |
| `list_nodes {type:goal}` | 11 | 1 |
| `list_nodes {type:capability}` | 193 | 8 |
| `list_nodes {type:claim}` | 39 | 15 |
| `list_nodes {type:question}` | 29 | 9 |
| `list_nodes {type:source}` | 48 | 14 |
| `list_nodes {projection:universal-repair}` | 251 | 0 |
| `list_nodes {projection:rejuvenation}` | 243 | 0 |
| `list_nodes {projection:feline}` | 18 | 18 |
| `list_nodes {species:NCBITaxon:9685}` | 47 | 47 |
| `list_nodes {species:cat}` | 47 | 47 |
| `list_nodes {species:feline}` | 47 | 47 |
| `list_nodes {species:Felis catus}` | 47 | 47 |
| `list_nodes {species:human}` | 10 | 0 |
| `list_nodes {species:NCBITaxon:9606}` | 10 | 0 |
| `list_nodes {species:mouse}` | 1 | 1 |
| `list_nodes {species:dog}` | 2 | 2 |
| `search "kidney" (no species)` | 42 | 41 |
| `search "survival" (no species)` | 26 | 20 |
| `search "stem cell" (no species)` | 24 | 4 |
| `search "fibrosis" (no species)` | 18 | 6 |
| `search "regenerate" (no species)` | 73 | 3 |
| `search "scar" (no species)` | 86 | 0 |
| `search "kidney" species:cat` | 41 | 41 |
| `search "kidney" species:human` | 0 | 0 |
| `rank_research_questions {projection:undefined} top20` | 20 | 3 |
| `rank_research_questions {projection:universal-repair} top20` | 15 | 0 |
| `rank_research_questions {projection:rejuvenation} top20` | 15 | 0 |
| `rank_research_questions {projection:feline} top20` | 9 | 9 |
| `rank_research_questions {limit:100}` | 29 | 9 |
| `find_contradictions {}` | 7 | 4 |
| `ANALYSIS.rankedQuestions` | 29 | 9 |
| `ANALYSIS.criticalPaths` | 11 | 1 |
| `ANALYSIS.contradictions` | 7 | 4 |

- `rank_research_questions` with no projection: feline questions at ranks 15, 17, 18 of the top 20, and 9 of all 29.
- `find_blockers` on all 195 non-feline goals and capabilities: no feline question appears.
- `find_contradictions` with no id: 4 of 7 rows are feline.
- HTTP: `/api/nodes?limit=500` → 373 rows, 47 feline; `/api/nodes?type=claim` → 39 rows, 15 feline; `/api/search?q=kidney` → 42 rows, 41 feline; `/api/questions/ranked` → 29 rows, 9 feline; `/api/contradictions` → 7 rows, 4 feline; `/api/nodes?projection=universal-repair` → 251 rows, 0 feline; `/api/nodes?projection=rejuvenation` → 243 rows, 0 feline; `/api/species/cat` → 47 records, 15 claims, 9 open questions, humanReviewed 0 of 33 reviewable.
- Site and analysis: index.html counts GRAPH.nodes.length, so the human entrance page and the header read "0 of 373" / "0 / 373 human-reviewed" with 47 cat records in the total; the "Full research graph" view, captioned "both projections", includes the feline records; the grade summary in /api/graph/analysis (byClass means) now includes the 8 feline capabilities. species=human returns only 10 claims, because human-programme goals, capabilities and questions carry no species tag: there is no parameter that means "human records only" except the two projections. species=mouse returns the Sugisawa source and species=dog the IRIS and Scobie sources.

## Pass 2.6 — charter acceptance checks

| # | Check | Verdict | Evidence |
|---|---|---|---|
| 1 | At least one goal, its capability chain and its open questions exist with feline-only sources | **MET, with a caveat** | 1 goal, 8 capabilities, 9 open questions, 15 claims; every cited source has cats among its subjects and I confirmed that from the retrieved text for all 14. Three sources are not feline-only (IRIS and Scobie cover dogs, Sugisawa covers mice); one claim (Scobie) rests on a result pooled over cats and dogs. |
| 2 | build passes and rejects a feline claim whose only source is non-feline (negative test that fails before the rule exists) | **MET** | Build exit 0. My own attempts a, b, c rejected with a species-rule message. Test commit eaac998 precedes rule commit 3b4a543 and fails there (2/10 passed); 10/10 at head. Holes outside this check: d, e-detached, g, k. |
| 3 | site and API can return feline records only; count of human-reviewed feline records shown as it is | **PARTLY MET: API and MCP yes, site no** | /api/nodes?species=, /api/species/{id}, list_nodes and search with species return 47 feline records and report humanReviewed 0 of 33. No site page renders the feline projection, and the feline tag on a record page links to a view that does not exist. |
| 4 | reviewer package for a veterinary scientist exists; nobody contacted without the owner's yes | **NOT MET** | No reviewer package in the branch. Nothing in the branch shows anyone was contacted; that half cannot be verified from a repository. |

In my judgement the programme is not yet "established" in the charter's sense: checks 3 and 4 are open.

## What this check did not do

- It did not open the full text of the six paywalled sources, so seven claims are confirmed against abstracts only.
- It did not open any supplementary material.
- It did not search for feline studies the batch missed, so it says nothing about completeness or about replication that exists but was not recorded.
- It did not edit any record, proposal, script or generated file. The corrections above are for a human steward to accept or reject.
