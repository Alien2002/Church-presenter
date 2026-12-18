// Semantic search: search by meaning instead of exact words ("my mother passed away", "Jesus walking on water").
// A small multilingual model (runs in this window with WebAssembly) turns the search into a vector, which is
// ranked against ready-made vectors and keyword matches by semanticCore.ts (files in public/semantic, built in
// prototypes/semantic-search). Verse references are the same in every translation, so the results are shown
// in whichever Bible is open.
// The model (~130 MB) is downloaded from Hugging Face the first time, then kept in the app's cache (works offline).

import { createSemanticData, float16ToFloat32, rankSemantic, type SemanticData, type SemanticResult } from "./semanticCore"

export { BOOK_NAMES } from "./semanticCore"
export type { SemanticMatch, SemanticPassage, SemanticResult, SemanticSectionMatch, SemanticVerseMatch } from "./semanticCore"

// the engine files ship with the app instead of loading from a CDN (must work offline):
// copied to public/build/ort by the build, served from node_modules in development (see vite.config)
const ORT_PATH = "./build/ort/"

const MODEL_ID = "Xenova/multilingual-e5-small"
const MODEL_FILE_URL = `https://huggingface.co/${MODEL_ID}/resolve/main/onnx/model_quantized.onnx`
const CACHE_NAME = "transformers-cache"
export const MODEL_DOWNLOAD_MB = 130

let data: SemanticData | null = null
let extractor: any = null
let loading: Promise<void> | null = null

/** True when the model is already in the cache (no download needed). */
export async function isModelDownloaded() {
    if (extractor) return true
    try {
        const cache = await caches.open(CACHE_NAME)
        return !!(await cache.match(MODEL_FILE_URL))
    } catch {
        return false
    }
}

/** Load the search data and the model (downloads the model the first time). */
export function prepareSemanticSearch(onProgress?: (percent: number) => void) {
    if (!loading) {
        loading = load(onProgress).catch((err) => {
            loading = null
            throw err
        })
    }
    return loading
}

async function load(onProgress?: (percent: number) => void) {
    const file = (name: string) =>
        fetch("./semantic/" + name).then((r) => {
            if (!r.ok) throw new Error("Could not load " + name)
            return r
        })
    const [topics, topicVectors, verseVectors, verseRefs, verseTexts, sections, sectionVectors] = await Promise.all([file("situations.json").then((r) => r.json()), file("situations.f32").then((r) => r.arrayBuffer()), file("verses.f16").then((r) => r.arrayBuffer()), file("verses.refs").then((r) => r.arrayBuffer()), file("verses.txt").then((r) => r.text()), file("sections.json").then((r) => r.json()), file("sections.f16").then((r) => r.arrayBuffer())])

    data = createSemanticData({
        dims: topics.dims,
        situations: topics.situations,
        phrases: topics.phrases,
        topicVectors: new Float32Array(topicVectors),
        verseVectors: float16ToFloat32(verseVectors),
        verseRefs: new Uint8Array(verseRefs),
        verseTexts: verseTexts.split("\n"),
        sections: sections.sections,
        sectionVectors: float16ToFloat32(sectionVectors)
    })

    const { env, pipeline } = await import("@huggingface/transformers")
    env.allowLocalModels = false
    env.useBrowserCache = true
    const onnx = env.backends.onnx as any
    const ortUrl = (name: string) => new URL(ORT_PATH + name, document.baseURI).href
    onnx.wasm.wasmPaths = { mjs: ortUrl("ort-wasm-simd-threaded.jsep.mjs"), wasm: ortUrl("ort-wasm-simd-threaded.jsep.wasm") }
    onnx.wasm.numThreads = 1 // no cross-origin isolation in this window, so no threads

    // the download progress of the big model file is the one worth showing
    const progress = (p: any) => {
        if (p?.status === "progress" && String(p.file).endsWith(".onnx") && typeof p.progress === "number") onProgress?.(Math.round(p.progress))
    }
    extractor = await pipeline("feature-extraction", MODEL_ID, { dtype: "q8", progress_callback: progress })
}

/** Topics, sections and verses closest to the search (by meaning and keywords). */
export async function semanticSearch(text: string): Promise<SemanticResult> {
    await prepareSemanticSearch()
    if (!data || !extractor) return { topics: [], sections: [], verses: [], topicsFirst: false, sectionsFirst: false }

    const output = await extractor("query: " + text.trim(), { pooling: "mean", normalize: true })
    return rankSemantic(data, output.data as Float32Array, text)
}
