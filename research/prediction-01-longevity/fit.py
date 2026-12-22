"""Gate C. Fit the preregistered models on TRAIN and write held-out predictions.

Reads only  <split-dir>/{mammals,tetrapods}_train.csv,
            <split-dir>/{mammals,tetrapods}_heldout_features.csv, <split-dir>/case_features.csv.
It names no other input path; audit.py re-runs it in a directory that contains only those
five files and checks the predictions are byte-identical.
"""
import argparse
import itertools
import json
import os

import numpy as np
import pandas as pd
from sklearn.ensemble import HistGradientBoostingRegressor
from sklearn.model_selection import GroupKFold

SEED = 20261222
TARGET = "Maximum longevity (yrs)"
MASS = "Adult weight (g)"
M1_EXTRA = ["Female maturity (days)", "Gestation/Incubation (days)", "Litter/Clutch size"]
M2_EXTRA_LOG = ["Male maturity (days)", "Weaning (days)", "Litters/Clutches per year",
                "Inter-litter/Interbirth interval", "Birth weight (g)", "Metabolic rate (W)",
                "Body mass (g)"]
M2_RAW = ["Temperature (K)"]
CLASS_DUMMIES = ["Aves", "Reptilia", "Amphibia"]  # Mammalia is the reference
GRID = list(itertools.product([100, 300], [0.03, 0.1], [2, 3], [5, 20]))
GRID_NAMES = ["max_iter", "learning_rate", "max_depth", "min_samples_leaf"]


def logf(df, col):
    v = pd.to_numeric(df[col], errors="coerce").astype(float)
    return np.log10(v.where(v > 0))


def class_cols(df, use_class):
    if not use_class:
        return np.zeros((len(df), 0))
    return np.column_stack([(df["Class"] == c).astype(float).to_numpy() for c in CLASS_DUMMIES])


def ols_fit(X, y):
    A = np.column_stack([np.ones(len(X)), X])
    beta, *_ = np.linalg.lstsq(A, y, rcond=None)
    return beta


def ols_pred(beta, X):
    return np.column_stack([np.ones(len(X)), X]) @ beta


def x_m0(df, use_class):
    return np.column_stack([logf(df, MASS).to_numpy(), class_cols(df, use_class)])


def x_m1(df, medians, use_class):
    cols = [logf(df, MASS).to_numpy()]
    for c in M1_EXTRA:
        v = logf(df, c)
        cols.append(v.fillna(medians[c]).to_numpy())
        cols.append(v.isna().astype(float).to_numpy())
    return np.column_stack(cols + [class_cols(df, use_class)])


def x_m1_complete(df, use_class):
    return np.column_stack([logf(df, c).to_numpy() for c in [MASS] + M1_EXTRA]
                           + [class_cols(df, use_class)])


def x_m2(df, use_class):
    cols = [logf(df, c).to_numpy() for c in [MASS] + M1_EXTRA + M2_EXTRA_LOG]
    cols += [pd.to_numeric(df[c], errors="coerce").astype(float).to_numpy() for c in M2_RAW]
    return np.column_stack(cols + [class_cols(df, use_class)])


def hgb(params):
    return HistGradientBoostingRegressor(loss="squared_error", early_stopping=False,
                                         random_state=SEED, **dict(zip(GRID_NAMES, params)))


def rmse(a, b):
    return float(np.sqrt(np.mean((a - b) ** 2)))


