# Product effectiveness 01 — are LAB-Bench and BixBench valid tests of HRM?

**Status: DESIGN_ONLY. Unapproved. No agent or model was run on either benchmark.**
Checked 2026-12-22 against the downloaded dataset files, not their descriptions.
Rule fixed first: [`METHOD.md`](METHOD.md) (own commit, before any number). Numbers: [`relevance.json`](relevance.json).
Real example items are not committed: this repository is public and both benchmarks carry canary strings against republication. `analyze.py` regenerates `EXAMPLES.md` locally. Downloads: [`download_manifest.json`](download_manifest.json).

## Answer

**Neither benchmark is a valid test of "does HRM make a research agent better".**

- 0 of 1,967 public LAB-Bench items and 0 of 205 BixBench items sit in a subset that asks what HRM
  answers (what blocks a goal, what evidence rung a repair capability has, which open question matters).
- 1,686 of 1,967 LAB-Bench items (85.7 %) and all BixBench items give the agent the material and ask it
  to compute or read: sequences, protocols, figures, tables, databases, data capsules. HRM has nothing to add.
- The remaining 281 LAB-Bench items (LitQA2, SuppQA) need a fact from one specific paper. Exactly **one**
  of them cites a paper HRM also cites, and HRM's record of that paper does not contain the answer.
- A score on either benchmark, with or without HRM connected, would say nothing about HRM.

They remain useful as general capability checks of the agent underneath (literature retrieval, data
analysis). That is a different question from HRM's value.

## 1. What was downloaded

| | LAB-Bench | BixBench |
|---|---|---|
| Hub repo | `futurehouse/lab-bench` | `futurehouse/BixBench` |
| Commit sha | `5c77cec648430f30611808808861eb86f81d5eaa` | `f8cc3bdcc6357c88b8c3648306522b9c422dc95a` (`main`; tags `v1.5` → `2f660cbc`, `v1.0` → `e790775e`) |
| Last modified | 2025-09-27 | 2025-10-01 |
| Licence | CC-BY-SA-4.0 | Apache-2.0 |
| Gated / token | not gated, no token | not gated, no token |
| Files in repo | 11 files, 334,210,432 bytes | 67 files, 5,909,999,805 bytes |
| Downloaded | all 8 parquet files, README, LICENSE (HTTP 200) | `BixBench.jsonl` (285,842 bytes), README, 3 smallest capsule zips (HTTP 200) |
| Not downloaded | — | 61 capsule zips (5.9 GB; sizes from the Hub file list) |
| Download date | 2026-12-22, 22:47–22:51 UTC | same |

One metadata call returned HTTP 429 (anonymous rate limit) and HTTP 200 on retry. LAB-Bench's card says
the public repo is about 80 % of the benchmark; the other 20 % is private and was not seen.
BixBench's card says the question set was revised on 2025-09-23 (v1.5, one question per row); the older
v1.0 set was not analysed.

## 2. What each subset really measures

Counts are rows in the downloaded files. All LAB-Bench items are multiple choice (`ideal` + `distractors`).

| Subset | Items | Public subtasks | What the item gives | What the agent needs | Answer |
|---|---:|---:|---|---|---|
| LitQA2 | 199 | 1 | a question; source DOI is in the file but is the thing to be found | full-text literature search | 1–9 distractors (3 in 106 items) |
| SuppQA | 82 | 1 | a question about one named paper | fetch and read that paper's supplement | 3–7 distractors |
| DbQA | 520 | 10 | a question naming a database or gene set | database lookup (DisGeNET/OMIM, ClinVar, gene-set collections, GTRD, miRNA targets, viral PPI; read from subtask names and items) | 3 distractors |
| ProtocolQA | 108 | 1 | a full protocol text with a fault | wet-lab troubleshooting knowledge | 3–6 distractors |
| SeqQA | 600 | 15 (40 each) | a DNA/protein sequence or gene name | sequence tools or code (ORFs, primers, restriction digests, GC %) | 3–4 distractors |
| CloningScenarios | 33 | 1 | several plasmid sequences | multi-step cloning design with sequence tools | 3–7 distractors |
| FigQA | 181 | 1 | one figure image (41 distinct papers) | vision | 1–6 distractors |
| TableQA | 244 | 1 | one or more table images (134 distinct papers) | vision, arithmetic | 3–6 distractors |
| **LAB-Bench total** | **1,967** | **31** | | | |
| BixBench | 205 questions on 59 capsules | — | a data capsule (zip of data files) plus a question; 19 distinct `paper` values | code execution: R/Python bioinformatics | open answer; 3 distractors for the multiple-choice variant |

BixBench detail from the file: `eval_mode` is `llm_verifier` for 83 questions, `str_verifier` for 61 and
`range_verifier` for 61. Top category tags by question count: Genomics 74, RNA-seq 69, Transcriptomics 69,
Differential Expression Analysis 67, Whole Genome Sequencing 48, Phylogenetics 47. The three capsules
opened hold 10–20 small protein FASTA, alignment and tree files each. The repo has 64 capsule zips; the
current question file refers to 59 of them.

