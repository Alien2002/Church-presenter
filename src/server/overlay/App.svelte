<script lang="ts">
    // Stream overlay: a transparent lower third with the live scripture or song lines.
    // Add it in OBS as a Browser Source (1920x1080). URL options override the app settings, e.g.
    // ?only=scripture  ?style=clean  ?position=top  ?size=120  ?accent=%23ff4136  ?preview
    import { io } from "socket.io-client"
    import { onDestroy } from "svelte"
    import { fade, fly } from "svelte/transition"

    interface Content {
        type: "scripture" | "song" | "text"
        id: string
        lines: string[]
        verses?: { number: string; text: string }[]
        reference?: string
        version?: string
        title?: string
    }

    const params = new URLSearchParams(window.location.search)
    const inOBS = !!(window as any).obsstudio
    const preview = params.has("preview") || (!inOBS && !params.has("transparent"))

    let content: Content | null = null
    let appSettings: { [key: string]: any } = {}
    let connected = false

    const socket = io()
    socket.on("connect", () => {
        connected = true
        socket.emit("OVERLAY", { channel: "LIVE" })
    })
    socket.on("disconnect", () => {
        connected = false
        // never leave an old verse on the stream
        content = null
    })
    socket.on("OVERLAY", (msg) => {
        if (msg?.channel !== "LIVE" || !msg.data) return
        appSettings = msg.data.settings || {}
        content = msg.data.content || null
    })
    onDestroy(() => socket.disconnect())

    // URL options first, then the app settings (passed in, so the values update when the settings change)
    function option(settings: { [key: string]: any }, key: string, fallback: any) {
        if (params.has(key)) return params.get(key)
        return settings[key] ?? fallback
    }
    function isOn(settings: { [key: string]: any }, key: string, fallback: boolean) {
        const value = option(settings, key, fallback)
        return value === true || value === "true" || value === "1" || value === ""
    }

    $: style = ["bar", "light", "clean"].includes(option(appSettings, "style", "bar")) ? option(appSettings, "style", "bar") : "bar"
    $: position = option(appSettings, "position", "bottom") === "top" ? "top" : "bottom"
    $: size = Math.min(250, Math.max(40, Number(option(appSettings, "size", 100)) || 100))
    $: accent = option(appSettings, "accent", "") || "#f0008c"
    $: only = params.get("only") || ""
    $: showReference = isOn(appSettings, "reference", true)
    $: showVersion = isOn(appSettings, "version", false)
    $: showTitle = isOn(appSettings, "title", false)

    // look: empty values keep the style's own look
    $: font = String(option(appSettings, "font", "") || "").replace(/["\\;{}<>]/g, "")
    $: textColor = String(option(appSettings, "color", "") || "")
    $: background = String(option(appSettings, "background", "") || "")
    $: opacityValue = option(appSettings, "opacity", "")
    $: width = Math.min(100, Math.max(30, Number(option(appSettings, "width", 82)) || 82))
    $: alignValue = String(option(appSettings, "align", "auto") || "auto")
    $: boxStyle = getBoxStyle(style, font, textColor, background, opacityValue, width)

    const STYLE_BACKGROUNDS: { [key: string]: [string, number] } = { bar: ["#0e1016", 84], light: ["#ffffff", 94] }
    function getBoxStyle(style: string, font: string, textColor: string, background: string, opacityValue: any, width: number) {
        let css = `width: ${width}vw;`
        if (font) css += `font-family: "${font}", "Segoe UI", system-ui, Arial, sans-serif;`
        if (textColor) css += `color: ${textColor};`

        // "text only" has no background
        if (style !== "clean") {
            const [defaultColor, defaultOpacity] = STYLE_BACKGROUNDS[style] || STYLE_BACKGROUNDS.bar
            const opacity = opacityValue === "" || opacityValue === null || isNaN(Number(opacityValue)) ? defaultOpacity : Math.min(100, Math.max(0, Number(opacityValue)))
            css += `background-color: ${withOpacity(background || (defaultColor as string), (opacity as number) / 100)};`
            // a shadow under a (nearly) see-through box looks like a smudge
            // and the text needs its own shadow to stay readable over the video
            if ((opacity as number) < 30) css += "box-shadow: none;text-shadow: 0 0 0.25em rgb(0 0 0 / 0.9), 0 0.08em 0.15em rgb(0 0 0 / 0.9);"
        }
        return css
    }
    function withOpacity(color: string, opacity: number) {
        const hex = color.trim().replace("#", "")
        if (!/^([0-9a-f]{3}|[0-9a-f]{6})$/i.test(hex)) return color
        const full =
            hex.length === 3
                ? hex
                      .split("")
                      .map((c) => c + c)
                      .join("")
                : hex
        const [r, g, b] = [0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16))
        return `rgb(${r} ${g} ${b} / ${opacity})`
    }
    // auto: scripture reads from the left, song lines are centered
    const getAlign = (value: string, type: string) => (["left", "center", "right"].includes(value) ? value : type === "scripture" ? "left" : "center")

    $: visible = getVisible(content, only)
    function getVisible(content: Content | null, only: string) {
        if (!content) return null
        if (only === "scripture" && content.type !== "scripture") return null
        if ((only === "songs" || only === "lyrics") && content.type === "scripture") return null
        return content
    }

    // shrink long passages so the lower third never covers more than ~a third of the picture
    let viewportKey = 0
    const onResize = () => viewportKey++
    function fit(node: HTMLElement, _key: any) {
        const run = () => {
            const base = 2.6 * (size / 100)
            const maxHeight = window.innerHeight * 0.32
            let fontSize = base
            node.style.fontSize = fontSize + "vw"
            let guard = 0
            while (node.scrollHeight > maxHeight && fontSize > 1 && guard < 40) {
                fontSize *= 0.93
                node.style.fontSize = fontSize + "vw"
                guard++
            }
        }
        run()
        return { update: run }
    }
</script>

<svelte:window on:resize={onResize} />

<main class:preview style="--accent: {accent};">
    {#if preview}
        <div class="hint" class:low={position === "top"}>
            <b>FreeShow stream overlay</b>
            <span>{connected ? "Connected" : "Not connected to FreeShow"} · Add this address in OBS as a Browser Source (1920 × 1080). The background is transparent there.</span>
        </div>
    {/if}

    {#if visible}
        {#key visible.id}
            <section class="third {style} {position} {visible.type} align-{getAlign(alignValue, visible.type)}" in:fly={{ y: position === "top" ? -30 : 30, duration: 350 }} out:fade={{ duration: 250 }}>
                <div class="box" style={boxStyle} use:fit={[visible.id, size, style, showReference, showVersion, showTitle, viewportKey, boxStyle]}>
                    {#if visible.type === "scripture"}
                        {#if (showReference && visible.reference) || (showVersion && visible.version)}
                            <div class="reference">
                                {#if showReference && visible.reference}<span>{visible.reference}</span>{/if}
                                {#if showVersion && visible.version}<span class="version">{visible.version}</span>{/if}
                            </div>
                        {/if}
                        <p class="text">
                            {#each visible.verses || [] as verse}
                                {#if verse.number}<sup>{verse.number}</sup>{/if}{verse.text}{" "}
                            {/each}
                        </p>
                    {:else}
                        {#if showTitle && visible.title}
                            <div class="reference"><span>{visible.title}</span></div>
                        {/if}
                        <div class="lines">
                            {#each visible.lines as line}
                                <p>{line}</p>
                            {/each}
                        </div>
                    {/if}
                </div>
            </section>
        {/key}
    {/if}
</main>

<style>
    :global(html),
    :global(body) {
        margin: 0;
        width: 100%;
        height: 100%;
        overflow: hidden;
        background: transparent;
    }

    main {
        position: relative;
        width: 100vw;
        height: 100vh;
        font-family:
            "Segoe UI",
            system-ui,
            -apple-system,
            "Helvetica Neue",
            Arial,
            sans-serif;
    }

    /* only outside OBS: shows how it will look over a picture */
    main.preview {
        background:
            linear-gradient(160deg, rgba(40, 60, 90, 0.9), rgba(20, 20, 30, 0.95)),
            repeating-conic-gradient(#333 0% 25%, #444 0% 50%) 0 0 / 40px 40px;
    }
    .hint {
        position: absolute;
        top: 2vh;
        left: 50%;
        transform: translateX(-50%);
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 4px;
        padding: 10px 18px;
        border-radius: 8px;
        background: rgba(0, 0, 0, 0.5);
        color: rgba(255, 255, 255, 0.85);
        font-size: 14px;
        text-align: center;
    }
    .hint.low {
        top: auto;
        bottom: 2vh;
    }

    .third {
        position: absolute;
        left: 0;
        right: 0;
        display: flex;
        justify-content: center;
        pointer-events: none;
    }
    .third.bottom {
        bottom: 5vh;
    }
    .third.top {
        top: 5vh;
    }

    .box {
        box-sizing: border-box;
        width: 82vw;
        padding: 0.9em 1.3em;
        line-height: 1.35;
        font-size: 2.6vw;
    }

    p {
        margin: 0;
    }

    .reference {
        display: flex;
        align-items: baseline;
        gap: 0.6em;
        margin-bottom: 0.3em;
        font-size: 0.72em;
        font-weight: 700;
        letter-spacing: 0.02em;
    }
    .reference .version {
        font-weight: 500;
        opacity: 0.7;
    }

    sup {
        font-size: 0.55em;
        font-weight: 700;
        margin-right: 0.2em;
        color: var(--accent);
    }

    .align-left .box {
        text-align: left;
    }
    .align-center .box {
        text-align: center;
    }
    .align-right .box {
        text-align: right;
    }
    .align-center .reference {
        justify-content: center;
    }
    .align-right .reference {
        justify-content: flex-end;
    }
    /* the accent line follows the text */
    .align-right.bar .box,
    .align-right.light .box {
        border-left: none;
        border-right: 0.35em solid var(--accent);
    }

    /* styles */
    .bar .box {
        background: rgba(14, 16, 22, 0.84);
        color: #fff;
        border-left: 0.35em solid var(--accent);
        border-radius: 0.35em;
        box-shadow: 0 0.3em 1.2em rgba(0, 0, 0, 0.35);
    }
    .bar .reference {
        color: var(--accent);
    }

    .light .box {
        background: rgba(255, 255, 255, 0.94);
        color: #15171c;
        border-left: 0.35em solid var(--accent);
        border-radius: 0.35em;
        box-shadow: 0 0.3em 1.2em rgba(0, 0, 0, 0.25);
    }
    .light .reference {
        color: var(--accent);
    }

    .clean .box {
        color: #fff;
        font-weight: 600;
        text-shadow:
            0 0 0.25em rgba(0, 0, 0, 0.9),
            0 0.08em 0.15em rgba(0, 0, 0, 0.9);
    }
    .clean .reference {
        color: #fff;
    }
    .clean sup {
        color: #fff;
        opacity: 0.85;
    }
</style>
