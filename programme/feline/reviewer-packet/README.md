# Feline chronic kidney disease: packet for a veterinary reviewer

Prepared 2026-12-30 by an AI session. **No veterinary scientist has read any of this, and nobody has been
contacted about it.** It describes published research. It is not advice about any animal. Doses, schedules
and staging cut-offs are left out on purpose; a study's entry criteria are given where they matter for reading it.

It answers one question: *what has actually been shown, in cats, about keeping, repairing or replacing kidney
function in chronic kidney disease (CKD)?* The study-by-study table is in [EVIDENCE.md](EVIDENCE.md). How the
citations were checked, and what failed the check, is in [CITATION_CHECK.md](CITATION_CHECK.md).

## What the evidence comes to

| Question | Answer in cats | Best evidence |
|---|---|---|
| Can uraemic crises and renal deaths be reduced? | Shown once | A renal diet in a 45-cat randomised trial (Ross 2006), funded by a diet maker, with some baseline values already favouring the diet group. Deaths from all causes did not differ significantly. |
| Can life be prolonged? | Not shown in a randomised trial | Two non-randomised comparisons (a diet, Elliott 2000; recombinant AIM, Tezuka 2026). In both, the groups may have differed before treatment. |
| Can loss of filtration be slowed? | Not shown | No trial opened reports slower loss of measured GFR than in a control group. The nearest is lower creatinine at six months with beraprost than with placebo, in a trial whose placebo group started higher (Takenaka 2018). |
| Can proteinuria be lowered? | Shown, repeated, not independently | Benazepril in two placebo-controlled trials that share an author and a manufacturer (King 2006, Mizutani 2006). In the larger one renal survival did not differ. |
| Can scarring be reduced? | One experiment, induced injury only | Less collagen after CXCL12 (Bennington 2021). Kidney function did not differ, but the other kidney was healthy, so it could not have shown much. |
| Do stromal cells improve kidney function? | Not shown against a control | Two randomised trials found no significant effect and were too small to exclude one; only the first measured GFR (Quimby 2016, de Bouvre 2026). One uncontrolled study in induced disease reports GFR above the starting value on six of seven days, without a matching fall in creatinine (Zacharias 2021). |
| Can lost function be restored by repair? | No study found | A web search on 2026-12-30. No bibliographic database was searched directly. |
| Is a treatable cause known? | No | AIM is the best-developed candidate. Its three pieces of feline evidence come from different cats and do not yet connect. |

## Four kinds of statement, kept apart

**Demonstrated in cats.** Fewer uraemic crises and renal-related deaths on one diet, once. A lower urine protein
ratio with benazepril, twice, by related teams. Less collagen in an injured kidney after one injected protein, once,
in induced disease.

**Associated, not shown to cause anything.** Stage at diagnosis and survival (Boyd 2008). Scarring and
azotaemia (Chakrabarti 2013). Two copies of an AIM gene variant and more frequent worsening, 9 cats against 15
(Evangelista 2025).

**Hypotheses.** That AIM failure drives feline CKD. That removing scar would bring function back. That earlier
detection helps the cat. Each is an open question on the map, with what would settle it.

**Calculations made for this packet, not findings** ([calculations.py](calculations.py)). In the AIM study
three more deaths among the 11 treated cats would remove the significance of the survival difference
(9 of 11 against 3 of 15, Fisher P = .004). The difference in renal diet between those groups has P = .11: not
significant, and still large enough to matter. If the true one-year survival were 50% against 20%, a randomised trial
would need about 44 cats per group for 80% power, before any dropouts. The two cell-therapy trials could only have
detected very large effects, about 1.6 and 2.7 standard deviations, so their null results say little about modest ones.

## The two results most worth a reviewer's time

1. **Recombinant AIM (Tezuka 2026).** The survival gap is large and the reasons for doubt are specific: alternate
   rather than random allocation, group sizes of 15 and 11 that strict alternation would not give, no blinding or placebo described, a renal diet in 7 of 11 treated against 4 of 15
   untreated cats, treated cats given the feline protein about six years younger, and two authors with stock in the
   developer. All nine cats with low indoxyl sulfate survived the year untreated, so prognosis at the same
   creatinine varies greatly. The paper reports longer survival, not repair. Kidney markers rose within the untreated
   group; no test of that change between groups is described.
2. **CXCL12 (Bennington 2021).** The only feline result found on scar tissue itself. No kidney was sampled before
   treatment, so it cannot say whether old scar was removed or new scar prevented. Whole-animal function did not
   differ, which says little because the other kidney was healthy.

## What would move actual repair research

These are proposals from this map, untested, for a reviewer to correct.

- **Separate removal from prevention.** Repeat the CXCL12 experiment with tissue from the same kidney before and
  after treatment, blinded scoring, random allocation and measured GFR of the treated kidney. If collagen falls and
  GFR of that kidney does not move, that would count against scar reduction alone as a route to function.
- **Join the AIM evidence.** Measure genotype, AIM–IgM binding and GFR decline in the same cats with naturally
  occurring CKD. Today each has been measured in different animals.
- **Agree the endpoint first.** Of the trials opened, few measured GFR. Creatinine depends on muscle, and cats with
  CKD lose muscle.

## Questions for the reviewer

Each can be answered from general knowledge of the field, without reading the map's code.

1. Is a feline study missing that would change a row of the first table? The search was a web search.
2. Is it fair to say that no randomised feline trial has shown slower loss of *measured* GFR?
3. In the AIM study, how much of the survival gap could the difference in renal diet and age explain, and why are
   the groups 15 and 11 if cats were allocated alternately?
4. In the CXCL12 study, is a collagen difference at four months in this model credible as removal of scar?
5. Did Schmiedt 2008 (60 transplanted cats) have a medically treated comparison group? Its abstract describes none;
   two secondary sources say there was one. The full text could not be opened.
6. Ross 2006: an outside reader reports 3 of 22 against 10 of 23 deaths from all causes, P = .07. Those counts give
   P = .047 by Fisher's exact test. What does the paper's Table 2 say, and which test did it use?
7. Is any sentence here likely to be read as advice, or as a promise?

## Limits of this packet

- Written by one AI session from what it could open. Four of the key papers were read as abstracts only
  (Ross 2006, Elliott 2000, King 2006, Mizutani 2006), and so was Schmiedt 2008.
- Several full texts were read through a tool that returns extracts, not the page itself. EVIDENCE.md marks which.
- The 2026 iCatCare consensus guideline was read only in part and its reference list could not be opened, so trials
  it cites may be missing.
- Company and press statements about AIM trials were read and left out. A 26-hospital trial was announced in 2025;
  no published result was found on 2026-12-30.
