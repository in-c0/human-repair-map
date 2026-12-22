"""One command: python3 run.py  — fetch, split, fit, audit, evaluate. Regenerates every number.

Gate order is fixed: split -> fit (train only) -> leakage audit -> evaluate (reads sealed targets).
Use --stop-before-unseal to run everything except evaluate.py."""
import os
import subprocess
import sys

from common import HERE, OUT_DIR, SPLIT_DIR, sha256_file

STEPS = [["fetch_data.py"], ["split.py"], ["fit.py", "--split-dir", SPLIT_DIR, "--out-dir", OUT_DIR],
         ["audit.py"], ["evaluate.py"]]


def main():
    env = dict(os.environ, OMP_NUM_THREADS="1", OPENBLAS_NUM_THREADS="1", MKL_NUM_THREADS="1",
               PYTHONHASHSEED="0")
    steps = STEPS[:-1] if "--stop-before-unseal" in sys.argv else STEPS
    for s in steps:
        print(">>", " ".join(s[:1]), flush=True)
        subprocess.run([sys.executable, os.path.join(HERE, s[0])] + s[1:], check=True, cwd=HERE, env=env)
    r = os.path.join(HERE, "results.json")
    if steps is STEPS:
        print("results.json sha256", sha256_file(r))


if __name__ == "__main__":
    main()
