// OBS control over obs-websocket 5 (built into OBS 28+: Tools > WebSocket Server Settings)
// https://github.com/obsproject/obs-websocket/blob/master/docs/generated/protocol.md

import { get, writable } from "svelte/store"
import { overlayLive, special } from "../stores"

export interface ObsSettings {
    enabled?: boolean
    host?: string // default localhost
    port?: number // default 4455
    password?: string
    sceneOnAir?: string // switch to this scene when the stream overlay goes on air
    sceneOffAir?: string // and to this one when it goes off air
}

export interface ObsState {
    status: "off" | "connecting" | "connected" | "error"
    error: string
    scenes: string[]
    currentScene: string
    streaming: boolean
    recording: boolean
    streamStarted: number // time, for the duration
    recordStarted: number
}

const EMPTY_STATE: ObsState = { status: "off", error: "", scenes: [], currentScene: "", streaming: false, recording: false, streamStarted: 0, recordStarted: 0 }
export const obsState = writable<ObsState>({ ...EMPTY_STATE })

export const OBS_DEFAULT_PORT = 4455

// op codes
const HELLO = 0
const IDENTIFY = 1
const IDENTIFIED = 2
const EVENT = 5
const REQUEST = 6
const REQUEST_RESPONSE = 7
// events: General (1) + Scenes (4) + Outputs (64)
const EVENT_SUBSCRIPTIONS = 1 | 4 | 64
const AUTH_FAILED = 4009

let socket: WebSocket | null = null
let retryTimeout: ReturnType<typeof setTimeout> | null = null
let requestId = 0
const pending: { [id: string]: { resolve: (data: any) => void; reject: (err: Error) => void } } = {}

export function getObsSettings(): ObsSettings {
    return get(special).obs || {}
}

export function updateObsSettings(changes: Partial<ObsSettings>) {
    const before = getObsSettings()
    special.update((a) => {
        a.obs = { ...(a.obs || {}), ...changes }
        return a
    })

    const connectionChanged = ["enabled", "host", "port", "password"].some((key) => key in changes && changes[key] !== before[key])
    if (!connectionChanged) return

    if (getObsSettings().enabled) obsConnect()
    else obsDisconnect()
}

// START

let started = false
export function startObs() {
    if (started) return
    started = true

    if (getObsSettings().enabled) obsConnect()

    // switch scenes with the "on air" button (only on changes, not when FreeShow starts)
    let first = true
    overlayLive.subscribe((live) => {
        if (first) {
            first = false
            return
        }
        const settings = getObsSettings()
        const scene = live ? settings.sceneOnAir : settings.sceneOffAir
        if (scene && get(obsState).status === "connected") obsRequest("SetCurrentProgramScene", { sceneName: scene }).catch((err) => console.warn("OBS:", err.message))
    })
}

// CONNECTION

export function obsConnect() {
    obsDisconnect(false)

    const settings = getObsSettings()
    if (!settings.enabled) return

    const host = (settings.host || "localhost").trim()
    const port = Number(settings.port) || OBS_DEFAULT_PORT
    setState({ status: "connecting", error: "" })

    let ws: WebSocket
    try {
        ws = new WebSocket(`ws://${host}:${port}`)
    } catch (err) {
        setState({ status: "error", error: (err as Error).message })
        return
    }
    socket = ws

    ws.onmessage = async (e) => {
        let msg: { op: number; d: any }
        try {
            msg = JSON.parse(e.data)
        } catch {
            return
        }

        if (msg.op === HELLO) {
            const identify: any = { rpcVersion: 1, eventSubscriptions: EVENT_SUBSCRIPTIONS }
            if (msg.d.authentication) {
                if (!settings.password) {
                    setState({ status: "error", error: "password" })
                    ws.close()
                    return
                }
                identify.authentication = await getAuth(settings.password, msg.d.authentication.salt, msg.d.authentication.challenge)
            }
            send(IDENTIFY, identify)
        } else if (msg.op === IDENTIFIED) {
            setState({ status: "connected", error: "" })
            loadState()
        } else if (msg.op === REQUEST_RESPONSE) {
            const request = pending[msg.d.requestId]
            if (!request) return
            delete pending[msg.d.requestId]
            if (msg.d.requestStatus?.result) request.resolve(msg.d.responseData || {})
            else request.reject(new Error(msg.d.requestStatus?.comment || `${msg.d.requestType} failed (${msg.d.requestStatus?.code})`))
        } else if (msg.op === EVENT) {
            receiveEvent(msg.d.eventType, msg.d.eventData || {})
        }
    }

    ws.onclose = (e) => {
        if (socket !== ws) return
        socket = null
        rejectPending("OBS disconnected")

        const state = get(obsState)
        const authFailed = e.code === AUTH_FAILED || state.error === "password"
        setState({ ...EMPTY_STATE, status: getObsSettings().enabled ? "error" : "off", error: authFailed ? "password" : state.status === "connected" ? "closed" : "unreachable" })

        // OBS closed or not started yet: try again (a wrong password won't fix itself)
        if (getObsSettings().enabled && !authFailed) retryTimeout = setTimeout(obsConnect, 5000)
    }
}