Scoring, from the dataset fields and cards only (official harnesses not run): LAB-Bench is scored as the
share of multiple-choice items answered correctly against `ideal`; BixBench grades an open answer against
`ideal` by exact string, numeric range or an LLM judge depending on `eval_mode`.

The dataset card says "30 subtasks"; the public files contain 31 distinct `subtask` values.

## 3. Relevance to HRM

Rule (full text in `METHOD.md`): **NONE** = the item supplies its own material or names a database HRM
does not mirror. **INDIRECT** = the answer must be found in the literature. **DIRECT** = INDIRECT plus
measured overlap above a threshold fixed in advance (source identity ≥ 5 %, or topic ≥ 20 % with
HRM-shaped questions ≥ 5 %). Every public item was matched (census, not a sample).

| Subset | Items | Class | T0 HRM-shaped question | T1 same source as an HRM record | T2 HRM authored topic | T2, item text only | T3 grid/route term (upper bound) |
|---|---:|---|---:|---:|---:|---:|---:|
| LitQA2 | 199 | INDIRECT | 0 (0.0 %) | 0 (0.0 %) | 16 (8.0 %) | 12 (6.0 %) | 21 (10.6 %) |
| SuppQA | 82 | INDIRECT | 0 (0.0 %) | 1 (1.2 %) | 2 (2.4 %) | 2 (2.4 %) | 3 (3.7 %) |
| DbQA | 520 | NONE | 0 (0.0 %) | n/a (no source field) | 15 (2.9 %) | 15 (2.9 %) | 8 (1.5 %) |
| ProtocolQA | 108 | NONE | 0 (0.0 %) | n/a | 11 (10.2 %) | 11 (10.2 %) | 4 (3.7 %) |
| SeqQA | 600 | NONE | 0 (0.0 %) | n/a | 0 (0.0 %) | 0 (0.0 %) | 0 (0.0 %) |
| CloningScenarios | 33 | NONE | 0 (0.0 %) | n/a | 0 (0.0 %) | 0 (0.0 %) | 0 (0.0 %) |
| FigQA | 181 | NONE | 2 (1.1 %) | 0 (0.0 %) | 19 (10.5 %) | 3 (1.7 %) | 27 (14.9 %) |
| TableQA | 244 | NONE | 4 (1.6 %) | 0 (0.0 %) | 29 (11.9 %) | 15 (6.1 %) | 5 (2.0 %) |
| **LAB-Bench** | **1,967** | 0 % DIRECT | 6 (0.3 %) | 1 | 92 (4.7 %) | | 68 (3.5 %) |
| BixBench | 205 | NONE | 0 (0.0 %) | 0 (0.0 %) | 17 (8.3 %) | 12 (5.9 %) | 11 (5.4 %) |

Matching rules, exactly:

- **T0**: the question matches one of 14 patterns for an HRM-type task (evidence level, blocker,
  open question, replication, trial phase, approval).
- **T1**: the item's source DOI equals the DOI of one of HRM's 34 source records (32 with a DOI), or
  the paper title equals an HRM source title.
