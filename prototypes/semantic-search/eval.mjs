// Evaluate the prototype with real "describe a situation" questions (English + Swahili).
// A question counts as a hit when a verse pastors commonly use for it appears in the top 5 / top 10.
// Writes results.md with every query's top results.
import fs from "node:fs"
import { embedQuery, loadIndex, loadModel, search } from "./search.mjs"

const SETS = {
    anxiety: "PHI 4:6-7; MAT 6:25-34; 1PE 5:7; ISA 41:10; JOH 14:27; PSA 55:22",
    grief: "JOH 11:25-26; 2CO 1:3-4; PSA 34:18; REV 21:4; 1TH 4:13-18; MAT 5:4; JOH 14:1-3; PSA 23:4",
    provision: "MAT 6:25-34; PHI 4:19; HEB 13:5; PSA 37:25; PSA 23:1; LUK 12:22-31",
    forgiveness: "MAT 6:14-15; MAT 18:21-35; EPH 4:31-32; COL 3:13; LUK 6:37; MAR 11:25",
    loneliness: "DEU 31:6-8; HEB 13:5; PSA 27:10; MAT 28:20; ISA 41:10; PSA 68:6; JOS 1:9",
    marriage: "GEN 2:18-24; EPH 5:22-33; 1CO 13:4-7; ECC 4:9-12; MAT 19:4-6; PRO 18:22",
    healing: "JAM 5:14-16; JER 17:14; ISA 53:5; PSA 103:2-3; PSA 41:3; EXO 15:26; 3JO 1:2",
    guilt: "1JO 1:9; ROM 8:1; PSA 51:1-19; ISA 1:18; PSA 103:12; PSA 32:1-5",
    harvest: "PSA 65:9-13; PSA 67:6; 2CO 9:6-11; DEU 16:13-15; LEV 23:9-22; JOE 2:23-26; GEN 8:22",
    future: "JER 29:11; PRO 3:5-6; ECC 12:1; 1TI 4:12; PSA 32:8; PRO 16:3,9",
    rest: "MAT 11:28-30; ISA 40:28-31; PSA 23:2-3; PSA 62:1-2; EXO 33:14",
    child: "PSA 127:3-5; 1SA 1:27-28; PSA 139:13-16; MAR 10:13-16; PRO 22:6; MAT 19:14"
}

const QUESTIONS = [
    ["en", "I am anxious and worried about the future", "anxiety"],
    ["en", "someone grieving the death of a parent", "grief"],
    ["en", "afraid of losing my job and not having enough money", "provision"],
    ["en", "struggling to forgive someone who hurt me", "forgiveness"],
    ["en", "feeling lonely and abandoned by everyone", "loneliness"],
    ["en", "a young couple getting married", "marriage"],
    ["en", "a sick person who needs healing", "healing"],
    ["en", "feeling guilty and ashamed about my sins", "guilt"],
    ["en", "giving thanks to God for a good harvest", "harvest"],
    ["en", "a young person deciding about their future", "future"],
    ["en", "tired and exhausted, I need rest", "rest"],
    ["en", "dedicating a newborn baby to God", "child"],
    ["sw", "Nina wasiwasi kuhusu kesho", "anxiety"],
    ["sw", "Mtu amefiwa na mama yake", "grief"],
    ["sw", "Nimepoteza kazi na sina pesa", "provision"],
    ["sw", "Siwezi kumsamehe mtu aliyeniumiza", "forgiveness"],
    ["sw", "Najisikia mpweke na nimeachwa", "loneliness"],
    ["sw", "Harusi ya vijana wawili", "marriage"],
    ["sw", "Mgonjwa anahitaji uponyaji", "healing"],
    ["sw", "Nimechoka sana, nahitaji pumziko", "rest"]
]

// "PHI 4:6-7; PRO 16:3,9" -> Set of "PHI 4:6", "PHI 4:7", ...
function expand(refs) {
    const set = new Set()
    for (const part of refs.split(";").map((a) => a.trim())) {
        const [, book, chapter, verses] = part.match(/^(\w+) (\d+):(.+)$/)
        for (const piece of verses.split(",")) {
            const [a, b] = piece.split("-").map(Number)
            for (let v = a; v <= (b || a); v++) set.add(`${book} ${chapter}:${v}`)
        }
    }
    return set
}

const index = await loadIndex()
const model = await loadModel(index.meta.model)
console.log(`Index: ${index.meta.count} verses × ${index.meta.dims} dims (${index.meta.model})\n`)

let report = `# Semantic search prototype — results\n\nModel: \`${index.meta.model}\` (q8) · Index: ${index.meta.count} verses, BSB · ${new Date().toISOString().slice(0, 10)}\n\n`
const summary = { en: { q: 0, top5: 0, top10: 0 }, sw: { q: 0, top5: 0, top10: 0 } }
let int8Agree = 0
const times = []

for (const [lang, question, setName] of QUESTIONS) {
    const expected = expand(SETS[setName])
    const t = Date.now()
    const q = await embedQuery(model, question)
    const embedMs = Date.now() - t
    const t2 = Date.now()
    const results = search(index, q, { top: 10 })
    const searchMs = Date.now() - t2
    times.push({ embedMs, searchMs })

    const int8Results = search(index, q, { top: 10, int8: true })
    if (int8Results.slice(0, 5).map((a) => a.ref).join() === results.slice(0, 5).map((a) => a.ref).join()) int8Agree++

    const hitRank = results.findIndex((r) => expected.has(r.ref))
    summary[lang].q++
    if (hitRank > -1 && hitRank < 5) summary[lang].top5++
    if (hitRank > -1) summary[lang].top10++

    const mark = hitRank === -1 ? "✗ miss" : `✓ rank ${hitRank + 1}`
    console.log(`[${lang}] ${mark.padEnd(9)} ${question}`)

    report += `## [${lang}] ${question}\n\nExpected topic: *${setName}* — ${mark}\n\n| # | Score | Ref | Text |\n|---|---|---|---|\n`
    results.forEach((r, i) => {
        const hit = expected.has(r.ref) ? " ✓" : ""
        report += `| ${i + 1} | ${r.score.toFixed(3)} | ${r.ref}${hit} | ${r.text.replace(/\|/g, "/")} |\n`
    })
    report += "\n"
}

const avg = (k) => (times.reduce((s, a) => s + a[k], 0) / times.length).toFixed(0)
const line = (lang) => `${summary[lang].top5}/${summary[lang].q} in top 5, ${summary[lang].top10}/${summary[lang].q} in top 10`
const summaryText = `English: ${line("en")}\nSwahili: ${line("sw")}\nAvg time: embed question ${avg("embedMs")} ms + search ${avg("searchMs")} ms\nint8 index gives the same top 5 for ${int8Agree}/${QUESTIONS.length} questions`

console.log("\n" + summaryText)
report = report.replace("\n\n", `\n\n\`\`\`\n${summaryText}\n\`\`\`\n\n`)
fs.writeFileSync("results.md", report)
console.log("\nFull results written to results.md")
