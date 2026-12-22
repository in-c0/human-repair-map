"""Gate D. Unseal the held-out targets and evaluate the frozen predictions ONCE.

Refuses to run unless audit_report.json says all checks pass and predictions.csv still has the
hash the audit froze. Writes results.json."""
import os
import sys
import json

import numpy as np
import pandas as pd

from common import (HERE, OUT_DIR, RAW_TXT, SEALED_DIR, SPLIT_DIR, TARGET, sha256_file, write_json)

BOOT_SEED = 20261223
N_BOOT = 10000
MIN_REL_IMPROVEMENT = 0.10


def rmse(y, p):
    return float(np.sqrt(np.mean((y - p) ** 2)))


def metrics(y, p):
    sse, sst = float(np.sum((y - p) ** 2)), float(np.sum((y - y.mean()) ** 2))
    return {"n": int(len(y)), "rmse_log10": rmse(y, p), "r2": 1.0 - sse / sst,
            "mae_years": float(np.mean(np.abs(10 ** y - 10 ** p)))}


def boot_diff(df, a, b, rng):
    """Family-level bootstrap of RMSE(a) - RMSE(b), pooled over resampled families."""
    fams = sorted(df["Family"].unique())
    se = {f: (((g["y"] - g[a]) ** 2).sum(), ((g["y"] - g[b]) ** 2).sum(), len(g))
          for f, g in df.groupby("Family")}
    arr = np.array([se[f] for f in fams])
    idx = rng.integers(0, len(fams), size=(N_BOOT, len(fams)))
    s = arr[idx].sum(axis=1)
    d = np.sqrt(s[:, 0] / s[:, 2]) - np.sqrt(s[:, 1] / s[:, 2])
    lo, hi = np.percentile(d, [2.5, 97.5])
    return {"n_families": len(fams), "n_boot": N_BOOT, "ci95_low": float(lo), "ci95_high": float(hi),
            "fraction_resamples_candidate_better": float(np.mean(d > 0))}


def compare(df, base, cand, rng):
    mb, mc = metrics(df["y"].to_numpy(), df[base].to_numpy()), metrics(df["y"].to_numpy(), df[cand].to_numpy())
    diff = mb["rmse_log10"] - mc["rmse_log10"]
    rel = diff / mb["rmse_log10"]
    bs = boot_diff(df, base, cand, rng)
    c1, c2 = bool(rel >= MIN_REL_IMPROVEMENT), bool(bs["ci95_low"] > 0)
    return {"baseline": mb, "candidate": mc, "rmse_diff_baseline_minus_candidate": diff,
            "relative_rmse_improvement": rel, "bootstrap": bs,
            "criterion_1_rel_improvement_ge_10pct": c1, "criterion_2_ci_excludes_0": c2,
            "verdict": "PASS" if (c1 and c2) else "FAIL"}