def fit_analysis(name, train, tests, use_class):
    """tests: dict label -> feature frame. Returns (pred frames, info)."""
    y = np.log10(train[TARGET].astype(float).to_numpy())
    info = {"n_train": int(len(train)), "use_class_dummies": use_class}
    preds = {k: pd.DataFrame({"HAGRID": t["HAGRID"]}) for k, t in tests.items()}

    # M0
    b0 = ols_fit(x_m0(train, use_class), y)
    info["M0"] = {"coef": [float(v) for v in b0],
                  "train_resid_sd": rmse(y, ols_pred(b0, x_m0(train, use_class)))}
    # M1
    med = {c: float(logf(train, c).median()) for c in M1_EXTRA}
    b1 = ols_fit(x_m1(train, med, use_class), y)
    info["M1"] = {"coef": [float(v) for v in b1], "train_medians_log10": med,
                  "train_missing_fraction": {c: float(logf(train, c).isna().mean()) for c in M1_EXTRA},
                  "train_resid_sd": rmse(y, ols_pred(b1, x_m1(train, med, use_class)))}
    # M2: grid search with family-grouped CV inside train only
    X2 = x_m2(train, use_class)
    groups = train["Family"].to_numpy()
    cv_rows = []
    for params in GRID:
        fold = []
        for tr, va in GroupKFold(n_splits=5).split(X2, y, groups):
            fold.append(rmse(y[va], hgb(params).fit(X2[tr], y[tr]).predict(X2[va])))
        cv_rows.append({**dict(zip(GRID_NAMES, params)), "cv_rmse": float(np.mean(fold))})
    best = int(np.argmin([r["cv_rmse"] for r in cv_rows]))
    m2 = hgb(GRID[best]).fit(X2, y)
    # grouped-CV RMSE of M0 and M1 inside train, for reference only
    cv01 = {"M0": [], "M1": []}
    for tr, va in GroupKFold(n_splits=5).split(X2, y, groups):
        a, b = train.iloc[tr], train.iloc[va]
        cv01["M0"].append(rmse(y[va], ols_pred(ols_fit(x_m0(a, use_class), y[tr]), x_m0(b, use_class))))
        mm = {c: float(logf(a, c).median()) for c in M1_EXTRA}
        cv01["M1"].append(rmse(y[va], ols_pred(ols_fit(x_m1(a, mm, use_class), y[tr]),
                                               x_m1(b, mm, use_class))))
    info["M2"] = {"grid": cv_rows, "chosen": cv_rows[best],
                  "train_resid_sd": rmse(y, m2.predict(X2))}
    info["train_grouped_cv_rmse"] = {k: float(np.mean(v)) for k, v in cv01.items()}
    info["train_grouped_cv_rmse"]["M2"] = cv_rows[best]["cv_rmse"]

    for k, t in tests.items():
        preds[k]["pred_M0"] = ols_pred(b0, x_m0(t, use_class))
        preds[k]["pred_M1"] = ols_pred(b1, x_m1(t, med, use_class))
        preds[k]["pred_M2"] = m2.predict(x_m2(t, use_class))

    # S1: captivity only
    tc = train[train["Specimen origin"] == "captivity"]
    yc = np.log10(tc[TARGET].astype(float).to_numpy())
    s0 = ols_fit(x_m0(tc, use_class), yc)
    medc = {c: float(logf(tc, c).median()) for c in M1_EXTRA}
    s1 = ols_fit(x_m1(tc, medc, use_class), yc)
    info["S1_captivity"] = {"n_train": int(len(tc))}
    # S2: complete cases
    cc = np.all(np.isfinite(x_m1_complete(train, use_class)), axis=1)
    tcc, ycc = train[cc], y[cc]
    c0 = ols_fit(x_m0(tcc, use_class), ycc)
    c1 = ols_fit(x_m1_complete(tcc, use_class), ycc)
    info["S2_complete_case"] = {"n_train": int(cc.sum())}
    for k, t in tests.items():
        cap = (t["Specimen origin"] == "captivity").to_numpy()
        preds[k]["pred_S1_M0"] = np.where(cap, ols_pred(s0, x_m0(t, use_class)), np.nan)
        preds[k]["pred_S1_M1"] = np.where(cap, ols_pred(s1, x_m1(t, medc, use_class)), np.nan)
        xc = x_m1_complete(t, use_class)
        ok = np.all(np.isfinite(xc), axis=1)
        preds[k]["pred_S2_M0"] = np.where(ok, ols_pred(c0, x_m0(t, use_class)), np.nan)
        preds[k]["pred_S2_M1"] = np.where(ok, ols_pred(c1, np.nan_to_num(xc)), np.nan)
    return preds, info


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--split-dir", required=True)
    ap.add_argument("--out-dir", required=True)
    a = ap.parse_args()
    os.makedirs(a.out_dir, exist_ok=True)
    rd = lambda f: pd.read_csv(os.path.join(a.split_dir, f), dtype={"HAGRID": str})
    case = rd("case_features.csv")
    frames, info = [], {}
    for name, use_class in (("mammals", False), ("tetrapods", True)):
        train = rd(f"{name}_train.csv")
        hold = rd(f"{name}_heldout_features.csv")
        assert TARGET not in hold.columns and TARGET not in case.columns
        preds, info[name] = fit_analysis(name, train, {"heldout": hold, "case": case}, use_class)
        for k, p in preds.items():
            p.insert(0, "set", k)
            p.insert(0, "analysis", name)
            frames.append(p)
    out = pd.concat(frames, ignore_index=True)
    out.to_csv(os.path.join(a.out_dir, "predictions.csv"), index=False, lineterminator="\n",
               float_format="%.10f")
    with open(os.path.join(a.out_dir, "fit_info.json"), "w") as f:
        json.dump(info, f, indent=2, sort_keys=True)
        f.write("\n")


if __name__ == "__main__":
    main()
