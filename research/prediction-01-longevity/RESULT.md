# Result — prediction-01-longevity

**Primary hypothesis H1: FAIL.** On 186 held-out mammal species from 30 held-out families, the
preregistered candidate model (body mass + female maturity + gestation + litter size) predicted
recorded maximum longevity **worse** than body mass alone.

Real data (AnAge Build 15). Retrospective. Evaluated once, on 2026-12-22 UTC, from predictions
frozen before the held-out values were read. No model was changed afterwards.

Evidence class: computationally executed by the authoring session; **not independently
reproduced** until another session runs `python3 run.py` and gets the same `results.json` hash.

## Preregistered criterion

PASS only if (1) candidate RMSE is at least 10% below baseline RMSE on held-out mammals and
(2) the family-level bootstrap 95% interval of RMSE(baseline) − RMSE(candidate) is entirely above 0.

## Held-out mammals (primary)

RMSE in log10(years). Train: 731 species / 89 families. Held-out: 186 species / 30 families.

| Model | RMSE | R² | MAE (years) |
|---|---:|---:|---:|
| M0 baseline: log mass, OLS | 0.1389 | 0.510 | 4.26 |
| M1 candidate: + maturity, gestation, litter size, OLS | 0.1573 | 0.371 | 4.66 |
| M2 secondary: gradient boosting, 12 traits | 0.1533 | 0.403 | 4.11 |

| Comparison | RMSE change vs M0 | Baseline − candidate | Bootstrap 95% interval | Verdict |
|---|---:|---:|---:|---|
| **H1: M1 vs M0** | 13.3% worse | −0.0184 | −0.0384 to +0.0057 | **FAIL** |
| H2: M2 vs M0 | 10.4% worse | −0.0144 | −0.0456 to +0.0283 | FAIL |

Both conditions fail for H1: the change has the wrong sign, and the interval includes 0. The
interval including 0 also means this result does **not** show that the candidate is reliably
worse; it shows no demonstrated improvement.

## Secondary and sensitivity analyses (preregistered, not criteria)

| Analysis | Held-out species / families | M0 RMSE | M1 RMSE | Change | Bootstrap 95% interval | Verdict |
|---|---:|---:|---:|---:|---:|---|
| H3: tetrapods, M1 vs M0 | 578 / 82 | 0.1948 | 0.1895 | 2.7% better | −0.0162 to +0.0281 | FAIL |
| Tetrapods, M2 vs M0 | 578 / 82 | 0.1948 | 0.1874 | 3.8% better | −0.0128 to +0.0304 | FAIL |
| S1 mammals, captivity only | 183 / 29 | 0.1512 | 0.1575 | 4.2% worse | −0.0265 to +0.0187 | FAIL |
| S2 mammals, complete cases | 144 / 29 | 0.1385 | 0.1415 | 2.2% worse | −0.0297 to +0.0253 | FAIL |

Tetrapod held-out RMSE by class (M0 / M1 / M2): birds 0.177 / 0.181 / 0.180 (n = 272); mammals
0.143 / 0.143 / 0.153 (n = 186); reptiles 0.276 / 0.237 / 0.224 (n = 113). The small pooled gain
comes from reptiles.

## Felidae and Felis catus (preregistered, descriptive)

Residual = observed − predicted, log10 years; positive = longer-lived than the model expects.

Felidae, 30 held-out species (mammal analysis):

| Model | Mean residual | SD | Positive | Mean in train-residual SDs | RMSE |
|---|---:|---:|---:|---:|---:|
| M0 | +0.009 | 0.085 | 14 of 30 | +0.04 | 0.084 |
| M1 | +0.105 | 0.102 | 24 of 30 | +0.60 | 0.145 |
| M2 | +0.026 | 0.100 | 17 of 30 | +0.20 | 0.102 |

Cats as a family sit almost exactly on the mammal mass–longevity line. The candidate model
under-predicts them: it expects shorter lives from their early maturity and short gestation than
the records show.

Felis catus (single case; AnAge flags this record `questionable`; not in the metrics above).
AnAge record: 30 years, 3.9 kg, captivity.

