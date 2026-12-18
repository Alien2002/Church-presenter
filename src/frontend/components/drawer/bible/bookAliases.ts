// Forgiving book name matching for the scripture reference search.
// Lets "Jhn 3:16", "Jhon 3", "1Yoh 1:9", "I John 4", "Mwanzo 1" or "Mt 5 3" resolve
// to the book name of the active Bible, so the regular reference search can take over.

export type BookEntry = { number: number | string; name: string }

// Standard Protestant canon order (book number = index + 1)
const ENGLISH_NAMES = [
    "Genesis", "Exodus", "Leviticus", "Numbers", "Deuteronomy", "Joshua", "Judges", "Ruth", "1 Samuel", "2 Samuel",
    "1 Kings", "2 Kings", "1 Chronicles", "2 Chronicles", "Ezra", "Nehemiah", "Esther", "Job", "Psalms", "Proverbs",
    "Ecclesiastes", "Song of Solomon", "Isaiah", "Jeremiah", "Lamentations", "Ezekiel", "Daniel", "Hosea", "Joel", "Amos",
    "Obadiah", "Jonah", "Micah", "Nahum", "Habakkuk", "Zephaniah", "Haggai", "Zechariah", "Malachi", "Matthew",
    "Mark", "Luke", "John", "Acts", "Romans", "1 Corinthians", "2 Corinthians", "Galatians", "Ephesians", "Philippians",
    "Colossians", "1 Thessalonians", "2 Thessalonians", "1 Timothy", "2 Timothy", "Titus", "Philemon", "Hebrews", "James", "1 Peter",
    "2 Peter", "1 John", "2 John", "3 John", "Jude", "Revelation"
]

// Swahili Union Version (SUV) names
const SWAHILI_NAMES = [
    "Mwanzo", "Kutoka", "Mambo ya Walawi", "Hesabu", "Kumbukumbu la Torati", "Yoshua", "Waamuzi", "Ruthu", "1 Samweli", "2 Samweli",
    "1 Wafalme", "2 Wafalme", "1 Mambo ya Nyakati", "2 Mambo ya Nyakati", "Ezra", "Nehemia", "Esta", "Ayubu", "Zaburi", "Mithali",
    "Mhubiri", "Wimbo Ulio Bora", "Isaya", "Yeremia", "Maombolezo", "Ezekieli", "Danieli", "Hosea", "Yoeli", "Amosi",
    "Obadia", "Yona", "Mika", "Nahumu", "Habakuki", "Sefania", "Hagai", "Zekaria", "Malaki", "Mathayo",
    "Marko", "Luka", "Yohana", "Matendo ya Mitume", "Warumi", "1 Wakorintho", "2 Wakorintho", "Wagalatia", "Waefeso", "Wafilipi",
    "Wakolosai", "1 Wathesalonike", "2 Wathesalonike", "1 Timotheo", "2 Timotheo", "Tito", "Filemoni", "Waebrania", "Yakobo", "1 Petro",
    "2 Petro", "1 Yohana", "2 Yohana", "3 Yohana", "Yuda", "Ufunuo"
]

