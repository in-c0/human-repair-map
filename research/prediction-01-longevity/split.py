"""Gate A. Deterministic family-grouped train / held-out split of AnAge.

This is the ONLY script that reads the raw AnAge table. It writes
  data/split/<analysis>_train.csv             ids + features + target (train families only)
  data/split/<analysis>_heldout_features.csv  ids + features, NO target
  data/sealed/<analysis>_heldout_targets.csv  HAGRID + target (sealed; read only by evaluate.py)
  data/split/case_features.csv, data/sealed/case_targets.csv   the prespecified case (Felis catus)
and split_manifest.json (counts, family lists, sha256 of every file). It prints counts only,
never outcome values.
"""
import csv
import math
import os

import numpy as np
import pandas as pd

from common import (CASE_SPECIES, EXCLUDED_COLS, FEATURE_COLS, FORCED_HELDOUT_FAMILIES, HELDOUT_FAMILY_FRACTION,
                    HERE, ID_COLS, MASS, RAW_TXT, SEALED_DIR, SEED, SPLIT_DIR, STRATA_COLS, TARGET,
                    TETRAPOD_CLASSES, sha256_file, write_json)


def load_filtered():
    d = pd.read_csv(RAW_TXT, sep="\t", encoding="latin-1", quoting=csv.QUOTE_NONE,
                    dtype={"HAGRID": str})
    steps = [("raw rows", len(d))]
    d = d[d["Class"].isin(TETRAPOD_CLASSES)]
    steps.append(("tetrapod classes", len(d)))
    # Prespecified case species are set aside before the quality filters: if one fails them it is
    # still predicted and reported as a single case, but never enters train or the primary metrics.
    case = d[(d["Genus"] == CASE_SPECIES[0]) & (d["Species"] == CASE_SPECIES[1])]
    assert len(case) == 1
    d = d[d[TARGET].notna() & (d[TARGET] > 0)]
    steps.append(("maximum longevity present", len(d)))
    d = d[d[MASS].notna() & (d[MASS] > 0)]
    steps.append(("adult weight present", len(d)))
    d = d[d["Data quality"].isin(["acceptable", "high"])]
    steps.append(("data quality acceptable/high", len(d)))
    d = d[d["Sample size"].isin(["small", "medium", "large", "huge"])]
    steps.append(("sample size not tiny", len(d)))
    d = d[d["Family"].notna()]
    steps.append(("family present", len(d)))
    assert d["HAGRID"].is_unique
    leaked = [c for c in EXCLUDED_COLS if c in ID_COLS + FEATURE_COLS + STRATA_COLS]
    assert not leaked
    return d.sort_values("HAGRID").reset_index(drop=True), steps, case


def draw_heldout(families, rng, forced):
    """families: sorted list. Returns sorted held-out list of size ceil(frac * n), forced included."""
    n_hold = math.ceil(HELDOUT_FAMILY_FRACTION * len(families))
    forced = [f for f in forced if f in families]
    pool = [f for f in families if f not in forced]
    perm = rng.permutation(len(pool))
    chosen = [pool[i] for i in perm[: n_hold - len(forced)]]
    return sorted(chosen + forced)


