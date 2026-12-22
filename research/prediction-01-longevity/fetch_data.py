"""Download AnAge (HAGR) and verify its sha256. Never substitutes other data."""
import os
import sys
import time
import urllib.request
import zipfile

from common import (ANAGE_TXT_SHA256, ANAGE_URL, ANAGE_ZIP_SHA256, RAW_DIR, RAW_TXT, RAW_ZIP,
                    sha256_file)


def main():
    os.makedirs(RAW_DIR, exist_ok=True)
    # The site sometimes answers with an HTML bot-check page instead of the zip. Retry plainly a
    # few times; if it still is not the zip, stop with BLOCKED. Never substitute other data.
    last = "no attempt"
    for attempt in range(5):
        if os.path.exists(RAW_ZIP) and zipfile.is_zipfile(RAW_ZIP):
            break
        if attempt:
            time.sleep(10)
        req = urllib.request.Request(ANAGE_URL, headers={"User-Agent": "python-urllib"})
        try:
            with urllib.request.urlopen(req, timeout=120) as r:
                body = r.read()
                last = f"HTTP {r.status}, {len(body)} bytes, not a zip archive"
            with open(RAW_ZIP, "wb") as f:
                f.write(body)
        except Exception as e:
            last = repr(e)
    if not (os.path.exists(RAW_ZIP) and zipfile.is_zipfile(RAW_ZIP)):
        if os.path.exists(RAW_ZIP):
            os.remove(RAW_ZIP)
        sys.exit(f"BLOCKED: could not download {ANAGE_URL}: {last}")
    with zipfile.ZipFile(RAW_ZIP) as z:
        with z.open("anage_data.txt") as src, open(RAW_TXT, "wb") as dst:
            dst.write(src.read())
    txt = sha256_file(RAW_TXT)
    zp = sha256_file(RAW_ZIP)
    if txt != ANAGE_TXT_SHA256:
        sys.exit(f"STOP: anage_data.txt sha256 {txt} != pinned {ANAGE_TXT_SHA256}. "
                 "AnAge has changed; this experiment is pinned to Build 15.")
    print(f"anage_data.txt sha256 OK {txt}")
    print(f"zip sha256 {zp} ({'matches' if zp == ANAGE_ZIP_SHA256 else 'differs from'} recorded)")


if __name__ == "__main__":
    main()
