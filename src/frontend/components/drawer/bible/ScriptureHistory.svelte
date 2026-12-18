<script lang="ts">
    import { createEventDispatcher } from "svelte"
    import { scriptureHistory } from "../../../stores"
    import { translateText } from "../../../utils/language"
    import Icon from "../../helpers/Icon.svelte"
    import MaterialButton from "../../inputs/MaterialButton.svelte"
    import { formatBibleText } from "./scripture"
    import { activeReferenceKey, addToServiceList, entryKey, type ActiveReference, type ScriptureEntry } from "./scriptureEntries"

    // reference currently open, to mark it in the list
    export let activeReference: ActiveReference | null = null
    $: activeKey = activeReferenceKey(activeReference)

    const dispatch = createEventDispatcher()

    let filter = ""

    type HistoryEntry = ScriptureEntry
    type Group = { label: string; entries: (HistoryEntry & { index: number })[] }

    // newest first, grouped by day
    $: groups = groupByDay($scriptureHistory, filter)
    function groupByDay(history: HistoryEntry[], filterText: string): Group[] {
        const search = filterText.trim().toLowerCase()
        const result: Group[] = []

        for (let i = history.length - 1; i >= 0; i--) {
            const entry = history[i]
            if (!entry) continue
            if (search && !`${entry.reference} ${entry.text}`.toLowerCase().includes(search)) continue

            const label = dayLabel(entry.time)
            let group = result[result.length - 1]
            if (!group || group.label !== label) {
                group = { label, entries: [] }
                result.push(group)
            }
            group.entries.push({ ...entry, index: i })
        }

        return result
    }

    function dayLabel(time?: number) {
        if (!time) return translateText("popup.history")

        const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()
        const days = Math.round((startOfDay(new Date()) - startOfDay(new Date(time))) / 86400000)

        let label: string
        if (days <= 1) label = new Intl.RelativeTimeFormat(undefined, { numeric: "auto" }).format(-days, "day")
        else if (days < 7) label = new Date(time).toLocaleDateString(undefined, { weekday: "long" })
        else label = new Date(time).toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short", year: days > 300 ? "numeric" : undefined })

        return label.charAt(0).toUpperCase() + label.slice(1)
    }

    function timeLabel(time?: number) {
        if (!time) return ""
        return new Date(time).toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" })
    }

    function remove(index: number) {
        scriptureHistory.update((a) => {
            a.splice(index, 1)
            return a
        })
    }

    function clearAll() {
        scriptureHistory.set([])
    }
</script>

<div class="history">
    <div class="header">
        <Icon id="history" white />
        <span class="title">{translateText("popup.history")}</span>
        {#if $scriptureHistory.length}
            <span class="count">{$scriptureHistory.length}</span>
            <MaterialButton style="margin-inline-start: auto;padding: 4px 8px;" title={translateText("clear.all")} on:click={clearAll}>
                <Icon id="delete" size={0.9} white />
            </MaterialButton>
        {/if}
    </div>

    {#if $scriptureHistory.length > 5}
        <input class="filter edit" type="text" placeholder={translateText("main.search...")} bind:value={filter} />
    {/if}

    <div class="list">
        {#each groups as group}
            <p class="day">{group.label}</p>
            {#each group.entries as entry (entry.index)}
                <!-- click: open in the workspace (preview), double click: show it live -->
                <div class="entry" class:isActive={entryKey(entry) === activeKey} data-title={formatBibleText(entry.text)} on:click={() => dispatch("open", entry)} on:dblclick={() => dispatch("play", entry)} role="none">
                    <span class="reference">{entry.reference}</span>
                    {#if entry.time}<span class="time">{timeLabel(entry.time)}</span>{/if}
                    <div class="actions" on:dblclick|stopPropagation role="none">
                        <button title={translateText("scripture.service_list")} on:click|stopPropagation={() => addToServiceList(entry)}><Icon id="add" size={0.8} white /></button>
                        <button title={translateText("actions.remove")} on:click|stopPropagation={() => remove(entry.index)}><Icon id="close" size={0.8} white /></button>
                    </div>
                    <span class="text">{@html formatBibleText(entry.text, true)}</span>
                </div>
            {/each}
        {:else}
            <p class="empty">{filter ? translateText("empty.search") : translateText("empty.general")}</p>
        {/each}
    </div>
</div>

<style>
    .history {
        display: flex;
        flex-direction: column;
        flex: 1;
        min-height: 0;
    }

    .header {
        display: flex;
        align-items: center;
        gap: 8px;
        padding: 6px 10px;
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

    .filter {
        margin: 6px 8px 0;
        padding: 6px 10px;
        border: none;
        border-radius: 4px;
        background-color: var(--primary-darkest);
        color: var(--text);
        font-family: inherit;
        font-size: 0.9em;
    }

    .list {
        flex: 1;
        overflow-y: auto;
        padding: 0 4px 60px;
    }

    .day {
        padding: 10px 8px 4px;
        font-size: 0.8em;
        font-weight: 600;
        text-transform: uppercase;
        letter-spacing: 0.04em;
        opacity: 0.6;
    }

    .entry {
        position: relative;
        display: grid;
        grid-template-columns: 1fr auto;
        padding: 6px 8px;
        border-radius: 4px;
        cursor: pointer;
    }
    .entry:hover {
        background-color: var(--hover);
    }
    .entry.isActive {
        background-color: var(--focus);
        outline: 2px solid var(--secondary);
        outline-offset: -2px;
    }

    .reference {
        font-weight: 600;
        color: var(--secondary);
    }
    .time {
        font-size: 0.8em;
        opacity: 0.6;
    }
    .text {
        grid-column: 1 / -1;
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
    .entry:hover .time {
        visibility: hidden;
    }

    .empty {
        padding: 20px 10px;
        text-align: center;
        opacity: 0.5;
    }
</style>
