// Export the verse index (built by build-index.mjs) for the app's semantic search.
// Writes public/semantic/verses.f16 (float16 vectors, verse order) and verses.refs (3 bytes per verse: book, chapter, verse).
// float16 instead of int8: int8 changed the top 5 results for 9 of 20 test questions (see README).
//
// Usage: node export-verses.mjs
import fs from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"

const DIR = path.dirname(fileURLToPath(import.meta.url))
const OUT = path.join(DIR, "..", "..", "public", "semantic")

const meta = JSON.parse(fs.readFileSync(path.join(DIR, "index", "meta.json"), "utf8"))
const buf = fs.readFileSync(path.join(DIR, "index", "vectors.f32"))
const f32 = new Float32Array(buf.buffer, buf.byteOffset, buf.byteLength / 4)
if (f32.length !== meta.count * meta.dims) throw new Error("Vector count does not match meta.json")

const f16 = new Float16Array(f32)

const refs = new Uint8Array(meta.count * 3)
meta.verses.forEach((v, i) => {
    if (v.book > 255 || v.chapter > 255 || v.verse > 255) throw new Error("Reference too large for one byte")
    refs.set([v.book, v.chapter, v.verse], i * 3)
})

// quality check: the float16 copy should rank the same verses as float32
const queries = [0, 5000, 12000, 20000, 30000].map((r) => f32.subarray(r * meta.dims, (r + 1) * meta.dims))
let same = 0
for (const q of queries) {
    const top = (vectors) => {
        const scores = new Float32Array(meta.count)
        for (let r = 0; r < meta.count; r++) {
            let dot = 0
            for (let d = 0; d < meta.dims; d++) dot += q[d] * vectors[r * meta.dims + d]
            scores[r] = dot
        }
        return Array.from(scores.keys()).sort((a, b) => scores[b] - scores[a]).slice(0, 10).join(",")
    }
    if (top(f32) === top(f16)) same++
}
console.log(`float16 top 10 identical to float32 for ${same}/${queries.length} test vectors`)

fs.mkdirSync(OUT, { recursive: true })
fs.writeFileSync(path.join(OUT, "verses.f16"), Buffer.from(f16.buffer))
fs.writeFileSync(path.join(OUT, "verses.refs"), Buffer.from(refs.buffer))
console.log(`${meta.count} verses × ${meta.dims} → ${(f16.byteLength / 1e6).toFixed(1)} MB vectors + ${(refs.byteLength / 1e3).toFixed(0)} KB references (${meta.source})`)
