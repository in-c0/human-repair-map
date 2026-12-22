# METHOD — benchmark relevance check (written before classification)

Status: **pre-registration of the rule.** Committed before any overlap number was computed and before any
subset was classified.

What had been seen when this was written (2026-12-22, about 22:50 UTC), stated so the reader can judge
contamination of the rule:

- the two Hugging Face dataset cards (README.md) and file lists;
- the column names, the item count per file, the `subtask` value counts, and the **first row** of each
  LAB-Bench parquet file and of `BixBench.jsonl`;
- HRM's own records (titles of all 326 nodes).

No matching had been run and no further benchmark items had been read.

## Question

Could access to Human Repair Map (the graph in `records/graph/` plus its MCP/REST tools) plausibly change
an agent's answer accuracy on these benchmarks? If not, the benchmarks cannot measure "does HRM make a
research agent better", whatever score an agent gets on them.

## Inputs

- `futurehouse/lab-bench` and `futurehouse/BixBench`, fetched from `huggingface.co` without a token at a
  pinned commit sha. Files, sizes and SHA-256 are recorded by `fetch.sh` into `download_manifest.json`.
- BixBench data capsules (64 zip files, 5.9 GB): only the file list and sizes are recorded, plus the
  contents listing of the smallest capsules. They are not needed for a relevance check and are not run.
- HRM graph: `public/graph/graph.json` in this repository at the commit the scripts run on.

Datasets stay outside git. Nothing is run on the benchmarks: no agent, no model, no scoring.

## Unit and sample

The task asked for a fixed-seed random sample of at least 100 items per literature-style subset. Matching
is cheap, so **every public item of every subset is used** (a census, which is stricter than a sample).
The seed `20261222` is used only to pick the example items quoted in `EXAMPLES.md`.

A "subset" is a LAB-Bench category (one parquet file). Subtasks inside a category are counted and listed
but share the category's class. BixBench is one subset; it is counted per question and per capsule.

## Step 1 — structural class (from what the item supplies and asks for)

- **closed-input**: everything needed is supplied in the item (sequence, protocol text, figure, table,
  data capsule) and the answer is a reading, a computation or general technical skill; or the item names
  a specific external database to look up that HRM does not mirror. → **NONE**
- **open-retrieval**: the answer is a fact that must be found in the scientific literature (a paper body
  or its supplement) that the item does not supply. → **INDIRECT**, unless step 2 upgrades it.

## Step 2 — measured overlap with HRM (all items)

Item text = question + ideal answer + distractors, plus `key-passage` and `paper-title` where the file
has them; for BixBench also `hypothesis`, `result`, `categories`. For subsets with a source DOI, the
source paper's Crossref title is appended **if** Crossref can be reached from the session; whether it
could is recorded in `relevance.json`. Images (FigQA figures, TableQA tables) are not OCR'd.

Four measures, each a rate over the items of the subset:

| id | name | exact rule |
|---|---|---|
| T0 | task shape | question text matches one of the HRM task-shape patterns in `hrm_lexicon.json` (`task_shape`): asks for an evidence level/rung, a blocker or bottleneck, an open or unresolved question, replication status, trial phase or approval status |
| T1 | source identity | a DOI in the item's `source` / `sources` / `paper` field equals (after lower-casing and stripping `https://doi.org/`) the DOI of any HRM `source` record; or a PMID equals; or `paper-title` equals an HRM source title after lower-casing and removing non-alphanumerics. "n/a" where the file has no source field |
| T2 | authored-topic | item text matches at least one regex in `hrm_lexicon.json` → `authored_topic`. That list was written by hand from the titles of HRM's hand-authored records (goals, 30 capabilities, claims, questions, experiments, sources), before items were read. Case-insensitive unless marked |
| T3 | grid/route (upper bound) | item text contains a term generated mechanically from the `name` of HRM's 31 body-grid cells and 16 CNS-delivery routes: split on `/ , ( ) :`, trim, lower-case, drop terms shorter than 5 characters, allow a trailing `s` |

T3 is reported only as an upper bound. The grid holds five generic capability rows per cell type and no
authored evidence, so a T3 hit means "the item mentions a cell type HRM has a placeholder for", not that
HRM holds anything that helps.

A keyword hit is necessary, not sufficient, for HRM to help. The rates are therefore **ceilings** on the
share of items HRM could affect. All T1 and T2 hits are listed item by item in `relevance.json` so they
can be read rather than trusted.

Controls for the matcher itself:

- **negative control**: the T2 and T3 rates on SeqQA and CloningScenarios (sequence manipulation, where
  topical relevance to HRM is nil by construction) estimate the false-hit rate of the lexicon;
- **positive control**: the T2 rate on HRM's own 20 question records and 24 claim statements must be at
  least 90 %, otherwise the lexicon does not describe HRM and the result is void.

## Upgrade and validity thresholds (fixed now)

- An open-retrieval subset is **DIRECT** if T1 ≥ 5 % of items, or if T2 ≥ 20 % **and** T0 ≥ 5 %.
  Otherwise it stays **INDIRECT**.
- A closed-input subset stays **NONE** whatever its topic overlap (reading a supplied table about skin
  is still table reading); its overlap is reported anyway.
- A benchmark is called a **valid test of HRM** only if at least 20 % of its public items sit in DIRECT
  subsets. Between 5 % and 20 %: "partial, underpowered". Below 5 %: "not a valid test".

## What this method cannot show

- It does not measure whether HRM helps on anything. No agent is run.
- Keyword matching misses paraphrase (false negatives) and catches incidental mentions (false positives);
  the two controls bound this only roughly.
- It uses the public ~80 % of LAB-Bench; the private 20 % is not visible.
- HRM's graph is 0/326 human-reviewed; "HRM holds a record on the topic" does not mean the record is right.

## Deviations recorded after the run (added in the results commit; the text above is unchanged)

- **D1, T1 made more lenient.** Some BixBench `paper` values are publisher URLs, not DOIs. T1 also counts
  an HRM DOI suffix (the part after the first `/`, at least 6 characters) appearing anywhere in the raw
  source field. It added no hits.
- **D2, Crossref titles partial.** 439 distinct source DOIs were queried; 410 returned a title (HTTP 200),
  5 returned HTTP 404 and 24 were still HTTP 429 (rate limit) after three passes. Items whose title is
  missing are matched on item text alone, so T2 for LitQA2, SuppQA, FigQA, TableQA and BixBench can be
  slightly understated. `relevance.json` gives both rates (with titles, and item text only).
- **D3, examples per category.** `EXAMPLES.md` quotes 2 items per LAB-Bench category (8) and 2 for
  BixBench, not 2 per subtask (31 public subtasks); subtask item counts are in `relevance.json`.
- **D4, capsules.** 3 of BixBench's 64 capsule zips were downloaded (the three smallest, for a contents
  listing). The other 61 were not downloaded; their sizes come from the Hub API file list.
- **D5, scoring description.** How the benchmarks are scored is described from the dataset fields
  (`ideal`, `distractors`, `eval_mode`) and the dataset cards. The official harnesses were not downloaded
  or run.