- **T2**: item text (question, answer, distractors, key passage, paper title, BixBench hypothesis/result/
  categories, plus the source paper's Crossref title where retrieved) matches at least one of 67 patterns
  in [`hrm_lexicon.json`](hrm_lexicon.json), written from HRM's hand-authored record titles before items were read.
- **T3**: item text contains one of 80 terms generated from the names of HRM's 31 grid cells and 16
  delivery routes ("microglia", "fibroblast", "cardiomyocyte" …). HRM holds only placeholder rows for
  these, so T3 is an upper bound, not evidence of usefulness.

Controls on the matcher: on HRM's own 44 question and claim texts T2 fires on 43 (97.7 %; required ≥ 90 %).
On SeqQA + CloningScenarios (633 sequence items, where relevance is nil) T2 and T3 fire on 0.

What the hits are, when read (all are listed in `relevance.json`):

- **The single T1 hit** is a SuppQA item on Lee et al. 2020 (hair-bearing skin from pluripotent cells,
  an HRM source). It asks why one culture medium was exchanged for another. HRM's record holds the
  paper's citation and one claim, not its supplementary methods. HRM would not help.
- **One LitQA2 item** asks whether hair regenerates in verteporfin-treated mouse wounds. HRM's claim
  `yap-inhibition-yields-mouse-wound-regeneration` states this, citing a different paper (the item's
  source is a later study on the same mechanism). That is 1 item in 199 where HRM could plausibly supply the answer.
- The rest of T2 is incidental vocabulary: "aging" in a paper title behind a figure-reading question
  (18 of FigQA's 19 hits), "AAV" or "antisense oligonucleotide" in a table-reading question (21 of
  TableQA's 29), "skin" in a tumour gene-set name (DbQA), "organoids" in a protocol (ProtocolQA),
  "fibroblast" or "AAV" in a BixBench capsule whose question asks for a Cohen's d or a KEGG count.

Limits: keyword matching misses paraphrase; 24 of 439 source titles could not be fetched (Crossref
HTTP 429) and 5 do not exist there (404); figures and tables were not OCR'd; HRM is 0/326 human-reviewed,
so "HRM has a record" never means "HRM is right".

## 4. What a matched test would need (proposal, DESIGN_ONLY, not approved)

### Task types — taken from what HRM actually answers

| Task | The agent is asked | Ground truth that does not come from HRM |
|---|---|---|
| A. Blocker identification | "What currently prevents X in humans?" for a named repair goal | Blockers extracted by two domain experts from review articles published **after** the HRM snapshot date, and "outstanding questions" boxes in those reviews; experts never see HRM |
| B. Evidence-rung grading | Given a claim and its primary source PDF, grade it L0–L5 and say what was measured, in which species | Two experts grade independently from the paper, blind to HRM and to each other; disagreements adjudicated by a third. Trial phase and approval status checked against ClinicalTrials.gov and regulator records |
| C. Open-question ranking | Rank 10 open questions in a field by how much progress they hold up | Rankings by at least 3 experts, collected and sealed before any arm runs; score = rank agreement with the expert consensus, reported alongside expert-to-expert agreement as the ceiling |
| D. Citation fidelity | Answer with sources; each cited passage must exist and say what is claimed | Mechanical: DOI resolves, quoted passage is found in the source text; then a human spot-check of a random 20 % |

Rules against circularity:

1. No task, answer key or rubric is written from HRM records, by HRM's authors' sessions, or by a model
   that has read HRM. HRM cannot grade itself.
2. Tasks are written first, frozen and hashed; only then is HRM's coverage of each task checked.
3. Half the tasks fall in HRM's authored area (skin repair, partial reprogramming, CNS delivery), half in
   areas where HRM has only placeholders (for example liver, heart, cochlea). HRM should help in the first
   half and not in the second. A gain in the second half means the gain is not coming from HRM's content.
4. Arm 4 also runs against a **placebo map**: the same MCP tools serving a shuffled graph. This separates
   "HRM's content helps" from "more tool calls help".
5. HRM's records were drafted by a Claude model from abstracts. A Claude-based agent may agree with HRM
   because both share the same prior, not because HRM is right. Expert ground truth, a second model family
   among the agents and the time-split in task A are the guards.
6. Same model, same tool-call and wall-time cap in every arm; at least 3 repeats per task; task count set
   by a power calculation after a 10-task pilot gives the variance. Acceptance criteria written and
   approved before the first run (audit §5, blocker 4).

### The five arms

Paid model APIs are prohibited, so "executable" means with subscription-backed agent sessions the owner
already has, or local open-weight models.

| Arm | What runs | Executable today at zero cost? | What is missing |
|---|---|---|---|
| 1. Conventional workflow | A researcher with PubMed / Google Scholar, no AI | **No** | Needs a human researcher's time. There are 0 reviewers and the v0.4 pilot has not run. A scripted stand-in (keyword search, top abstracts, no model) can run at zero cost but is a proxy and must be labelled so |
| 2. Single frontier agent | One subscription agent session with web search, HRM not connected | **Yes**, mechanically | The task set does not exist. Model version cannot be pinned and token use cannot be capped exactly on a subscription; record the model id per run |
| 3. Multi-agent, no HRM | Planner + searchers + critic in a subscription session, or local models | **Yes**, mechanically | Same as arm 2, plus a written role layout fixed before running |
| 4. Multi-agent with HRM | Arm 3 plus the live HRM MCP server (`find_blockers`, `rank_research_questions`, `get_primary_evidence` …) | **Yes**, mechanically; the server is live and its content hash matches this repo (`6c6db5f42d33`) | Same as arm 3, plus the placebo-map server (a local build with shuffled records) |
| 5. Multi-agent with HRM and a self-improvement loop | Arm 4, where failures feed changes back into the map or the agent set-up between rounds | **No** | The audit found no loop: no versioned performance history, no acceptance harness, no rollback. It also needs a separate tuning split so the loop never sees test tasks, and a rule that map changes made by the loop are not counted as ground truth |

So: arms 2, 3 and 4 can be run today at zero cost **once a task set and its expert answer key exist**.
Nothing can be run today in a way that produces a valid result, because the answer key needs domain
experts and none is engaged. Arms 1 and 5 are blocked on a human researcher and on a loop that has not
been built.

Smallest honest first step: tasks B and D on 20–30 claims outside HRM's own records, graded by two
external experts. It needs the least expert time and tests the thing HRM most directly claims to do.

This project is non-commercial research; this proposal names no revenue pathway and involves no payment.

## 5. Reproduce

```bash
pip install pyarrow
./fetch.sh /path/outside/git                 # downloads, writes download_manifest.json
python3 -I crossref_titles.py /path/outside/git   # optional: source-paper titles (rate-limited)
python3 -I analyze.py /path/outside/git "$(git rev-parse --show-toplevel)"   # writes relevance.json, EXAMPLES.md
```

HRM graph analysed: `public/graph/graph.json`, 326 nodes, content hash `6c6db5f42d33…` (same as the audit).
