<script lang="ts">
    import { onMount } from "svelte"
    import { openScripture, scriptures } from "../../../stores"
    import { translateText } from "../../../utils/language"
    import Icon from "../../helpers/Icon.svelte"
    import MaterialButton from "../../inputs/MaterialButton.svelte"
    import Loader from "../../main/Loader.svelte"
    import { formatBibleText, loadJsonBible } from "./scripture"
    import { addToServiceList } from "./scriptureEntries"
    import { isModelDownloaded, MODEL_DOWNLOAD_MB, prepareSemanticSearch, semanticSearch, type SemanticPassage, type SemanticResult, BOOK_NAMES } from "./semanticSearch"

    // the text to search for (by meaning) (search runs when it changes), and the Bible to show the verses from
    export let query = ""
    export let bibleId = ""

    type Status = "checking" | "needsDownload" | "downloading" | "ready" | "searching" | "error"
    let status: Status = "checking"
    let progress = 0
    let errorMessage = ""
    let results: SemanticResult | null = null

    // topics (with their usual passages), Bible sections (with their heading) and single verses, in the order the search decided
    type Group = { title: string; subtitle?: string; icon: string; passages: (SemanticPassage & { heading?: string })[] }
    $: groups = getGroups(results)
    function getGroups(result: SemanticResult | null): Group[] {
        if (!result) return []
        const topics: Group[] = result.topics.map((topic) => ({ title: topic.title.en, subtitle: topic.title.sw, icon: "scripture", passages: topic.passages }))
        const sections: Group[] = result.sections.length ? [{ title: translateText("scripture.semantic_passages"), icon: "book", passages: result.sections }] : []
        const verses: Group[] = result.verses.length ? [{ title: translateText("scripture.semantic_verses"), icon: "search", passages: result.verses }] : []
        // same order as orderedPassages() in semanticCore (what the test set measures)
        const bible = result.sectionsFirst ? [...sections, ...verses] : [...verses, ...sections]
        return result.topicsFirst ? [...topics, ...bible] : [...bible, ...topics]
    }

    onMount(async () => {
        status = (await isModelDownloaded()) ? "ready" : "needsDownload"
        if (status === "ready") runSearch(query)
    })

    async function download() {
        status = "downloading"
        progress = 0
        try {
            await prepareSemanticSearch((p) => (progress = p))
            status = "ready"
            runSearch(query)
        } catch (err) {
            console.error(err)
            errorMessage = String((err as any)?.message || err)
            status = "error"
        }
    }

    $: if (status === "ready" || status === "searching") runSearch(query)
    let lastQuery = ""
    let searchId = 0
    async function runSearch(text: string) {
        text = text.trim()
        if (text === lastQuery) return
        lastQuery = text
        results = null
        if (!text) return

        const id = ++searchId
        status = "searching"
        try {
            const matches = await semanticSearch(text)
            if (id !== searchId) return
            results = matches
            status = "ready"
        } catch (err) {
            if (id !== searchId) return
            console.error(err)
            errorMessage = String((err as any)?.message || err)
            status = "error"
        }
    }

    /// VERSE TEXT (from the Bible open in the workspace) ///

    let texts: { [key: string]: { reference: string; text: string } } = {}
    const passageKey = (p: SemanticPassage) => `${bibleId}|${p.book}|${p.chapter}|${p.verses.join(",")}`
    $: if (groups.length) loadTexts(groups, bibleId)
    async function loadTexts(list: Group[], id: string) {
        const passages = list.flatMap((group) => group.passages).filter((p) => !texts[passageKey(p)])
        if (!passages.length) return

        // a collection can't be loaded as one Bible: show the text of the version it currently previews
        const collection = $scriptures[id]?.collection
        const textBibleId = collection ? collection.versions?.[collection.previewIndex || 0] || collection.versions?.[0] || "" : id
        const bible = textBibleId ? await loadJsonBible(textBibleId).catch(() => null) : null
        if (!bible) {
            // no text available: still show the reference instead of "…" forever
            passages.forEach((passage) => (texts[passageKey(passage)] = { reference: fallbackReference(passage), text: "" }))
            return
        }

        // in parallel: online Bibles fetch each chapter over the network
        await Promise.all(
            passages.map(async (passage) => {
                const key = passageKey(passage)
                try {
                    const book = await bible.getBook(passage.book)
                    const chapter = await book.getChapter(passage.chapter)
                    const verses = chapter.data.verses.filter((v: any) => passage.verses.includes(Number(v.number)))
                    const range = passage.verses.length > 1 ? `${passage.verses[0]}-${passage.verses[passage.verses.length - 1]}` : `${passage.verses[0]}`
                    texts[key] = { reference: `${book.name} ${passage.chapter}:${range}`, text: verses.map((v: any) => v.text).join(" ") }
                } catch (err) {
                    texts[key] = { reference: fallbackReference(passage), text: "" }
                }
            })
        )
    }

    const range = (p: SemanticPassage) => (p.verses.length > 1 ? `${p.verses[0]}-${p.verses[p.verses.length - 1]}` : `${p.verses[0]}`)
    // used when the verse text could not be loaded (English book name)
    const fallbackReference = (p: SemanticPassage) => `${BOOK_NAMES[p.book - 1] || p.book} ${p.chapter}:${range(p)}`

    function open(passage: SemanticPassage, play = false) {
        openScripture.set({ book: passage.book, chapter: passage.chapter, verses: [passage.verses], play })
    }

    function add(passage: SemanticPassage) {
        const loaded = texts[passageKey(passage)]
        addToServiceList({ id: bibleId, book: passage.book, chapter: passage.chapter, verse: passage.verses, reference: loaded?.reference || fallbackReference(passage), text: loaded?.text || "" })
    }
