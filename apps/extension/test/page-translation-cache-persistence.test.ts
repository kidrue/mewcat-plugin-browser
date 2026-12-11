import { IDBFactory, IDBKeyRange, IDBObjectStore } from "fake-indexeddb"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { L2PersistentCache } from "../src/features/translation-cache/L2PersistentCache"
import { TieredTranslationCache } from "../src/features/translation-cache/TieredTranslationCache"

const caches: TieredTranslationCache[] = []
const params = {
    text: "A short paragraph",
    sourceLang: "en",
    targetLang: "zh-CN",
    modelId: "test-model",
    aiRole: "DEFAULT"
}
function createCache() {
    const cache = new TieredTranslationCache({
        cleanupConfig: { enabled: false }
    })
    caches.push(cache)
    return cache
}
beforeEach(() => {
    vi.stubGlobal("indexedDB", new IDBFactory())
    vi.stubGlobal("IDBKeyRange", IDBKeyRange)
})
afterEach(() => {
    caches.splice(0).forEach(cache => cache.destroy())
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
})

describe("page translation persistent cache", () => {
    it("keeps numbered paragraphs distinct in memory and after reopening the cache", async () => {
        const first = createCache()
        await first.init()
        const one = { ...params, text: "Article 11 costs $40" }
        const two = { ...params, text: "Article 40 costs $11" }
        await first.set(one, "第 11 篇售价 40 美元")
        await first.set(two, "第 40 篇售价 11 美元")
        expect(await first.get(one)).toBe("第 11 篇售价 40 美元")
        first.destroy()
        const reloaded = createCache()
        await reloaded.init()
        expect(await reloaded.get(one)).toBe("第 11 篇售价 40 美元")
        expect(await reloaded.get(two)).toBe("第 40 篇售价 11 美元")
    })

    it.each(["Article 11", undefined])(
        "ignores a legacy entry with unrelated or missing source %s",
        async storedText => {
            const dbName = "legacy-cache-fixture"
            const cache = new L2PersistentCache({ dbName })
            const literal = { ...params, text: "Article {0}" }
            try {
                await cache.init()
                await new Promise<void>((resolve, reject) => {
                    const open = indexedDB.open(dbName)
                    open.onerror = () => reject(open.error)
                    open.onsuccess = () => {
                        const db = open.result
                        const tx = db.transaction("translations", "readwrite")
                        tx.objectStore("translations").put({
                            key: "en|zh-cn|Article {0}|test-model|DEFAULT|",
                            text: storedText,
                            translation: "第 11 篇"
                        })
                        tx.oncomplete = () => {
                            db.close()
                            resolve()
                        }
                        tx.onabort = () => {
                            db.close()
                            reject(tx.error)
                        }
                    }
                })
                expect(await cache.get(literal)).toBeNull()
            } finally {
                cache.close()
            }
        }
    )

    it("does not mix persistent translations for long HTTP texts with the same legacy hash", async () => {
        vi.stubGlobal("crypto", {})
        const prefix =
            "This is a long ordinary English paragraph for testing persistent translations on an insecure HTTP page. Reference word: "
        const firstEntry = { ...params, text: prefix + "klmzansjkpud" }
        const secondEntry = { ...params, text: prefix + "snsfwlonorgl" }
        const memory = createCache()
        await memory.init()
        await memory.set(firstEntry, "第一段译文")
        expect(await memory.get(secondEntry)).toBeNull()
        await memory.set(secondEntry, "第二段译文")
        expect(await memory.get(firstEntry)).toBe("第一段译文")
        const cache = new L2PersistentCache()
        try {
            await cache.set(firstEntry, "第一段译文")
            await cache.set(secondEntry, "第二段译文")
            cache.close()
            const reloaded = new L2PersistentCache()
            try {
                expect(await reloaded.get(firstEntry)).toBe("第一段译文")
                expect(await reloaded.get(secondEntry)).toBe("第二段译文")
            } finally {
                reloaded.close()
            }
        } finally {
            cache.close()
        }
    })

    it("reuses long-paragraph caches when Web Crypto is unavailable on an HTTP page", async () => {
        vi.stubGlobal("crypto", {})
        vi.spyOn(console, "error").mockImplementation(() => {})
        const entry = {
            ...params,
            text: "An English paragraph on an ordinary HTTP page. ".repeat(8)
        }
        const first = createCache()
        await first.init()
        await first.set(entry, "HTTP 页面译文")
        first.destroy()
        const reloaded = createCache()
        await reloaded.init()
        expect(await reloaded.get(entry)).toBe("HTTP 页面译文")
    })

    it("does not report a successful persistent write when its transaction aborts", async () => {
        const cache = new L2PersistentCache()
        await cache.init()
        const put = IDBObjectStore.prototype.put
        vi.spyOn(IDBObjectStore.prototype, "put").mockImplementation(function (
            this: IDBObjectStore,
            ...args
        ) {
            const request = put.apply(this, args)
            request.addEventListener(
                "success",
                () => this.transaction.abort(),
                { once: true }
            )
            return request
        })
        try {
            await expect(
                cache.set(params, "未提交的译文")
            ).rejects.toBeDefined()
        } finally {
            cache.close()
        }
    })

    it.each([
        { name: "short paragraph", text: params.text },
        {
            name: "long paragraph",
            text: "A long paragraph that should remain cached across page reloads. ".repeat(
                10
            )
        }
    ])(
        "preserves translations when the page cache closes immediately after writing ($name)",
        async ({ text }) => {
            vi.spyOn(console, "error").mockImplementation(() => {})
            const first = createCache()
            await first.init()
            await first.set({ ...params, text }, "应当保留的译文")
            first.destroy()
            const reloaded = createCache()
            await reloaded.init()
            expect(await reloaded.get({ ...params, text })).toBe(
                "应当保留的译文"
            )
        }
    )
})
