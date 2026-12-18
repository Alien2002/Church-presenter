// Measure the app's semantic search against test-searches.json, using the files the app ships (public/semantic)
// and the app's own ranking code (src/.../semanticCore.ts, run directly by Node).
// Compares: meaning only (before sections/keywords), + keywords, + sections, both.
//
// Usage: node eval-search.mjs [--details]      (writes results-search.md)
import fs from "node:fs"
import path from "node:path"
import { fileURLToPath, pathToFileURL } from "node:url"
import { loadModel } from "./search.mjs"

const DIR = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.join(DIR, "..", "..")
const DATA = path.join(ROOT, "public", "semantic")
const core = await import(pathToFileURL(path.join(ROOT, "src", "frontend", "components", "drawer", "bible", "semanticCore.ts")).href)

const read = (name) => fs.readFileSync(path.join(DATA, name))
const buffer = (name) => {
    const b = read(name)
    return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)
}

const topics = JSON.parse(read("situations.json"))
const sections = JSON.parse(read("sections.json"))
let t = Date.now()
const data = core.createSemanticData({
    dims: topics.dims,
    situations: topics.situations,
    phrases: topics.phrases,
    topicVectors: new Float32Array(buffer("situations.f32")),
    verseVectors: core.float16ToFloat32(buffer("verses.f16")),
    verseRefs: new Uint8Array(buffer("verses.refs")),
    verseTexts: read("verses.txt").toString("utf8").split("\n"),
    sections: sections.sections,
    sectionVectors: core.float16ToFloat32(buffer("sections.f16"))
})
console.log(`Index ready in ${Date.now() - t} ms`)

const { searches } = JSON.parse(fs.readFileSync(path.join(DIR, "test-searches.json"), "utf8"))
const model = await loadModel(topics.model)
const vectors = []
for (const s of searches) vectors.push((await model("query: " + s.q, { pooling: "mean", normalize: true })).data)

const overlaps = (a, b) => a.book === b.book && a.chapter === b.chapter && a.verses[0] <= b.verses[b.verses.length - 1] && b.verses[0] <= a.verses[a.verses.length - 1]
const name = (p) => `${core.BOOK_NAMES[p.book - 1]} ${p.chapter}:${p.verses[0]}${p.verses.length > 1 ? "-" + p.verses[p.verses.length - 1] : ""}`

const w = core.DEFAULT_OPTIONS.weights
const setups = {
    "meaning only (before)": { sections: false, keywords: false, weights: w },
    "+ keywords": { sections: false, keywords: true, weights: w },
    "+ sections": { sections: true, keywords: false, weights: w },
    "both, no full-match boost": { ...core.DEFAULT_OPTIONS, fullMatchBoost: false },
    "both (app)": core.DEFAULT_OPTIONS
}

const kinds = [...new Set(searches.map((s) => s.kind))]
const table = {}
const details = []
const ranks = {}
for (const [label, options] of Object.entries(setups)) {
    table[label] = {}
    let ms = 0
    searches.forEach((s, i) => {
        const start = performance.now()
        const result = core.rankSemantic(data, vectors[i], s.q, options)
        ms += performance.now() - start
        const shown = core.orderedPassages(result)
        const expected = s.expect.map(core.parsePassage)
        const rank = shown.findIndex((p) => expected.some((e) => overlaps(p, e)))
        const row = (table[label][s.kind] ||= { n: 0, top1: 0, top5: 0 })
        row.n++
        if (rank === 0) row.top1++
        if (rank >= 0 && rank < 5) row.top5++
        ;(ranks[s.q] ||= {})[label] = rank
        if (label === "both (app)") details.push({ q: s.q, kind: s.kind, rank, top: shown.slice(0, 3).map(name), headings: result.sections.slice(0, 2).map((x) => x.heading) })
    })
    table[label].ms = ms / searches.length
}

// --tune: try keyword/heading weights (in this process, the searches are embedded once)
if (process.argv.includes("--tune")) {
    const results = []
    for (const verseKeywords of [0.25, 0.5, 0.75, 1])
        for (const sectionKeywords of [0, 0.25, 0.5, 1])
            for (const heading of [1, 1.5, 2]) {
                const options = { ...core.DEFAULT_OPTIONS, weights: { ...core.DEFAULT_OPTIONS.weights, verseKeywords, sectionKeywords, heading } }
                let top1 = 0, top5 = 0, rankSum = 0
                searches.forEach((s, i) => {
                    const shown = core.orderedPassages(core.rankSemantic(data, vectors[i], s.q, options))
                    const expected = s.expect.map(core.parsePassage)
                    const rank = shown.findIndex((p) => expected.some((e) => overlaps(p, e)))
                    if (rank === 0) top1++
                    if (rank >= 0 && rank < 5) top5++
                    rankSum += rank < 0 ? 30 : Math.min(rank, 30)
                })
                results.push({ verseKeywords, sectionKeywords, heading, top1, top5, rankSum })
            }
    results.sort((a, b) => b.top5 - a.top5 || b.top1 - a.top1 || a.rankSum - b.rankSum)
    console.table(results.slice(0, 12))
    process.exit(0)
}

let md = `# Semantic search: test results\n\n${searches.length} searches from test-searches.json. "Top 5": an expected passage is among the first 5 results shown.\n\n`
md += `| Setup | ${kinds.map((k) => `${k} (top 1 / top 5)`).join(" | ")} | all top 5 | ms per search |\n|---|${kinds.map(() => "---").join("|")}|---|---|\n`
for (const [label, rows] of Object.entries(table)) {
    const all = kinds.reduce((a, k) => a + rows[k].top5, 0)
    md += `| ${label} | ${kinds.map((k) => `${rows[k].top1} / ${rows[k].top5} of ${rows[k].n}`).join(" | ")} | **${all}/${searches.length}** | ${rows.ms.toFixed(0)} |\n`
}
md += `\n## Each search (app setup)\n\n| Search | Kind | Found at | First results | Top sections |\n|---|---|---|---|---|\n`
for (const d of details) md += `| ${d.q} | ${d.kind} | ${d.rank < 0 ? "**not found**" : d.rank + 1} | ${d.top.join("; ")} | ${d.headings.join("; ")} |\n`
fs.writeFileSync(path.join(DIR, "results-search.md"), md)

console.log(md.split("\n## Each search")[0])
if (process.argv.includes("--compare")) {
    console.log("Searches where the setups differ (position of the first expected passage, - = not in the results):")
    for (const [q, r] of Object.entries(ranks)) {
        const values = Object.values(r).map((x) => (x < 0 ? "-" : String(x + 1)))
        if (new Set(values).size > 1) console.log(`  ${values.map((v) => v.padStart(3)).join(" ")}   ${q}`)
    }
}
if (process.argv.includes("--details")) for (const d of details) console.log(`${d.rank < 0 ? " -- " : String(d.rank + 1).padStart(3) + " "} [${d.kind}] ${d.q}  →  ${d.top.join("; ")}`)
