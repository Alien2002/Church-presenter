// Ranking for the scripture semantic search, kept free of browser code and imports so the measuring script
// (prototypes/semantic-search/eval-search.mjs) runs exactly this code in Node.
//
// Three kinds of results, all from files in public/semantic:
// - topics:   common topics and pastoral situations, each with the passages usually used for it
// - sections: passages under a Bible section heading ("The Parable of the Prodigal Son" = Luke 15:11-32)
// - verses:   single verses (joined into short passages when neighbours match too)
// Sections and verses combine meaning (vectors) with keyword matching (BM25 on the Berean Standard Bible text):
// meaning finds "a son who wasted everything and came home", keywords find "Peter cut off the servant's ear".
// Rankings are combined with reciprocal rank fusion: each list adds weight / (RRF_K + rank) for its top results.

/// SETTINGS ///

// show a second/third topic only when it is nearly as close as the best one
const TOPIC_MARGIN = 0.03
// topics are listed first only when they clearly match better than any verse ("my mother died" vs. a story)
// (wide margin: Swahili searches score high against the Swahili topic descriptions even when unrelated)
const TOPIC_FIRST_MIN = 0.9
const TOPIC_FIRST_MARGIN = 0.07

const RRF_K = 60
const RANKED_DEPTH = 300 // results taken from each list before combining

const SECTION_RESULTS = 4
// verses are listed before sections when one of this many best verses contains every search word
const QUOTE_CHECK = 3
const VERSE_RESULTS = 10
// hits this close to an earlier hit in the same chapter join it as one passage, up to this many verses long
const VERSE_JOIN_DISTANCE = 3
const VERSE_PASSAGE_MAX = 6

export type SemanticOptions = {
    sections: boolean
    keywords: boolean
    fullMatchBoost?: boolean
    // weight of each ranking in the combined score
    weights: { verseMeaning: number; verseKeywords: number; heading: number; sectionMeaning: number; sectionKeywords: number }
}
export const DEFAULT_OPTIONS: SemanticOptions = {
    sections: true,
    keywords: true,
    fullMatchBoost: true,
    // tuned on prototypes/semantic-search/test-searches.json (eval-search.mjs --tune): keywords help quotes and details
    // but mislead descriptive searches ("water into wine" also matches walking on water), headings are the best signal for stories
    weights: { verseMeaning: 1, verseKeywords: 0.75, heading: 1.5, sectionMeaning: 1, sectionKeywords: 0.25 }
}

/// TYPES ///

export type SemanticPassage = { book: number; chapter: number; verses: number[] }
export type SemanticMatch = { id: string; title: { en: string; sw: string }; score: number; passages: SemanticPassage[] }
export type SemanticVerseMatch = SemanticPassage & { score: number }
export type SemanticSectionMatch = SemanticPassage & { heading: string; score: number }
export type SemanticResult = { topics: SemanticMatch[]; sections: SemanticSectionMatch[]; verses: SemanticVerseMatch[]; topicsFirst: boolean; sectionsFirst: boolean }

export type Situation = { id: string; en: string; sw: string; verses: string[] }
export type Section = { h: string; b: number; c: number; v: number; ev: number }

export type SemanticData = {
    dims: number
    situations: Situation[]
    phrases: number[] // situation index of each topic vector
    topicVectors: Float32Array
    verseVectors: Float32Array
    verseRefs: Uint8Array // book, chapter, verse for each verse vector
    sections: Section[]
    sectionVectors: Float32Array // all headings, then all sections with their text
    keywords: KeywordIndex
    sectionOfVerse: Int32Array // section index of each verse (-1: none)
}

/** Put the loaded files together (builds the keyword index, ~0.5 s). */
export function createSemanticData(files: { dims: number; situations: Situation[]; phrases: number[]; topicVectors: Float32Array; verseVectors: Float32Array; verseRefs: Uint8Array; verseTexts: string[]; sections: Section[]; sectionVectors: Float32Array }): SemanticData {
    const count = files.verseRefs.length / 3
    if (files.verseVectors.length !== count * files.dims) throw new Error("Verse index files do not match")
    if (files.verseTexts.length !== count) throw new Error("Verse text file does not match the verse index")
    if (files.sectionVectors.length !== files.sections.length * 2 * files.dims) throw new Error("Section index files do not match")

    const verseIndex = new Map<string, number>()
    for (let r = 0; r < count; r++) verseIndex.set(`${files.verseRefs[r * 3]}.${files.verseRefs[r * 3 + 1]}.${files.verseRefs[r * 3 + 2]}`, r)

    const sectionOfVerse = new Int32Array(count).fill(-1)
    files.sections.forEach((s, i) => {
        for (let v = s.v; v <= s.ev; v++) {
            const r = verseIndex.get(`${s.b}.${s.c}.${v}`)
            if (r !== undefined) sectionOfVerse[r] = i
        }
    })

    return { dims: files.dims, situations: files.situations, phrases: files.phrases, topicVectors: files.topicVectors, verseVectors: files.verseVectors, verseRefs: files.verseRefs, sections: files.sections, sectionVectors: files.sectionVectors, keywords: buildKeywordIndex(files.verseTexts), sectionOfVerse }
}

