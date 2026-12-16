// Combined search: matching situations (curated verses) first, then verse-level results as "more results".
// Usage: node ask.mjs "my mother passed away last week"
import fs from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"
import { embedQuery, formatRef, loadIndex, loadModel, search } from "./search.mjs"

const DIR = path.dirname(fileURLToPath(import.meta.url))

export async function loadAll() {
    const index = await loadIndex()
    const model = await loadModel(index.meta.model)
    const situations = JSON.parse(fs.readFileSync(path.join(DIR, "situations.json"), "utf8")).situations
    const sitMeta = JSON.parse(fs.readFileSync(path.join(DIR, "index/situations.json"), "utf8"))
    const buf = fs.readFileSync(path.join(DIR, "index/situations.f32"))
    const sitVectors = new Float32Array(buf.buffer, buf.byteOffset, buf.byteLength / 4)
    const textByRef = new Map(index.meta.verses.map((v) => [formatRef(index.meta, v), v.text]))
    return { index, model, situations, sitMeta, sitVectors, textByRef }
}

/** Score each situation by its best-matching description phrase. */
export function matchSituations(ctx, q, top = 3) {
    const { sitMeta, sitVectors, situations } = ctx
    const best = new Float32Array(situations.length).fill(-1)
    sitMeta.phrases.forEach((p, i) => {
        let dot = 0
        for (let d = 0; d < sitMeta.dims; d++) dot += q[d] * sitVectors[i * sitMeta.dims + d]
        if (dot > best[p.situation]) best[p.situation] = dot
    })
    return Array.from(best.keys())
        .sort((a, b) => best[b] - best[a])
        .slice(0, top)
        .map((i) => ({ situation: situations[i], score: best[i] }))
}

// "PSA 34:17-18" -> ["PSA 34:17", "PSA 34:18"]
function expandRef(ref) {
    const m = ref.match(/^(\w{3}) (\d+):(\d+)(?:-(\d+))?$/)
    const out = []
    for (let v = Number(m[3]); v <= Number(m[4] || m[3]); v++) out.push(`${m[1]} ${m[2]}:${v}`)
    return out
}

// Only show a second/third situation when it is nearly as close as the best one
const SITUATION_MARGIN = 0.03

export async function ask(ctx, question, { top = 10 } = {}) {
    const q = await embedQuery(ctx.model, question)
    const situations = matchSituations(ctx, q, 3)
    const shown = situations.filter((s, i) => i === 0 || s.score >= situations[0].score - SITUATION_MARGIN)

    const results = []
    const seen = new Set()
    for (const { situation } of shown) {
        for (const ref of situation.verses) {
            if (seen.has(ref)) continue
            seen.add(ref)
            expandRef(ref).forEach((r) => seen.add(r))
            results.push({ ref, source: situation.id, verses: expandRef(ref) })
        }
    }

    const more = search(ctx.index, q, { top: top + results.length })
        .filter((r) => !seen.has(r.ref))
        .slice(0, top)
        .map((r) => ({ ref: r.ref, source: "verse search", verses: [r.ref], score: r.score }))

    return { situations, shown, results, more }
}

// --- CLI ---
if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
    const question = process.argv.slice(2).join(" ")
    if (!question) {
        console.log('Usage: node ask.mjs "describe a situation"')
        process.exit(1)
    }
    const ctx = await loadAll()
    const t = Date.now()
    const { situations, shown, results, more } = await ask(ctx, question)
    console.log(`\n"${question}"  (${Date.now() - t} ms)\n`)
    console.log("Situations: " + situations.map((s) => `${s.situation.id} ${s.score.toFixed(3)}`).join(", "))
    for (const r of results) console.log(`  ${r.ref.padEnd(13)} [${r.source}] ${ctx.textByRef.get(r.verses[0])}`)
    console.log("\nMore results:")
    for (const r of more.slice(0, 5)) console.log(`  ${r.ref.padEnd(13)} ${ctx.textByRef.get(r.ref)}`)
}
