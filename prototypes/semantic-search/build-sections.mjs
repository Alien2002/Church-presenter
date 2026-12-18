// Build the section index for the app's semantic search: every passage under a Bible section heading
// ("The Parable of the Prodigal Son" = Luke 15:11-32), embedded two ways:
// - the heading alone ("query: " prefix: short text matched against short searches)
// - the heading with the section's text ("passage: " prefix, cut off by the model at 512 tokens)
// Sections that run into the next chapter are split at the chapter (the app opens one chapter at a time).
//
// Also writes the plain verse text (for keyword matching), one verse per line in the same order as verses.refs.
//
// Needs: data/engbsb_usfm/*.usfm (https://ebible.org/Scriptures/engbsb_usfm.zip, public domain, has the headings)
//        index/meta.json (verse text, from build-index.mjs)
// Usage: node build-sections.mjs
import fs from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"
import { loadModel } from "./search.mjs"

const DIR = path.dirname(fileURLToPath(import.meta.url))
const USFM_DIR = path.join(DIR, "data", "engbsb_usfm")
const OUT = path.join(DIR, "..", "..", "public", "semantic")
const MODEL = "Xenova/multilingual-e5-small"
const BATCH = 16

// standard USFM book codes in Bible order (index + 1 = book number)
const USFM_BOOKS = "GEN EXO LEV NUM DEU JOS JDG RUT 1SA 2SA 1KI 2KI 1CH 2CH EZR NEH EST JOB PSA PRO ECC SNG ISA JER LAM EZK DAN HOS JOL AMO OBA JON MIC NAM HAB ZEP HAG ZEC MAL MAT MRK LUK JHN ACT ROM 1CO 2CO GAL EPH PHP COL 1TH 2TH 1TI 2TI TIT PHM HEB JAS 1PE 2PE 1JN 2JN 3JN JUD REV".split(" ")

const meta = JSON.parse(fs.readFileSync(path.join(DIR, "index", "meta.json"), "utf8"))
const textByRef = new Map(meta.verses.map((v) => [`${v.book}.${v.chapter}.${v.verse}`, v.text]))

// remove USFM markup: footnotes/cross references entirely, word markers keep their word
function cleanHeading(text) {
    return text
        .replace(/\\f .*?\\f\*/g, "")
        .replace(/\\x .*?\\x\*/g, "")
        .replace(/\\w ([^|\\]*)\|[^\\]*\\w\*/g, "$1")
        .replace(/\\[a-z0-9]+\*?/g, "")
        .replace(/\s+/g, " ")
        .trim()
}

// --- parse headings and the verses under them ---
const sections = []
for (const file of fs.readdirSync(USFM_DIR).filter((f) => f.endsWith(".usfm"))) {
    const lines = fs.readFileSync(path.join(USFM_DIR, file), "utf8").replace(/^﻿/, "").split(/\r?\n/)
    const id = lines.find((l) => l.startsWith("\\id "))?.slice(4, 7)
    const book = USFM_BOOKS.indexOf(id) + 1
    if (!book) continue // front matter, glossary...

    let chapter = 0
    let heading = ""
    let current = null
    for (const line of lines) {
        const c = line.match(/^\\c (\d+)/)
        if (c) {
            chapter = Number(c[1])
            // a section continuing into a new chapter becomes a new part with the same heading
            if (current) heading = heading || current.h
            current = null
            continue
        }

        const s = line.match(/^\\s[12]? (.*)$/)
        if (s) {
            heading = cleanHeading(s[1])
            current = null
            continue
        }

        for (const v of line.matchAll(/\\v (\d+)/g)) {
            const verse = Number(v[1])
            if (!current) {
                if (!heading) continue // verses before a book's first heading: found through verse search
                current = { h: heading, b: book, c: chapter, v: verse, ev: verse }
                sections.push(current)
                heading = ""
            }
            current.ev = verse
        }
    }
}

const missing = sections.filter((s) => !textByRef.has(`${s.b}.${s.c}.${s.v}`))
console.log(`${sections.length} sections (${missing.length} start at a verse not in the verse text)`)
const finalSections = sections.filter((s) => textByRef.has(`${s.b}.${s.c}.${s.v}`))

function sectionText(s) {
    const parts = []
    for (let v = s.v; v <= s.ev; v++) parts.push(textByRef.get(`${s.b}.${s.c}.${v}`) || "")
    return parts.join(" ")
}

// --- embed ---
const model = await loadModel(MODEL)
async function embed(texts, label) {
    let vectors = null
    let dims = 0
    const start = Date.now()
    for (let i = 0; i < texts.length; i += BATCH) {
        const output = await model(texts.slice(i, i + BATCH), { pooling: "mean", normalize: true })
        if (!vectors) {
            dims = output.dims[1]
            vectors = new Float32Array(texts.length * dims)
        }
        vectors.set(output.data, i * dims)
        if ((i / BATCH) % 25 === 0) console.log(`${label}: ${Math.min(i + BATCH, texts.length)}/${texts.length}  ${((Date.now() - start) / 1000).toFixed(0)}s`)
    }
    return { vectors, dims }
}

const heads = await embed(
    finalSections.map((s) => "query: " + s.h),
    "headings"
)
const bodies = await embed(
    finalSections.map((s) => `passage: ${s.h}. ${sectionText(s)}`),
    "sections"
)

const all = new Float32Array(heads.vectors.length + bodies.vectors.length)
all.set(heads.vectors, 0)
all.set(bodies.vectors, heads.vectors.length)

fs.mkdirSync(OUT, { recursive: true })
fs.writeFileSync(path.join(OUT, "sections.f16"), Buffer.from(new Float16Array(all).buffer))
fs.writeFileSync(path.join(OUT, "sections.json"), JSON.stringify({ about: "Berean Standard Bible section headings (public domain). Vectors: all headings, then all sections with their text.", model: MODEL, dims: heads.dims, sections: finalSections }))
fs.writeFileSync(path.join(OUT, "verses.txt"), meta.verses.map((v) => v.text.replace(/\s+/g, " ")).join("\n"))
console.log(`Saved ${finalSections.length} sections and ${meta.verses.length} verse texts to ${OUT}`)
