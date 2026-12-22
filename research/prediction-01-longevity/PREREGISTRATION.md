# Preregistration — prediction-01-longevity

Written 2026-12-22 UTC, after the split commit (`prereg split`) and **before any model was fitted
and before any held-out outcome was read**. Git history is the timestamp: this file is committed
before the leakage audit and before the unsealing commit. Nothing below may be changed after
unsealing; anything added later goes in a section of RESULT.md headed "Exploratory, not
preregistered".

## 1. What this is

A retrospective statistical prediction exercise on real comparative-biology data. Question:
across species, do a few life-history traits predict recorded maximum longevity better than body
mass alone, when whole taxonomic families are held out?

It is not a forecast of unknown facts (the data are published), not a claim about mechanisms of
ageing, and not evidence about any intervention.

## 2. Data

- AnAge, Human Ageing Genomic Resources, Build 15 (release 2023-07-03),
  `https://genomics.senescence.info/species/dataset.zip`, downloaded 2026-12-22 UTC.
- `anage_data.txt` sha256 `98867969fbd4d0bed6bab415c2715bb19079dbd7f92bdc26e5961856aa1c1519`
  (zip sha256 `e3ddb66e32e973a79932859ba53013e8f60d957c6ec01c6eb573e3ea3018d630`), 4,645 data rows
  as parsed (the release notes state 4,671 entries; the difference is unexplained and recorded as is).
- Real data. No synthetic data anywhere in this experiment.

### Filters (applied in `split.py`, in this order)

1. Class in {Mammalia, Aves, Reptilia, Amphibia}.
2. `Maximum longevity (yrs)` present and > 0.
3. `Adult weight (g)` present and > 0 (needed by the baseline, so both models are scored on the
   same species).
4. `Data quality` in {acceptable, high}. `low` and `questionable` are excluded.
5. `Sample size` in {small, medium, large, huge}. `tiny` is excluded.
6. `Specimen origin` (captivity / wild / unknown): **all kept** in the primary analysis, because
   restricting to one origin removes many species; a captivity-only sensitivity analysis is
   prespecified in §6. Origin, sample size and data quality are never model features.

Rows after each step: 4,645 → 3,590 → 3,111 → 2,785 → 2,700 → 2,523 (see `split_manifest.json`).

## 3. Split (already executed and committed)

- Unit of holding out: taxonomic **family** (species within a family are not independent).
- Seed 20261222. 25% of families (rounded up) are held out; Felidae is forced into the held-out set
  and counts towards the 25%.
- Primary analysis, mammals: train 731 species / 89 families; held-out 186 species / 30 families.
- Secondary analysis, tetrapods (mammals keep the same assignment): train 1,945 species /
  243 families; held-out 578 species / 82 families. Amphibians are nearly absent after filter 3
  (17 species), so "tetrapods" here is in practice mammals + birds + reptiles.
- Sealed held-out target files (written by `split.py`, read only by `evaluate.py`):
  - mammals: sha256 `a6bfc002af5888267efcc703672beb9ebaade0a48973dcd6de1a434dfe9b8949`
  - tetrapods: sha256 `7ff06fa5717bf1f4501bce00b413c602a78dd71961d4c252c8838b3a574ac5f7`
  - case (Felis catus): sha256 `b95140114f917bd61200a04f1a107cdcb4eaef13dfc28ffbc1e858fbb5798d24`

### The prespecified case, Felis catus — a deviation from the brief, decided before unsealing

AnAge flags the domestic cat record `Data quality = questionable` (sample size `large`, origin
`captivity`). Filter 4 therefore removes it. This was discovered from the quality flag while
building the split, without viewing its longevity value. Rule fixed here:

- Felis catus is **not** in train (its whole family is held out) and **not** in the primary
  held-out metrics (it fails the general filter; bending the filter for one species would be a
  special case).
- It is still predicted by every frozen model and its residual is reported as a single
  prespecified case, labelled with the `questionable` flag.
- The Felidae family analysis uses the 30 Felidae species that pass the filters.

## 4. Models (fixed now)

Target for all models: y = log10(maximum longevity in years). All trait features are log10
transformed except temperature (kelvin, untransformed). A feature value ≤ 0 is treated as missing.

- **M0, baseline (classical allometry):** OLS, y ~ log10(adult weight), fitted on train.
- **M1, primary candidate:** OLS, y ~ log10(adult weight) + log10(female maturity, days)
  + log10(gestation/incubation, days) + log10(litter/clutch size).
  Missing-data rule: each of the three non-mass features is imputed with its **train median** (on
  the log scale) and a 0/1 missing-indicator column is added for it. Medians come from train only.
