"""Shared constants for prediction-01-longevity. No data access happens here."""
import hashlib
import json
import os

HERE = os.path.dirname(os.path.abspath(__file__))
DATA = os.path.join(HERE, "data")
RAW_DIR = os.path.join(DATA, "raw")
RAW_ZIP = os.path.join(RAW_DIR, "anage_dataset.zip")
RAW_TXT = os.path.join(RAW_DIR, "anage_data.txt")
SPLIT_DIR = os.path.join(DATA, "split")
SEALED_DIR = os.path.join(DATA, "sealed")
OUT_DIR = os.path.join(DATA, "out")

ANAGE_URL = "https://genomics.senescence.info/species/dataset.zip"
# sha256 of anage_data.txt inside the zip (AnAge Build 15, file dated 2023-07-03),
# as downloaded 2026-12-22 UTC. The zip hash is recorded too but the txt hash is authoritative.
ANAGE_TXT_SHA256 = "98867969fbd4d0bed6bab415c2715bb19079dbd7f92bdc26e5961856aa1c1519"
ANAGE_ZIP_SHA256 = "e3ddb66e32e973a79932859ba53013e8f60d957c6ec01c6eb573e3ea3018d630"

SEED = 20261222
HELDOUT_FAMILY_FRACTION = 0.25
FORCED_HELDOUT_FAMILIES = ["Felidae"]
CASE_SPECIES = ("Felis", "catus")
TETRAPOD_CLASSES = ["Amphibia", "Aves", "Mammalia", "Reptilia"]

TARGET = "Maximum longevity (yrs)"
MASS = "Adult weight (g)"
ID_COLS = ["HAGRID", "Class", "Order", "Family", "Genus", "Species", "Common name"]
# Columns allowed to leave split.py as features. Everything else in AnAge is dropped at the split.
FEATURE_COLS = [
    "Adult weight (g)",
    "Female maturity (days)",
    "Male maturity (days)",
    "Gestation/Incubation (days)",
    "Weaning (days)",
    "Litter/Clutch size",
    "Litters/Clutches per year",
    "Inter-litter/Interbirth interval",
    "Birth weight (g)",
    "Metabolic rate (W)",
    "Body mass (g)",
    "Temperature (K)",
]
# Kept only for prespecified filtering / sensitivity strata, never used as model features.
STRATA_COLS = ["Specimen origin", "Sample size", "Data quality"]
# Never leave split.py: target-derived or record-effort columns (see LEAKAGE_AUDIT.md).
EXCLUDED_COLS = [
    "IMR (per yr)", "MRDT (yrs)", "Growth rate (1/days)", "Weaning weight (g)",
    "Source", "References", "Kingdom", "Phylum",
]


def sha256_file(path):
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for chunk in iter(lambda: f.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()


def write_json(path, obj):
    with open(path, "w") as f:
        json.dump(obj, f, indent=2, sort_keys=True)
        f.write("\n")
