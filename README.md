# Invasional meltdown, three readings

**Live app: https://beki1737.github.io/ecoaire-invasional-meltdown/**

[![Validate data](https://github.com/Beki1737/ecoaire-invasional-meltdown/actions/workflows/validate.yml/badge.svg)](https://github.com/Beki1737/ecoaire-invasional-meltdown/actions/workflows/validate.yml)

An interactive comparison of how three freshwater studies interpret, operationalise and test the **invasional meltdown hypothesis (IMH)** from the Hi Knowledge invasion biology hypothesis network. Every statement in the app links to a short quote, a page number and, where relevant, a figure or table in the source paper.

Built by Becky Firomssa Gudeta for the EcoAIRE candidate screening task (TIB, Ref. 44/2026).

![Compare view: H-O-C-E matrix](docs/screenshots/compare.png)

## What it shows, in three lines

1. Two of the studies support IMH and one questions it, and all three verdicts agree with the Hi Knowledge expert labels.
2. The studies are not disagreeing about facts. They test **different parts** of the hypothesis: an invader's own survival, harm to natives, or the net effect of two competing invaders.
3. One rule, applied to five criteria taken from the literature, sorts each difference into **meaning**, **measurement** or **context**.

## How to use it

| View | What you do there |
|---|---|
| **Compare** (opens first) | A 4 × 3 grid: Hypothesis, Operationalization, Context, Evidence for each study. Click a cell to open its sources: quote, page, section, figure or table, and a button that opens the PDF on that page. Every cell and every quote has its own link (for example `#compare/kobak2014/E/E4`). |
| **Meaning vs measurement** | Five criteria (C1 to C5) × three studies, showing what each study actually tests. Below it, six labelled differences. Hover a difference to highlight the criteria it rests on. |
| **Evidence** | My verdict and coding next to the Hi Knowledge expert row, the points where I code differently and why, plus the freshwater evidence base for IMH. |
| **Start** | The hypothesis in plain words, the original definition, the species network and where the studies sit in the Hi Knowledge hierarchy. |

**Download JSON-LD** (top right) exports every extracted field, quote and assessment as linked data, one node per statement, ready to map onto ORKG-style comparisons.

<p>
<img src="docs/screenshots/meaning-vs-measurement.png" width="68%" alt="Meaning vs measurement view">
<img src="docs/screenshots/mobile.png" width="28%" alt="Phone layout">
</p>

![Sources drawer: each claim with its quote, page, section and a link into the PDF](docs/screenshots/sources-drawer.png)

![Evidence view: my coding beside the Hi Knowledge expert row](docs/screenshots/evidence.png)


## The hypothesis and the three papers

**Hypothesis.** *Invasional meltdown* (Simberloff & Von Holle 1999): non-native species facilitate one another's invasion, increasing their likelihood of survival and/or ecological impact. Hi Knowledge node IM; expert workbook `Hi-K_Invasional_meltdown.xlsx` (Braga et al. 2018 in Jeschke & Heger 2018).

| | Study | Design | Hi Knowledge row | Expert label |
|---|---|---|---|---|
| 1 | Kobak J, Jermacz Ł, Płąchocki D (2014) Effectiveness of zebra mussels to act as shelters from fish predators differs between native and invasive amphipod prey. *Aquatic Ecology* 48:397–408. [doi:10.1007/s10452-014-9492-1](https://doi.org/10.1007/s10452-014-9492-1) (CC BY) | Lab experiment, Poland | 154 | Supported |
| 2 | Beggel S, Brandner J, Cerwenka AF, Geist J (2016) Synergistic impacts by an invasive amphipod and an invasive fish explain native gammarid extinction. *BMC Ecology* 16:32. [doi:10.1186/s12898-016-0088-6](https://doi.org/10.1186/s12898-016-0088-6) (CC BY 4.0) | Lab experiment, Germany | 207 | Supported |
| 3 | Burlakova LE, Tulumello BL, Karatayev AY, et al. (2014) Competitive replacement of invasive congeners may relax impact on native species: interactions among zebra, quagga, and native unionid mussels. *PLoS ONE* 9(12):e114926. [doi:10.1371/journal.pone.0114926](https://doi.org/10.1371/journal.pone.0114926) (CC0) | Field survey, Great Lakes | 156 | Questioned |

Why these three: all are coded in the expert workbook, all are freshwater, all are open access, and they are linked through one Ponto-Caspian invader network (zebra mussel, killer shrimp, round goby, quagga mussel). That keeps the biology similar, so differences between the studies come mostly from how they read and test the hypothesis.

**Background sources for the criteria:** Simberloff & Von Holle 1999 ([doi:10.1023/A:1010086329619](https://doi.org/10.1023/A:1010086329619)); Simberloff 2006 ([doi:10.1111/j.1461-0248.2006.00939.x](https://doi.org/10.1111/j.1461-0248.2006.00939.x)); Braga et al. 2018 ([doi:10.1007/s10530-017-1582-2](https://doi.org/10.1007/s10530-017-1582-2)); Jeschke & Heger 2018, *Invasion Biology: Hypotheses and Evidence*, CABI; [Hi Knowledge](https://hi-knowledge.org/invasion-biology/).

## Methodology (one page)

**1. Select.** I filtered the IMH workbook (208 coded tests) to the 47 freshwater rows, then kept studies that are open access and that differ on purpose in design (lab vs field), ecological level and verdict. A first candidate set (Ricciardi 2001; DeVanna et al. 2011; Rolla et al. 2019) was dropped because none of these papers is coded in the workbook, so no expert label could be compared.

**2. Extract (H-O-C-E).** For each paper, each of the four dimensions gets a one-line summary plus 3 to 6 *items*. Each item holds a paraphrase, a verbatim quote of at most 25 words, the PDF page, the section and, where relevant, the figure or table. Quotes are short on purpose: they show where the information is, they do not reproduce the paper.

**3. Decompose the hypothesis.** IMH is split into five criteria, each taken from the literature:

| | Criterion | Grounded in |
|---|---|---|
| C1 | Invaders help invaders (positive effect between non-natives) | Simberloff & Von Holle 1999; Braga et al. 2018 support rule |
| C2 | The effect shows in the invader's own performance | Simberloff & Von Holle 1999 ("likelihood of survival"); Braga et al. 2018 Fig. 2, branches 2.1.1–2.2.2 |
| C3 | The effect shows as more harm to natives | Simberloff & Von Holle 1999 ("ecological impact"); Braga et al. 2018, impact branches |
| C4 | Interaction structure (A → B, A ↔ B, multi-species) | Braga et al. 2018 Fig. 2, branches 1.1–1.3 |
| C5 | Ecological level (individual to ecosystem) | Braga et al. 2018 branches 2.1–2.4; Simberloff 2006 (a full meltdown, an accelerating increase in invaders and impact, was not yet demonstrated) |

For every study, every criterion is marked *measured*, *proxy*, *inferred only* or *not tested*, with references to the items that justify the mark.

**4. Classify differences with one rule.**
- **Meaning:** the studies place the hypothesis on different criteria (C1 to C4), so they disagree on what would count as a meltdown.
- **Measurement:** same criteria, observed differently: other variables, designs, durations or ecological level (C5).
- **Context:** same criteria and comparable measures, but different species, places or conditions.

**5. Compare with the experts.** For each study I coded the same fields as the workbook (verdict, interaction type, level, outcome) from my own extraction, then compared. Verdicts agree 3/3. Coding agrees fully for 1/3. The two differences are explained in the app: for Beggel et al. the measured pathway runs through the native prey (multi-species rather than A ↔ B); for Burlakova et al. the response variable is fouling of native mussels (impact on natives rather than abundance). The workbook writes A → B as `A - B` and A ↔ B as `A = B`; this mapping is my reading.

**6. Check.** Two automatic checks plus a human one:
- `scripts/validate.mjs` (runs on every push, see badge) fails if any item lacks a quote or page, if a quote is longer than 25 words, if a page is outside the PDF, if a criterion lacks a literature source, or if any reference does not resolve.
- `scripts/verify_quotes.mjs` downloads the three PDFs and confirms each quote appears on the page it cites. Result on 14 Dec 2026: **53 of 53 found on the stated page** (`data/quote_check.json`).
- Every field carries a `review` status (`ai_draft`, `verified`, `corrected`). The Evidence view shows the live count. `node scripts/validate.mjs --final` refuses to pass while any draft is unreviewed.

**Limits.** Three papers cannot test IMH as a whole. All three measure at a lower ecological level than they conclude (the measured-vs-claimed ladder in the app). The criteria and the meaning/measurement/context rule are my operational choices, grounded in the sources above but open to debate.

## How this scales

The same pipeline would run over all 208 IMH tests in the workbook: (1) a fixed schema (`data/studies.json`, H-O-C-E items with provenance); (2) an LLM drafts the items from each PDF; (3) the validator and quote checker reject anything that is not anchored to a page; (4) a domain expert reviews what remains, and their corrections are logged per field. The share of corrected fields then becomes a measure of how far the drafting model can be trusted, per dimension and per hypothesis. The JSON-LD export is the hand-off point to a knowledge graph.

## Use of AI tools (disclosure)

- Claude (Anthropic) helped me search the literature, draft the H-O-C-E fields, extract page text from the PDFs, and write the code, styles and this README. I made the final choice of hypothesis and papers, set the criteria and the classification rule, read all three papers, and checked every field against the source PDF.
- **AI-correction log:** 0 of 53 drafted fields needed correction after my check. All 53 are marked `verified` in `data/studies.json`, and the Evidence view shows this count live.

## Repository layout

```
index.html              the app (plain HTML/CSS/JS, no build step)
assets/app.js           rendering, routing, source drawer, JSON-LD export
assets/style.css        layout, light and dark themes, phone layout
data/studies.json       H-O-C-E items per study: paraphrase, quote, page, section, figure/table, review status
data/criteria.json      C1–C5 with literature grounding and per-study status
data/differences.json   the classification rule and the six labelled differences
data/evidence.json      expert workbook rows vs my coding
data/hypothesis.json    definitions, Hi Knowledge hierarchy, workbook counts
data/sources.json       full references for background literature
data/quote_check.json   result of the automatic quote-to-page check
scripts/validate.mjs    provenance validator (Node 18+, no dependencies), run in CI
scripts/verify_quotes.mjs   checks every quote against the publisher PDF (needs pdfjs-dist)
scripts/expert_labels.py    rebuilds the workbook counts and rows (needs openpyxl)
.github/workflows/validate.yml
```

## Run it locally

```bash
git clone https://github.com/Beki1737/ecoaire-invasional-meltdown.git
cd ecoaire-invasional-meltdown
python3 -m http.server 8000        # then open http://localhost:8000
node scripts/validate.mjs           # data checks
npm install --no-save pdfjs-dist@4.4.168 && node scripts/verify_quotes.mjs   # optional, needs internet
pip install openpyxl && python3 scripts/expert_labels.py                     # optional, needs internet
```

A server is needed because the app loads the JSON files with `fetch`; opening `index.html` straight from disk will not work in most browsers.

## Licence

Code: MIT. Extracted data and text written for this project: CC BY 4.0. Quotes remain under the licences of their source papers (CC BY, CC BY 4.0, CC0). Expert labels come from the Hi Knowledge workbook and are cited, not redistributed in full.
