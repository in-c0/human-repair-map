"""EXPLORATORY, NOT PREREGISTERED. Written after unsealing, to describe why held-out error is
lower than train cross-validation error. Changes no model and no preregistered number.
Writes exploratory.json."""
import os

import numpy as np
import pandas as pd

from common import HERE, SPLIT_DIR, TARGET, write_json


def main():
    tr = pd.read_csv(os.path.join(SPLIT_DIR, "mammals_train.csv"))
    ho = pd.read_csv(os.path.join(SPLIT_DIR, "mammals_heldout_features.csv"))
    y, x = np.log10(tr[TARGET].astype(float)), np.log10(tr["Adult weight (g)"].astype(float))
    resid = y - np.polyval(np.polyfit(x, y, 1), x)
    rows = []
    for o in sorted(set(tr.Order) | set(ho.Order)):
        m = tr.Order == o
        rows.append({"order": o, "n_train": int(m.sum()), "n_heldout": int((ho.Order == o).sum()),
                     "train_M0_mean_resid_log10": round(float(resid[m].mean()), 4) if m.any() else None,
                     "train_M0_rmse_log10": round(float(np.sqrt((resid[m] ** 2).mean())), 4) if m.any() else None})
    big = {"Chiroptera", "Primates"}
    keep = ~tr.Order.isin(big)
    out = {"label": "exploratory, not preregistered",
           "mammal_orders": rows,
           "train_M0_in_sample_rmse_all": round(float(np.sqrt((resid ** 2).mean())), 4),
           "train_M0_in_sample_rmse_excluding_bats_and_primates_same_fit":
               round(float(np.sqrt((resid[keep] ** 2).mean())), 4),
           "share_bats_or_primates_train": round(float((~keep).mean()), 4),
           "share_bats_or_primates_heldout": round(float(ho.Order.isin(big).mean()), 4)}
    write_json(os.path.join(HERE, "exploratory.json"), out)


if __name__ == "__main__":
    main()
