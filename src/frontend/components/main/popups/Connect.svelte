<script lang="ts">
    import qrcode from "qrcode-generator"
    import { onMount } from "svelte"
    import { Main } from "../../../../types/IPC/Main"
    import { AudioAnalyser } from "../../../audio/audioAnalyser"
    import { sendMain } from "../../../IPC/main"
    import { activePopup, maxConnections, os, outputs, popupData, ports, remotePassword, serverData, special } from "../../../stores"
    import { clone, keysToID, sortByName } from "../../helpers/array"
    import { translateText } from "../../../utils/language"
    import Icon from "../../helpers/Icon.svelte"
    import T from "../../helpers/T.svelte"
    import Link from "../../inputs/Link.svelte"
    import MaterialButton from "../../inputs/MaterialButton.svelte"
    import ObsSettings from "./ObsSettings.svelte"
    import MaterialColorInput from "../../inputs/MaterialColorInput.svelte"
    import MaterialDropdown from "../../inputs/MaterialDropdown.svelte"
    import MaterialFontDropdown from "../../inputs/MaterialFontDropdown.svelte"
    import MaterialNumberInput from "../../inputs/MaterialNumberInput.svelte"
    import MaterialTextInput from "../../inputs/MaterialTextInput.svelte"
    import MaterialToggleSwitch from "../../inputs/MaterialToggleSwitch.svelte"

    let id: keyof typeof defaultPorts = "stage"
    let ip = "localhost"

    $: useHostname = $special.connectionHostname

    onMount(() => {
        id = $popupData.id
        ip = $popupData.ip
        popupData.set({})
    })

    const defaultPorts = {
        remote: 5510,
        stage: 5511,
        controller: 5512,
        output_stream: 5513,
        overlay: 5514,
        obs: 4455,

        companion: 5505
        // rest: 5506

        // PCO: 5501
    }

    $: port = $ports[id] || defaultPorts[id]
    $: hostname = `${$os.name.toLowerCase()}${$os.platform === "win32" ? ".local" : ""}`
    $: url = `http://${useHostname ? hostname : ip}:${port}`
    $: if (url) generateQR(url)

    function mouseup(e: any) {
        if (e.target.closest("a")) activePopup.set(null)
    }

    let qrImg = ""
    function generateQR(text) {
        if ((!useHostname && ip === "localhost") || id === "companion") return

        var qr = qrcode(0, "L")
        qr.addData(text)
        qr.make()
        qrImg = qr.createImgTag(8, 8)
    }

    let options = false

    const RESERVED_PORTS = { nowPlaying: [5502], WebSocket: [5505], REST: [5506], companion: [5505, 5506], remote: [5510], stage: [5511], controller: [5512], output_stream: [5513], overlay: [5514] }
    $: isReserved = !RESERVED_PORTS[id]?.includes(port) && Object.values(RESERVED_PORTS).flat().includes(port)

    function updatePort(e: any) {
        port = e.detail
        ports.update((a) => {
            a[id] = port
            return a
        })
    }

    const setRemotePassword = (e: any) => remotePassword.set(e.detail)

    // output
    $: outputsList = getList(clone($outputs))
    function getList(outputs) {
        let list = keysToID(outputs).filter((a) => a.enabled === true)
        return sortByName(list).map((a) => ({ label: a.name, value: a.id }))
    }

    function toggleAudio(e: any) {
        let value = e.detail
        updateData(value, "sendAudio")
        if (value) AudioAnalyser.recorderActivate()
    }

    function updateData(e: any, key: string) {
        let value = e.detail ?? e

        serverData.update((a) => {
            if (!a[id]) a[id] = {}
            a[id][key] = value

            return a
        })

        sendMain(Main.SERVER_DATA, $serverData)
    }

    function updateSpecial(key: string, value: any) {
        special.update((a) => {
            a[key] = value
            return a
        })
    }

    // stream overlay: OBS usually runs on this computer
    $: localUrl = `http://localhost:${port}`
    let copied = false
    function copyUrl(text: string) {
        navigator.clipboard.writeText(text)
        copied = true
        setTimeout(() => (copied = false), 1500)
    }
    const overlayStyles = [
        { value: "bar", label: translateText("settings.overlay_style_bar") },
        { value: "light", label: translateText("settings.overlay_style_light") },
        { value: "clean", label: translateText("settings.overlay_style_clean") }
    ]
    const overlayPositions = [
        { value: "bottom", label: translateText("settings.overlay_bottom") },
        { value: "top", label: translateText("settings.overlay_top") }
    ]
    $: overlay = $serverData?.overlay || {}
    const overlayAligns = [
        { value: "auto", label: translateText("settings.overlay_align_auto") },
        { value: "left", label: translateText("settings.overlay_left") },
        { value: "center", label: translateText("settings.overlay_center") },
        { value: "right", label: translateText("settings.overlay_right") }
    ]
    // the style's own look (matches src/server/overlay): saving that value again means "not set"
    $: styleLight = overlay.style === "light"
    $: defaultTextColor = styleLight ? "#15171c" : "#ffffff"
    $: defaultBackground = styleLight ? "#ffffff" : "#0e1016"
    $: defaultOpacity = styleLight ? 94 : 84
    function updateLook(value: any, key: string, defaultValue: any) {
        updateData(value === defaultValue ? "" : value, key)
    }

    // $: enableOutputSelector = ($serverData?.output_stream?.outputId && $outputs[$serverData.output_stream.outputId]) || getActiveOutputs($outputs, false, true).length > 1