/// SEARCH ///

/** query: the normalized vector of "query: " + text */
export function rankSemantic(data: SemanticData, query: Float32Array, text: string, options: SemanticOptions = DEFAULT_OPTIONS): SemanticResult {
    const w = options.weights
    const topics = searchTopics(data, query)

    // verses: meaning + keywords
    const verseMeaning = dotAll(data.verseVectors, query, data.dims)
    const meaningOrder = topIndexes(verseMeaning, RANKED_DEPTH)
    const keywordMatch = options.keywords ? searchKeywords(data.keywords, text) : null
    const keywordScores = keywordMatch?.scores || null
    const keywordOrder = keywordScores ? topIndexes(keywordScores, RANKED_DEPTH, true) : []

    const verseFused = new Map<number, number>()
    addRanks(verseFused, meaningOrder, w.verseMeaning)
    addRanks(verseFused, keywordOrder, w.verseKeywords)
    // a verse with every search word counts as first by keywords once more ("his hand stuck to the sword" = 2 Samuel 23:10,
    // which meaning alone ranks low): otherwise verses that are only fairly good in both lists push it out
    if (keywordMatch && keywordMatch.termCount >= 2 && options.fullMatchBoost) {
        for (const r of keywordOrder) if (keywordMatch.matchedTerms[r] === keywordMatch.termCount) verseFused.set(r, (verseFused.get(r) || 0) + w.verseKeywords / (RRF_K + 1))
    }
    const verseRanked = sortByScore(verseFused)
    const verses = joinVerses(data, verseRanked, verseMeaning)

    // sections: heading, section text and the keyword matches inside them
    let sections: SemanticSectionMatch[] = []
    if (options.sections && data.sections.length) {
        const n = data.sections.length
        const all = dotAll(data.sectionVectors, query, data.dims)
        const headingScores = all.subarray(0, n)
        const textScores = all.subarray(n, n * 2)

        const sectionFused = new Map<number, number>()
        addRanks(sectionFused, topIndexes(headingScores, RANKED_DEPTH), w.heading)
        addRanks(sectionFused, topIndexes(textScores, RANKED_DEPTH), w.sectionMeaning)
        if (keywordScores) {
            // a section's keyword score is its best verse
            const best = new Float32Array(n)
            for (const r of keywordOrder) {
                const s = data.sectionOfVerse[r]
                if (s >= 0 && keywordScores[r] > best[s]) best[s] = keywordScores[r]
            }
            addRanks(sectionFused, topIndexes(best, RANKED_DEPTH, true), w.sectionKeywords)
        }

        const sectionRanked = sortByScore(sectionFused)
        sections = sectionRanked.slice(0, SECTION_RESULTS).map(([i, score]) => {
            const s = data.sections[i]
            return { book: s.b, chapter: s.c, verses: range(s.v, s.ev), heading: s.h, score }
        })
    }

    const bestTopic = topics[0]?.score ?? 0
    const bestVerse = meaningOrder.length ? verseMeaning[meaningOrder[0]] : 0
    const topicsFirst = bestTopic >= TOPIC_FIRST_MIN && bestTopic - bestVerse >= TOPIC_FIRST_MARGIN

    // verses first when the search is a quote: one of the best verses has every word of it ("for God so loved the world"),
    // otherwise passages first (stories, details: "the prodigal son" - "prodigal" is not in the text at all)
    const isQuote = !!keywordMatch && keywordMatch.termCount >= 2 && verseRanked.slice(0, QUOTE_CHECK).some(([r]) => keywordMatch.matchedTerms[r] === keywordMatch.termCount)
    const sectionsFirst = sections.length > 0 && !isQuote

    return { topics, sections, verses, topicsFirst, sectionsFirst }
}

/** The results in the order they are shown (topics, sections and verses as one list). */
export function orderedPassages(result: SemanticResult): SemanticPassage[] {
    const topics = result.topics.flatMap((t) => t.passages)
    const bible = result.sectionsFirst ? [...result.sections, ...result.verses] : [...result.verses, ...result.sections]
    return result.topicsFirst ? [...topics, ...bible] : [...bible, ...topics]
}

