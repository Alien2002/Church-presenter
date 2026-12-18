import { get } from "svelte/store"
import { activeProject, projects, special } from "../../../stores"

/** A passage in the scripture history or the service list (same shape for both). */
export type ScriptureEntry = {
    id: string // Bible it was picked from
    book: number | string
    chapter: number | string
    verse: (number | string)[]
    reference: string
    text: string
    time?: number
}

export type ActiveReference = { book: number | string | null; chapters: (number | string)[]; verses: (number | string)[][] }

/** Compare passages regardless of which Bible they came from. */
export function entryKey(entry: { book: any; chapter: any; verse: any }) {
    return JSON.stringify([entry.book?.toString(), entry.chapter?.toString(), (entry.verse || []).map((v: any) => v.toString())])
}

export function activeReferenceKey(ref: ActiveReference | null | undefined) {
    if (!ref?.book || !ref.chapters?.length) return ""
    return entryKey({ book: ref.book, chapter: ref.chapters[0], verse: ref.verses[ref.verses.length - 1] })
}

/// SERVICE LIST ///
// kept in the active project (so it is saved, exported and synced with it),
// or in the settings when no project is open

export function getServiceList(projectId: string | null, projectsList = get(projects), specialSettings = get(special)): ScriptureEntry[] {
    if (projectId && projectsList[projectId]) return projectsList[projectId].scriptureList || []
    return specialSettings?.scriptureList || []
}

export function setServiceList(list: ScriptureEntry[]) {
    const projectId = get(activeProject)

    if (projectId && get(projects)[projectId]) {
        projects.update((a) => {
            a[projectId].scriptureList = list
            a[projectId].modified = Date.now()
            return a
        })
        return
    }

    special.update((a) => ({ ...a, scriptureList: list }))
}

export function addToServiceList(entry: ScriptureEntry) {
    const list = getServiceList(get(activeProject))
    // the same passage only once
    if (list.find((a) => entryKey(a) === entryKey(entry))) return false

    const { time: _time, ...item } = entry
    setServiceList([...list, item])
    return true
}
