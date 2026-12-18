export interface Message {
    channel: string
    data?: any
    id?: string

    name?: string
    path?: string
}

export type Clients = "REMOTE" | "STAGE" | "CONTROLLER" | "OUTPUT_STREAM" | "OVERLAY"
export interface ClientMessage {
    channel: ClientChannels
    id?: DeviceID
    api?: string // API ACTION ID (channel: "API:id")
    data?: any
    send?: boolean
}

type DeviceID = string
type ClientChannels = "API" | "CONNECTION" | "DISCONNECT" | "ERROR" | "DATA" | "PASSWORD" | "ACCESS" | "SWITCH" | "SHOWS" | "LAYOUT" | "SHOWS_CACHE" | "SHOW" | "SHOW_DATA" | "PROJECTS" | "OUT" | "OUT_DATA" | "BACKGROUND" | "LIVE"

export interface ServerData extends OverlaySettings {
    outputId?: string
    sendAudio?: boolean
}

// stream overlay (serverData.overlay), page: src/server/overlay
export interface OverlaySettings {
    outputId?: string // follow this output (default: first active)
    style?: "bar" | "light" | "clean"
    position?: "bottom" | "top"
    size?: number // text size in % (100 = default)
    scripture?: boolean // show scripture (default true)
    songs?: boolean // show song lyrics (default true)
    reference?: boolean // show the scripture reference (default true)
    version?: boolean // show the Bible version name (default false)
    title?: boolean // show the song title (default false)
    accent?: string // color
    font?: string // font family (empty: the style's font)
    color?: string // text color
    background?: string // box color (not with the "text only" style)
    opacity?: number // box opacity in % (empty: the style's own)
    width?: number // box width in % of the picture (default 82)
    align?: "auto" | "left" | "center" | "right" // auto: scripture left, songs centered
    scriptureVersion?: string // Bible version (name) sent when several are shown (default: the first)
}

export interface OverlayContent {
    type: "scripture" | "song" | "text"
    id: string // changes when the content changes
    lines: string[]
    verses?: { number: string; text: string }[]
    reference?: string
    version?: string
    title?: string
}