</script>

{#if id === "obs"}
    <ObsSettings />
{:else}
    <MaterialButton class="popup-options {options ? 'active' : ''}" icon="options" iconSize={1.3} title={options ? "actions.close" : "create_show.more_options"} on:click={() => (options = !options)} white />

    <MaterialButton class="popup-reset" icon="help" iconSize={1.1} title="titlebar.help" on:click={() => sendMain(Main.URL, "https://freeshow.app/docs/connecting")} white />

    {#if options}
        <div class="reserved" class:isReserved>
            <MaterialNumberInput label="settings.port" value={port} defaultValue={RESERVED_PORTS[id]?.[0]} min={1025} max={65535} on:change={(e) => updatePort(e)} />
        </div>

        {#if id === "remote"}
            <MaterialTextInput label="remote.password" value={$remotePassword} on:change={setRemotePassword} />
        {:else if id === "output_stream"}
            <!-- {#if enableOutputSelector} -->
            <MaterialDropdown label="midi.output" options={outputsList} value={$serverData?.output_stream?.outputId || ""} on:change={(e) => updateData(e.detail, "outputId")} allowEmpty />
            <!-- {/if} -->

            <MaterialToggleSwitch label="preview.audio" checked={$serverData?.output_stream?.sendAudio} defaultValue={false} on:change={toggleAudio} />
        {:else if id === "overlay"}
            <MaterialDropdown label="midi.output" options={outputsList} value={overlay.outputId || ""} on:change={(e) => updateData(e.detail, "outputId")} allowEmpty />
        {/if}

        {#if id !== "companion"}
            <hr />

            <MaterialNumberInput label="settings.max_connections" value={$maxConnections} max={100} on:change={(e) => maxConnections.set(e.detail)} />
            <MaterialToggleSwitch label="settings.use_hostname" checked={$special.connectionHostname} defaultValue={false} on:change={(e) => updateSpecial("connectionHostname", e.detail)} />
        {/if}
    {:else}
        <div on:mouseup={mouseup}>
            {#if id === "companion"}
                <Link url="https://freeshow.app/api">
                    API Docs
                    <Icon id="launch" white />
                </Link>
                <Link url="https://freeshow.app/docs/companion">
                    Bitfocus Companion Connection
                    <Icon id="launch" white />
                </Link>
            {:else if id === "overlay"}
                <p><T id="settings.overlay_obs" /></p>
                <div class="copy">
                    <Link url={localUrl}>
                        {localUrl}
                        <Icon id="launch" white />
                    </Link>
                    <MaterialButton icon={copied ? "check" : "copy"} title="settings.overlay_copy" on:click={() => copyUrl(localUrl)}>
                        <T id={copied ? "settings.overlay_copied" : "settings.overlay_copy"} />
                    </MaterialButton>
                </div>
                {#if ip !== "localhost"}
                    <p class="small"><T id="settings.overlay_other_pc" /> {url}</p>
                {/if}

                <hr />

                <div class="settings">
                    <MaterialDropdown label="settings.overlay_style" options={overlayStyles} value={overlay.style || "bar"} defaultValue="bar" on:change={(e) => updateData(e.detail, "style")} />
                    <MaterialDropdown label="settings.overlay_position" options={overlayPositions} value={overlay.position || "bottom"} defaultValue="bottom" on:change={(e) => updateData(e.detail, "position")} />
                    <MaterialNumberInput label="settings.overlay_size" value={overlay.size || 100} defaultValue={100} min={40} max={250} step={10} on:change={(e) => updateData(e.detail, "size")} />
                    <MaterialNumberInput label="settings.overlay_width" value={overlay.width || 82} defaultValue={82} min={30} max={100} step={2} on:change={(e) => updateData(e.detail, "width")} />
                    <MaterialDropdown label="settings.overlay_align" options={overlayAligns} value={overlay.align || "auto"} defaultValue="auto" on:change={(e) => updateData(e.detail, "align")} />
                    <MaterialFontDropdown label="settings.overlay_font" value={overlay.font || ""} allowEmpty on:change={(e) => updateData(e.detail, "font")} />
                    <MaterialColorInput label="settings.overlay_text_color" value={overlay.color || defaultTextColor} defaultValue={defaultTextColor} on:change={(e) => updateLook(e.detail, "color", defaultTextColor)} />
                    {#if overlay.style !== "clean"}
                        <MaterialColorInput label="settings.overlay_background" value={overlay.background || defaultBackground} defaultValue={defaultBackground} on:change={(e) => updateLook(e.detail, "background", defaultBackground)} />
                        <MaterialNumberInput label="settings.overlay_opacity" value={typeof overlay.opacity === "number" ? overlay.opacity : defaultOpacity} defaultValue={defaultOpacity} min={0} max={100} step={5} showSlider on:change={(e) => updateLook(e.detail, "opacity", defaultOpacity)} />
                    {/if}
                    <MaterialColorInput label="settings.overlay_accent" value={overlay.accent || "#f0008c"} defaultValue="#f0008c" on:change={(e) => updateData(e.detail, "accent")} />
                    <MaterialToggleSwitch label="settings.overlay_scripture" checked={overlay.scripture !== false} defaultValue={true} on:change={(e) => updateData(e.detail, "scripture")} />
                    <MaterialToggleSwitch label="settings.overlay_reference" checked={overlay.reference !== false} defaultValue={true} on:change={(e) => updateData(e.detail, "reference")} />
                    <MaterialToggleSwitch label="settings.overlay_version" checked={!!overlay.version} defaultValue={false} on:change={(e) => updateData(e.detail, "version")} />
                    <MaterialToggleSwitch label="settings.overlay_songs" checked={overlay.songs !== false} defaultValue={true} on:change={(e) => updateData(e.detail, "songs")} />
                    <MaterialToggleSwitch label="settings.overlay_title" checked={!!overlay.title} defaultValue={false} on:change={(e) => updateData(e.detail, "title")} />
                </div>
                <p class="small"><T id="settings.overlay_tip" /></p>
            {:else}
                <p><T id="settings.connect" />:</p>
                <Link {url}>
                    {url}
                    <Icon id="launch" white />
                </Link>

                <br />

                {#if ip === "localhost"}
                    <p style="text-align: start;">
                        <T id="error.ip" />
                        <!-- <br />Should look similar to this: 192.168.1.100 -->
                    </p>
                {:else if qrImg}
                    <p style="margin-bottom: 5px;"><T id="settings.connect_qr" />:</p>
                    {@html qrImg}
                {/if}
            {/if}

            {#if id === "remote" && $remotePassword}
                <p style="padding-top: 10px;font-size: 0.9em;"><T id="remote.password" />: <b>{$remotePassword}</b></p>
            {/if}
        </div>
    {/if}
{/if}

<style>
    div {
        text-align: center;
    }

    div :global(a) {
        display: flex;
        align-items: center;
        justify-content: center;
    }

    hr {
        border: none;
        height: 2px;
        margin: 20px 0;
        background-color: var(--primary-lighter);
    }

    div :global(img) {
        border-radius: 4px;
    }

    .copy {
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 10px;
    }
    .settings {
        display: flex;
        flex-direction: column;
        text-align: start;
    }
    .small {
        font-size: 0.85em;
        opacity: 0.7;
    }

    .reserved.isReserved :global(input) {
        color: #ff3232;
    }
</style>
