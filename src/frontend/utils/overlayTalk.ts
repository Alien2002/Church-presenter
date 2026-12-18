// Stream overlay (OBS Browser Source): sends what is live (scripture or song lines) to the overlay page (src/server/overlay)

import { get } from "svelte/store"
import { OVERLAY } from "../../types/Channels"
import type { Item, OutSlide } from "../../types/Show"
import type { ClientMessage, OverlayContent, OverlaySettings } from "../../types/Socket"
import { getAllNormalOutputs } from "../components/helpers/output"
import { _show } from "../components/helpers/shows"
import { disabledServers, outputs, overlayLive, serverData, showsCache } from "../stores"
import { send } from "./request"

export const receiveOVERLAY = {
    // a new overlay page asks for the current state
    LIVE: (msg: ClientMessage) => ({ ...msg, data: getOverlayState() })
}

// top bar button & Ctrl+Shift+O, only when the overlay server is turned on
export function toggleOverlayLive() {
    if (get(disabledServers).overlay !== false) return
    overlayLive.update((a) => !a)
}

let lastSent = ""
let timeout: ReturnType<typeof setTimeout> | null = null
export function startOverlayListener() {
    const update = () => {
        if (timeout) return
        // several stores change together when a slide goes live
        timeout = setTimeout(() => {
            timeout = null
            sendOverlayState()
        }, 30)
    }

    outputs.subscribe(update)
    overlayLive.subscribe(update)
    showsCache.subscribe(update)
    serverData.subscribe(update)
    disabledServers.subscribe((a) => {
        // server restarted: pages reconnect and ask again
        if (a.overlay !== false) lastSent = ""
        update()
    })
}

function sendOverlayState() {
    if (get(disabledServers).overlay !== false) return

    const state = getOverlayState()
    const json = JSON.stringify(state)
    if (json === lastSent) return
    lastSent = json

    send(OVERLAY, ["LIVE"], state)
}

export function getOverlayState(): { content: OverlayContent | null; settings: OverlaySettings } {
    const settings: OverlaySettings = get(serverData).overlay || {}
    return { content: getOverlayContent(settings), settings }
}

function getOverlayOutput() {
    const list = getAllNormalOutputs()
    const chosenId = get(serverData).overlay?.outputId
    return list.find((a) => a.id === chosenId) || list.find((a) => a.active) || list[0]
}

function getOverlayContent(settings: OverlaySettings): OverlayContent | null {
    // the "on air" button in the top bar: the church screens keep showing everything
    if (!get(overlayLive)) return null

    const output = getOverlayOutput()
    const slide = output?.out?.slide
    if (!slide?.id) return null

    if (slide.id === "temp") {
        const scripture = getScriptureContent(slide, settings)
        if (scripture) return settings.scripture === false ? null : scripture

        // other temporary slides (e.g. text sent from the drawer)
        const lines = getItemsLines(slide.tempItems || [])
        return lines.length ? { type: "text", id: "temp:" + lines.join("|"), lines } : null
    }

    if (settings.songs === false) return null
    return getShowContent(slide)
}

export interface ScriptureVersion {
    index: number // 1 = the first version of the collection
    name: string
}

// the Bible versions of a live scripture slide (a collection has up to 4)
export function getScriptureVersions(slide: OutSlide | null | undefined): ScriptureVersion[] {
    const values = slide?.id === "temp" ? slide.customDynamicValues || {} : {}
    const versions: ScriptureVersion[] = []
    for (let i = 1; i <= 4; i++) {
        const text = values[`scripture${i}_text`]
        if (!Array.isArray(text) || !text.length) continue
        versions.push({ index: i, name: cleanName(values[`scripture${i}_name`]) || "Version " + i })
    }
    return versions
}

// the output the overlay follows: for the version buttons in the Scripture workspace
export function getOverlaySlide() {
    return getOverlayOutput()?.out?.slide || null
}

// chosen by name, so it stays when the versions change order; the first one otherwise
export function getChosenVersion(versions: ScriptureVersion[], chosenName: string | undefined) {
    return versions.find((a) => a.name === chosenName) || versions[0]
}

function getScriptureContent(slide: OutSlide, settings: OverlaySettings): OverlayContent | null {
    const values = slide.customDynamicValues || {}
    const versions = getScriptureVersions(slide)
    const chosen = getChosenVersion(versions, settings.scriptureVersion)

    const verses = chosen ? values[`scripture${chosen.index}_text`] : values.scripture_text
    if (!Array.isArray(verses) || !verses.length) return null

    // each version has its own reference (the book name can be in another language)
    const versionReference = chosen && versions.length > 1 ? values[`scripture${chosen.index}_reference`] : ""
    const mergedReference = typeof values.scripture_reference === "string" && values.scripture_reference ? values.scripture_reference : String(values.scripture_reference_full || "")
    const reference = typeof versionReference === "string" && versionReference ? versionReference : mergedReference
    const version = chosen?.name || cleanName(values.scripture_name)
    const list = verses.map(([number, text]) => ({ number: number === "0" ? "" : String(number), text: cleanScriptureText(text) })).filter((a) => a.text)

    return { type: "scripture", id: "scripture:" + reference + ":" + list.map((a) => a.number + a.text).join("|"), lines: [], verses: list, reference, version }
}

function getShowContent(slide: OutSlide): OverlayContent | null {
    const show = get(showsCache)[slide.id]
    if (!show) return null

    const ref = _show(slide.id).layouts([slide.layout]).ref()[0] || []
    const slideRef = ref[slide.index ?? -1]
    const items = show.slides?.[slideRef?.id]?.items || []

    const lines = getItemsLines(items)
    if (!lines.length) return null

    return { type: "song", id: `song:${slide.id}:${slideRef?.id}:${lines.join("|")}`, lines, title: show.name || "" }
}

function getItemsLines(items: Item[]): string[] {
    const lines: string[] = []

    items.forEach((item) => {
        // items only for a specific stage/output, or not text
        if (item.bindings?.length) return
        if (item.type && item.type !== "text") return

        item.lines?.forEach((line) => {
            const text = (line.text || [])
                .map((a) => a.value || "")
                .join("")
                .replace(/<br\s*\/?>/gi, " ")
                .replace(/<[^>]+>/g, "")
                .trim()
            if (text) lines.push(text)
        })
    })

    return lines
}

function cleanName(name: any) {
    return String(name || "")
        .replace(/\s+/g, " ")
        .trim()
}

// "!{words}!" marks words of Jesus (red letters)
function cleanScriptureText(text: string) {
    return String(text || "")
        .replace(/!\{(.*?)\}!/g, "$1")
        .replace(/<[^>]+>/g, "")
        .replace(/\s+/g, " ")
        .trim()
}
