<script lang="ts">
    import { createEventDispatcher } from "svelte"
    import { activeProject, projects, special } from "../../../stores"
    import { translateText } from "../../../utils/language"
    import Icon from "../../helpers/Icon.svelte"
    import MaterialButton from "../../inputs/MaterialButton.svelte"
    import { formatBibleText } from "./scripture"
    import { activeReferenceKey, addToServiceList, entryKey, getServiceList, setServiceList, type ActiveReference, type ScriptureEntry } from "./scriptureEntries"

    // passage open in the workspace, and the verses currently selected there (null if none)
    export let activeReference: ActiveReference | null = null
    export let currentEntry: ScriptureEntry | null = null
    // passage on the output ("" if no scripture is shown)
    export let liveKey = ""

    const dispatch = createEventDispatcher()

    $: list = getServiceList($activeProject, $projects, $special)
    $: projectName = $activeProject ? $projects[$activeProject]?.name || "" : ""
    $: activeKey = activeReferenceKey(activeReference)
    $: activeIndex = list.findIndex((a) => entryKey(a) === activeKey)
    $: canAdd = !!currentEntry && !list.find((a) => entryKey(a) === entryKey(currentEntry!))

    function addCurrent() {
        if (currentEntry) addToServiceList(currentEntry)
    }

    $: liveIndex = liveKey ? list.findIndex((a) => entryKey(a) === liveKey) : -1

    // play the passage after the one on the output (or after the one that is open, or the first one)
    $: fromIndex = liveIndex >= 0 ? liveIndex : activeIndex
    $: nextIndex = fromIndex < 0 ? 0 : fromIndex + 1
    function playNext() {
        const next = list[nextIndex]
        if (next) dispatch("play", next)
    }

    function move(index: number, offset: number) {
        const newIndex = index + offset
        if (newIndex < 0 || newIndex >= list.length) return
        const newList = [...list]
        const [item] = newList.splice(index, 1)
        newList.splice(newIndex, 0, item)
        setServiceList(newList)
    }

    function remove(index: number) {
        setServiceList(list.filter((_a, i) => i !== index))
    }

    // drag to reorder
    let dragIndex: number | null = null
    let dropIndex: number | null = null
    function drop() {
        if (dragIndex !== null && dropIndex !== null && dragIndex !== dropIndex) {
            const newList = [...list]
            const [item] = newList.splice(dragIndex, 1)
            newList.splice(dropIndex > dragIndex ? dropIndex - 1 : dropIndex, 0, item)
            setServiceList(newList)
        }
        dragIndex = null
        dropIndex = null
    }
</script>

<div class="serviceList">
    <div class="header">
        <Icon id="list" white />
        <span class="title" title={projectName}>{translateText("scripture.service_list")}</span>
        {#if list.length}<span class="count">{list.length}</span>{/if}

        <div class="buttons">
            {#if list.length}
                <MaterialButton style="padding: 4px 8px;" disabled={!list[nextIndex]} title="{translateText('scripture.play_next')}{list[nextIndex] ? ': ' + list[nextIndex].reference : ''}" on:click={playNext}>
                    <Icon id="next" size={1} white={liveIndex < 0} />
                </MaterialButton>
            {/if}
            <MaterialButton style="padding: 4px 8px;" disabled={!canAdd} title={translateText("scripture.add_to_list") + (currentEntry ? ": " + currentEntry.reference : "")} on:click={addCurrent}>
                <Icon id="add" size={1} white={!canAdd} />
            </MaterialButton>
        </div>
    </div>

    <div class="list" on:dragover|preventDefault on:drop|preventDefault={drop}>
        {#each list as entry, i (entryKey(entry))}
            {@const isActive = i === activeIndex}
            <div
                class="entry"
                class:isActive
                class:live={i === liveIndex}
                class:dropBefore={dropIndex === i && dragIndex !== null && dragIndex !== i && dragIndex !== i - 1}
                draggable="true"
                on:dragstart={() => (dragIndex = i)}
                on:dragover={() => (dropIndex = i)}
                on:dragend={() => ((dragIndex = null), (dropIndex = null))}
                data-title={formatBibleText(entry.text)}
                on:click={() => dispatch("open", entry)}
                on:dblclick={() => dispatch("play", entry)}
                role="none"
            >
                <span class="number">{i + 1}</span>
                <span class="reference">{entry.reference}</span>
                <span class="text">{@html formatBibleText(entry.text, true)}</span>

                <div class="actions" on:dblclick|stopPropagation role="none">
                    <button title="↑" disabled={i === 0} on:click|stopPropagation={() => move(i, -1)}><Icon id="up" size={0.8} white /></button>
                    <button title="↓" disabled={i === list.length - 1} on:click|stopPropagation={() => move(i, 1)}><Icon id="down" size={0.8} white /></button>
                    <button title={translateText("actions.remove")} on:click|stopPropagation={() => remove(i)}><Icon id="close" size={0.8} white /></button>
                </div>
            </div>
        {:else}
            <p class="empty">{translateText("scripture.service_list_tip")}</p>
        {/each}
        <!-- drop at the end -->
        {#if dragIndex !== null}
            <div class="dropEnd" class:dropBefore={dropIndex === list.length} on:dragover={() => (dropIndex = list.length)} role="none" />
        {/if}
    </div>
</div>

<style>
    .serviceList {
        display: flex;
        flex-direction: column;
        flex: 0 1 auto;
        max-height: 50%;
        min-height: 90px;
        border-bottom: 2px solid var(--primary-lighter);
    }

    .header {
        display: flex;
        align-items: center;
        gap: 8px;
        padding: 6px 4px 6px 10px;
        min-height: 40px;
        border-bottom: 1px solid var(--primary-lighter);
    }
    .title {
        font-weight: 600;
    }
    .count {
        font-size: 0.8em;
        opacity: 0.6;
    }
    .buttons {
        display: flex;
        margin-inline-start: auto;
    }

    .list {
        overflow-y: auto;
        padding: 4px;
    }

    .entry {
        position: relative;
        display: grid;
        grid-template-columns: auto 1fr;
        column-gap: 8px;
        padding: 6px 8px;
        border-radius: 4px;
        cursor: pointer;
    }
    .entry:hover {
        background-color: var(--hover);
    }
    .entry.isActive {
        background-color: var(--focus);
    }
    .entry.live {
        outline: 2px solid var(--secondary);
        outline-offset: -2px;
    }
    .entry.dropBefore,
    .dropEnd.dropBefore {
        box-shadow: 0 -2px 0 var(--secondary);
    }
    .dropEnd {
        height: 20px;
    }

    .number {
        grid-row: 1 / 3;
        min-width: 1.4em;
        font-size: 0.85em;
        opacity: 0.5;
        text-align: end;
        padding-top: 2px;
    }
    .reference {
        font-weight: 600;
        color: var(--secondary);
    }
    .text {
        font-size: 0.85em;
        opacity: 0.75;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
    }
    .text :global(*) {
        display: inline;
    }

    .actions {
        position: absolute;
        top: 4px;
        inset-inline-end: 4px;
        display: none;
        gap: 2px;
    }
    .entry:hover .actions {
        display: flex;
    }
    .actions button {
        display: flex;
        padding: 2px;
        border: none;
        border-radius: 3px;
        background-color: var(--primary-darkest);
        cursor: pointer;
    }
    .actions button:disabled {
        opacity: 0.3;
        cursor: default;
    }

    .empty {
        padding: 14px 10px;
        font-size: 0.9em;
        text-align: center;
        opacity: 0.5;
    }
</style>
