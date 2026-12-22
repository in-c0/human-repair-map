"""Gate C. Leakage audit, executed before unsealing. Does not read the sealed target VALUES:
it only hashes the sealed files to confirm they are the ones named in PREREGISTRATION.md.
Writes audit_report.json and exits non-zero if any check fails."""
import ast
import os
import re
import shutil
import subprocess
import sys
import tempfile

import numpy as np
import pandas as pd

from common import (EXCLUDED_COLS, FEATURE_COLS, HERE, ID_COLS, OUT_DIR, SEALED_DIR, SPLIT_DIR,
                    STRATA_COLS, TARGET, sha256_file, write_json)

SPLIT_FILES = ["mammals_train.csv", "mammals_heldout_features.csv", "tetrapods_train.csv",
               "tetrapods_heldout_features.csv", "case_features.csv"]


def main():
    checks, notes = {}, {}
    rd = lambda f: pd.read_csv(os.path.join(SPLIT_DIR, f), dtype={"HAGRID": str})
    case = rd("case_features.csv")

    # 1. Group disjointness
    for name in ("mammals", "tetrapods"):
        tr, ho = rd(f"{name}_train.csv"), rd(f"{name}_heldout_features.csv")
        checks[f"{name}: no held-out family in train"] = not (set(tr.Family) & set(ho.Family))
        checks[f"{name}: no held-out species id in train"] = not (set(tr.HAGRID) & set(ho.HAGRID))
        checks[f"{name}: Felidae absent from train"] = "Felidae" not in set(tr.Family)
        checks[f"{name}: Felis catus absent from train"] = not (set(case.HAGRID) & set(tr.HAGRID))
        checks[f"{name}: Felis catus absent from primary held-out set"] = not (set(case.HAGRID) & set(ho.HAGRID))
        checks[f"{name}: held-out feature file has no target column"] = TARGET not in ho.columns
        allowed = set(ID_COLS + FEATURE_COLS + STRATA_COLS)
        checks[f"{name}: split files carry only whitelisted columns"] = (
            set(ho.columns) <= allowed and set(tr.columns) <= allowed | {TARGET})
        notes[f"{name}: shared genera between train and held-out"] = len(set(tr.Genus) & set(ho.Genus))
        notes[f"{name}: held-out orders absent from train"] = sorted(set(ho.Order) - set(tr.Order))
        for col in ("Specimen origin", "Sample size"):
            notes[f"{name}: {col} train"] = {k: int(v) for k, v in tr[col].value_counts().sort_index().items()}
            notes[f"{name}: {col} held-out"] = {k: int(v) for k, v in ho[col].value_counts().sort_index().items()}
    checks["case file has no target column"] = TARGET not in case.columns

    # 2. Features: every AnAge column named in fit.py is whitelisted and not target-derived
    src = open(os.path.join(HERE, "fit.py")).read()
    consts = {n.value for n in ast.walk(ast.parse(src)) if isinstance(n, ast.Constant) and isinstance(n.value, str)}
    anage_cols = set(ID_COLS + FEATURE_COLS + STRATA_COLS + EXCLUDED_COLS + [TARGET])
    used = consts & anage_cols
    notes["AnAge columns referenced in fit.py"] = sorted(used)
    checks["fit.py references no excluded (target-derived / record-effort) column"] = not (used & set(EXCLUDED_COLS))
    feature_lists = set()
    for n in ast.walk(ast.parse(src)):
        if isinstance(n, ast.Assign) and getattr(n.targets[0], "id", "") in ("MASS", "M1_EXTRA", "M2_EXTRA_LOG", "M2_RAW"):
            v = ast.literal_eval(n.value)
            feature_lists |= set([v] if isinstance(v, str) else v)
    notes["model feature columns"] = sorted(feature_lists)
    checks["all model features are in the feature whitelist"] = feature_lists <= set(FEATURE_COLS)
    checks["no strata column (origin / sample size / data quality) is a model feature"] = not (feature_lists & set(STRATA_COLS))
    checks["target is not a model feature"] = TARGET not in feature_lists

    # 3. fit.py cannot reach raw data or sealed targets
    checks["fit.py source names no raw or sealed path and does not import common"] = not re.search(
        r"sealed|anage|data/raw|raw_(dir|txt|zip)|import common|from common", src, flags=re.I)
    tmp = tempfile.mkdtemp(prefix="isolated_fit_")
    try:
        iso_split, iso_out = os.path.join(tmp, "split"), os.path.join(tmp, "out")
        os.makedirs(iso_split)
        for f in SPLIT_FILES:
            shutil.copy(os.path.join(SPLIT_DIR, f), iso_split)
        shutil.copy(os.path.join(HERE, "fit.py"), tmp)
        subprocess.run([sys.executable, os.path.join(tmp, "fit.py"), "--split-dir", iso_split,
                        "--out-dir", iso_out], check=True, cwd=tmp)
        iso_hash = sha256_file(os.path.join(iso_out, "predictions.csv"))
    finally:
        shutil.rmtree(tmp, ignore_errors=True)
    main_hash = sha256_file(os.path.join(OUT_DIR, "predictions.csv"))
    checks["fit.py run in a directory without raw or sealed files gives identical predictions"] = iso_hash == main_hash
    notes["predictions_sha256_frozen_before_unsealing"] = main_hash
    notes["fit_info_sha256"] = sha256_file(os.path.join(OUT_DIR, "fit_info.json"))

    # 4. Sealed files are the ones hashed in the preregistration (hash only, values not parsed)
    prereg = open(os.path.join(HERE, "PREREGISTRATION.md")).read()
    for f in ("mammals_heldout_targets.csv", "tetrapods_heldout_targets.csv", "case_targets.csv"):
        h = sha256_file(os.path.join(SEALED_DIR, f))
        checks[f"sealed {f} sha256 appears in PREREGISTRATION.md"] = h in prereg
        notes[f"sealed {f} sha256"] = h

    # 5. Train-only description of the record-effort bias (interpretation aid, no held-out targets)
    tr = rd("mammals_train.csv")
    y, x = np.log10(tr[TARGET].astype(float)), np.log10(tr["Adult weight (g)"].astype(float))
    resid = y - np.polyval(np.polyfit(x, y, 1), x)
    notes["train mammals: mean M0 residual (log10) by Sample size"] = {
        k: round(float(v), 4) for k, v in resid.groupby(tr["Sample size"]).mean().sort_index().items()}
    notes["train mammals: mean M0 residual (log10) by Specimen origin"] = {
        k: round(float(v), 4) for k, v in resid.groupby(tr["Specimen origin"]).mean().sort_index().items()}

    ok = all(checks.values())
    write_json(os.path.join(HERE, "audit_report.json"),
               {"all_checks_pass": ok, "checks": checks, "notes": notes})
    for k, v in checks.items():
        print("PASS" if v else "FAIL", "-", k)
    if not ok:
        sys.exit("LEAKAGE AUDIT FAILED: experiment is void; do not unseal.")


if __name__ == "__main__":
    main()
