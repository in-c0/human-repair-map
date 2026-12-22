# Independent reproduction — prediction-01-longevity

Reviewer: a separate AI session that did not write the experiment. Reviewed commit `63588f4`
(branch `claude/hrm-bio-prediction`), 2026-12-22, 22:54 to 23:03 UTC.

**What this is:** same machine, same OS (Linux 6.18 x86_64), different session, fresh clone, fresh
virtualenv, data downloaded again from the source. **It is not a different-hardware reproduction.**
The reviewer is the same model family as the author, so shared blind spots are possible.

## Summary

- The pipeline reproduces exactly: `results.json` sha256 is identical, and every headline number
  was also recomputed by reviewer code written from scratch (agreement to 1e-10 or better).
- No leakage found by the reviewer's own checks.
- The reported verdict, **H1 FAIL**, is what the numbers support under the preregistered rule.
- The git order is correct, but git alone cannot prove what the author ran or saw before each
  commit. All five commits are local, made within 8 minutes, and were never pushed to a remote.
- **The single-seed result is fragile.** With 5 other split seeds, the candidate beat the baseline
  every time (12% to 28% lower RMSE). The preregistered split is an unusual draw. The FAIL stands
  as the preregistered outcome, but the sentence "predicted worse than body mass alone" describes
  this one split, not a general finding.

## Requirements, written before opening RESULT.md, results.json or exploratory.json

| # | Requirement | Verdict |
|---|---|---|
| R1 | Split and PREREGISTRATION.md committed before any commit with held-out evaluation output | PASS (git order only; see limits) |
| R2 | No pre-unseal commit contains held-out target values or metrics computed from them | PASS |
| R3 | Sealed-file hashes in the prereg equal what the pipeline regenerates from a fresh download | PASS |
| R4 | Clean-venv rerun reproduces `results.json` sha256 and every headline number | PASS |
| R5 | No held-out family, genus or species in train (own code) | PASS |
| R6 | No feature derived from longevity | PASS |
| R7 | Hyper-parameter tuning uses train only | PASS |
| R8 | The modelling code path cannot read the sealed targets | PASS |
| R9 | Executed analysis matches the prereg (models, filters, metric, criterion, bootstrap) | PASS, with minor deviations listed below |
| R10 | Felis catus handling decided before unsealing, per git history | PASS (git order); the claim "without viewing its longevity value" is COULD_NOT_CHECK |
| R11 | Reported verdict is the one the numbers support | PASS |
| R12 | RESULT.md claims limited to retrospective comparative statistics | PASS, with four sentences flagged below |
| R13 | Reviewer-exploratory: 5 other split seeds | Done; result is fragile |
| — | "Evaluated once", "held-out values not viewed by the author before unsealing" | COULD_NOT_CHECK |

## R1–R3. Order of events

`git log --reverse -- research/prediction-01-longevity`, then `git show --stat` and file contents
for each commit:

| Commit | Time (UTC) | Files | Held-out outcome content? |
|---|---|---|---|
| `158b663` split | 22:45:38 | common.py, fetch_data.py, split.py, split_manifest.json, requirements.txt, .gitignore | No. Manifest holds counts, family names, hashes |
| `75290e5` prereg | 22:46:19 | PREREGISTRATION.md | No |
| `c8acd01` audit | 22:50:19 | fit.py, audit.py, audit_report.json, LEAKAGE_AUDIT.md, evaluate.py, run.py | No. Numbers present are train-only (train CV RMSE, train residual means) and held-out counts by origin / sample size |
| `5fb54fa` unseal | 22:50:46 | results.json | Yes, first appearance |
| `63588f4` result | 22:53:27 | RESULT.md, README.md, exploratory.py/json, fetch_data.py, run.py | Yes |

- PREREGISTRATION.md, split.py, common.py, split_manifest.json, fit.py, audit.py, evaluate.py,
  audit_report.json and results.json each have exactly one commit. None was edited later.
- The post-unseal edits to fetch_data.py (download retry) and run.py (adds the exploratory step)
  were read line by line. They do not touch the analysis.
- Sealed-file hashes: prereg = manifest = my regenerated files.
  mammals `a6bfc002…8949`, tetrapods `7ff06fa5…c5f7`, case `b9514011…8d24`.

Limits of this evidence:
- Commit times are set by the committing machine. The branch is not on the GitHub remote
  (`git ls-remote` returned nothing), so there is no outside timestamp.
- The audit commit and the unseal commit are 27 seconds apart. Git shows the order files were
  committed, not the order code was run or what the author saw. That part rests on the author's
  statement.

## R4. Clean reproduction

