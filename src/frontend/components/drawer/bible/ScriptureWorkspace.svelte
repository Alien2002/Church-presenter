<script lang="ts">
    import { onMount } from "svelte"
    import type { DropdownOptions } from "../../../../types/Input"
    import { drawerTabsData, scriptures, scriptureWorkspace, special } from "../../../stores"
    import { translateText } from "../../../utils/language"
    import { setDrawerTabData } from "../../helpers/historyHelpers"
    import Icon from "../../helpers/Icon.svelte"
    import MaterialButton from "../../inputs/MaterialButton.svelte"
    import MaterialDropdown from "../../inputs/MaterialDropdown.svelte"
    import Scripture from "./Scripture.svelte"
    import SemanticResults from "./SemanticResults.svelte"

    // the Bible (or collection) chosen here is the same one the drawer's Scripture tab uses
    $: activeBible = $drawerTabsData.scripture?.activeSubTab || ""
    $: if (!activeBible || !$scriptures[activeBible]) selectFirstBible()
    function selectFirstBible() {
        const first = Object.entries($scriptures)
            .filter(([_id, a]) => !a.collection)
            .sort(([_a, a], [_b, b]) => (b.favorite ? 1 : 0) - (a.favorite ? 1 : 0))[0]
        const id = first?.[0] || Object.keys($scriptures)[0]
        if (id && id !== activeBible) setDrawerTabData("scripture", id)
    }

    $: bibleOptions = getBibleOptions($scriptures)
    function getBibleOptions(list: typeof $scriptures): DropdownOptions {
        return Object.entries(list)
            .map(([id, a]) => ({ value: id, label: (a.customName || a.name || id) + (a.collection ? ` (${a.collection.versions?.length || 0})` : ""), sort: (a.favorite ? "0" : a.collection ? "1" : a.api ? "3" : "2") + (a.customName || a.name || "") }))
            .sort((a, b) => a.sort.localeCompare(b.sort))
            .map(({ value, label }) => ({ value, label }))
    }

    // COMPARE: a second Bible under each verse (remembered in the settings)
    $: compareBibleId = $special.scriptureCompare && $scriptures[$special.scriptureCompare] ? $special.scriptureCompare : ""
    $: compareOptions = [{ value: "", label: translateText("scripture.compare_none") }, ...bibleOptions.filter((a) => a.value !== activeBible && !$scriptures[a.value]?.collection)]
    function setCompare(id: string) {
        special.update((a) => ({ ...a, scriptureCompare: id }))
    }

    // SEARCH MODE: a reference ("Yoh 3 16") or by meaning ("my father died", "God's faithfulness")
    let mode: "reference" | "semantic" = "reference"
    let width = 0
    let semanticText = ""
    let semanticQuery = ""
    function setMode(newMode: typeof mode) {
        mode = newMode
        setTimeout(() => searchElem?.focus())
    }
    function semanticKeydown(e: KeyboardEvent) {
        if (e.key === "Enter") semanticQuery = semanticText
        if (e.key === "Escape") {
            semanticText = ""
            semanticQuery = ""
        }
    }

    // same clean-up of extra spaces as the drawer search
    let searchValue = ""
    $: searchValue = searchValue.endsWith(" ") ? removeWhitespace(searchValue) + " " : removeWhitespace(searchValue)
    const removeWhitespace = (v: string) =>
        v
            .split(" ")
            .filter((n) => n)
            .join(" ")

    let searchElem: HTMLInputElement | undefined
    onMount(() => setTimeout(() => searchElem?.focus(), 50))

    function keydown(e: KeyboardEvent) {
        // Ctrl+Shift+B: close, also while typing in the search box (where the global shortcuts are off)
        if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === "b") {
            e.preventDefault()
            e.stopPropagation()
            close()
            return
        }

        // Ctrl+F: jump to the reference search
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "f") {
            e.preventDefault()
            e.stopPropagation()
            searchElem?.focus()
            searchElem?.select()
        }
    }

    function close() {
        scriptureWorkspace.set(false)
    }
</script>

<svelte:window on:keydown|capture={keydown} />