// Common abbreviations and alternative spellings (English + Swahili), by book number
const EXTRA_ALIASES: { [book: number]: string[] } = {
    1: ["Gen", "Gn", "Ge", "Mwa"],
    2: ["Exo", "Ex", "Exod", "Kut"],
    3: ["Lev", "Lv", "Le", "Walawi", "Law"],
    4: ["Num", "Nm", "Nu", "Hes"],
    5: ["Deut", "Deu", "Dt", "Kumbukumbu", "Kum", "Torati"],
    6: ["Josh", "Jos", "Jsh", "Yos"],
    7: ["Judg", "Jdg", "Jg", "Waam"],
    8: ["Rut", "Ru", "Rth"],
    9: ["1 Sam", "1 Sm", "1 Sa", "1 Sam"],
    10: ["2 Sam", "2 Sm", "2 Sa"],
    11: ["1 Kgs", "1 Ki", "1 Kin", "1 Fal", "1 Waf"],
    12: ["2 Kgs", "2 Ki", "2 Kin", "2 Fal", "2 Waf"],
    13: ["1 Chr", "1 Chron", "1 Ch", "1 Nyakati", "1 Nya"],
    14: ["2 Chr", "2 Chron", "2 Ch", "2 Nyakati", "2 Nya"],
    15: ["Ezr"],
    16: ["Neh", "Ne"],
    17: ["Est", "Esth", "Es"],
    18: ["Jb", "Ayu"],
    19: ["Psalm", "Ps", "Psa", "Pss", "Psm", "Zab"],
    20: ["Prov", "Pro", "Prv", "Pr", "Mit"],
    21: ["Eccl", "Ecc", "Ec", "Qoh", "Ecclesiastes", "Mhu"],
    22: ["Song", "Song of Songs", "Songs", "SOS", "Canticles", "Wimbo", "Wim"],
    23: ["Isa", "Is"],
    24: ["Jer", "Je", "Jr", "Yer"],
    25: ["Lam", "La", "Mao"],
    26: ["Ezek", "Eze", "Ezk", "Eze"],
    27: ["Dan", "Da", "Dn"],
    28: ["Hos", "Ho"],
    29: ["Jl", "Yoe"],
    30: ["Am", "Amo"],
    31: ["Obad", "Ob", "Oba"],
    32: ["Jnh", "Jon"],
    33: ["Mic", "Mc", "Mik"],
    34: ["Nah", "Na"],
    35: ["Hab", "Hb"],
    36: ["Zeph", "Zep", "Zp", "Sef"],
    37: ["Hag", "Hg"],
    38: ["Zech", "Zec", "Zc", "Zek"],
    39: ["Mal", "Ml"],
    40: ["Matt", "Mat", "Mt", "Mth", "Math"],
    41: ["Mrk", "Mk", "Mr", "Mar"],
    42: ["Luk", "Lk", "Lu"],
    43: ["Jhn", "Jn", "Joh", "Yoh"],
    44: ["Act", "Ac", "Matendo", "Mdo"],
    45: ["Rom", "Ro", "Rm", "Rum"],
    46: ["1 Cor", "1 Co", "1 Kor", "1 Ko"],
    47: ["2 Cor", "2 Co", "2 Kor", "2 Ko"],
    48: ["Gal", "Ga", "Gl", "Gal"],
    49: ["Eph", "Ephes", "Efe", "Ef"],
    50: ["Phil", "Php", "Pp", "Flp", "Fil"],
    51: ["Col", "Kol", "Ko"],
    52: ["1 Thess", "1 Thes", "1 Th", "1 The"],
    53: ["2 Thess", "2 Thes", "2 Th", "2 The"],
    54: ["1 Tim", "1 Ti", "1 Tm"],
    55: ["2 Tim", "2 Ti", "2 Tm"],
    56: ["Tit", "Ti"],
    57: ["Philem", "Phm", "Phlm", "Flm", "File"],
    58: ["Heb", "He", "Ebr", "Wae"],
    59: ["Jas", "Jm", "Jms", "Yak"],
    60: ["1 Pet", "1 Pe", "1 Pt", "1 Pd"],
    61: ["2 Pet", "2 Pe", "2 Pt", "2 Pd"],
    62: ["1 Jn", "1 Jhn", "1 Joh", "1 Yoh"],
    63: ["2 Jn", "2 Jhn", "2 Joh", "2 Yoh"],
    64: ["3 Jn", "3 Jhn", "3 Joh", "3 Yoh"],
    65: ["Jd", "Yud"],
    66: ["Rev", "Re", "Rv", "Revelations", "Apocalypse", "Ufu", "Uf"]
}

/** Lowercase, strip diacritics/punctuation/spaces and turn ordinals (I, II, First, 1st…) into digits. */
export function normalizeBookKey(value: string): string {
    let text = value
        .normalize("NFD")
        .replace(/\p{Diacritic}/gu, "")
        .toLowerCase()
        .replace(/[.'`’]/g, "")
        .trim()

    text = text
        .replace(/^(first|1st|kwanza)\s*/, "1 ")
        .replace(/^(second|2nd|pili)\s*/, "2 ")
        .replace(/^(third|3rd|tatu)\s*/, "3 ")
        .replace(/^iii\s+/, "3 ")
        .replace(/^ii\s+/, "2 ")
        .replace(/^i\s+/, "1 ")

    return text.replace(/\s+/g, "")
}

type AliasIndex = { key: string; book: number }[]

let cachedIndex: { source: unknown; extra: unknown; index: AliasIndex } | null = null

function buildIndex(books: BookEntry[], extraNames: string[] = []): AliasIndex {
    if (cachedIndex && cachedIndex.source === books && cachedIndex.extra === extraNames) return cachedIndex.index

    const seen = new Set<string>()
    const index: AliasIndex = []
    const add = (name: string | undefined, book: number) => {
        if (!name || !book) return
        const key = normalizeBookKey(name)
        if (!key || seen.has(key + "|" + book)) return
        seen.add(key + "|" + book)
        index.push({ key, book })
    }

    books.forEach((book, i) => {
        add(book.name, Number(book.number))
        add(extraNames[i], Number(book.number))
    })
    ENGLISH_NAMES.forEach((name, i) => add(name, i + 1))
    SWAHILI_NAMES.forEach((name, i) => add(name, i + 1))
    Object.entries(EXTRA_ALIASES).forEach(([book, names]) => names.forEach((name) => add(name, Number(book))))

    cachedIndex = { source: books, extra: extraNames, index }
    return index
}

/** Optimal string alignment distance (Levenshtein + adjacent transpositions). */
function editDistance(a: string, b: string): number {
    const d: number[][] = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)])
    for (let j = 1; j <= b.length; j++) d[0][j] = j

    for (let i = 1; i <= a.length; i++) {
        for (let j = 1; j <= b.length; j++) {
            const cost = a[i - 1] === b[j - 1] ? 0 : 1
            d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost)
            if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1)
        }
    }
    return d[a.length][b.length]
}

