// Build an offline semantic index of the Bible (prototype).
// Each verse is embedded together with its neighbours (previous + next verse in the same chapter),
// so short verses still carry enough meaning. Vectors are stored per verse reference.
//
// Usage: node build-index.mjs [--limit N]
import { pipeline } from "@huggingface/transformers"
import fs from "node:fs"
import path from "node:path"

const MODEL = "Xenova/multilingual-e5-small"
const SOURCE = "data/engbsb/engbsb_vpl.txt"
const OUT_DIR = "index"
const BATCH = 32

const limitArg = process.argv.indexOf("--limit")
const LIMIT = limitArg > -1 ? Number(process.argv[limitArg + 1]) : Infinity

// --- parse "GEN 1:1 text" lines ---
const BOOKS = "GEN EXO LEV NUM DEU JOS JDG RUT 1SA 2SA 1KI 2KI 1CH 2CH EZR NEH EST JOB PSA PRO ECC SOL ISA JER LAM EZE DAN HOS JOE AMO OBA JON MIC NAH HAB ZEP HAG ZEC MAL MAT MAR LUK JOH ACT ROM 1CO 2CO GAL EPH PHI COL 1TH 2TH 1TI 2TI TIT PHM HEB JAM 1PE 2PE 1JO 2JO 3JO JUD REV".split(" ")

const verses = []
for (const line of fs.readFileSync(SOURCE, "utf8").split(/\r?\n/)) {
    const m = line.match(/^(\w{3}) (\d+):(\d+) (.*)$/)
    if (!m) continue
    const book = BOOKS.indexOf(m[1]) + 1
    if (!book) throw new Error("Unknown book " + m[1])
    verses.push({ book, chapter: Number(m[2]), verse: Number(m[3]), text: m[4].trim() })
}
console.log(`Parsed ${verses.length} verses`)

const count = Math.min(verses.length, LIMIT)

function windowText(i) {
    const v = verses[i]
    const parts = []
    for (const j of [i - 1, i, i + 1]) {
        const n = verses[j]
        if (n && n.book === v.book && n.chapter === v.chapter) parts.push(n.text)
    }
    return "passage: " + parts.join(" ")
}

// --- embed ---
console.log(`Loading ${MODEL} (first run downloads ~120 MB)…`)
const embed = await pipeline("feature-extraction", MODEL, { dtype: "q8" })

let dims = 0
let vectors = null
const start = Date.now()
for (let i = 0; i < count; i += BATCH) {
    const texts = []
    for (let j = i; j < Math.min(i + BATCH, count); j++) texts.push(windowText(j))

    const output = await embed(texts, { pooling: "mean", normalize: true })
    if (!vectors) {
        dims = output.dims[1]
        vectors = new Float32Array(count * dims)
    }
    vectors.set(output.data, i * dims)

    if ((i / BATCH) % 20 === 0 || i + BATCH >= count) {
        const done = Math.min(i + BATCH, count)
        const secs = (Date.now() - start) / 1000
        const eta = ((count - done) * secs) / done
        console.log(`${done}/${count} verses  ${secs.toFixed(0)}s elapsed  ~${eta.toFixed(0)}s left`)
    }
}

// --- save: float32 vectors + compact int8 copy (to measure size/quality trade-off) ---
fs.mkdirSync(OUT_DIR, { recursive: true })
fs.writeFileSync(path.join(OUT_DIR, "vectors.f32"), Buffer.from(vectors.buffer))

// int8 with one scale per vector (value = int8 / scale)
const int8 = new Int8Array(vectors.length)
const scales = new Float32Array(count)
for (let r = 0; r < count; r++) {
    let maxAbs = 0
    for (let d = 0; d < dims; d++) maxAbs = Math.max(maxAbs, Math.abs(vectors[r * dims + d]))
    const scale = maxAbs ? 127 / maxAbs : 1
    scales[r] = scale
    for (let d = 0; d < dims; d++) int8[r * dims + d] = Math.round(vectors[r * dims + d] * scale)
}
fs.writeFileSync(path.join(OUT_DIR, "vectors.i8"), Buffer.from(int8.buffer))
fs.writeFileSync(path.join(OUT_DIR, "scales.f32"), Buffer.from(scales.buffer))

fs.writeFileSync(
    path.join(OUT_DIR, "meta.json"),
    JSON.stringify({ model: MODEL, dims, count, source: "Berean Standard Bible (public domain)", books: BOOKS, verses: verses.slice(0, count) })
)

console.log(`Done in ${((Date.now() - start) / 1000).toFixed(0)}s → ${OUT_DIR}/ (${count} × ${dims})`)