def write_parts(name, df, heldout_families, manifest):
    is_hold = df["Family"].isin(heldout_families)
    train, hold = df[~is_hold], df[is_hold]
    assert not set(train["Family"]) & set(hold["Family"])
    cols = ID_COLS + FEATURE_COLS + STRATA_COLS
    p_train = os.path.join(SPLIT_DIR, f"{name}_train.csv")
    p_feat = os.path.join(SPLIT_DIR, f"{name}_heldout_features.csv")
    p_seal = os.path.join(SEALED_DIR, f"{name}_heldout_targets.csv")
    train[cols + [TARGET]].to_csv(p_train, index=False, lineterminator="\n")
    hold[cols].to_csv(p_feat, index=False, lineterminator="\n")
    hold[["HAGRID", TARGET]].to_csv(p_seal, index=False, lineterminator="\n")
    manifest[name] = {
        "n_train_species": int(len(train)),
        "n_heldout_species": int(len(hold)),
        "n_train_families": int(train["Family"].nunique()),
        "n_heldout_families": int(hold["Family"].nunique()),
        "heldout_families": sorted(heldout_families),
        "n_by_class_train": {k: int(v) for k, v in train["Class"].value_counts().sort_index().items()},
        "n_by_class_heldout": {k: int(v) for k, v in hold["Class"].value_counts().sort_index().items()},
        "felis_catus_in_heldout": bool(((hold["Genus"] == "Felis") & (hold["Species"] == "catus")).any()),
        "n_felidae_heldout": int((hold["Family"] == "Felidae").sum()),
        "sha256": {
            "train": sha256_file(p_train),
            "heldout_features": sha256_file(p_feat),
            "sealed_heldout_targets": sha256_file(p_seal),
        },
    }


def main():
    os.makedirs(SPLIT_DIR, exist_ok=True)
    os.makedirs(SEALED_DIR, exist_ok=True)
    d, steps, case = load_filtered()
    rng = np.random.default_rng(SEED)
    # Mammal families are drawn first; the tetrapod analysis reuses the same mammal assignment
    # and draws the non-mammal families from the same generator afterwards.
    mam = d[d["Class"] == "Mammalia"]
    mam_hold = draw_heldout(sorted(mam["Family"].unique()), rng, FORCED_HELDOUT_FAMILIES)
    non = d[d["Class"] != "Mammalia"]
    non_fams = sorted(set(non["Family"]) - set(mam["Family"]))
    non_hold = draw_heldout(non_fams, rng, [])
    manifest = {
        "seed": SEED,
        "heldout_family_fraction": HELDOUT_FAMILY_FRACTION,
        "forced_heldout_families": FORCED_HELDOUT_FAMILIES,
        "raw_sha256": sha256_file(RAW_TXT),
        "filter_steps": [{"step": s, "rows_remaining": int(n)} for s, n in steps],
    }
    write_parts("mammals", mam, mam_hold, manifest)
    write_parts("tetrapods", d, sorted(mam_hold + non_hold), manifest)
    # Case file: the prespecified species, with whether it passed the general filters.
    cols = ID_COLS + FEATURE_COLS + STRATA_COLS
    p_cf = os.path.join(SPLIT_DIR, "case_features.csv")
    p_ct = os.path.join(SEALED_DIR, "case_targets.csv")
    case[cols].to_csv(p_cf, index=False, lineterminator="\n")
    case[["HAGRID", TARGET]].to_csv(p_ct, index=False, lineterminator="\n")
    in_filtered = bool(case["HAGRID"].isin(d["HAGRID"]).all())
    assert case["Family"].iloc[0] in mam_hold  # its family is held out, so it is never in train
    manifest["case"] = {
        "species": " ".join(CASE_SPECIES),
        "passes_general_filters": in_filtered,
        "data_quality_flag": str(case["Data quality"].iloc[0]),
        "sample_size_flag": str(case["Sample size"].iloc[0]),
        "specimen_origin": str(case["Specimen origin"].iloc[0]),
        "sha256": {"case_features": sha256_file(p_cf), "sealed_case_targets": sha256_file(p_ct)},
    }
    write_json(os.path.join(HERE, "split_manifest.json"), manifest)
    for k in ("mammals", "tetrapods"):
        m = manifest[k]
        print(k, "train", m["n_train_species"], "sp /", m["n_train_families"], "fam; held-out",
              m["n_heldout_species"], "sp /", m["n_heldout_families"], "fam; Felis catus held out:",
              m["felis_catus_in_heldout"], "; sealed sha256", m["sha256"]["sealed_heldout_targets"])


if __name__ == "__main__":
    main()