function uniqueBook(entries: AliasIndex): number | null {
    const numbers = new Set(entries.map((a) => a.book))
    return numbers.size === 1 ? entries[0].book : null
}

/**
 * Find the book number for a typed book name, or null when nothing (or more than one book) matches.
 * `complete` means the user has finished the name (a chapter or a space follows it):
 * only then may a short abbreviation that is also the start of another book ("Mat" / "Matendo") win, or a typo be corrected.
 */
export function findBookNumber(bookText: string, books: BookEntry[], extraNames: string[] = [], complete = true): number | null {
    const key = normalizeBookKey(bookText)
    if (key.replace(/\d/g, "").length < 2) return null

    const index = buildIndex(books, extraNames)

    // 1. exact name or abbreviation
    const exact = index.filter((a) => a.key === key)
    if (exact.length && complete) return uniqueBook(exact)

    // 2. unique start of a name ("Wakol" -> Wakolosai)
    const prefix = index.filter((a) => a.key.startsWith(key))
    if (prefix.length) return uniqueBook(prefix)
    if (!complete) return null

    // 3. small typo ("Jhon", "Philipians", "Revalation")
    const letters = key.replace(/\d/g, "").length
    if (letters < 4) return null
    const maxDistance = letters >= 7 ? 2 : 1
    let best = Infinity
    let bestMatches: AliasIndex = []
    for (const entry of index) {
        // numbered books must keep their number ("1Jhon" should not match "John")
        if (/^\d/.test(key) !== /^\d/.test(entry.key)) continue
        // only correct typos against longer names, not short abbreviations ("Jhon" is not "Jon")
        if (entry.key.replace(/\d/g, "").length < 4) continue
        const distance = editDistance(key, entry.key)
        if (distance > maxDistance || distance > best) continue
        if (distance < best) {
            best = distance
            bestMatches = []
        }
        bestMatches.push(entry)
    }
    return bestMatches.length ? uniqueBook(bestMatches) : null
}

// book text, then (optional) chapter/verse part starting at the first digit after the name
const REFERENCE_REGEX = /^\s*((?:[1-3]\.?\s*|(?:iii|ii|i|first|second|third|1st|2nd|3rd|kwanza|pili|tatu)\s+)?\p{L}[\p{L}\s'’.]*?)\s*(\d.*)?$/iu

/** Make "3 16" / "3.16" into "3:16" so the reference search can read it. */
function normalizeChapterVerse(rest: string): string {
    return rest.replace(/^(\d+)\s*(?:\.|\s)\s*(\d)/, "$1:$2")
}

/**
 * Rewrite a typed reference so its book part uses the active Bible's book name.
 * Returns null when nothing should change (the regular search already understands it, or no book was found).
 */
export function resolveReferenceInput(input: string, books: BookEntry[] | null | undefined, extraNames: string[] = []): string | null {
    if (!input?.trim() || !books?.length) return null
    // leave multi-reference input ("John 3:16; 4:1") to the existing parser, apart from its first book
    const [first, ...others] = input.split(";")

    const match = first.match(REFERENCE_REGEX)
    if (!match) return null
    const bookText = match[1].trim()
    const rest = (match[2] || "").trim()

    const complete = !!rest || /\s$/.test(first)
    const bookNumber = findBookNumber(bookText, books, extraNames, complete)
    if (!bookNumber) return null

    const canonical = books.find((a) => Number(a.number) === bookNumber)?.name
    if (!canonical) return null

    const normalizedRest = normalizeChapterVerse(rest)
    // keep a trailing space typed after a chapter, so the search can add ":" itself
    const trailing = rest && /\s$/.test(first) ? " " : ""
    let result = normalizedRest ? `${canonical} ${normalizedRest}${trailing}` : canonical
    if (others.length) result += ";" + others.join(";")

    return result === input ? null : result
}

/**
 * True while the user is still typing a book name that could be the start of more than one book
 * (e.g. "Y" or "Yo": Yohana, Yoshua, Yona, Yoeli...). The search should then wait for more letters
 * instead of letting the Bible's own (English-only) book search guess and lock the input.
 */
export function isAmbiguousBookPrefix(input: string, books: BookEntry[] | null | undefined, extraNames: string[] = []): boolean {
    if (!books?.length) return false
    // only a bare book name being typed: no chapter number yet, no trailing space
    if (/\d\s*$|\d.*\d|\s$/.test(input) || !/\p{L}/u.test(input)) return false
    if (/\d/.test(input.replace(/^\s*[1-3]\.?\s*/, ""))) return false

    const key = normalizeBookKey(input)
    if (!key) return false

    const candidates = new Set<number>()
    for (const entry of buildIndex(books, extraNames)) {
        if (entry.key.startsWith(key)) candidates.add(entry.book)
        if (candidates.size > 1) return true
    }
    return false
}