export function obsDisconnect(resetState = true) {
    if (retryTimeout) clearTimeout(retryTimeout)
    retryTimeout = null

    const ws = socket
    socket = null
    if (ws && ws.readyState <= WebSocket.OPEN) ws.close()
    rejectPending("OBS disconnected")

    if (resetState) obsState.set({ ...EMPTY_STATE })
}

function send(op: number, d: any) {
    if (socket?.readyState === WebSocket.OPEN) socket.send(JSON.stringify({ op, d }))
}

export function obsRequest(requestType: string, requestData: any = {}): Promise<any> {
    return new Promise((resolve, reject) => {
        if (!socket || socket.readyState !== WebSocket.OPEN || get(obsState).status !== "connected") return reject(new Error("OBS is not connected"))

        const id = "freeshow_" + ++requestId
        pending[id] = { resolve, reject }
        send(REQUEST, { requestType, requestId: id, requestData })

        setTimeout(() => {
            if (!pending[id]) return
            delete pending[id]
            reject(new Error(requestType + ": no answer from OBS"))
        }, 8000)
    })
}

function rejectPending(message: string) {
    Object.keys(pending).forEach((id) => {
        pending[id].reject(new Error(message))
        delete pending[id]
    })
}

// authentication = base64(sha256(base64(sha256(password + salt)) + challenge))
async function getAuth(password: string, salt: string, challenge: string) {
    const secret = await sha256Base64(password + salt)
    return sha256Base64(secret + challenge)
}
async function sha256Base64(text: string) {
    const hash = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text))
    return btoa(String.fromCharCode(...new Uint8Array(hash)))
}

// STATE

async function loadState() {
    try {
        const [scenes, stream, record] = await Promise.all([obsRequest("GetSceneList"), obsRequest("GetStreamStatus"), obsRequest("GetRecordStatus")])
        setScenes(scenes.scenes || [])
        setState({
            currentScene: scenes.currentProgramSceneName || "",
            streaming: !!stream.outputActive,
            streamStarted: stream.outputActive ? Date.now() - (stream.outputDuration || 0) : 0,
            recording: !!record.outputActive,
            recordStarted: record.outputActive ? Date.now() - (record.outputDuration || 0) : 0
        })
    } catch (err) {
        console.warn("OBS:", (err as Error).message)
    }
}

function receiveEvent(type: string, data: any) {
    if (type === "CurrentProgramSceneChanged") setState({ currentScene: data.sceneName || "" })
    else if (type === "SceneListChanged") setScenes(data.scenes || [])
    else if (type === "SceneNameChanged" || type === "SceneCreated" || type === "SceneRemoved")
        obsRequest("GetSceneList")
            .then((a) => setScenes(a.scenes || []))
            .catch(() => null)
    else if (type === "StreamStateChanged") setState({ streaming: !!data.outputActive, streamStarted: data.outputActive ? get(obsState).streamStarted || Date.now() : 0 })
    else if (type === "RecordStateChanged") setState({ recording: !!data.outputActive, recordStarted: data.outputActive ? get(obsState).recordStarted || Date.now() : 0 })
}

// OBS lists the scenes bottom first
function setScenes(scenes: { sceneName: string; sceneIndex?: number }[]) {
    const names = [...scenes].sort((a, b) => (b.sceneIndex ?? 0) - (a.sceneIndex ?? 0)).map((a) => a.sceneName)
    setState({ scenes: names })
}

function setState(changes: Partial<ObsState>) {
    obsState.update((a) => ({ ...a, ...changes }))
}

// ACTIONS

export const obsToggleStream = () => obsRequest(get(obsState).streaming ? "StopStream" : "StartStream")
export const obsToggleRecord = () => obsRequest(get(obsState).recording ? "StopRecord" : "StartRecord")
export const obsSetScene = (sceneName: string) => obsRequest("SetCurrentProgramScene", { sceneName })
