# Prediction 01 — species maximum longevity from life-history traits (AnAge)

## Intent
A small preregistered, retrospective prediction experiment on **real** comparative-biology data:
do life-history traits predict recorded maximum longevity better than body mass alone when whole
taxonomic families are held out? Unlike `research/post-impact-brain/` (synthetic), every number
here comes from a public database.

**Outcome: the preregistered primary hypothesis failed.** See [RESULT.md](RESULT.md).

## Files, in gate order
| Gate | File | Commit subject |
|---|---|---|
| A | `fetch_data.py`, `split.py`, `split_manifest.json` | `prereg split: …` |
| B | `PREREGISTRATION.md` | `prereg: …` |
| C | `fit.py`, `audit.py`, `audit_report.json`, `LEAKAGE_AUDIT.md`, `evaluate.py` (not yet run) | `leakage audit executed; …` |
| D | `results.json` | `unseal: …` |
| E/F | `RESULT.md`, `exploratory.py`, `exploratory.json`, this file | `result: …` |

`git log --reverse -- research/prediction-01-longevity` shows the order.

## Reproduction
Python 3.13.18; `pip install -r requirements.txt`; then

    python3 research/prediction-01-longevity/run.py

It downloads AnAge, checks its sha256, splits, fits on train, runs the leakage audit, evaluates,
and writes `results.json`. Seeds are fixed (split 20261222, bootstrap 20261223). Expected
`results.json` sha256: `9fc0103cbc4e62e9e20a56d2bdeb7d7ef282620716b145c88cba568494585fd5`.
Takes about 30 seconds. If the download step prints BLOCKED, the site refused the request; run it
again later. The script never substitutes other data.

## Provenance
- Database: AnAge, the Animal Ageing and Longevity Database, part of the Human Ageing Genomic
  Resources (HAGR). Build 15, release date 2023-07-03.
- URL: `https://genomics.senescence.info/species/dataset.zip`, downloaded 2026-12-22 UTC, HTTP 200,
  169,150 bytes.
- sha256: zip `e3ddb66e32e973a79932859ba53013e8f60d957c6ec01c6eb573e3ea3018d630`;
  `anage_data.txt` `98867969fbd4d0bed6bab415c2715bb19079dbd7f92bdc26e5961856aa1c1519`.
- Terms, as retrieved from the site on the download date:
  - release notes inside the zip: "Use of AnAge is free but subject to the conditions of the Human
    Ageing Genomic Resources."
  - AnAge index page: "AnAge is made freely available to everyone under the terms and conditions
    described in HAGR's license." and "HAGR may be freely used for all purposes under some
    conditions."
  - The licence page itself (`/legal.html`) returned a script-based browser check to this
    session, so its full text was **not read**. Because the redistribution terms are unverified,
    the raw table and row-level tables derived from it are not committed; `fetch_data.py` and the
    hashes are. RESULT.md quotes species-level values for the cat family only, with attribution.
- Citation requested in the release notes: Tacutu, R., Craig, T., Budovsky, A., Wuttke, D.,
  Lehmann, G., Taranukha, D., Costa, J., Fraifeld, V. E., de Magalhães, J. P. (2013) "Human Ageing
  Genomic Resources: Integrated databases and tools for the biology and genetics of ageing."
  Nucleic Acids Research 41(D1):D1027–D1033.

## Caveats
Retrospective statistics on published data; not novel forecasting; not evidence about any
intervention; nothing about feline medicine. Maximum longevity is biased by sample size and
captivity. One split, one seed. Not independently reproduced.
