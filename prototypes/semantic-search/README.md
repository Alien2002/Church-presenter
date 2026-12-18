# Semantic scripture search — prototype (phase 1)

Standalone experiment, **not part of the app build**. Tests whether people can find verses by describing a situation
("someone grieving the death of a parent"), fully offline, in English and Swahili.

## Setup

```
npm install
# Bible text: public-domain Berean Standard Bible from eBible.org, extracted to data/engbsb/engbsb_vpl.txt
#   https://ebible.org/Scriptures/engbsb_vpl.zip
node build-index.mjs          # ~17 min on CPU, downloads the model (~120 MB) on first run
node eval.mjs                 # runs 20 test questions, writes results.md
node search.mjs "I feel lonely" --top 10
```

## What it does

- Model: `Xenova/multilingual-e5-small` (ONNX, q8) via `@huggingface/transformers`, runs in Node, no Python.
- Each verse is embedded with its previous and next verse (same chapter) for context; 31,086 × 384 vectors.
- Search: brute-force cosine over all verses; neighbouring verses of the same passage are collapsed.
- Index size: 47.7 MB float32, 11.9 MB int8 (+ 5 MB verse metadata).

## Results (20 questions, see results.md)

| | Expected verse in top 5 | in top 10 |
|---|---|---|
| English (12) | 5 | 5 |
| Swahili (8) | 1 | 1 |

Speed is fine: ~10–15 ms to embed the question + ~35 ms to search everything, on CPU.

Phrasing the question as a request ("Bible verses that comfort someone who is: …") made it **worse** (English 3/12, Swahili 0/8).

## Findings

1. **It finds verses that *describe* the situation, not verses that *answer* it.** "Lonely and abandoned" returns lament
   psalms and Job ("All my best friends despise me"); "grieving a parent" returns narrative verses that mention a death.
   A pastor wants Deut 31:6 / Ps 34:18. Verse-level similarity can't tell lament from comfort.
2. **Swahili quality is poor with the small model.** Cross-language matching (Swahili question → English verses) mostly
   lands on unrelated verses.
3. **int8 storage is not good enough as-is**: same top 5 as float32 for only 11/20 questions. Use float16 (~24 MB) if size matters.
4. Plumbing is fine: offline, fast, small enough to ship as a download-on-first-use feature.

## Phase 2: situations table (built)

```
node build-situations.mjs     # embeds situations.json (~2 s, re-run after editing the table)
node ask.mjs "my mother passed away last week"
node eval-situations.mjs      # writes results-situations.md
```

- `situations.json`: 119 situations, 712 description phrases (English + Swahili), 813 verse references, all checked
  against the BSB text (verse references are translation-independent, so results can be shown in any Bible).
- `ask.mjs`: matches the question against the description phrases (best phrase per situation), returns that
  situation's verses first, then verse-level search results as "more results". ~45 ms per question.

| | Best match correct | Correct within top 3 |
|---|---|---|
| A: original 20 questions, English | 12/12 | 12/12 |
| A: original 20 questions, Swahili | 6/8 | 8/8 |
| B: 24 new everyday questions, English | 11/16 | 15/16 |
| B: 24 new everyday questions, Swahili | 5/8 | 8/8 |

Compare plain verse search on set A: 5/12 English, 1/8 Swahili.

Caveats:
- The same person wrote the table and the test questions, so these numbers are optimistic. Real questions from
  pastors are the true test.
- Situation scores are close together (often within 0.01–0.03), so the UI should show the **top 3 situations as
  choices** rather than trusting the first one.
- Misses are fixed by adding phrases to the table (e.g. "drinking" → addiction, "cancer" → terminal illness,
  "unfaithful spouse" → marriage trouble). That is the intended way to improve it, not changing code.
- Swahili descriptions need review by a native speaker.

## Recommendation (after phase 1)

Pure verse embeddings with a small model are **not good enough on their own** for a live service. Next step:

- **Situation → verses table** (the core): a curated list of ~150–300 common pastoral situations
  (grief, anxiety, illness, wedding, child dedication, exams, job loss, …), each with a short English + Swahili
  description and the verses pastors actually use. Embed only the *situation descriptions*. Short text ↔ short text
  is where these models do well, and the verses come from people, so they're comfort/answers, not lament.
  The church can add their own entries. (OpenBible.info's topical data, CC-BY, would be a great seed, but their bulk download
  link is currently retired — worth contacting them.)
- **Verse-level search as a "more results" fallback** below the curated matches, blended with keyword search.
- **Try `multilingual-e5-base`** (~280 MB) for better Swahili before deciding on the model.

## In the app

The app's semantic search (Scripture workspace → Semantic) uses both indexes, from `public/semantic/`:

```
node build-index.mjs          # only if the verse text or model changes (~17 min)
node export-verses.mjs        # → public/semantic/verses.f16 (23.9 MB float16) + verses.refs (verse references)
node build-situations.mjs     # after editing situations.json; then copy the topic vectors to public/semantic as before
```

Sections and keywords (in the app since the section index):

```
node build-sections.mjs       # needs data/engbsb_usfm (https://ebible.org/Scriptures/engbsb_usfm.zip, has the headings), ~10 min
                              # → public/semantic/sections.json + sections.f16 (3,086 sections) and verses.txt (keyword matching)
node eval-search.mjs          # measures the app's ranking (src/.../semanticCore.ts) on test-searches.json → results-search.md
node eval-search.mjs --tune   # tries ranking weights; --compare shows the searches where setups differ
```

Results on 54 test searches (top 5 / first): meaning only 46 / 36 → with sections and keywords 48 / 39.
Stories gain most from section headings, quotes from keywords; Swahili searches are unchanged (they can only match the
English text by meaning; a Swahili Bible text in the index would be the next step).

Topics are listed before verses only when the best topic clearly matches better (score ≥ 0.90 and ≥ 0.07 above the best
verse); otherwise verses come first (stories and quotes such as "Jesus walking on water" or "love is patient").

