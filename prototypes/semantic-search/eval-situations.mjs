// Evaluate the combined search (situations + verse fallback).
// Part A: the same 20 questions as eval.mjs (to compare with plain verse search).
// Part B: 24 new everyday questions, worded differently from the situation descriptions.
// A question passes when the top matched situation is one of the acceptable ones.
import fs from "node:fs"
import { ask, loadAll } from "./ask.mjs"

const A = [
    ["en", "I am anxious and worried about the future", ["anxiety", "future-plans"]],
    ["en", "someone grieving the death of a parent", ["grief-parent", "grief-general", "funeral"]],
    ["en", "afraid of losing my job and not having enough money", ["job-loss", "money-need"]],
    ["en", "struggling to forgive someone who hurt me", ["forgiveness-others"]],
    ["en", "feeling lonely and abandoned by everyone", ["loneliness", "rejection"]],
    ["en", "a young couple getting married", ["marriage-wedding"]],
    ["en", "a sick person who needs healing", ["sickness"]],
    ["en", "feeling guilty and ashamed about my sins", ["shame-guilt", "repentance"]],
    ["en", "giving thanks to God for a good harvest", ["harvest"]],
    ["en", "a young person deciding about their future", ["future-plans", "guidance", "youth"]],
    ["en", "tired and exhausted, I need rest", ["rest-weary"]],
    ["en", "dedicating a newborn baby to God", ["child-dedication"]],
    ["sw", "Nina wasiwasi kuhusu kesho", ["anxiety"]],
    ["sw", "Mtu amefiwa na mama yake", ["grief-parent", "grief-general", "funeral"]],
    ["sw", "Nimepoteza kazi na sina pesa", ["job-loss", "money-need"]],
    ["sw", "Siwezi kumsamehe mtu aliyeniumiza", ["forgiveness-others"]],
    ["sw", "Najisikia mpweke na nimeachwa", ["loneliness", "rejection"]],
    ["sw", "Harusi ya vijana wawili", ["marriage-wedding"]],
    ["sw", "Mgonjwa anahitaji uponyaji", ["sickness"]],
    ["sw", "Nimechoka sana, nahitaji pumziko", ["rest-weary"]]
]

const B = [
    ["en", "my dad died yesterday and I can't stop crying", ["grief-parent", "grief-general"]],
    ["en", "the doctors say my aunt has cancer and won't recover", ["terminal-illness", "sickness"]],
    ["en", "I've been unemployed for six months", ["job-loss", "money-need"]],
    ["en", "my husband cheated on me", ["marriage-trouble", "betrayal"]],
    ["en", "our son leaves for university next month", ["future-plans", "graduation", "travel", "moving", "youth"]],
    ["en", "we are opening a small shop", ["business"]],
    ["en", "the river flooded and destroyed our homes", ["disaster"]],
    ["en", "a student failed her exams again", ["failure", "exams"]],
    ["en", "the Sunday before the presidential election", ["government"]],
    ["en", "I keep drinking even though I promised to stop", ["addiction"]],
    ["en", "people at work are spreading rumours about me", ["gossip-tongue", "enemies"]],
    ["en", "a widow raising small children alone", ["widows-orphans", "grief-spouse"]],
    ["en", "we have been married for 25 years today", ["anniversary"]],
    ["en", "the choir is leading a night of praise", ["worship"]],
    ["en", "first Sunday of January", ["new-year"]],
    ["en", "a man wants to give his life to Jesus", ["salvation"]],
    ["sw", "Baba yangu amefariki jana", ["grief-parent", "grief-general"]],
    ["sw", "Biashara yangu imefilisika", ["money-need", "failure", "business"]],
    ["sw", "Mke wangu ni mgonjwa sana hospitalini", ["sickness", "hospital"]],
    ["sw", "Tunasherehekea Pasaka", ["easter"]],
    ["sw", "Vijana wanaingia kwenye madawa ya kulevya", ["addiction", "youth"]],
    ["sw", "Watoto wanaanza shule mwaka huu", ["children", "exams"]],
    ["sw", "Ninaogopa usiku, naota ndoto mbaya", ["sleep-night", "fear"]],
    ["sw", "Kanisa letu limegawanyika", ["unity"]]
]

const ctx = await loadAll()
let report = "# Situations search — results\n\n"
const summaryLines = []

for (const [name, questions] of [["A: original 20 questions", A], ["B: 24 new questions", B]]) {
    const stats = { en: [0, 0, 0], sw: [0, 0, 0] } // [questions, top-1 correct, correct within top 3]
    report += `## ${name}\n\n| Lang | Question | Top situations | Result |\n|---|---|---|---|\n`

    for (const [lang, question, ok] of questions) {
        const { situations } = await ask(ctx, question)
        const ids = situations.map((s) => s.situation.id)
        const rank = ids.findIndex((id) => ok.includes(id))
        stats[lang][0]++
        if (rank === 0) stats[lang][1]++
        if (rank > -1) stats[lang][2]++
        const mark = rank === 0 ? "✓" : rank > 0 ? `~ (#${rank + 1})` : "✗"
        console.log(`[${lang}] ${mark.padEnd(7)} ${question}  →  ${situations.map((s) => `${s.situation.id} ${s.score.toFixed(3)}`).join(", ")}`)
        report += `| ${lang} | ${question} | ${situations.map((s) => `${s.situation.id} (${s.score.toFixed(2)})`).join(", ")} | ${mark} |\n`
    }

    const line = (l) => `${l === "en" ? "English" : "Swahili"}: ${stats[l][1]}/${stats[l][0]} best match correct, ${stats[l][2]}/${stats[l][0]} within top 3`
    summaryLines.push(`${name}\n  ${line("en")}\n  ${line("sw")}`)
    report += "\n"
}

const summary = summaryLines.join("\n")
console.log("\n" + summary)
fs.writeFileSync("results-situations.md", report.replace("\n\n", `\n\n\`\`\`\n${summary}\n\`\`\`\n\n`))
console.log("\nFull results written to results-situations.md")
