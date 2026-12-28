# Controlled exploration experiment — collection 001

Status: **NOT RUN**. No original transcript has been recovered or released. This protocol must not be represented as evidence of acceleration.

## Question
“What prevents us from reversing brain ageing?” Or a user-selected follow-up to an exact recovered node. Freeze question and context hash before running.

## Design
- Blind arm: clean fresh session, identical research question, no HRM/project context, memory or cross-arm history.
- Contextual arm: clean fresh session, identical question, exact authorized transcript prefix or separately declared HRM context snapshot; no extra instructions. Record context type/hash.
- Same model/version, system instructions, sampling settings, max output tokens, tools and time; no extra retrieval in one arm. Run five paired trials with independent sessions, randomized order, matched seeds where supported. Log raw outputs privately after consent screening.
- Use an independent evaluator session with randomized opaque output IDs and the same evidence reference set, unaware of arm. It cannot see prompt/context treatment. Score distinct actionable insights, novelty relative to frozen reference set, evidence accuracy, falsifiability, redundancy and unsupported claims. Seek primary source checks for factual claims; record UNVERIFIED where no source can be opened. Record judge rationale and disagreements.
- Report per-pair counts and score differences with uncertainty, missing trials, leakage checks, model/settings, cost/time, and links to reviewed evidence. Small pilot only; no claim of scientific discovery or 10x acceleration.
- Failed session retries: at most two total attempts per arm, record failures and do not replace selectively. No public releases before separate privacy and scientific review.

## Publication gates
1. Confirm exact original user/assistant messages, order, source identifier and SHA-256, actual branches only. Preserve full raw originals locally; omit sensitive messages publicly or redact explicitly (do not call a redacted transcript verbatim).
2. Review a publication manifest affirmatively; no raw/private inputs in public repository, logs, feeds or analytics. No scientific claim is canon until existing HRM review rules are satisfied.
3. Independent reviewer opens the candidate on desktop and mobile, tests safe rendering, import, malformed input, no network writes, local fork parent hash and JSON downloads, checks all three transcripts against authorized originals, runs both arms and independently evaluates outputs. Fail closed on missing evidence.
4. Confirm actual Cloudflare Pages build output and existing deploy pipeline before merge. No production deployment from this branch until all applicable gates pass.