function searchTopics(data: SemanticData, query: Float32Array): SemanticMatch[] {
    const dims = data.dims
    // score each situation by its best-matching description
    const best = new Float32Array(data.situations.length).fill(-1)
    data.phrases.forEach((situationIndex, i) => {
        let dot = 0
        const offset = i * dims
        for (let d = 0; d < dims; d++) dot += query[d] * data.topicVectors[offset + d]
        if (dot > best[situationIndex]) best[situationIndex] = dot
    })

    const ranked = topIndexes(best, 3)
    const shown = ranked.filter((index, i) => i === 0 || best[index] >= best[ranked[0]] - TOPIC_MARGIN)

    return shown.map((index) => {
        const situation = data.situations[index]
        return { id: situation.id, title: { en: situation.en, sw: situation.sw }, score: best[index], passages: situation.verses.map(parsePassage).filter((a): a is SemanticPassage => !!a) }
    })
}

// best verses first, neighbouring hits joined into one passage
function joinVerses(data: SemanticData, ranked: [number, number][], meaning: Float32Array): SemanticVerseMatch[] {
    const refs = data.verseRefs
    const passages: SemanticVerseMatch[] = []
    for (const [r] of ranked) {
        if (passages.length >= VERSE_RESULTS) break
        const book = refs[r * 3]
        const chapter = refs[r * 3 + 1]
        const verse = refs[r * 3 + 2]

        const near = passages.find((p) => p.book === book && p.chapter === chapter && verse >= p.verses[0] - VERSE_JOIN_DISTANCE && verse <= p.verses[p.verses.length - 1] + VERSE_JOIN_DISTANCE)
        if (near) {
            const start = Math.min(near.verses[0], verse)
            const end = Math.max(near.verses[near.verses.length - 1], verse)
            // too long: this hit is part of a passage that is already listed
            if (end - start + 1 <= VERSE_PASSAGE_MAX) near.verses = range(start, end)
            continue
        }

        passages.push({ book, chapter, verses: [verse], score: meaning[r] })
    }
    return passages
}

/// KEYWORDS (BM25) ///

const BM25_K1 = 1.2
const BM25_B = 0.75
const STOP_WORDS = new Set("a an and are as at be been but by for from had has have he her him his i if in into is it its me my not no of on or our out she so than that the their them then there they this to up us was we were what when where which who whom will with would you your yours shall unto thee thou thy did do does".split(" "))

export type KeywordIndex = {
    postings: Map<string, number[]> // term -> verse index, repeated for each time the term is in the verse
    lengths: Uint16Array
    averageLength: number
}

