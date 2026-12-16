// Semantic Bible search over the prototype index.
// Usage: node search.mjs "someone grieving the loss of a parent" [--top 10] [--int8]
import { pipeline } from "@huggingface/transformers"
import fs from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"

const DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), "index")

export async function loadIndex() {
    const meta = JSON.parse(fs.readFileSync(path.join(DIR, "meta.json"), "utf8"))
    const readF32 = (file) => {
        const buf = fs.readFileSync(path.join(DIR, file))
        return new Float32Array(buf.buffer, buf.byteOffset, buf.byteLength / 4)
    }
    const i8buf = fs.readFileSync(path.join(DIR, "vectors.i8"))
    return {
        meta,
        f32: readF32("vectors.f32"),
        i8: new Int8Array(i8buf.buffer, i8buf.byteOffset, i8buf.byteLength),
        scales: readF32("scales.f32")
    }
}

export async function loadModel(modelId) {
    return pipeline("feature-extraction", modelId, { dtype: "q8" })
}

// Optional template so the question asks for verses that respond to the situation, not verses that describe it
export const QUERY_TEMPLATE = process.env.QUERY_TEMPLATE || "{q}"

export async function embedQuery(model, text) {
    const out = await model("query: " + QUERY_TEMPLATE.replace("{q}", text), { pooling: "mean", normalize: true })
    return out.data
}

/** Brute-force cosine similarity (vectors are normalized), returns top results. */
export function search(index, queryVector, { top = 10, int8 = false } = {}) {
    const { meta, f32, i8, scales } = index
    const { dims, count } = meta
    const scores = new Float32Array(count)

    for (let r = 0; r < count; r++) {
        let dot = 0
        const base = r * dims
        if (int8) {
            for (let d = 0; d < dims; d++) dot += queryVector[d] * i8[base + d]
            dot /= scales[r]
        } else {
            for (let d = 0; d < dims; d++) dot += queryVector[d] * f32[base + d]
        }
        scores[r] = dot
    }

    // pick top results, skipping verses right next to an already picked one (same passage)
    const order = Array.from(scores.keys()).sort((a, b) => scores[b] - scores[a])
    const picked = []
    for (const r of order) {
        const v = meta.verses[r]
        const nearby = picked.some((p) => {
            const pv = meta.verses[p]
            return pv.book === v.book && pv.chapter === v.chapter && Math.abs(pv.verse - v.verse) <= 2
        })
        if (nearby) continue
        picked.push(r)
        if (picked.length >= top) break
    }

    return picked.map((r) => ({ ...meta.verses[r], score: scores[r], ref: formatRef(meta, meta.verses[r]) }))
}

export function formatRef(meta, v) {
    return `${meta.books[v.book - 1]} ${v.chapter}:${v.verse}`
}

// --- CLI ---
if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
    const args = process.argv.slice(2)
    const topIdx = args.indexOf("--top")
    const top = topIdx > -1 ? Number(args[topIdx + 1]) : 10
    const int8 = args.includes("--int8")
    const query = args.filter((a, i) => !a.startsWith("--") && args[i - 1] !== "--top").join(" ")
    if (!query) {
        console.log('Usage: node search.mjs "describe a situation" [--top 10] [--int8]')
        process.exit(1)
    }

    const index = await loadIndex()
    const model = await loadModel(index.meta.model)
    const t = Date.now()
    const q = await embedQuery(model, query)
    const results = search(index, q, { top, int8 })
    console.log(`\n"${query}"  (${Date.now() - t} ms)\n`)
    for (const r of results) console.log(`${r.score.toFixed(3)}  ${r.ref.padEnd(10)} ${r.text}`)
}
