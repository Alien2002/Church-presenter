<script lang="ts">
    import { scriptureHistory } from "../../../stores"
    import ScriptureHistory from "./ScriptureHistory.svelte"
    import ScriptureObsVersion from "./ScriptureObsVersion.svelte"
    import ScriptureServiceList from "./ScriptureServiceList.svelte"
    import ScriptureTemplatePicker from "./ScriptureTemplatePicker.svelte"
    import { entryKey, type ActiveReference, type ScriptureEntry } from "./scriptureEntries"

    export let activeReference: ActiveReference | null = null
    export let currentEntry: ScriptureEntry | null = null
    // scripture is on the output
    export let isLive = false

    // every play is added last to the history, so its newest entry is the passage on the output
    $: lastPlayed = $scriptureHistory[$scriptureHistory.length - 1]
    $: liveKey = isLive && lastPlayed ? entryKey(lastPlayed) : ""
</script>

<!-- workspace right column: screen template, version for OBS, service list, history -->
<div class="side">
    <ScriptureTemplatePicker />
    <ScriptureObsVersion />
    <ScriptureServiceList {activeReference} {currentEntry} {liveKey} on:open on:play />
    <ScriptureHistory {activeReference} on:open on:play />
</div>

<style>
    .side {
        display: flex;
        flex-direction: column;
        width: 240px;
        flex-shrink: 0;
        height: 100%;
        border-inline-start: 2px solid var(--primary-lighter);
        background-color: var(--primary-darker);
    }
</style>
