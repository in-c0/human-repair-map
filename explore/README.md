# Explore: stateful, evidence-bound interface prototype

Owner intent (verbatim): “Build on what already works and is verified, maintain functional correctness and consistent state across successive interactions by additional RSI / reviewer layer”

## What is already present
The existing HRM graph, REST/MCP, build-time schema and dependency checks, programme separation, named-human review rules, and 2026-12-23 evidence audit and second AI check remain authoritative. Explore writes nothing to them. The brain ageing question has no dedicated goal in the current graph; the initial view traverses systemic rejuvenation and central-neuron capabilities, declares that coverage gap, and never invents grades, timelines, scientific results or causal links.

## One small slice
Run any static HTTP server from the repository root (for production use HTTPS). Open `/explore/`. The browser reads the current canonical graph, verifies the same SHA-256 the build computes, reads the historical audit artifacts when available, and selects a canonical retrieval envelope. The application composes overview, dependency, or evidence views per validated state. The home page only adds a link; existing routes and machine interfaces are unchanged.

Requests never leave the browser. Tab-local history is bounded at 99 actions, includes the graph version/hash, and is discarded rather than silently migrated when the snapshot changes. Back/forward restore exact states. Reset clears the local journey. No analytics, server-side query tracking, generated executable code, or user-data experimentation is added. The renderer uses text nodes and restricted links.

## Reviewer layer: actual versus prospective
`planner.mjs` proposes a structured state. `reviewer.mjs` is a separate fail-closed deterministic gate, given the preceding state, the action, the candidate and the canonical graph. It checks exact retrieval envelope, record membership, scope, version, revision, focus, lens, linked selection, and context preservation. Invalid proposals leave the last accepted state unchanged. Session restoration validates the whole transition sequence. This is correctness of the *navigation contract*, not an independent scientific review or a proof of semantic relevance of lexical retrieval.

The current planner is deterministic, not an LLM, and the renderer has three reusable lenses, not arbitrary generated UI. This is the safe integration boundary for a future RSI: provide a candidate JSON state with exactly the allowed fields, never arbitrary JavaScript/HTML or unsupported prose. A future separately executed reviewer model should evaluate whether the selected evidence addresses the intent, whether coverage/contradictions are represented, and whether inferred statements are properly supported; its signed structured verdict should be an additional admission condition, not a way to bypass the deterministic gate. No runtime model has been added or paid invocation configured. It also cannot mark anything human-reviewed. The earlier audit is historical evidence checking, not current clinical validation; the UI preserves both historical verdicts independently.

## Acceptance and release
- Existing MCP/REST tests remain green.
- Exact snapshot verification; no unknown, feline, fabricated, stale or out-of-envelope record can enter a state.
- Consecutive questions/select/lens navigation, undo/redo/reload, branch after undo, and invalid-state rollback.
- Explicit abstention for graph gaps, missing audit and feline intent; evidence shows actual endpoint, species, rung, review state and source links.
- Independently inspect desktop and mobile browser view and real end-to-end interaction, including a rejected candidate and graph fetch failure. Do not mark production-ready without this.
- Future scope: live ingestion, separate model-judgment process, arbitrary new verified renderers, cross-device opt-in, and research contribution pipeline. Not implemented here.
