<script lang="ts">
    // which Bible version goes to the stream overlay (OBS) when the screen shows several
    import { dictionary, disabledServers, outputs, overlayLive, serverData } from "../../../stores"
    import { translateText } from "../../../utils/language"
    import { getChosenVersion, getOverlaySlide, getScriptureVersions, type ScriptureVersion } from "../../../utils/overlayTalk"

    // $outputs: re-read when the live slide changes
    $: versions = getVersions($outputs)
    function getVersions(_outputs: any): ScriptureVersion[] {
        return getScriptureVersions(getOverlaySlide())
    }
    $: chosen = getChosenVersion(versions, $serverData.overlay?.scriptureVersion)

    function choose(version: ScriptureVersion) {
        serverData.update((a) => {
            if (!a.overlay) a.overlay = {}
            a.overlay.scriptureVersion = version.name
            return a
        })
    }
</script>

{#if $disabledServers.overlay === false && versions.length > 1}
    <div class="obs_version" class:live={$overlayLive}>
        <span class="label" data-title={translateText($overlayLive ? "scripture.obs_version_live" : "scripture.obs_version_off", $dictionary)}>
            <span class="dot" />
            {translateText("scripture.obs_version", $dictionary)}
        </span>
        <div class="chips">
            {#each versions as version}
                <button class:active={chosen?.index === version.index} data-title={version.name} on:click={() => choose(version)}>{version.name}</button>
            {/each}
        </div>
    </div>
{/if}

<style>
    .obs_version {
        display: flex;
        flex-direction: column;
        gap: 6px;
        padding: 8px 10px 10px;
        border-bottom: 2px solid var(--primary-lighter);
    }

    .label {
        display: flex;
        align-items: center;
        gap: 6px;
        font-size: 0.8em;
        font-weight: 600;
        opacity: 0.75;
        text-transform: uppercase;
        letter-spacing: 0.04em;
    }
    .dot {
        width: 8px;
        height: 8px;
        border-radius: 50%;
        background-color: var(--text);
        opacity: 0.35;
    }
    .live .dot {
        background-color: #ff2a2a;
        opacity: 1;
        box-shadow: 0 0 6px rgb(255 40 40 / 0.8);
    }

    .chips {
        display: flex;
        flex-wrap: wrap;
        gap: 5px;
    }
    button {
        flex: 1 1 auto;
        min-width: 0;
        max-width: 100%;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;

        padding: 5px 10px;
        border-radius: 4px;
        border: 1px solid var(--primary-lighter);
        background-color: var(--primary-darkest);
        color: var(--text);
        font-family: inherit;
        font-size: 0.85em;
        font-weight: 600;
        cursor: pointer;
    }
    button:hover {
        background-color: var(--hover);
    }
    button.active {
        border-color: var(--secondary);
        background-color: var(--secondary-opacity, rgb(240 0 140 / 0.2));
        color: var(--text);
    }
    .live button.active {
        border-color: #ff2a2a;
        background-color: rgb(220 0 0 / 0.3);
    }
</style>
