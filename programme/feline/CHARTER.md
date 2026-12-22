# HRM / Feline — programme charter

Status: **APPROVED by the owner on 2026-12-23 ("A1도 승인").** Feline records may be proposed under the rules below; they were blocked until the owner
approved this charter (Project-harness `docs/proposals/2026-12-23-hrm-programme-boundary.md`, A1).
Evidence class of this document: DESIGN_ONLY (the charter itself; nothing in it is a scientific result).

## Why it exists

A distinct scientific programme for the domestic cat (*Felis catus*, NCBITaxon:9685) that shares HRM's
schema, build, API and review queue. The owner's working horizon is December 2029. That date sets
priority order. It is not a forecast and nothing in this programme may be written as a promise.

## Scope

In: feline biology of damage and repair across the same domains as HRM Human (cancer, infection, immune,
mitochondrial, metabolic, genetic and epigenetic, neurological, developmental, environmental, tissue and
organ degeneration, systemic ageing), with first attention to what most limits healthy feline lifespan in
the veterinary literature — chronic kidney disease, cardiomyopathy, neoplasia, diabetes, dental and oral
disease, hyperthyroidism, osteoarthritis, cognitive decline. This list is a starting hypothesis about
priority and must itself be checked against sources before it is recorded.

Out: treatment advice for any individual animal; dosing; anything that reads as veterinary guidance.

## Species rules (the part that differs from HRM Human)

1. Every feline claim carries `context.species = "NCBITaxon:9685"` and cites a source whose subjects are
   cats. A claim about cats may not rest on a human, mouse, dog or in-vitro non-feline source.
2. Cross-species material is allowed only as a **question** ("does X, shown in mouse, hold in cats?") or
   as a separate claim with its true species, linked by a `TRANSLATES_TO?` style relation that is marked
   untested. Translation is never assumed, in either direction.
3. Known feline differences are recorded as first-class claims with sources before any intervention
   claim that depends on them — for example drug metabolism (reduced glucuronidation), obligate
   carnivore metabolism, and the species' own disease epidemiology. Each still needs its own source.
4. Veterinary evidence uses the same rung ladder as human evidence. A small case series is a small case
   series. Owner-reported outcomes are labelled as such.
5. Where no feline evidence exists, the record is a question with `status: open`. Coverage counts
   questions and claims separately so that gaps cannot be read as answers.

## What agents may do once approved

Propose feline records through the existing proposal queue; run computational experiments on public
feline or comparative data with a preregistration committed first; audit feline records against their
sources; extend the build and site to filter by species. Everything stays `ai-proposed` until a named
human reviews it.

## Acceptance for "programme established" (checked by a session that did not write the records)

- At least one goal, its capability chain and its open questions exist with feline-only sources.
- `node scripts/build.mjs` passes and rejects a feline claim whose only source is non-feline
  (a negative test that fails before the rule exists).
- The site and API can return feline records only, and the count of human-reviewed feline records is
  shown as it is, including zero.
- A reviewer package for a veterinary scientist exists; nobody has been contacted without the owner's yes.

## Stop conditions

Any record that transfers a non-feline result to cats without a feline source; any sentence that could
be read as a promise about a date or an animal; any request to contact a person or spend money.
