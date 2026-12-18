<script lang="ts">
    // OBS control: connection, scene switching with "on air", stream & recording
    import { onDestroy } from "svelte"
    import { special } from "../../../stores"
    import { translateText } from "../../../utils/language"
    import { OBS_DEFAULT_PORT, obsConnect, obsSetScene, obsState, obsToggleRecord, obsToggleStream, updateObsSettings } from "../../../utils/obs"
    import { newToast } from "../../../utils/common"
    import T from "../../helpers/T.svelte"
    import MaterialButton from "../../inputs/MaterialButton.svelte"
    import MaterialDropdown from "../../inputs/MaterialDropdown.svelte"
    import MaterialNumberInput from "../../inputs/MaterialNumberInput.svelte"
    import MaterialTextInput from "../../inputs/MaterialTextInput.svelte"

    $: settings = $special.obs || {}
    $: connected = $obsState.status === "connected"

    $: statusText = getStatusText($obsState.status, $obsState.error)
    function getStatusText(status: string, error: string) {
        if (status === "connected") return translateText("obs.connected")
        if (status === "connecting") return translateText("obs.connecting")
        if (status === "off") return translateText("obs.off")
        if (error === "password") return translateText("obs.error_password")
        if (error === "closed") return translateText("obs.error_closed")
        return translateText("obs.error_unreachable")
    }

    $: sceneOptions = $obsState.scenes.map((name) => ({ value: name, label: name }))
    // keep a saved scene in the list, also when OBS is closed or it was renamed
    const withSaved = (options: { value: string; label: string }[], saved: string | undefined) => (saved && !options.find((a) => a.value === saved) ? [...options, { value: saved, label: saved }] : options)

    // durations
    let now = Date.now()
    const timer = setInterval(() => (now = Date.now()), 1000)
    onDestroy(() => clearInterval(timer))
    function duration(start: number, _now: number) {
        if (!start) return ""
        const s = Math.max(0, Math.floor((_now - start) / 1000))
        const pad = (n: number) => n.toString().padStart(2, "0")
        return `${Math.floor(s / 3600)}:${pad(Math.floor(s / 60) % 60)}:${pad(s % 60)}`
    }

    // stopping the stream ends it for everyone watching: click twice
    let confirmStop = false
    let confirmTimeout: ReturnType<typeof setTimeout> | null = null
    function toggleStream() {
        if ($obsState.streaming && !confirmStop) {
            confirmStop = true
            if (confirmTimeout) clearTimeout(confirmTimeout)
            confirmTimeout = setTimeout(() => (confirmStop = false), 2500)
            return
        }
        confirmStop = false
        run(obsToggleStream)
    }

    function run(action: () => Promise<any>) {
        action().catch((err) => newToast(translateText("obs.failed") + " " + err.message))
    }
</script>

<div class="status {$obsState.status}">
    <span class="dot" />
    <span>{statusText}</span>
    {#if $obsState.status === "error"}
        <MaterialButton icon="refresh" on:click={obsConnect}><T id="obs.retry" /></MaterialButton>
    {/if}
</div>

{#if connected}
    <div class="outputs">
        <MaterialButton variant="outlined" class={$obsState.streaming ? "live" : ""} icon={$obsState.streaming ? "stop" : "play"} on:click={toggleStream}>
            {#if confirmStop}
                <T id="obs.stop_stream_confirm" />
            {:else}
                <T id={$obsState.streaming ? "obs.stop_stream" : "obs.start_stream"} />
            {/if}
            {#if $obsState.streaming}<span class="time">{duration($obsState.streamStarted, now)}</span>{/if}
        </MaterialButton>
        <MaterialButton variant="outlined" class={$obsState.recording ? "live" : ""} icon={$obsState.recording ? "stop" : "record"} on:click={() => run(obsToggleRecord)}>
            <T id={$obsState.recording ? "obs.stop_record" : "obs.start_record"} />
            {#if $obsState.recording}<span class="time">{duration($obsState.recordStarted, now)}</span>{/if}
        </MaterialButton>
    </div>

    <MaterialDropdown label="obs.current_scene" options={sceneOptions} value={$obsState.currentScene} on:change={(e) => run(() => obsSetScene(e.detail))} />
{/if}

<p class="group"><T id="obs.auto_scenes" /></p>
<MaterialDropdown label="obs.scene_on_air" options={withSaved(sceneOptions, settings.sceneOnAir)} value={settings.sceneOnAir || ""} allowEmpty on:change={(e) => updateObsSettings({ sceneOnAir: e.detail })} />
<MaterialDropdown label="obs.scene_off_air" options={withSaved(sceneOptions, settings.sceneOffAir)} value={settings.sceneOffAir || ""} allowEmpty on:change={(e) => updateObsSettings({ sceneOffAir: e.detail })} />
<p class="small"><T id="obs.auto_scenes_tip" /></p>

<p class="group"><T id="obs.connection" /></p>
<MaterialTextInput label="obs.host" value={settings.host || "localhost"} defaultValue="localhost" on:change={(e) => updateObsSettings({ host: e.detail })} />
<MaterialNumberInput label="settings.port" value={settings.port || OBS_DEFAULT_PORT} defaultValue={OBS_DEFAULT_PORT} min={1} max={65535} on:change={(e) => updateObsSettings({ port: e.detail })} />
<MaterialTextInput label="remote.password" type="password" value={settings.password || ""} on:change={(e) => updateObsSettings({ password: e.detail })} />
<p class="small"><T id="obs.connection_tip" /></p>

<style>
    .status {
        display: flex;
        align-items: center;
        gap: 10px;
        padding: 8px 0 14px;
    }
    .dot {
        width: 12px;
        height: 12px;
        border-radius: 50%;
        background-color: var(--text);
        opacity: 0.4;
        flex-shrink: 0;
    }
    .connected .dot {
        background-color: var(--connected, #27a827);
        opacity: 1;
    }
    .connecting .dot {
        background-color: #e6a700;
        opacity: 1;
    }
    .error .dot {
        background-color: var(--red, #ff3232);
        opacity: 1;
    }

    .outputs {
        display: flex;
        gap: 8px;
        margin-bottom: 10px;
    }
    .outputs :global(button) {
        flex: 1;
    }
    /* MaterialButton sets its own background with !important */
    .outputs :global(button.outlined.live) {
        background: rgb(200 0 0 / 0.45) !important;
        border-color: rgb(255 60 60 / 0.9) !important;
        color: #fff;
    }
    .outputs :global(button.outlined.live svg) {
        fill: #fff;
    }
    .time {
        font-variant-numeric: tabular-nums;
        opacity: 0.8;
        margin-inline-start: 6px;
    }

    .group {
        margin: 18px 0 6px;
        font-weight: 600;
        opacity: 0.85;
    }
    .small {
        font-size: 0.85em;
        opacity: 0.65;
        margin: 6px 0 0;
        white-space: normal;
    }
</style>