</script>

<div class="semantic">
    {#if status === "checking"}
        <Loader />
    {:else if status === "needsDownload"}
        <div class="message">
            <p>{translateText("scripture.semantic_download_info").replace("{}", MODEL_DOWNLOAD_MB.toString())}</p>
            <MaterialButton variant="outlined" icon="download" on:click={download}>{translateText("scripture.semantic_download").replace("{}", MODEL_DOWNLOAD_MB.toString())}</MaterialButton>
        </div>
    {:else if status === "downloading"}
        <div class="message">
            <p>{translateText("scripture.semantic_downloading")} {progress}%</p>
            <div class="bar"><div style="width: {progress}%;" /></div>
        </div>
    {:else if status === "error"}
        <div class="message">
            <p>{translateText("scripture.semantic_error")}</p>
            <p class="small">{errorMessage}</p>
            <MaterialButton variant="outlined" icon="refresh" on:click={download}>{translateText("scripture.semantic_retry")}</MaterialButton>
        </div>
    {:else if !query.trim()}
        <div class="message"><p>{translateText("scripture.semantic_tip")}</p></div>
    {:else if status === "searching" && !results}
        <Loader />
    {:else}
        <div class="list">
            {#each groups as group}
                <p class="topic">
                    <Icon id={group.icon} size={0.9} white />
                    {group.title}
                    {#if group.subtitle}· <span class="sw">{group.subtitle}</span>{/if}
                </p>
                {#each group.passages as passage}
                    {@const loaded = texts[passageKey(passage)]}
                    <!-- click: open in the workspace, double click: show it live -->
                    <div class="passage" on:click={() => open(passage)} on:dblclick={() => open(passage, true)} role="none">
                        <span class="reference">{loaded?.reference || "…"}</span>
                        <span class="text">
                            {#if passage.heading}<span class="heading">{passage.heading}</span>{/if}
                            {@html formatBibleText(loaded?.text || "", true)}
                        </span>
                        <button class="add" title={translateText("scripture.add_to_list")} on:click|stopPropagation={() => add(passage)} on:dblclick|stopPropagation>
                            <Icon id="add" size={0.8} white />
                        </button>
                    </div>
                {/each}
            {/each}
        </div>
        <p class="note">{translateText("scripture.semantic_note")}</p>
    {/if}
</div>

<style>
    .semantic {
        display: flex;
        flex-direction: column;
        height: 42%;
        min-height: 140px;
        border-bottom: 2px solid var(--primary-lighter);
        background-color: var(--primary-darker);
        position: relative;
    }

    .message {
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 10px;
        height: 100%;
        padding: 10px 20px;
        text-align: center;
        opacity: 0.85;
    }
    .small {
        font-size: 0.8em;
        opacity: 0.6;
    }
    .bar {
        width: 260px;
        height: 6px;
        border-radius: 3px;
        background-color: var(--primary-darkest);
        overflow: hidden;
    }
    .bar div {
        height: 100%;
        background-color: var(--secondary);
        transition: width 0.3s;
    }

    .list {
        flex: 1;
        overflow-y: auto;
        padding: 4px 8px;
    }

    .topic {
        display: flex;
        align-items: center;
        gap: 6px;
        padding: 8px 4px 4px;
        font-weight: 600;
    }
    .sw {
        font-weight: normal;
        opacity: 0.7;
    }

    .passage {
        position: relative;
        display: flex;
        gap: 10px;
        align-items: baseline;
        padding: 5px 34px 5px 10px;
        border-radius: 4px;
        cursor: pointer;
    }
    .passage:hover {
        background-color: var(--hover);
    }
    .reference {
        flex-shrink: 0;
        min-width: 130px;
        font-weight: 600;
        color: var(--secondary);
    }
    .text {
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
        opacity: 0.85;
    }
    .text :global(*) {
        display: inline;
    }
    .heading {
        font-weight: 600;
        opacity: 1;
        margin-inline-end: 8px;
    }

    .add {
        position: absolute;
        right: 6px;
        top: 50%;
        transform: translateY(-50%);
        display: none;
        padding: 2px;
        border: none;
        border-radius: 3px;
        background-color: var(--primary-darkest);
        cursor: pointer;
    }
    .passage:hover .add {
        display: flex;
    }

    .note {
        padding: 4px 12px 6px;
        font-size: 0.75em;
        opacity: 0.45;
    }
</style>
