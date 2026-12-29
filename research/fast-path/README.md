# Fast Path on the main site

This branch integrates the question box into the homepage. The existing Explore and ThoughtTrees routes stay available. The existing graph and Worker remain authoritative. No migration, new service or scientific record edits.

## Try it

Serve the repository root over localhost, with public/graph also served at /graph. Open the homepage and ask “What prevents us from reversing brain ageing?” Try a comparison, human studies only, sources by year and unresolved questions. Follow a record link, return, go back and branch. The current graph has adjacent records and coverage gaps. Neither a related delivery endpoint nor an animal result establishes human brain rejuvenation.

Default processing is a local lexical search, graph traversal, typed layout and deterministic validation. No question is sent to an external model by this feature. The optional planner and separate reviewer use local Ollama at 127.0.0.1:11434 only after opt-in. Use two distinct installed local models with cloud disabled. Different names alone do not guarantee independent weights. Limit browser origins to the trusted site. A model supplies block names only. A veto, bad shape, unavailable service or stale result leaves the view intact. Model judgments concern layout, never scientific truth.

The tab keeps up to 100 actions in session storage. Clear resets this history. The homepage checks the manifest when visible on focus and every five minutes. The build digest checks consistency, not authenticity. New snapshots re-evaluate rule-based actions. A changed snapshot with a model history needs fresh review. Older audit annotations are suppressed on new snapshots. No live literature ingestion is implied.

## Contributions

The record challenge form, REST POST /api/proposals and MCP propose_change share the existing submitted-only queue. The optional base_hash binds proposals to an existing record at a full contentHash. Stale clients must retrieve the current manifest. HTTPS syntax does not verify a scientific source. Contributor labels are self-reported. Legacy unbound requests remain supported. A steward must review a proposal, then rebuild and publish the canonical snapshot before it can affect the interface. This prototype does not resolve concurrent production D1 writes or prove a live end-to-end promotion.

## Reproduction

- node mcp/test.mjs exercises the Worker with an in-memory D1 test double.
- node --test tests/fast-path.mjs checks contracts, history, conflicts, failure handling, mock models and synthetic snapshot changes.
- Run node tests/fast-browser.cjs against localhost port 8000 with Playwright 1.56.1 and Chromium installed. It writes screenshots and a trace to hrm-qa-artifacts. The update fixture is intercepted only in that browser.
- node tests/fast-model.mjs uses installed qwen2.5:0.5b and smollm2:1.7b. Veto is a failed acceptance check. Do not bypass it.
- OPENBLAS_NUM_THREADS=1 python research/fast-path/benchmark.py uses NumPy and scikit-learn. The 12 author-selected retrieval probes over 270 indexed human-programme records yielded 12/12 top-eight hits for current retrieval and TF-IDF, 10/12 for 32-dimensional LSA. This is a small exploratory test. No learned model ships. Evaluate on independently collected queries before changing retrieval.

## Release boundaries

Keep the current production build until the independent review, local model and deployment checks pass. Include content/fast, scripts/lib/species.mjs, the graph and the two linked audit JSON files in any preview. Test existing routes and published asset MIME types. Deploy the compatible Worker before the UI. To roll back restore the previous complete site and Worker builds. Preserve submitted events and the canonical graph. No paid inference API is required.