```
python3 -m venv <scratch>/venv            # Python 3.13.18
pip install -r requirements.txt           # all four pins available: numpy 2.5.3, pandas 3.0.5,
                                          # scikit-learn 1.10.0, scipy 1.18.1 (exact)
git archive HEAD research/prediction-01-longevity | tar -x -C <scratch>   # no data/ directory
python run.py                             # 29 s; downloaded AnAge, HTTP OK on first attempt
```

The run was done in a scratch export, not in the repo, so no committed file was overwritten.

| File | Committed / documented sha256 | Reviewer run | Match |
|---|---|---|---|
| anage_data.txt | `98867969…1519` | `98867969…1519` | yes |
| dataset zip | `e3ddb66e…d630` | `e3ddb66e…d630` | yes |
| results.json | `9fc0103cbc4e62e9e20a56d2bdeb7d7ef282620716b145c88cba568494585fd5` | same | yes |
| exploratory.json | `5d9ea3e7…5aaa` | same | yes |
| split_manifest.json | `c1068416…dad1` | same | yes |
| audit_report.json | `1da6caa9…a6c3` | same | yes |
| data/out/predictions.csv | `3cf688dc…27f8` | same | yes |

Headline numbers, recomputed by reviewer code that imports nothing from the experiment
(own filter from the raw table, own OLS via scikit-learn `LinearRegression`, own grid search,
own loop bootstrap):

| Quantity (held-out mammals, n = 186, 30 families) | Committed | Reviewer code |
|---|---|---|
| M0 RMSE / R² / MAE yr | 0.13889 / 0.5097 / 4.265 | same to 1e-11 |
| M1 RMSE / R² / MAE yr | 0.15733 / 0.3709 / 4.661 | same to 1e-10 |
| M2 RMSE / R² / MAE yr | 0.15327 / 0.4028 / 4.107 | same to 1e-9; same chosen grid point (100, 0.03, 3, 5) |
| Relative RMSE change M1 vs M0 | −13.28% | −13.28% |
| Bootstrap 95% interval, M0 − M1 | −0.03840 to +0.00570 | −0.03840 to +0.00570 (same seed); −0.0390 to +0.0054 and −0.0388 to +0.0059 (seeds 1, 2) |
| Tetrapods M0 / M1 / M2 RMSE (n = 578) | 0.19476 / 0.18947 / 0.18738 | same to 1e-12 |
| Felis catus predicted years M0 / M1 / M2 | 17.61 / 11.20 / 15.64 | same |
| Felidae mean residual M0 / M1 / M2; positives | +0.0090 / +0.1053 / +0.0263; 14 / 24 / 17 of 30 | same |
| Filter row counts | 4645 → 3590 → 3111 → 2785 → 2700 → 2523 | same |

Every number in the RESULT.md tables was checked against results.json / exploratory.json and agrees
after rounding. No differences found.

Reviewer incident: my first recomputation of M2 gave 0.1594. That was a bug in my own script
(a late-bound lambda refitted the last grid point instead of the chosen one). Fixed; then it matched.

## R5–R8. Leakage, by reviewer code (their `audit.py` was not used as evidence)

- Train vs held-out overlap, mammals and tetrapods: families 0, genera 0, species (binomial) 0,
  HAGRID 0. No duplicate ids.
- Train ∪ held-out equals my independently filtered set exactly (no rows silently dropped or added).
  Held-out family count = ceil(0.25 × 119) = 30 for mammals; 82 for tetrapods.
- Felidae not in train. Felis catus in neither train nor the held-out metric set.
- Sealed targets equal the raw values for exactly the held-out ids. Held-out feature files have no
  target column. No feature column equals the target; the highest held-out correlation with
  log longevity is adult weight (r = 0.73 in mammals), which is the baseline.
- Feature list (12 columns) read from `fit.py`: mass, maturity (F, M), gestation, weaning, litter
  size, litters per year, inter-litter interval, birth weight, metabolic rate and its body mass,
  temperature. IMR, MRDT, growth rate, source, references are dropped in `split.py` and are absent
  from every split file. Origin, sample size and data quality are in the split files but are not
  used as features (S1 uses origin as a stratum, as preregistered).
- File-access trace: I ran `fit.py` under a Python audit hook. It opened five files only: the two
  train files, the two held-out feature files, the case feature file. Predictions hash unchanged.
- Transduction test: I ran `fit.py` in a directory with no raw and no sealed files, with every
  second held-out row deleted and the taxon / sample-size / quality columns of the held-out files
  overwritten with "X". Predictions for the remaining rows were identical (max abs diff 0.0).
  So the fit, the imputation medians and the tuning do not depend on held-out rows.
