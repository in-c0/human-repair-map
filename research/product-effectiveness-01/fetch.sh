#!/usr/bin/env bash
# Download the benchmark files used by analyze.py into a directory OUTSIDE git and write
# download_manifest.json (repo sha, file list, sizes, sha256, HTTP status, licence, date).
# Usage: fetch.sh <download-dir>     No Hugging Face token is used.
set -euo pipefail
OUT="${1:?usage: fetch.sh <download-dir>}"
HERE="$(cd "$(dirname "$0")" && pwd)"
LAB_SHA=5c77cec648430f30611808808861eb86f81d5eaa
BIX_SHA=f8cc3bdcc6357c88b8c3648306522b9c422dc95a
mkdir -p "$OUT/lab-bench" "$OUT/BixBench" "$OUT/capsules"
: > "$OUT/http_status.tsv"
get() { # url dest
  local code
  if [ -s "$2" ]; then code=cached; else
    code=$(curl -sL --retry 4 --retry-delay 25 -o "$2" -w '%{http_code}' "$1" || echo curl-failed); sleep 1; fi
  printf '%s\t%s\t%s\n' "$1" "$2" "$code" >> "$OUT/http_status.tsv"
}
for r in lab-bench BixBench; do
  get "https://huggingface.co/api/datasets/futurehouse/$r?blobs=true" "$OUT/api_$r.json"
  get "https://huggingface.co/api/datasets/futurehouse/$r/refs" "$OUT/refs_$r.json"
done
for f in README.md LICENSE; do get "https://huggingface.co/datasets/futurehouse/lab-bench/resolve/$LAB_SHA/$f" "$OUT/lab-bench/$f"; done
for c in CloningScenarios DbQA FigQA LitQA2 ProtocolQA SeqQA SuppQA TableQA; do
  get "https://huggingface.co/datasets/futurehouse/lab-bench/resolve/$LAB_SHA/$c/train-00000-of-00001.parquet" "$OUT/lab-bench/$c.parquet"
done
for f in README.md BixBench.jsonl; do get "https://huggingface.co/datasets/futurehouse/BixBench/resolve/$BIX_SHA/$f" "$OUT/BixBench/$f"; done
# three smallest capsules only (contents listing); the other 61 zips (5.9 GB) are not downloaded
for u in ff43cd5b-6f9e-410b-8d53-a5bb11b5b531 cdb0c58b-c9e1-47a7-9ad1-6abc48335c3f 1aea473d-db97-4c12-9a1e-6c850ddc9110; do
  get "https://huggingface.co/datasets/futurehouse/BixBench/resolve/$BIX_SHA/CapsuleFolder-$u.zip" "$OUT/capsules/$u.zip"
done
python3 -I "$HERE/manifest.py" "$OUT" "$HERE/download_manifest.json"