export function tokenize(text: string): string[] {
    return text
        .toLowerCase()
        .normalize("NFKD")
        .replace(/\p{M}/gu, "")
        .replace(/['’]s\b/g, "")
        .replace(/[^\p{L}\p{N}]+/gu, " ")
        .split(" ")
        .filter((word) => word.length > 1 && !STOP_WORDS.has(word))
        .map(stem)
}

// light English stemming so "walks", "walked", "walking" match "walk"
function stem(word: string) {
    if (word.length > 5 && word.endsWith("ing")) word = word.slice(0, -3)
    else if (word.length > 4 && word.endsWith("ied")) word = word.slice(0, -3) + "y"
    else if (word.length > 4 && word.endsWith("ies")) word = word.slice(0, -3) + "y"
    else if (word.length > 4 && word.endsWith("ed")) word = word.slice(0, -2)
    else if (word.length > 4 && word.endsWith("es")) word = word.slice(0, -2)
    else if (word.length > 3 && word.endsWith("s") && !word.endsWith("ss")) word = word.slice(0, -1)
    if (word.length > 4 && word.endsWith("e")) word = word.slice(0, -1)
    return word
}

export function buildKeywordIndex(texts: string[]): KeywordIndex {
    const postings = new Map<string, number[]>()
    const lengths = new Uint16Array(texts.length)
    let total = 0
    texts.forEach((text, i) => {
        const words = tokenize(text)
        lengths[i] = words.length
        total += words.length
        for (const word of words) {
            const list = postings.get(word)
            if (list) list.push(i)
            else postings.set(word, [i])
        }
    })
    return { postings, lengths, averageLength: total / Math.max(texts.length, 1) }
}

// scores per verse, and how many different search words each verse has
function searchKeywords(index: KeywordIndex, text: string): { scores: Float32Array; matchedTerms: Uint8Array; termCount: number } | null {
    const terms = [...new Set(tokenize(text))]
    const count = index.lengths.length
    const scores = new Float32Array(count)
    const matchedTerms = new Uint8Array(count)
    let found = false

    for (const term of terms) {
        const list = index.postings.get(term)
        if (!list) continue
        found = true

        const frequency = new Map<number, number>()
        for (const r of list) frequency.set(r, (frequency.get(r) || 0) + 1)
        const idf = Math.log(1 + (count - frequency.size + 0.5) / (frequency.size + 0.5))
        frequency.forEach((tf, r) => {
            const norm = 1 - BM25_B + (BM25_B * index.lengths[r]) / index.averageLength
            scores[r] += (idf * tf * (BM25_K1 + 1)) / (tf + BM25_K1 * norm)
            matchedTerms[r]++
        })
    }

    return found ? { scores, matchedTerms, termCount: terms.length } : null
}

/// HELPERS ///

function dotAll(vectors: Float32Array, query: Float32Array, dims: number) {
    const count = vectors.length / dims
    const scores = new Float32Array(count)
    for (let r = 0; r < count; r++) {
        let dot = 0
        const offset = r * dims
        for (let d = 0; d < dims; d++) dot += query[d] * vectors[offset + d]
        scores[r] = dot
    }
    return scores
}

// indexes of the highest scores, best first (positiveOnly: skip zero scores, e.g. no keyword match)
function topIndexes(scores: Float32Array, count: number, positiveOnly = false) {
    const indexes: number[] = []
    for (let i = 0; i < scores.length; i++) if (!positiveOnly || scores[i] > 0) indexes.push(i)
    return indexes.sort((a, b) => scores[b] - scores[a]).slice(0, count)
}

function addRanks(fused: Map<number, number>, order: number[], weight: number) {
    if (!weight) return
    order.forEach((index, rank) => fused.set(index, (fused.get(index) || 0) + weight / (RRF_K + rank + 1)))
}

function sortByScore(fused: Map<number, number>) {
    return [...fused.entries()].sort((a, b) => b[1] - a[1])
}

export function range(start: number, end: number) {
    const numbers: number[] = []
    for (let n = start; n <= end; n++) numbers.push(n)
    return numbers
}

/** Vectors are stored as float16 (half the size) and searched as float32. */
export function float16ToFloat32(buffer: ArrayBuffer) {
    const Float16 = (globalThis as any).Float16Array
    if (Float16) return new Float32Array(new Float16(buffer))

    const halves = new Uint16Array(buffer)
    const floats = new Float32Array(halves.length)
    for (let i = 0; i < halves.length; i++) {
        const h = halves[i]
        const sign = h & 0x8000 ? -1 : 1
        const exponent = (h >> 10) & 0x1f
        const fraction = h & 0x3ff
        if (exponent === 0) floats[i] = sign * 2 ** -14 * (fraction / 1024)
        else if (exponent === 31) floats[i] = fraction ? NaN : sign * Infinity
        else floats[i] = sign * 2 ** (exponent - 15) * (1 + fraction / 1024)
    }
    return floats
}

/// BOOKS ///

// English book names (only used when the open Bible can't provide its own)
export const BOOK_NAMES =
    "Genesis|Exodus|Leviticus|Numbers|Deuteronomy|Joshua|Judges|Ruth|1 Samuel|2 Samuel|1 Kings|2 Kings|1 Chronicles|2 Chronicles|Ezra|Nehemiah|Esther|Job|Psalms|Proverbs|Ecclesiastes|Song of Songs|Isaiah|Jeremiah|Lamentations|Ezekiel|Daniel|Hosea|Joel|Amos|Obadiah|Jonah|Micah|Nahum|Habakkuk|Zephaniah|Haggai|Zechariah|Malachi|Matthew|Mark|Luke|John|Acts|Romans|1 Corinthians|2 Corinthians|Galatians|Ephesians|Philippians|Colossians|1 Thessalonians|2 Thessalonians|1 Timothy|2 Timothy|Titus|Philemon|Hebrews|James|1 Peter|2 Peter|1 John|2 John|3 John|Jude|Revelation".split(
        "|"
    )

// eBible book codes used in situations.json, in Bible order (index + 1 = book number)
const BOOK_CODES = "GEN EXO LEV NUM DEU JOS JDG RUT 1SA 2SA 1KI 2KI 1CH 2CH EZR NEH EST JOB PSA PRO ECC SOL ISA JER LAM EZE DAN HOS JOE AMO OBA JON MIC NAH HAB ZEP HAG ZEC MAL MAT MAR LUK JOH ACT ROM 1CO 2CO GAL EPH PHI COL 1TH 2TH 1TI 2TI TIT PHM HEB JAM 1PE 2PE 1JO 2JO 3JO JUD REV".split(" ")

// "PSA 34:17-18" -> { book: 19, chapter: 34, verses: [17, 18] }
export function parsePassage(ref: string): SemanticPassage | null {
    const match = ref.match(/^(\w{3}) (\d+):(\d+)(?:-(\d+))?$/)
    if (!match) return null
    const book = BOOK_CODES.indexOf(match[1]) + 1
    if (!book) return null
    return { book, chapter: Number(match[2]), verses: range(Number(match[3]), Number(match[4] || match[3])) }
}