- Tuning: 5-fold `GroupKFold` by family on train rows only, 16-point grid as preregistered.

Not leakage, but a limit the authors also state: maturity age and longevity come from the same,
mostly captive, populations. And the author knew the literature when choosing M1.

## R9–R10. Match to the preregistration, and deviations

Models, features, transforms, imputation rule, grid, metrics, the 10% threshold, the family
bootstrap (10,000 resamples, seed 20261223, percentile interval) and both sensitivity analyses are
implemented as written. Deviations, all minor, none changes a verdict:

1. **Extra filter step** "family present" in `split.py`, not in the prereg list. It removes 0 rows.
2. **Felis catus.** AnAge flags the record `questionable`, so filter 4 removes it. It is set aside
   in `split.py` before the quality filters, predicted by each model, reported as a single case,
   and excluded from all metrics. The set-aside code is in the first commit (`158b663`) and the
   rule is in the prereg commit (`75290e5`); both precede the unseal commit. So by git history
   the decision was made before unsealing. The prereg calls this "a deviation from the brief";
   the brief is not in the repo, so I could not compare against it. I could not check the claim
   that the flag was found without viewing the longevity value.
3. **Bootstrap random stream.** One generator, seeded once, is used for all comparisons in
   sequence. Only H1 (first) is exactly "seed 20261223". The other intervals use later draws.
   Checked: a fresh-seed tetrapod M1 interval is −0.0161 to +0.0279; committed is −0.0162 to
   +0.0281. No verdict changes.
4. **Outputs not listed in the prereg**, but coded in `evaluate.py` before unsealing: a pass/fail
   for tetrapod M2 vs M0, tetrapod S1/S2, RMSE by class, Felidae RMSE, share of resamples where the
   candidate is better. RESULT.md shows some of these among the preregistered tables.
5. **"Train residual SD"** is the in-sample RMSE. For the boosted model M2 this is optimistic
   (0.134 in-sample vs 0.180 grouped-CV). The cat's M2 label "outside the usual range" (z = +2.12)
   depends on this; with the CV error it would be z ≈ 1.57. The M1 label does not depend on it
   (z = 2.45 in-sample, ≈ 2.18 with CV error). This follows the prereg wording, so it is a weakness
   of the prereg, not a departure from it.
6. **Post-unseal code change**: `fetch_data.py` retry and the `run.py` exploratory step. Disclosed
   in RESULT.md. Verified by diff to be outside the analysis.
7. The post-hoc statement that the cat has the largest M0 ratio among 31 felids sits in the
   "preregistered, descriptive" section although that comparison was not preregistered.

## R11. Verdict

Criterion 1 needs (RMSE_M0 − RMSE_M1) / RMSE_M0 ≥ 0.10; observed −0.133. Criterion 2 needs the
interval above 0; observed −0.0384 to +0.0057. Both fail. **H1 FAIL is correct.** H2 (−10.4%,
interval includes 0) and H3 (+2.7%, interval includes 0) are correctly reported as FAIL.

## R12. Claims

RESULT.md contains no claim about interventions or feline medicine; it disclaims both explicitly.
Statements are about retrospective statistics. Four sentences go beyond what the data in this
experiment show:

1. "The domestic cat has by far the largest observed population of any felid, and maximum
   longevity rises with the number of animals observed, so this is what record-effort bias alone
   would produce; the data cannot separate that from biology."
   — The first clause is outside knowledge. In AnAge the cat's sample-size flag is `large`, the
   same as nine other felids. The dataset used here does not show a larger cat sample.
2. "The candidate model under-predicts them: it expects shorter lives from their early maturity
   and short gestation than the records show."
   — The under-prediction is shown (24 of 30 residuals positive). The attribution to maturity and
   gestation was not tested.
3. "Cross-validation inside train was not a reliable guide to held-out families here."
   — The probe below points the other way: train CV (M0 0.264, M1 0.196) is close to what other
   splits give on held-out families (median M0 0.227, M1 0.179). It is this held-out set that is
   unusual.
4. "It is the largest observed/predicted ratio under M0 among the 31 felids here (next: Lynx
   rufus, 1.62)."
   — True (I get 1.70 vs 1.62), but post-hoc and placed in the preregistered section.

The headline "predicted recorded maximum longevity **worse** than body mass alone" is accurate for
this split and RESULT.md does say "one split, one seed". Given the probe below, a reader should
not carry it further than that.

## R13. Robustness probe — REVIEWER-EXPLORATORY, NOT PART OF THE PREREGISTRATION

This does not change the preregistered verdict. It only shows how much the comparison depends on
which families were drawn.