| Model | Predicted (years) | Observed / predicted | Residual | z vs train residual SD | Preregistered label |
|---|---:|---:|---:|---:|---|
| M0 | 17.6 | 1.70 | +0.231 | +0.94 | within the usual range |
| M1 | 11.2 | 2.68 | +0.428 | +2.45 | outside the usual range |
| M2 | 15.6 | 1.92 | +0.283 | +2.12 | outside the usual range |

The stated expectation (M0 residual > 0) held: the domestic cat's record is 1.7 times the
allometric expectation, which is less than one train residual SD above the line. It is the
largest observed/predicted ratio under M0 among the 31 felids here (next: Lynx rufus, 1.62).
The domestic cat has by far the largest observed population of any felid, and maximum longevity
rises with the number of animals observed, so this is what record-effort bias alone would
produce; the data cannot separate that from biology.

## What this does and does not show

Shows:

- Under a family-grouped split fixed before evaluation, three life-history traits added to body
  mass did not improve prediction of recorded maximum longevity in held-out mammal families, and
  a tuned tree model with twelve traits did not either.
- Train-only grouped cross-validation had suggested a large gain (M0 0.264, M1 0.196, M2 0.180).
  That gain did not transfer to this held-out set. Cross-validation inside train was not a
  reliable guide to held-out families here.
- Where the domestic cat's AnAge record sits relative to the allometric expectation (table above).

Does not show:

- That life-history traits carry no information about longevity. One split, one seed, 30 held-out
  families; the interval for H1 includes 0.
- Anything about interventions. This is a retrospective statistical exercise on comparative
  data. It is **not** evidence that anything repairs, slows or extends anything in any species.
- Anything about feline medicine, cat health, or what an individual cat can expect. The cat
  statements are limited to where one species-level record sits relative to a regression line.
- Forecasting ability. The data are published and the modelling choices were informed by the
  literature (LEAKAGE_AUDIT.md §5).
- Lifespan in the wild. 183 of 186 held-out mammals are captive records, and maximum longevity
  depends on how many animals were recorded.

## Deviations and incidents

- Felis catus fails the data-quality filter (`questionable`). Decided before unsealing: reported
  as a case, excluded from metrics (PREREGISTRATION.md §3).
- `audit.py` reported a false-positive failure twice before unsealing; the check's pattern was
  fixed, the model code was not (LEAKAGE_AUDIT.md §3).
- After unsealing, the first clean re-run stopped at the download step: the site returned a
  non-zip response. `fetch_data.py` was changed to retry and to stop with BLOCKED if it still gets
  no zip. Two further clean runs then both completed. No analysis code changed.
- The release notes state 4,671 entries; the file parses to 4,645 data rows. Unexplained.

## Reproducibility

`rm -rf data && python3 run.py`, run twice from a clean state (data re-downloaded each time):

| File | sha256, run 1 = run 2 |
|---|---|
| `results.json` | `9fc0103cbc4e62e9e20a56d2bdeb7d7ef282620716b145c88cba568494585fd5` |
| `audit_report.json` | `1da6caa9eac772bc642d593a6d523241bddb8482b3d26579956643011647a6c3` |
| `split_manifest.json` | `c1068416ec18dd3de3d934cf744bb2b83e4dd99f1da5b8106afbbb02399edad1` |
| `data/out/predictions.csv` | `3cf688dc19192c29e9bfc6651b97a73fa7887cea49ad586d734168f6070227f8` |

These equal the files committed at the audit and unseal commits. Same machine, same package
versions (`requirements.txt`); cross-machine reproducibility is untested.

## Exploratory, not preregistered

Added after unsealing. Changes no number above. Source: `exploratory.py` → `exploratory.json`.

Held-out baseline error (0.139) is much lower than train cross-validated baseline error (0.264).
A description of the split that may explain it: bats and primates, which sit far above the
mass–longevity line (train mean baseline residual +0.29 and +0.26), make up 29.6% of train
mammals but 5.9% of held-out mammals (11 species). Held-out mammals are mostly Carnivora (67),
Rodentia (49) and Artiodactyla (37). In train, Carnivora and Artiodactyla already lie close to
the line (in-sample baseline RMSE 0.118 and 0.144). So this particular draw of families left
little for the extra traits to explain, and a candidate fitted to a bat- and primate-heavy train
set shifted predictions for carnivores in the wrong direction. This is a post-hoc reading, not a
tested claim; a different seed could give a different verdict, which is a limitation of a
single-split design, not a reason to re-run until it passes.