- **M2, secondary candidate:** `sklearn.ensemble.HistGradientBoostingRegressor` (squared error,
  `early_stopping=False`, `random_state=20261222`, native missing-value handling, no imputation) on
  the M1 features plus log10 of: male maturity, weaning days, litters per year, inter-litter
  interval, birth weight, metabolic rate (W), the body mass at which metabolic rate was measured
  (g); plus temperature (K). Tuned **only** by 5-fold `GroupKFold` (groups = family) inside train
  over the grid `max_iter` ∈ {100, 300} × `learning_rate` ∈ {0.03, 0.1} × `max_depth` ∈ {2, 3} ×
  `min_samples_leaf` ∈ {5, 20}; the setting with the lowest mean CV RMSE is refitted on all of
  train (ties: first in grid order).
- Tetrapod secondary analysis: the same M0, M1, M2 with class indicator columns (Aves, Reptilia,
  Amphibia; Mammalia is the reference) added to every model including the baseline.

Not used as features, by decision: `IMR`, `MRDT`, `Growth rate`, `Weaning weight`, `Source`,
`References`, `Sample size`, `Data quality`, `Specimen origin`, any taxonomic label other than
class in the tetrapod analysis (reasons in LEAKAGE_AUDIT.md).

## 5. Metrics and the acceptance criterion

Computed once on the held-out species, for the mammal analysis:

- RMSE in log10 units (primary).
- R² = 1 − SSE / SST, SST around the **held-out** mean of y.
- MAE in years after back-transforming predictions as 10^ŷ (no smearing correction).
- Family-level bootstrap: resample the 30 held-out families with replacement, 10,000 resamples,
  seed 20261223; in each resample compute pooled RMSE(M0) − RMSE(M1); 95% percentile interval.

**H1 (primary, confirmatory).** M1 predicts held-out mammal longevity better than M0.
**PASS** if and only if both hold:

1. (RMSE_M0 − RMSE_M1) / RMSE_M0 ≥ 0.10 on the held-out mammals, and
2. the family-bootstrap 95% interval of RMSE_M0 − RMSE_M1 lies entirely above 0.

Otherwise **FAIL**, reported as a fail. A relative improvement below 10%, or an interval that
includes 0, or M1 being worse, are all failures of H1.

**H2 (secondary).** Same two conditions for M2 against M0. Reported with its own pass/fail; it
does not rescue H1.

**H3 (secondary, tetrapods).** Same two conditions for M1 against M0 in the tetrapod analysis
(82 held-out families). Reported; does not rescue H1.

No multiplicity correction: only H1 is confirmatory.

### Felidae and Felis catus (prespecified, descriptive, no pass/fail)

Residual = observed y − predicted y (positive = longer-lived than the model expects).

- Felidae (30 filtered species): mean and SD of the residual under M0, M1 and M2, the number of
  positive residuals, and the mean expressed in units of that model's train residual SD.
- Felis catus: residual under M0, M1 and M2 in log10 units, as observed/predicted ratio in years,
  and as a z-score against that model's train residual SD. |z| > 2 will be described as "outside
  the usual range", otherwise "within the usual range". Stated expectation, from general prior
  knowledge that domestic cats are long-lived for their size: M0 residual > 0. This expectation is
  contaminated by prior knowledge of the data and carries no evidential weight as a forecast.

## 6. Prespecified sensitivity analyses (reported, not criteria)

- **S1, captivity only:** refit M0 and M1 on train species with origin = captivity; evaluate on
  held-out species with origin = captivity.
- **S2, complete cases:** refit M0 and M1 on train species with all four M1 features present, no
  imputation; evaluate on held-out species with all four present.

## 7. What counts as failure

- H1 fails by the rule in §5.
- The experiment is **void** (not pass, not fail) if the leakage audit finds a held-out family in
  train, a target-derived feature in a model, or tuning that touched held-out data.
- If the pipeline does not reproduce an identical `results.json` on a second clean run, the
  numbers are reported as not reproducible.

## 8. Known limits, stated in advance

- Maximum longevity is an extreme-value statistic: it grows with the number of animals observed,
  and captive records are usually longer than wild ones. A model can partly be predicting how well
  a species has been studied.
- Family-grouped holding out reduces, but does not remove, phylogenetic non-independence (related
  families share orders). No phylogenetic tree is used.
- The data are published and widely analysed. The author of this analysis (an AI model) has prior
  exposure to the literature on these relationships, including that maturity age predicts
  longevity beyond mass. The choice of M1 is informed by that. This tests a statistical model on
  held-out rows; it is not novel forecasting.
- One split, one seed.
