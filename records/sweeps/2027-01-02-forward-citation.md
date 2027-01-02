# Forward-citation sweep, 2 January 2027

Run of `scripts/find-newer-evidence.mjs` over the ten top-ranked open questions.
Everything below is **AI-found and unreviewed**. None of it is in the graph, and
nothing here should be treated as a record until a human puts it there.

Method: for each question, take the sources its own records already cite, ask
Europe PMC which later papers cite them, drop the ones the graph already holds,
and score what is left against the question's text, its known unknowns and its
`whatWouldResolve`. Pool sizes below are the number of citing papers considered.

## `question/en1-inhibition-translates-to-human-skin` — rank 1, pool 1671

The question asks whether blocking Engrailed-1 activation regenerates skin in
pig or human as it does in mouse, and `whatWouldResolve` asks for it **"from a
group unaffiliated with the original"**.

| | paper | why it matters |
|---|---|---|
| 1 | Inhibiting mechanotransduction prevents scarring and yields regeneration in a large animal model. *Sci Transl Med*, 19 Feb 2025. [10.1126/scitranslmed.adt6387](https://doi.org/10.1126/scitranslmed.adt6387) | The porcine result the question was waiting for. Already filed as a gap on 2 Jan 2027; it had been missing for ten months. |
| 2 | Targeted silencing of Engrailed-1 reprograms profibrotic fibroblast lineage for scarless wound healing. *Mol Ther* 33(10):4889–4903, 23 Jul 2025. [10.1016/j.ymthe.2025.07.031](https://doi.org/10.1016/j.ymthe.2025.07.031) | **Answers the unaffiliated-group condition, in mice.** Zhejiang University, Westlake University and Tianjin University — no overlap with the original group. Different route, too: siRNA against En1 in a lipid nanoparticle coated with fibroblast membrane, not a YAP inhibitor. A single topical dose; they report reduced scarring, appendage regeneration and restored mechanical properties. So the mouse mechanism is reproduced independently; the species gap, not the reproducibility gap, is what remains. |
| 3 | Engrailed-1 (EN-1) inactivation leads to scarless skin wound healing through extracellular matrix remodeling. Preprint, 24 May 2024. [10.21203/rs.3.rs-4416267](https://doi.org/10.21203/rs.3.rs-4416267) | Preprint, not peer reviewed. Cites three of this question's sources. |

## `question/what-limits-regeneration-in-mus-and-human` — rank 3, pool 1407

| | paper | why it matters |
|---|---|---|
| 1 | An ERK-dependent molecular switch antagonizes fibrosis and promotes regeneration in spiny mice. *Sci Adv*, 26 Apr 2023. [10.1126/sciadv.adf2331](https://doi.org/10.1126/sciadv.adf2331) | Cites six of this question's sources — the densest link in the whole sweep. Names a switch, which is what the question asks for. |
| 2 | Spiny mice are primed but fail to regenerate volumetric skeletal muscle loss injuries. *Skelet Muscle*, 29 Oct 2024. [10.1186/s13395-024-00358-y](https://doi.org/10.1186/s13395-024-00358-y) | A negative result, and the graph holds few. Bounds how far the spiny-mouse analogy carries. |
| 3 | Specific cell states underlie complex tissue regeneration in spiny mice. Preprint, 11 Feb 2025. [10.1101/2025.02.10.637521](https://doi.org/10.1101/2025.02.10.637521) | Preprint. Single-cell states, which is the level the question is pitched at. |

## The other eight questions

Nothing that clearly belongs. `organised-microvasculature-in-thick-regenerated-tissue`
and `regenerated-skin-sensory-reinnervation` returned bioprinting and scaffold work
that is adjacent rather than answering. Two questions returned mostly reviews.

## How well the method works

Backtest on this graph: 50 known sources were hidden one at a time and the sweep
asked to find each again from the question it belongs to. 16 were reachable at
all, 8 came back in the first 30, 6 in the first 10. It is a good net for the
question that raised a paper and a poor one elsewhere, mostly because a source
cited by a single record has no second edge to arrive along. Read this list as a
reading list with a known recall of roughly a third, not as coverage.
