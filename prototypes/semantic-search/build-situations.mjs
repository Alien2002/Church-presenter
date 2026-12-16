// Embed every description phrase (English + Swahili) of situations.json.
// Takes seconds, so it can be rebuilt whenever a church edits the table.
import fs from "node:fs"
import { loadModel } from "./search.mjs"

const MODEL = "Xenova/multilingual-e5-small"
const { situations } = JSON.parse(fs.readFileSync("situations.json", "utf8"))

const phrases = []
for (const [i, s] of situations.entries()) {
    for (const text of [...s.en, ...s.sw]) phrases.push({ situation: i, text })
}

const model = await loadModel(MODEL)
const start = Date.now()
// short text ↔ short text: e5 recommends the "query: " prefix on both sides
const output = await model(phrases.map((p) => "query: " + p.text), { pooling: "mean", normalize: true })
const dims = output.dims[1]

fs.mkdirSync("index", { recursive: true })
fs.writeFileSync("index/situations.f32", Buffer.from(new Float32Array(output.data).buffer))
fs.writeFileSync("index/situations.json", JSON.stringify({ model: MODEL, dims, phrases }))
console.log(`${situations.length} situations, ${phrases.length} phrases embedded in ${Date.now() - start} ms`)