Method: scratch copy, the experiment's own `split.py` and `fit.py` unchanged, only `SEED` in
`common.py` changed (Felidae still forced into the held-out set; model seed unchanged). Scored
with the experiment's own `evaluate.compare()`. Seeds 1–5 were fixed before running. Row 1 is a
control showing my harness returns the committed numbers.

Held-out mammals:

| Split seed | n species | M0 RMSE | M1 RMSE | M1 vs M0 | 95% interval, M0 − M1 | H1 rule | M2 RMSE | M2 vs M0 | H2 rule | Bats + primates held out |
|---|---:|---:|---:|---:|---|---|---:|---:|---|---:|
| 20261222 (prereg) | 186 | 0.1389 | 0.1573 | 13.3% worse | −0.038 to +0.006 | FAIL | 0.1533 | 10.4% worse | FAIL | 11 |
| 1 | 280 | 0.1938 | 0.1688 | 12.9% better | −0.009 to +0.057 | FAIL | 0.1678 | 13.4% better | FAIL | 94 |
| 2 | 290 | 0.2574 | 0.1860 | 27.7% better | +0.009 to +0.110 | PASS | 0.1926 | 25.2% better | PASS | 34 |
| 3 | 266 | 0.2389 | 0.1716 | 28.2% better | +0.029 to +0.103 | PASS | 0.1844 | 22.8% better | PASS | 52 |
| 4 | 192 | 0.2177 | 0.1889 | 13.2% better | −0.012 to +0.075 | FAIL | 0.1840 | 15.5% better | FAIL | 23 |
| 5 | 312 | 0.1931 | 0.1703 | 11.8% better | −0.007 to +0.066 | FAIL | 0.1487 | 23.0% better | PASS | 66 |

Tetrapods, M1 vs M0: prereg seed 2.7% better (FAIL); seeds 1–5: 10.6% (PASS), 17.8% (PASS),
7.2% (FAIL), 2.0% (FAIL), 9.1% (FAIL).

Reading:
- In all 5 other splits the candidate has lower held-out RMSE than the baseline and clears the
  10% threshold. It also clears the interval condition in 2 of 5. The preregistered seed is the
  only one of the six where the candidate is worse.
- Candidate RMSE is fairly stable across splits (0.157 to 0.189). Baseline RMSE is not (0.139 to
  0.257). The preregistered split has by far the lowest baseline error: its held-out set has few
  bats and primates (11 of 186) and many carnivores (67), so mass alone already fits it well.
  This agrees with the authors' own exploratory note.

Supplement (also reviewer-exploratory; my own split code, 200 random 25% family splits with
Felidae forced, OLS models M0 and M1 only, 2,000-resample bootstrap): M1 worse than M0 in 0.5% of
splits; relative improvement 5th / 50th / 95th percentile +9.5% / +22.6% / +32.3%; ≥ 10% in 93.5%;
both H1 conditions met in 53.5%. Baseline held-out RMSE was never as low as 0.1389 (minimum
0.167). So the preregistered split is roughly a 1-in-200 or rarer draw for the baseline.

What this does and does not mean:
- The committed split is exactly what seed 20261222 produces (I regenerated it; hashes match).
  The seed is the date. The result went against the hypothesis. I see no sign the split was chosen.
- The preregistered outcome remains FAIL. Re-running seeds until it passes would not be valid, and
  this probe is not a replacement test.
- The honest summary is: on this one split the candidate was not better; across other splits of
  the same data it usually is, and about half the time by enough to pass the same rule. A
  single-split design with 30 held-out families cannot settle the question either way.
- Nothing here concerns interventions, mechanisms or cat health.

## What was and was not reproduced

Reproduced:
- Download of AnAge Build 15 from genomics.senescence.info, with the pinned hashes.
- Bit-identical `results.json`, `exploratory.json`, `split_manifest.json`, `audit_report.json`
  and `predictions.csv`, in a fresh virtualenv with the exact pinned package versions.
- All headline numbers, by independent reviewer code from the raw table.
- Absence of train/held-out leakage, by reviewer code.
- The verdict H1 FAIL.

Not reproduced / not checkable:
- A different machine, OS, CPU or BLAS. Same machine only.
- Other package versions.
- That the held-out values were not looked at, and that evaluation ran only once, before the
  unseal commit. Git order is consistent with it; nothing more can be shown.
- The HAGR licence text (not read by the author; not examined here).
- The original "brief" that the Felis catus handling deviates from.

Reviewer scripts were kept in the session scratchpad
(`/tmp/claude-0/s/241436040332/scratchpad/rev/`, probe copies in `…/scratchpad/repro-pred/`) and
are not committed. The only file added to the repo by this review is this one.