<!-- narrow: search on its own row, smaller side column; tiny: icon-only modes, no side column -->
<section class="workspace" bind:clientWidth={width} class:narrow={width && width < 900} class:tiny={width && width < 640}>
    <div class="top">
        <Icon id="scripture" size={1.3} white />

        <div class="bible">
            <MaterialDropdown label="tabs.scripture" value={activeBible} options={bibleOptions} on:change={(e) => setDrawerTabData("scripture", e.detail)} />
        </div>

        <div class="modes">
            <button class:active={mode === "reference"} title={translateText("scripture.search_reference")} on:click={() => setMode("reference")}><Icon id="book" size={0.9} white /> <span class="label">{translateText("scripture.search_reference")}</span></button>
            <button class:active={mode === "semantic"} title={translateText("scripture.semantic_tip")} on:click={() => setMode("semantic")}><Icon id="stars" size={0.9} white /> <span class="label">{translateText("scripture.search_semantic")}</span></button>
        </div>

        <div class="searchBox">
            <Icon id="search" white />
            {#if mode === "reference"}
                <input bind:this={searchElem} class="search edit" type="text" placeholder="{translateText('main.search...')}  John 3 16 · Yoh 3:16" bind:value={searchValue} />
                {#if searchValue}
                    <MaterialButton style="padding: 6px;" title={translateText("clear.search")} on:click={() => ((searchValue = ""), searchElem?.focus())}>
                        <Icon id="clear" size={0.9} white />
                    </MaterialButton>
                {/if}
            {:else}
                <!-- not class "search": Enter there would add the scripture to the project -->
                <input bind:this={searchElem} class="semantic edit" type="text" placeholder={translateText("scripture.semantic_placeholder")} bind:value={semanticText} on:keydown={semanticKeydown} />
                {#if semanticText}
                    <MaterialButton style="padding: 6px;" title={translateText("clear.search")} on:click={() => ((semanticText = ""), (semanticQuery = ""), searchElem?.focus())}>
                        <Icon id="clear" size={0.9} white />
                    </MaterialButton>
                {/if}
            {/if}
        </div>

        <div class="compare">
            <MaterialDropdown label="scripture.compare_with" value={compareBibleId} options={compareOptions} on:change={(e) => setCompare(e.detail)} />
        </div>

        <MaterialButton style="margin-inline-start: auto;" title="{translateText('actions.close')} [Ctrl+Shift+B]" on:click={close}>
            <Icon id="close" size={1.2} white />
        </MaterialButton>
    </div>

    <div class="content">
        {#if mode === "semantic"}
            <SemanticResults query={semanticQuery} bibleId={activeBible} />
        {/if}

        {#if activeBible}
            {#key activeBible}
                <div class="scripture">
                    <Scripture active={activeBible} bind:searchValue workspace {compareBibleId} />
                </div>
            {/key}
        {/if}
    </div>
</section>

<style>
    .workspace {
        display: flex;
        flex-direction: column;
        width: 100%;
        height: 100%;
        background-color: var(--primary-darker);
    }

    .top {
        display: flex;
        align-items: center;
        gap: 10px;
        min-width: 0;
        padding: 6px 10px;
        background-color: var(--primary);
        border-bottom: 2px solid var(--primary-lighter);
    }

    .bible {
        width: 200px;
        flex-shrink: 0;
    }

    .searchBox {
        display: flex;
        align-items: center;
        gap: 8px;
        flex: 1;
        min-width: 120px;
        max-width: 560px;
        padding: 0 4px 0 12px;
        border-radius: 20px;
        background-color: var(--primary-darkest);
        border: 2px solid transparent;
    }
    .searchBox:focus-within {
        border-color: var(--secondary);
    }
    .searchBox input {
        flex: 1;
        min-width: 0;
        padding: 10px 0;
        border: none;
        outline: none;
        background: transparent;
        color: var(--text);
        font-family: inherit;
        font-size: 1.1em;
    }

    .content {
        display: flex;
        flex-direction: column;
        flex: 1;
        overflow: hidden;
    }
    /* holds the floating buttons of the scripture view */
    .scripture {
        position: relative;
        display: flex;
        flex-direction: column;
        flex: 1;
        min-height: 0;
    }

    .modes {
        display: flex;
        flex-shrink: 0;
        border-radius: 20px;
        overflow: hidden;
        background-color: var(--primary-darkest);
    }
    .modes button {
        display: flex;
        align-items: center;
        gap: 6px;
        padding: 8px 12px;
        border: none;
        background: transparent;
        color: var(--text);
        font-family: inherit;
        font-size: 0.9em;
        cursor: pointer;
        opacity: 0.7;
    }
    .modes button.active {
        background-color: var(--secondary);
        color: var(--secondary-text);
        opacity: 1;
    }

    .compare {
        width: 190px;
        flex-shrink: 0;
    }

    /* NARROW MIDDLE AREA */

    .narrow .top {
        flex-wrap: wrap;
        row-gap: 6px;
    }
    .narrow .searchBox {
        order: 10;
        flex-basis: 100%;
        max-width: none;
    }
    .narrow .bible {
        width: auto;
        flex: 1;
        min-width: 130px;
    }
    .narrow .compare {
        width: 160px;
    }
    .narrow .scripture {
        --side-width: 190px;
    }
    .narrow .scripture :global(.side) {
        width: var(--side-width);
    }

    .tiny .modes .label {
        display: none;
    }
    .tiny .scripture {
        --side-width: 0px;
    }
    .tiny .scripture :global(.side) {
        display: none;
    }
</style>
