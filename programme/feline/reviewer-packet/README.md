# Feline chronic kidney disease: packet for a veterinary reviewer

Prepared 2026-12-30 by an AI session. **No veterinary scientist has read any of this, and nobody has been
contacted about it.** It describes published research. It is not advice about any animal, and doses, routes
and staging cut-offs are left out on purpose.

It answers one question: *what has actually been shown, in cats, about keeping, repairing or replacing kidney
function in chronic kidney disease (CKD)?* The study-by-study table is in [EVIDENCE.md](EVIDENCE.md). How the
citations were checked, and what failed the check, is in [CITATION_CHECK.md](CITATION_CHECK.md).

## What the evidence comes to

| Question | Answer in cats | Best evidence |
|---|---|---|
| Can uraemic crises and renal deaths be reduced? | Shown once | A renal diet in a 45-cat randomised trial (Ross 2006), funded by a diet maker, with some baseline values already favouring the diet group. Deaths from all causes did not differ significantly. |
| Can life be prolonged? | Not shown in a randomised trial | Two non-randomised comparisons (a diet, Elliott 2000; recombinant AIM, Tezuka 2026). In both, the groups differed before treatment. |
| Can loss of filtration be slowed? | Not shown | No trial opened reports slower loss of measured GFR than in a control group. The nearest is a smaller rise in creatinine over six months with beraprost (Takenaka 2018). |
| Can proteinuria be lowered? | Shown, repeated, not independently | Benazepril in two placebo-controlled trials that share an author and a manufacturer (King 2006, Mizutani 2006). In the larger one renal survival did not differ. |
| Can scarring be reduced? | One experiment, induced injury only | Less collagen after CXCL12, with no difference in kidney function (Bennington 2021). |
| Do stromal cells improve kidney function? | Not shown against a control | Two small randomised trials found no effect (Quimby 2016, de Bouvre 2026). One uncontrolled study in induced disease reports higher GFR than at the start (Zacharias 2021). |
| Can lost function be restored by repair? | No study found | A web search on 2026-12-30. No bibliographic database was searched directly. |
| Is a treatable cause known? | No | AIM is the best-developed candidate. Its three pieces of feline evidence come from different cats and do not yet connect. |

## Four kinds of statement, kept apart

**Demonstrated in cats, once.** Fewer uraemic crises and renal-related deaths on one diet. A lower urine protein
ratio with benazepril. Less collagen in an injured kidney after one injected protein.

**Associated, not shown to cause anything.** Stage at diagnosis and survival (Boyd 2008). Scarring and
azotaemia (Chakrabarti 2013). Two copies of an AIM gene variant and faster progression in 50 cats
(Evangelista 2025).

**Hypotheses.** That AIM failure drives feline CKD. That removing scar would bring function back. That earlier
detection helps the cat. Each is an open question on the map, with what would settle it.

**Calculations made for this packet, not findings** ([calculations.py](calculations.py)). In the AIM study
three more deaths among the 11 treated cats would remove the significance of the survival difference
(9 of 11 against 3 of 15, Fisher P = .004). If the true one-year survival were 50% against 20%, a randomised trial
would need about 38 cats per group for 80% power. The two cell-therapy trials could only have detected very large effects,
about 1.5 and 2.1 standard deviations, so their null results say little about modest ones.

## The two results most worth a reviewer's time

1. **Recombinant AIM (Tezuka 2026).** The survival gap is large and the reasons for doubt are specific: alternate
   rather than random allocation, no blinding or placebo described, a renal diet in 7 of 11 treated against 4 of 15
   untreated cats, treated cats given the feline protein about six years younger, and two authors with stock in the
   developer. All nine cats with low indoxyl sulfate survived the year untreated, so prognosis at the same
   creatinine varies greatly. The paper shows longer survival, not repair: kidney markers got worse more slowly.
2. **CXCL12 (Bennington 2021).** The only feline result found on scar tissue itself. No kidney was sampled before
   treatment, so it cannot say whether old scar was removed or new scar prevented, and function did not differ.

## What would move actual repair research

These are proposals from this map, untested, for a reviewer to correct.

- **Separate removal from prevention.** Repeat the CXCL12 experiment with tissue from the same kidney before and
  after treatment, blinded scoring, random allocation and measured GFR of the treated kidney. If collagen falls and
  GFR does not move, scar reduction alone is not a route to function in cats, and that would redirect effort.
- **Join the AIM evidence.** Measure genotype, AIM–IgM binding and GFR decline in the same cats with naturally
  occurring CKD. Today each has been measured in different animals.
- **Agree the endpoint first.** Of the trials opened, few measured GFR. Creatinine depends on muscle, and cats with
  CKD lose muscle.

## Questions for the reviewer

Each can be answered from general knowledge of the field, without reading the map's code.

1. Is a feline study missing that would change a row of the first table? The search was a web search.
2. Is it fair to say that no randomised feline trial has shown slower loss of *measured* GFR?
3. In the AIM study, how much of the survival gap could the difference in renal diet and age explain?
4. In the CXCL12 study, is a collagen difference at four months in this model credible as removal of scar?
5. Did Schmiedt 2008 (60 transplanted cats) have a medically treated comparison group? Its abstract describes none;
   two secondary sources say there was one. The full text could not be opened.
6. Ross 2006: an outside reader reports 3 of 22 against 10 of 23 deaths from all causes, P = .07. Is that what the
   paper's Table 2 says?
7. Is any sentence here likely to be read as advice, or as a promise?

## Limits of this packet

- Written by one AI session from what it could open. Four of the key papers were read as abstracts only
  (Ross 2006, Elliott 2000, King 2006, Mizutani 2006), and so was Schmiedt 2008.
- Several full texts were read through a tool that returns extracts, not the page itself. EVIDENCE.md marks which.
- The 2026 iCatCare consensus guideline was read only in part and its reference list could not be opened, so trials
  it cites may be missing.
- Company and press statements about AIM trials were read and left out. A 26-hospital trial was announced in 2025;
  no published result was found on 2026-12-30.
