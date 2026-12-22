# Leakage audit — executed before unsealing

Executed 2026-12-22 UTC by `audit.py`; machine output in `audit_report.json` (24 checks, all pass).
At the time of this commit `evaluate.py` exists but **has not been run**, and the sealed held-out
target values have not been read by any code other than the script that wrote them (`split.py`),
nor viewed by the author.

## 1. Is any held-out family in train? — No

| Check | Mammals | Tetrapods |
|---|---|---|
| Held-out families also in train | 0 | 0 |
| Held-out species ids also in train | 0 | 0 |
| Genera shared between train and held-out | 0 | 0 |
| Felidae in train | no | no |
| Felis catus in train | no | no |

Residual dependence that the split does **not** remove: related families share orders. Only 3 of
the held-out mammal families belong to orders absent from train (Afrosoricida, Hyracoidea,
Scandentia). So this is "new family, usually known order" generalisation, not "new clade".

## 2. Is any feature a function of the target? — None used

AnAge columns and what was done with each:

| Column | Used? | Reason |
|---|---|---|
| Adult weight, Female/Male maturity, Gestation/Incubation, Weaning (days), Litter/Clutch size, Litters per year, Inter-litter interval, Birth weight, Metabolic rate, Body mass (of the metabolic measurement), Temperature | features (M1 uses the first, 2nd-female, 4th and 6th; M2 all) | Life-history and physiological measurements not computed from lifespan |
| IMR (per yr), MRDT (yrs) | **excluded at the split** | Gompertz mortality parameters fitted to survival data — direct functions of the ageing/lifespan curve |
| Growth rate (1/days) | **excluded at the split** | A fitted growth-curve constant, not strictly a function of lifespan, but excluded conservatively as a fitted rate; present for a minority of species |
| Weaning weight (g) | excluded at the split | Sparse (384 of 1,349 mammals); not needed |
| Source, References | excluded at the split | Identify the longevity record itself; reference counts track study effort |
| Sample size, Data quality, Specimen origin | filters / strata only, never features | They describe how the longevity record was obtained; using them would let a model predict record effort |
| Order, Family, Genus, Species, Common name | never features | Would let a model memorise clades; class indicators are used only in the tetrapod analysis, in baseline and candidate alike |

`audit.py` parses `fit.py` and confirms that every feature column is in the whitelist, none is an
excluded column, and the target is not a feature.

Honest residual concern: maturity age and maximum longevity are measured on the same
populations (mostly zoo animals), so they share husbandry and record-keeping effects. That is
correlated measurement context, not arithmetic leakage, and it is not removable with this dataset.

## 3. Did tuning touch held-out data? — No

- `fit.py` names only five input files (two train files, two held-out **feature** files, the case
  feature file). The held-out feature files contain no target column (checked).
- `audit.py` copies `fit.py` and those five files into an empty temporary directory, runs it there,
  and gets byte-identical predictions (sha256
  `3cf688dc19192c29e9bfc6651b97a73fa7887cea49ad586d734168f6070227f8`). The raw table and the
  sealed targets are not present in that directory, so the predictions cannot depend on them.
- M2's hyper-parameters were chosen by 5-fold family-grouped cross-validation inside train
  (grid of 16, fixed in the preregistration). M0 and M1 have no tuning.
- Imputation medians are train medians.
- The sealed files' sha256 values equal those written in `PREREGISTRATION.md` (checked by hash).
- `evaluate.py` refuses to run if the predictions file differs from the hash frozen here.

Two things the author did see before unsealing, stated for completeness: (a) train-set grouped-CV
RMSE for M0, M1, M2 (mammals 0.264 / 0.196 / 0.180 log10 units), which is train-only; (b) the
quality, sample-size and origin flags and adult weight of the 34 Felidae rows, when checking why
Felis catus was missing from the held-out set — not their longevity values.

Audit-tool note: the first two executions of `audit.py` reported one failure, in the source-text
check of `fit.py`. Both were false positives of the check's own pattern (it matched the word
"sealed" in a docstring, then "raw" inside the constant name `M2_RAW`). The docstring was reworded
and the pattern narrowed; `fit.py`'s code and its predictions hash did not change.

## 4. Biases in the target that limit interpretation

- **Sample-size bias.** Maximum longevity is the largest value seen, so it rises with the number
  of animals recorded. In train mammals the mean baseline residual by AnAge sample-size class is
  small −0.112, medium +0.080, large +0.076 log10 units (huge, n = 1: +0.650). Well-studied
  species look longer-lived for their mass.
- **Captivity bias.** 639 of 731 train mammals and 183 of 186 held-out mammals are captive
  records. Train mean baseline residual: captivity −0.032, wild +0.242 (87 species; this group is
  not a random sample of wild mammals — it is taxonomically concentrated — so the sign should
  not be read as "wild animals live longer"). The primary mammal result is in effect a statement
  about captive records. The tetrapod set is mixed (324 captive, 239 wild held-out).
- Traits such as maturity age are better known for well-studied species, so missingness itself
  carries information about study effort. M1 has missing-indicator columns; part of any gain could
  come from that. Sensitivity S2 (complete cases) addresses it.

## 5. Knowledge leakage

AnAge is published and has been analysed many times; that age at maturity predicts longevity
beyond body mass is a known result. The author is an AI model trained on that literature and
chose M1 with that knowledge. The held-out rows are unseen by the fitted model, but not unseen by
the field or, in a diffuse sense, by the author. This experiment therefore tests whether a
prespecified statistical model generalises to held-out families under an honest protocol. It is
**not** a test of novel forecasting.

## Outcome

No leakage found. The experiment is not void. Proceed to a single unsealed evaluation.