def main():
    audit = json.load(open(os.path.join(HERE, "audit_report.json")))
    p_pred = os.path.join(OUT_DIR, "predictions.csv")
    if not audit["all_checks_pass"]:
        sys.exit("Leakage audit did not pass: void, not evaluating.")
    if sha256_file(p_pred) != audit["notes"]["predictions_sha256_frozen_before_unsealing"]:
        sys.exit("predictions.csv differs from the file frozen by the audit: not evaluating.")
    pred = pd.read_csv(p_pred, dtype={"HAGRID": str})
    fit_info = json.load(open(os.path.join(OUT_DIR, "fit_info.json")))
    rng = np.random.default_rng(BOOT_SEED)
    res = {"analyses": {}}

    for name in ("mammals", "tetrapods"):
        feats = pd.read_csv(os.path.join(SPLIT_DIR, f"{name}_heldout_features.csv"), dtype={"HAGRID": str})
        tgt = pd.read_csv(os.path.join(SEALED_DIR, f"{name}_heldout_targets.csv"), dtype={"HAGRID": str})
        df = pred[(pred.analysis == name) & (pred.set == "heldout")].merge(tgt, on="HAGRID", validate="1:1") \
            .merge(feats[["HAGRID", "Class", "Order", "Family", "Genus", "Species"]], on="HAGRID", validate="1:1")
        assert len(df) == len(tgt) == len(feats)
        df["y"] = np.log10(df[TARGET].astype(float))
        out = {"heldout": {m: metrics(df["y"].to_numpy(), df[f"pred_{m}"].to_numpy()) for m in ("M0", "M1", "M2")},
               "M1_vs_M0": compare(df, "pred_M0", "pred_M1", rng),
               "M2_vs_M0": compare(df, "pred_M0", "pred_M2", rng)}
        s1 = df[df["pred_S1_M0"].notna()]
        s2 = df[df["pred_S2_M0"].notna()]
        out["S1_captivity_only_M1_vs_M0"] = compare(s1, "pred_S1_M0", "pred_S1_M1", rng)
        out["S2_complete_case_M1_vs_M0"] = compare(s2, "pred_S2_M0", "pred_S2_M1", rng)
        if name == "tetrapods":
            out["heldout_by_class"] = {c: {m: metrics(g["y"].to_numpy(), g[f"pred_{m}"].to_numpy())
                                           for m in ("M0", "M1", "M2")}
                                       for c, g in df.groupby("Class") if len(g) >= 20}
        # Felidae and Felis catus
        fel = df[df["Family"] == "Felidae"].sort_values(["Genus", "Species"])
        ct = pd.read_csv(os.path.join(SEALED_DIR, "case_targets.csv"), dtype={"HAGRID": str})
        cs = pred[(pred.analysis == name) & (pred.set == "case")].merge(ct, on="HAGRID", validate="1:1")
        yc = float(np.log10(cs[TARGET].iloc[0]))
        felidae, cat = {"n": int(len(fel))}, {"observed_max_longevity_years": float(cs[TARGET].iloc[0]),
                                              "anage_data_quality_flag": "questionable",
                                              "in_primary_metrics": False}
        for m in ("M0", "M1", "M2"):
            sd = fit_info[name][m]["train_resid_sd"]
            r = (fel["y"] - fel[f"pred_{m}"]).to_numpy()
            felidae[m] = {"mean_resid_log10": float(r.mean()), "sd_resid_log10": float(r.std(ddof=1)),
                          "n_positive": int((r > 0).sum()), "mean_resid_in_train_sd": float(r.mean() / sd),
                          "rmse_log10": float(np.sqrt(np.mean(r ** 2)))}
            rc = yc - float(cs[f"pred_{m}"].iloc[0])
            cat[m] = {"predicted_years": float(10 ** cs[f"pred_{m}"].iloc[0]), "resid_log10": rc,
                      "observed_over_predicted": float(10 ** rc), "z_vs_train_resid_sd": float(rc / sd),
                      "train_resid_sd_log10": sd,
                      "label": "outside the usual range" if abs(rc / sd) > 2 else "within the usual range"}
        felidae["species"] = [
            {"species": f"{g} {s}", "observed_years": float(o),
             **{f"pred_years_{m}": float(10 ** p) for m, p in (("M0", p0), ("M1", p1), ("M2", p2))}}
            for g, s, o, p0, p1, p2 in zip(fel.Genus, fel.Species, fel[TARGET], fel.pred_M0, fel.pred_M1, fel.pred_M2)]
        out["felidae"], out["felis_catus"] = felidae, cat
        out["fit"] = {k: fit_info[name][k] for k in ("n_train", "train_grouped_cv_rmse")}
        out["fit"]["M0_coef_intercept_slope"] = fit_info[name]["M0"]["coef"][:2]
        out["fit"]["M1_coef"] = fit_info[name]["M1"]["coef"]
        out["fit"]["M2_chosen"] = fit_info[name]["M2"]["chosen"]
        res["analyses"][name] = out

    res["primary_hypothesis_H1"] = {
        "statement": "M1 beats M0 held-out mammal RMSE(log10) by >=10% and family-bootstrap 95% CI of the difference excludes 0",
        "verdict": res["analyses"]["mammals"]["M1_vs_M0"]["verdict"]}
    res["secondary"] = {"H2_M2_vs_M0_mammals": res["analyses"]["mammals"]["M2_vs_M0"]["verdict"],
                        "H3_M1_vs_M0_tetrapods": res["analyses"]["tetrapods"]["M1_vs_M0"]["verdict"]}
    res["settings"] = {"bootstrap_seed": BOOT_SEED, "n_boot": N_BOOT, "min_relative_improvement": MIN_REL_IMPROVEMENT}
    res["hashes"] = {
        "input_anage_data_txt": sha256_file(RAW_TXT),
        "split_manifest_json": sha256_file(os.path.join(HERE, "split_manifest.json")),
        "audit_report_json": sha256_file(os.path.join(HERE, "audit_report.json")),
        "predictions_csv": sha256_file(p_pred),
        "fit_info_json": sha256_file(os.path.join(OUT_DIR, "fit_info.json")),
        **{f"split/{f}": sha256_file(os.path.join(SPLIT_DIR, f)) for f in sorted(os.listdir(SPLIT_DIR))},
        **{f"sealed/{f}": sha256_file(os.path.join(SEALED_DIR, f)) for f in sorted(os.listdir(SEALED_DIR))},
    }
    write_json(os.path.join(HERE, "results.json"), res)
    print("H1:", res["primary_hypothesis_H1"]["verdict"], "| results.json sha256",
          sha256_file(os.path.join(HERE, "results.json")))


if __name__ == "__main__":
    main()
