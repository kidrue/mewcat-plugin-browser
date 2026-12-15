// @vitest-environment jsdom

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { MEWCAT_TRANSLATE_MODEL_ID } from "../src/constants/translationServices"
import rules from "../src/public/assets/rule.json"
import { defaultExtensionConfig } from "../src/state/constants"
import * as cacheModule from "../src/features/translation-cache"
import { DomSelector } from "../src/features/page-translation/DomSelector"
import {
    InsertPosition,
    type TranslationNode
} from "../src/features/page-translation/DOMTraverser"
import { ImmersiveTranslator } from "../src/features/page-translation/ImmersiveTranslator"
import { AiRole } from "../src/types/config"

const service = vi.hoisted(() => ({
    translate: vi.fn(),
    summary: vi.fn(),
    abort: vi.fn(),
    sendMessage: vi.fn()
}))
vi.mock("../src/messaging", async importOriginal => ({
    ...(await importOriginal<typeof import("../src/messaging")>()),
    sendMessage: service.sendMessage
}))
vi.mock("../src/features/translation-services/translationService", () => ({
    translateBatch: service.translate,
    buildAiSummary: service.summary,
    abortAllTranslations: service.abort,
    hasAITranslationEnabled: () => true
}))
vi.mock("../src/utils/environment", async importOriginal => ({
    ...(await importOriginal<typeof import("../src/utils/environment")>()),
    isDevelopment: () => false
}))

let translator: ImmersiveTranslator
let nodes: TranslationNode[]
const config = {
    ...defaultExtensionConfig,
    cacheEnabled: false,
    enableViewportTranslation: true,
    maxTextLengthPerRequest: 1,
    maxRequestsPerSecond: 3
}
function makeNode(id: string, top: number) {
    const container = document.createElement("p")
    container.textContent = id
    document.body.append(container)
    container.getBoundingClientRect = () =>
        new DOMRect(0, top - window.scrollY, 200, 30)
    const node: TranslationNode = {
        id,
        container,
        originText: id,
        textNodes: [
            {
                element: container.firstChild as HTMLElement,
                content: id,
                type: "text"
            }
        ],
        insertPosition: InsertPosition.AFTER,
        insertTagType: "br"
    }
    nodes.push(node)
    return node
}
beforeEach(() => {
    vi.useFakeTimers()
    document.body.innerHTML = ""
    nodes = []
    Object.defineProperties(window, {
        innerHeight: { configurable: true, value: 500 },
        scrollY: { configurable: true, value: 0 }
    })
    Object.defineProperty(document, "visibilityState", {
        configurable: true,
        value: "visible"
    })
    vi.spyOn(DomSelector.prototype, "initialize").mockResolvedValue(undefined)
    vi.spyOn(
        DomSelector.prototype,
        "extractTargetTextNodes"
    ).mockImplementation(() => ({
        result: [...nodes],
        stayOriginalMap: {},
        visibleNodes: nodes.slice(0, 1),
        nonVisibleNodes: nodes.slice(1)
    }))
    service.translate
        .mockReset()
        .mockImplementation(
            async (_config, messages) => `译文 ${messages[0].content}`
        )
    service.summary.mockReset().mockResolvedValue("全文摘要")
    service.abort.mockReset().mockResolvedValue(undefined)
    service.sendMessage.mockReset().mockResolvedValue({ enabled: true })
})
afterEach(() => {
    translator?.destroy()
    document.title = ""
    vi.useRealTimers()
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
})
const requested = () =>
    service.translate.mock.calls.map(call => call[1][0].content)

describe("viewport translation integration", () => {
    it.each([true, false])(
        "reports one successful whole page even when it renders several batches (viewport: %s)",
        async enableViewportTranslation => {
            makeNode("first paragraph", 0)
            makeNode("second paragraph", 30)
            translator = new ImmersiveTranslator({
                ...config,
                enableViewportTranslation
            })
            await translator.startImmersiveTranslation()
            await vi.advanceTimersByTimeAsync(200)

            expect(service.translate).toHaveBeenCalledTimes(2)
            expect(service.sendMessage).toHaveBeenCalledExactlyOnceWith(
                "device-activity",
                {
                    type: "page-translated"
                }
            )
        }
    )

    it("does not report a page when its translation never renders", async () => {
        makeNode("first paragraph", 0)
        service.translate.mockRejectedValue(new Error("provider failed"))
        translator = new ImmersiveTranslator(config)
        await translator.startImmersiveTranslation()
        await vi.advanceTimersByTimeAsync(200)
        expect(service.sendMessage).not.toHaveBeenCalled()
    })

    it("does not count a paragraph translation as a page", async () => {
        const node = makeNode("first paragraph", 0)
        vi.spyOn(
            DomSelector.prototype,
            "extractParagraphTextNodes"
        ).mockReturnValue({
            result: [node],
            stayOriginalMap: {},
            visibleNodes: [node],
            nonVisibleNodes: []
        })
        translator = new ImmersiveTranslator(config)
        await translator.translateParagraph(node.container)
        await vi.advanceTimersByTimeAsync(200)

        expect(translator.getReadingProgress().translated).toBe(1)
        expect(service.sendMessage).not.toHaveBeenCalled()
    })

    it("waits for a whole-page result when a separate paragraph is translated first", async () => {
        makeNode("whole page paragraph", 0)
        let resolvePage!: (text: string) => void
        service.translate.mockImplementationOnce(
            () =>
                new Promise<string>(resolve => {
                    resolvePage = resolve
                })
        )
        translator = new ImmersiveTranslator({
            ...config,
            enableViewportTranslation: false
        })
        const page = translator.startImmersiveTranslation()
        await vi.advanceTimersByTimeAsync(50)
        expect(service.translate).toHaveBeenCalledTimes(1)

        const node = makeNode("separate paragraph", 30)
        vi.spyOn(
            DomSelector.prototype,
            "extractParagraphTextNodes"
        ).mockReturnValue({
            result: [node],
            stayOriginalMap: {},
            visibleNodes: [node],
            nonVisibleNodes: []
        })
        await translator.translateParagraph(node.container)
        expect(translator.getReadingProgress().translated).toBe(1)
        expect(service.sendMessage).not.toHaveBeenCalled()

        resolvePage("整页译文")
        await page
        expect(service.sendMessage).toHaveBeenCalledExactlyOnceWith(
            "device-activity",
            {
                type: "page-translated"
            }
        )
    })

    it("does not report a page when only a preserved standalone paragraph renders", async () => {
        const pageNode = makeNode("whole page paragraph", 0)
        const separate = makeNode(
            "a standalone paragraph excluded by the page rules",
            30
        )
        vi.mocked(DomSelector.prototype.extractTargetTextNodes).mockReturnValue(
            {
                result: [pageNode],
                stayOriginalMap: {},
                visibleNodes: [pageNode],
                nonVisibleNodes: []
            }
        )
        vi.spyOn(
            DomSelector.prototype,
            "extractParagraphTextNodes"
        ).mockReturnValue({
            result: [separate],
            stayOriginalMap: {},
            visibleNodes: [separate],
            nonVisibleNodes: []
        })
        translator = new ImmersiveTranslator({
            ...config,
            enableViewportTranslation: false
        })
        expect(await translator.translateParagraph(separate.container)).toBe(
            true
        )
        await vi.advanceTimersByTimeAsync(200)
        expect(translator.getReadingProgress().translated).toBe(1)

        service.translate
            .mockClear()
            .mockImplementation(async (_config, messages) => {
                if (messages[0].content.includes(pageNode.originText)) {
                    throw new Error("whole page translation failed")
                }
                return "恢复的独立段落译文"
            })
        await translator.startImmersiveTranslation()
        await vi.advanceTimersByTimeAsync(200)
        expect(service.translate).toHaveBeenCalledTimes(2)
        expect(document.body.textContent).toContain("恢复的独立段落译文")
        expect(service.sendMessage).not.toHaveBeenCalled()
    })

    it("uses opaque cache keys and retranslates after the mewCat prompt changes", async () => {
        const cache = new cacheModule.TieredTranslationCache({
            enableL2: false
        })
        vi.spyOn(cacheModule, "createDefaultCache").mockReturnValue(cache)
        const write = vi.spyOn(cache, "set")
        makeNode("An English paragraph to translate", 0)
        const settings = {
            ...config,
            currentModel: MEWCAT_TRANSLATE_MODEL_ID,
            cacheEnabled: true,
            mewcatTranslationPrompt: "Private glossary"
        }
        translator = new ImmersiveTranslator(settings)
        await translator.startImmersiveTranslation()
        await vi.advanceTimersByTimeAsync(200)

        const first = write.mock.calls[0][0]
        expect(first.context).toMatch(/"chat-completions","[0-9a-f]{64}"/)
        expect(first.context).not.toContain(settings.mewcatTranslationPrompt)
        expect(await cache.get(first)).toContain("译文")

        await translator.updateConfig({
            ...settings,
            mewcatTranslationPrompt: "New glossary"
        })
        await translator.startImmersiveTranslation()
        await vi.advanceTimersByTimeAsync(200)
        expect(service.translate).toHaveBeenCalledTimes(2)
        const second = write.mock.calls[1][0]
        expect(second.context).not.toBe(first.context)
        await translator.clearCurrentPageTranslationCache()
        expect(await cache.get(second)).toBeNull()
    })

    it.each([true, false])(
        "applies cache enable/disable changes to an existing translator (viewport: %s)",
        async enableViewportTranslation => {
            const cache = new cacheModule.TieredTranslationCache({
                enableL2: false
            })
            vi.spyOn(cacheModule, "createDefaultCache").mockReturnValue(cache)
            makeNode("An English paragraph to reuse after enabling cache", 0)
            const settings = { ...config, enableViewportTranslation }
            translator = new ImmersiveTranslator({
                ...settings,
                cacheEnabled: false
            })
            await translator.updateConfig({ ...settings, cacheEnabled: true })
            await translator.startImmersiveTranslation()
            await vi.advanceTimersByTimeAsync(100)
            await translator.startImmersiveTranslation()
            await vi.advanceTimersByTimeAsync(100)
            expect(service.translate).toHaveBeenCalledTimes(1)
            await translator.updateConfig({ ...settings, cacheEnabled: false })
            await translator.startImmersiveTranslation()
            await vi.advanceTimersByTimeAsync(100)
            expect(service.translate).toHaveBeenCalledTimes(2)
        }
    )

    it.each([
        [true, undefined],
        [false, undefined],
        [true, defaultExtensionConfig.maxRequestsPerSecond],
        [false, defaultExtensionConfig.maxRequestsPerSecond]
    ] as const)(
        "starts eight default requests without waiting for previous responses (viewport: %s, limit: %s)",
        async (enableViewportTranslation, maxRequestsPerSecond) => {
            for (let index = 0; index < 9; index++)
                makeNode(`paragraph ${index}`, index * 30)
            const pending: Array<() => void> = []
            service.translate.mockImplementation(
                () =>
                    new Promise<string>(resolve => {
                        pending.push(() => resolve("译文"))
                    })
            )
            translator = new ImmersiveTranslator({
                ...config,
                enableViewportTranslation,
                maxRequestsPerSecond
            })
            const started = translator.startImmersiveTranslation()
            try {
                await vi.advanceTimersByTimeAsync(100)
                expect(service.translate).toHaveBeenCalledTimes(8)
            } finally {
                translator.destroy()
                pending.forEach(resolve => resolve())
                await started
            }
        }
    )

    it.each([true, false])(
        "uses the actual webpage role for requests, cache reads/writes and clearing (viewport: %s)",
        async enableViewportTranslation => {
            const node = makeNode("An English paragraph about algorithms", 0)
            document.title = "Machine learning"
            const cache = new cacheModule.TieredTranslationCache({
                enableL2: false
            })
            vi.spyOn(cacheModule, "createDefaultCache").mockReturnValue(cache)
            const read = vi.spyOn(cache, "get")
            translator = new ImmersiveTranslator({
                ...config,
                cacheEnabled: true,
                enableViewportTranslation,
                aiRole: AiRole.FREE_TRANSLATOR,
                enableAutoAiRole: true
            })
            await translator.startImmersiveTranslation()
            await vi.advanceTimersByTimeAsync(200)
            expect(service.translate.mock.calls[0][0].aiRole).toBe(
                AiRole.AI_TRANSLATOR
            )
            const entry = {
                text: node.originText,
                sourceLang: "auto",
                targetLang: "zh-CN",
                modelId: config.currentModel!,
                aiRole: AiRole.AI_TRANSLATOR
            }
            expect(read).toHaveBeenCalledWith(entry)
            expect(await cache.get(entry)).toContain("译文")
            expect(
                await cache.get({ ...entry, aiRole: AiRole.FREE_TRANSLATOR })
            ).toBeNull()
            await translator.clearCurrentPageTranslationCache()
            expect(await cache.get(entry)).toBeNull()
        }
    )

    it("rechecks the webpage on new sessions and restores the manual role after disabling", async () => {
        makeNode("An English paragraph about a topic", 0)
        const settings = {
            ...config,
            aiRole: AiRole.FREE_TRANSLATOR,
            enableAutoAiRole: true
        }
        document.title = "Machine learning"
        translator = new ImmersiveTranslator(settings)
        await translator.startImmersiveTranslation()
        await vi.advanceTimersByTimeAsync(200)
        expect(service.translate.mock.calls.at(-1)?.[0].aiRole).toBe(
            AiRole.AI_TRANSLATOR
        )
        window.history.pushState({}, "", "/psychology")
        document.title = "Cognitive psychology"
        await translator.startImmersiveTranslation()
        await vi.advanceTimersByTimeAsync(200)
        expect(service.translate.mock.calls.at(-1)?.[0].aiRole).toBe(
            AiRole.PSYCHOLOGY_TRANSLATOR
        )
        await translator.updateConfig({ ...settings, enableAutoAiRole: false })
        await vi.advanceTimersByTimeAsync(200)
        expect(service.translate.mock.calls.at(-1)?.[0].aiRole).toBe(
            AiRole.FREE_TRANSLATOR
        )
    })

    it.each([true, false])(
        "does not cache a stale response under the next webpage role (viewport: %s)",
        async enableViewportTranslation => {
            const node = makeNode("An English paragraph reused across pages", 0)
            const cache = new cacheModule.TieredTranslationCache({
                enableL2: false
            })
            vi.spyOn(cacheModule, "createDefaultCache").mockReturnValue(cache)
            let finishOld!: (text: string) => void
            service.translate
                .mockImplementationOnce(
                    () =>
                        new Promise<string>(resolve => {
                            finishOld = resolve
                        })
                )
                .mockResolvedValue("新角色译文")
            document.title = "Machine learning"
            translator = new ImmersiveTranslator({
                ...config,
                cacheEnabled: true,
                enableViewportTranslation,
                enableAutoAiRole: true
            })
            const oldTask = translator.startImmersiveTranslation()
            await vi.advanceTimersByTimeAsync(100)
            document.title = "Cognitive psychology"
            const newTask = translator.startImmersiveTranslation()
            await vi.advanceTimersByTimeAsync(200)
            await newTask
            finishOld("旧角色译文")
            await oldTask
            await vi.advanceTimersByTimeAsync(200)
            const entry = {
                text: node.originText,
                sourceLang: "auto",
                targetLang: "zh-CN",
                modelId: config.currentModel!
            }
            expect(
                await cache.get({ ...entry, aiRole: AiRole.AI_TRANSLATOR })
            ).toBeNull()
            expect(
                await cache.get({
                    ...entry,
                    aiRole: AiRole.PSYCHOLOGY_TRANSLATOR
                })
            ).toBe("新角色译文")
            expect(node.container.textContent).not.toContain("旧角色译文")
        }
    )

    it.each([true, false])(
        "waits for cache lookup and resets loading on request failure (viewport: %s)",
        async enableViewportTranslation => {
            makeNode("An English paragraph awaiting cache", 0)
            const cache = new cacheModule.TieredTranslationCache({
                enableL2: false
            })
            vi.spyOn(cacheModule, "createDefaultCache").mockReturnValue(cache)
            let finishCache!: (text: string | null) => void
            vi.spyOn(cache, "get").mockImplementation(
                () =>
                    new Promise(resolve => {
                        finishCache = resolve
                    })
            )
            let failRequest!: (error: Error) => void
            service.translate.mockImplementation(
                () =>
                    new Promise((_resolve, reject) => {
                        failRequest = reject
                    })
            )
            const onRequestStateChange = vi.fn()
            translator = new ImmersiveTranslator({
                ...config,
                cacheEnabled: true,
                enableViewportTranslation,
                onRequestStateChange
            })
            const task = translator.startImmersiveTranslation()
            await vi.advanceTimersByTimeAsync(100)
            expect(service.translate).not.toHaveBeenCalled()
            expect(onRequestStateChange).not.toHaveBeenCalled()
            finishCache(null)
            await vi.advanceTimersByTimeAsync(100)
            expect(onRequestStateChange.mock.calls).toEqual([[true]])
            failRequest(new Error("translation unavailable"))
            await vi.advanceTimersByTimeAsync(100)
            await task
            expect(onRequestStateChange.mock.calls).toEqual([[true], [false]])
        }
    )
    it.each([true, false])(
        "tracks concurrent requests and ignores cleared requests (viewport: %s)",
        async enableViewportTranslation => {
            makeNode("First English paragraph", 0)
            makeNode("Second English paragraph", 50)
            const pending: Array<(text: string) => void> = []
            service.translate.mockImplementation(
                () => new Promise<string>(resolve => pending.push(resolve))
            )
            const onRequestStateChange = vi.fn()
            translator = new ImmersiveTranslator({
                ...config,
                enableViewportTranslation,
                onRequestStateChange
            })
            const task = translator.startImmersiveTranslation()
            await vi.advanceTimersByTimeAsync(100)
            expect(pending).toHaveLength(2)
            expect(onRequestStateChange.mock.calls).toEqual([[true]])
            pending[0]("第一段译文")
            await vi.advanceTimersByTimeAsync(10)
            expect(onRequestStateChange.mock.calls).toEqual([[true]])
            translator.clearAllTranslations()
            expect(onRequestStateChange.mock.calls).toEqual([[true], [false]])
            const next = translator.startImmersiveTranslation()
            await vi.advanceTimersByTimeAsync(100)
            expect(onRequestStateChange.mock.calls).toEqual([
                [true],
                [false],
                [true]
            ])
            pending[1]("旧请求译文")
            await vi.advanceTimersByTimeAsync(10)
            expect(onRequestStateChange.mock.calls).toEqual([
                [true],
                [false],
                [true]
            ])
            pending.slice(2).forEach(resolve => resolve("新译文"))
            await vi.advanceTimersByTimeAsync(100)
            await Promise.all([task, next])
            expect(onRequestStateChange.mock.calls).toEqual([
                [true],
                [false],
                [true],
                [false]
            ])
        }
    )
    it.each([true, false])(
        "keeps cached translations out of request loading (viewport: %s)",
        async enableViewportTranslation => {
            makeNode("An English paragraph from cache", 0)
            const cache = new cacheModule.TieredTranslationCache({
                enableL2: false
            })
            vi.spyOn(cacheModule, "createDefaultCache").mockReturnValue(cache)
            vi.spyOn(cache, "get").mockResolvedValue("缓存译文")
            const onRequestStateChange = vi.fn()
            translator = new ImmersiveTranslator({
                ...config,
                cacheEnabled: true,
                enableViewportTranslation,
                onRequestStateChange
            })
            await translator.startImmersiveTranslation()
            await vi.advanceTimersByTimeAsync(100)
            expect(service.translate).not.toHaveBeenCalled()
            expect(onRequestStateChange).not.toHaveBeenCalled()
            expect(document.body.textContent).toContain("缓存译文")
        }
    )
    it.each(
        [true, false].flatMap(viewport =>
            [false, true].map(failed => ({ viewport, failed }))
        )
    )(
        "discards a stale response after successive source updates (viewport: $viewport, failed: $failed)",
        async ({ viewport: enableViewportTranslation, failed }) => {
            const cache = new cacheModule.TieredTranslationCache({
                enableL2: false
            })
            vi.spyOn(cacheModule, "createDefaultCache").mockReturnValue(cache)
            const item = makeNode("Original paragraph", 0)
            const originalText = item.container.firstChild!
            translator = new ImmersiveTranslator({
                ...config,
                cacheEnabled: true,
                enableViewportTranslation,
                translationDisplayMode: "translation"
            })
            await translator.startImmersiveTranslation()
            await vi.advanceTimersByTimeAsync(100)
            let resolveStale!: (value: string) => void
            let rejectStale!: (error: Error) => void
            service.translate.mockImplementationOnce(
                () =>
                    new Promise<string>((resolve, reject) => {
                        resolveStale = resolve
                        rejectStale = reject
                    })
            )
            service.translate.mockResolvedValueOnce("最新译文")
            const updateSource = (text: string) => {
                originalText.textContent = text
                nodes = [
                    {
                        ...item,
                        originText: text,
                        textNodes: [{ ...item.textNodes![0], content: text }]
                    }
                ]
            }
            updateSource("First source revision")
            await vi.advanceTimersByTimeAsync(200)
            updateSource("Latest source revision")
            await vi.advanceTimersByTimeAsync(1200)
            expect(
                item.container.querySelector(".mewcat-wrapper")?.textContent
            ).toContain("最新译文")
            if (failed) rejectStale(new Error("outdated request failed"))
            else resolveStale("过期译文")
            await vi.advanceTimersByTimeAsync(200)
            expect(
                item.container.querySelector(".mewcat-wrapper")?.textContent
            ).toContain("最新译文")
            expect(item.container.textContent).not.toContain("过期译文")
            expect(translator.getReadingProgress().failed).toBe(0)
            expect(
                await cache.get({
                    text: "Latest source revision",
                    sourceLang: "auto",
                    targetLang: "zh-CN",
                    modelId: "google-translate",
                    aiRole: "DEFAULT"
                })
            ).toBe("最新译文")
        }
    )

    it.each([true, false])(
        "restyles existing translations without a new request (viewport: %s)",
        async enableViewportTranslation => {
            const item = makeNode("Original paragraph", 0)
            const settings = { ...config, enableViewportTranslation }
            translator = new ImmersiveTranslator(settings)
            await translator.startImmersiveTranslation()
            await vi.advanceTimersByTimeAsync(100)
            const translation = () =>
                item.container.querySelector<HTMLElement>(".mewcat-wrapper")!
            const text = translation().textContent
            expect(text).toContain("译文 Original paragraph")
            await translator.updateConfig({ ...settings, translationStyle: "none" })
            expect(translation().style.display).toBe("inline")
            expect(translation().textContent).toBe(text)
            await translator.updateConfig({ ...settings, translationStyle: "border" })
            expect(translation().style.display).toBe("inline-block")
            expect(translation().textContent).toBe(text)
            expect(item.container.querySelectorAll(".mewcat-wrapper")).toHaveLength(1)
            expect(requested()).toEqual(["Original paragraph"])
        }
    )

    it.each([true, false])(
        "switches display mode without requesting translations again (viewport: %s)",
        async enableViewportTranslation => {
            const item = makeNode("Original paragraph", 0)
            const original = item.container.firstChild!
            const initialHtml = item.container.innerHTML
            const settings = { ...config, enableViewportTranslation }
            translator = new ImmersiveTranslator(settings)
            await translator.startImmersiveTranslation()
            await vi.advanceTimersByTimeAsync(100)
            expect(original.parentElement).toBe(item.container)

            await translator.updateConfig({
                ...settings,
                translationDisplayMode: "translation"
            })
            await vi.advanceTimersByTimeAsync(200)
            expect(
                original.parentElement?.getAttribute("data-mewcat-original")
            ).toBe(item.id)
            expect(
                window.getComputedStyle(original.parentElement!).display
            ).toBe("none")
            expect(
                item.container.querySelector(".mewcat-wrapper")?.textContent
            ).toContain("译文 Original paragraph")

            await translator.updateConfig({
                ...settings,
                translationDisplayMode: "bilingual"
            })
            await vi.advanceTimersByTimeAsync(200)
            expect(original.parentElement).toBe(item.container)
            expect(requested()).toEqual(["Original paragraph"])

            await translator.updateConfig({
                ...settings,
                translationDisplayMode: "translation"
            })
            translator.clearAllTranslations()
            expect(item.container.firstChild).toBe(original)
            expect(item.container.innerHTML).toBe(initialHtml)
        }
    )

    it.each(["", "<span> &nbsp; </span>", "Original paragraph", "failure"])(
        "keeps the original visible until a usable translation arrives (%s)",
        async result => {
            const item = makeNode("Original paragraph", 0)
            const original = item.container.firstChild!
            let resolve!: (value: string) => void
            let reject!: (reason: Error) => void
            service.translate.mockImplementationOnce(
                () =>
                    new Promise<string>((done, fail) => {
                        resolve = done
                        reject = fail
                    })
            )
            translator = new ImmersiveTranslator({
                ...config,
                translationDisplayMode: "translation"
            })
            await translator.startImmersiveTranslation()
            await vi.advanceTimersByTimeAsync(50)
            expect(original.parentElement).toBe(item.container)
            if (result === "failure")
                reject(new Error("test translation failed"))
            else resolve(result)
            await vi.advanceTimersByTimeAsync(100)
            expect(original.parentElement).toBe(item.container)
            expect(
                item.container.querySelector("[data-mewcat-original]")
            ).toBeNull()
        }
    )

    it.each([true, false])(
        "keeps original extraction stable in translation-only mode and translates changed and newly added content (viewport: %s)",
        async enableViewportTranslation => {
            vi.mocked(DomSelector.prototype.initialize).mockRestore()
            vi.mocked(
                DomSelector.prototype.extractTargetTextNodes
            ).mockRestore()
            vi.stubGlobal("chrome", {
                runtime: { getURL: (path: string) => path }
            })
            vi.stubGlobal(
                "fetch",
                vi.fn(async () => ({ json: async () => rules }))
            )
            vi.spyOn(
                HTMLElement.prototype,
                "getBoundingClientRect"
            ).mockImplementation(function () {
                return this.closest("[data-mewcat-original]")
                    ? new DOMRect(0, 0, 0, 0)
                    : new DOMRect(0, 0, 500, 300)
            })
            const item = makeNode("This is the first visible paragraph.", 0)
            item.container.innerHTML =
                'This is the first <a href="/article">visible paragraph</a>.'
            const originalText = item.container.firstChild!
            const link = item.container.querySelector("a")!
            const click = vi.fn((event: Event) => event.preventDefault())
            link.addEventListener("click", click)
            translator = new ImmersiveTranslator({
                ...config,
                enableViewportTranslation,
                translationDisplayMode: "translation",
                neverTranslateLanguages: [],
                alwaysTranslateLanguages: []
            })
            await vi.advanceTimersByTimeAsync(20)
            await translator.startImmersiveTranslation()
            await vi.advanceTimersByTimeAsync(300)
            expect(
                item.container.querySelector("[data-mewcat-original]")
            ).not.toBeNull()
            expect(requested()).toHaveLength(1)
            makeNode("Another paragraph is added dynamically.", 0)
            await vi.advanceTimersByTimeAsync(1200)
            expect(requested()).toHaveLength(2)
            expect(document.querySelectorAll(".mewcat-wrapper")).toHaveLength(2)
            await translator.updateConfig({
                ...config,
                enableViewportTranslation,
                neverTranslateLanguages: [],
                alwaysTranslateLanguages: []
            })
            link.click()
            expect(click).toHaveBeenCalledOnce()
            expect(item.container.querySelector("a")).toBe(link)
            await translator.updateConfig({
                ...config,
                enableViewportTranslation,
                translationDisplayMode: "translation",
                neverTranslateLanguages: [],
                alwaysTranslateLanguages: []
            })
            originalText.textContent =
                "Updated original text with the same node reference and "
            await vi.advanceTimersByTimeAsync(1200)
            expect(requested()).toHaveLength(3)
            expect(
                item.container.querySelector(".mewcat-wrapper")?.textContent
            ).toContain("Updated original text")
            item.container.textContent =
                "The article now contains replacement text."
            await vi.advanceTimersByTimeAsync(1200)
            expect(requested()).toHaveLength(4)
            expect(
                item.container.querySelector(".mewcat-wrapper")?.textContent
            ).toContain("replacement text")
            expect(
                item.container.querySelector("[data-mewcat-original]")
            ).not.toBeNull()
            translator.clearAllTranslations()
            expect(item.container.innerHTML).toBe(
                "The article now contains replacement text."
            )
            expect(link.isConnected).toBe(false)
            expect(document.querySelector("[data-mewcat-original]")).toBeNull()
        }
    )

    it("allows an explicit translation on an excluded site and preserves its rules", async () => {
        makeNode("Manual reading", 0)
        translator = new ImmersiveTranslator({
            ...config,
            neverTranslateUrls: ["localhost"]
        })
        await translator.startImmersiveTranslation({ manual: true })
        await vi.advanceTimersByTimeAsync(100)
        expect(requested()).toContain("Manual reading")
        expect(translator.getReadingProgress().translated).toBe(1)
    })
    it("keeps manual source language in the actual translation runtime", async () => {
        makeNode("Bonjour", 0)
        translator = new ImmersiveTranslator(config)
        translator.setSourceLanguage("fr")
        await translator.startImmersiveTranslation()
        await vi.advanceTimersByTimeAsync(100)
        expect(service.translate.mock.calls[0][0].sourceLanguage).toBe("fr")
    })
    it("keeps real DOM extraction stable after translation markup and later mutations", async () => {
        vi.mocked(DomSelector.prototype.initialize).mockRestore()
        vi.mocked(DomSelector.prototype.extractTargetTextNodes).mockRestore()
        vi.stubGlobal("chrome", { runtime: { getURL: (path: string) => path } })
        vi.stubGlobal(
            "fetch",
            vi.fn(async () => ({ json: async () => rules }))
        )
        vi.spyOn(
            HTMLElement.prototype,
            "getBoundingClientRect"
        ).mockImplementation(() => new DOMRect(0, 0, 500, 300))
        makeNode("This is the visible paragraph for reading.", 0)
        makeNode("This distant paragraph should wait for the reader.", 4000)
        translator = new ImmersiveTranslator({
            ...config,
            neverTranslateLanguages: [],
            alwaysTranslateLanguages: []
        })
        await vi.advanceTimersByTimeAsync(20)
        await translator.startImmersiveTranslation()
        await vi.advanceTimersByTimeAsync(100)
        makeNode("Another distant paragraph is inserted dynamically.", 5000)
        await vi.advanceTimersByTimeAsync(200)
        expect(requested()).toEqual([
            "This is the visible paragraph for reading."
        ])
        expect(document.body.textContent).toContain(
            "译文 This is the visible paragraph for reading."
        )
        Object.defineProperty(window, "scrollY", {
            configurable: true,
            value: 4000
        })
        document.dispatchEvent(new Event("scroll"))
        await vi.advanceTimersByTimeAsync(300)
        expect(requested()).toEqual([
            "This is the visible paragraph for reading.",
            "This distant paragraph should wait for the reader."
        ])
    })
    it("refreshes source text references when a framework replaces identical text nodes", async () => {
        const item = makeNode("same-text", 4000)
        translator = new ImmersiveTranslator(config)
        await translator.startImmersiveTranslation()
        await vi.advanceTimersByTimeAsync(100)
        item.container.textContent = "same-text"
        nodes = [
            {
                ...item,
                textNodes: [
                    {
                        ...item.textNodes![0],
                        element: item.container.firstChild as HTMLElement
                    }
                ]
            }
        ]
        await vi.advanceTimersByTimeAsync(100)
        Object.defineProperty(window, "scrollY", {
            configurable: true,
            value: 4000
        })
        document.dispatchEvent(new Event("scroll"))
        await vi.advanceTimersByTimeAsync(300)
        expect(requested()).toEqual(["same-text"])
        expect(document.body.textContent).toContain("译文 same-text")
    })

    it("restores an already completed translation after identical source DOM is rebuilt without another request", async () => {
        const item = makeNode("same-text", 0)
        translator = new ImmersiveTranslator(config)
        await translator.startImmersiveTranslation()
        await vi.advanceTimersByTimeAsync(100)
        item.container.textContent = "same-text"
        nodes = [
            {
                ...item,
                textNodes: [
                    {
                        ...item.textNodes![0],
                        element: item.container.firstChild as HTMLElement
                    }
                ]
            }
        ]
        await vi.advanceTimersByTimeAsync(200)
        expect(requested()).toEqual(["same-text"])
        expect(document.body.textContent).toContain("译文 same-text")
    })

    it("removes queued source text which no longer exists even if its container stays connected", async () => {
        const item = makeNode("removed-text", 4000)
        translator = new ImmersiveTranslator(config)
        await translator.startImmersiveTranslation()
        await vi.advanceTimersByTimeAsync(100)
        item.container.textContent = ""
        nodes = []
        await vi.advanceTimersByTimeAsync(100)
        Object.defineProperty(window, "scrollY", {
            configurable: true,
            value: 4000
        })
        document.dispatchEvent(new Event("scroll"))
        await vi.advanceTimersByTimeAsync(300)
        expect(requested()).toEqual([])
    })
    it("starts a persistent reading session without translating far content or generating a full-page summary", async () => {
        makeNode("near", 10)
        makeNode("far", 4000)
        translator = new ImmersiveTranslator({ ...config, enableContext: true })
        await translator.startImmersiveTranslation()
        await vi.advanceTimersByTimeAsync(100)
        expect(requested()).toEqual(["near"])
        expect(service.summary).not.toHaveBeenCalled()
        expect(document.body.textContent).toContain("译文 near")
        Object.defineProperty(window, "scrollY", {
            configurable: true,
            value: 4000
        })
        document.dispatchEvent(new Event("scroll"))
        await vi.advanceTimersByTimeAsync(199)
        expect(requested()).toEqual(["near"])
        await vi.advanceTimersByTimeAsync(100)
        expect(requested()).toEqual(["near", "far"])
        expect(document.body.textContent).toContain("译文 far")
    })

    it("keeps whole-page translation when the flag is absent", async () => {
        makeNode("near", 0)
        makeNode("far", 4000)
        translator = new ImmersiveTranslator({
            ...config,
            enableViewportTranslation: undefined
        })
        await translator.startImmersiveTranslation()
        expect(requested()).toEqual(["near", "far"])
    })

    it("routes dynamically inserted far nodes through the same range restriction", async () => {
        makeNode("near", 0)
        translator = new ImmersiveTranslator(config)
        await translator.startImmersiveTranslation()
        await vi.advanceTimersByTimeAsync(100)
        makeNode("added-far", 4000)
        await vi.advanceTimersByTimeAsync(300)
        expect(requested()).toEqual(["near"])
        Object.defineProperty(window, "scrollY", {
            configurable: true,
            value: 4000
        })
        document.dispatchEvent(new Event("scroll"))
        await vi.advanceTimersByTimeAsync(300)
        expect(requested()).toEqual(["near", "added-far"])
    })

    it("disabling the flag fills the rest of the page without retranslating completed content", async () => {
        makeNode("near", 0)
        makeNode("far", 4000)
        translator = new ImmersiveTranslator(config)
        await translator.startImmersiveTranslation()
        await vi.advanceTimersByTimeAsync(100)
        await translator.updateConfig({
            ...config,
            enableViewportTranslation: false
        })
        await vi.advanceTimersByTimeAsync(100)
        expect(requested()).toEqual(["near", "far"])
    })

    it("enabling the flag stops the old full-page queue and retains its in-flight result", async () => {
        let resolve!: (text: string) => void
        service.translate.mockImplementationOnce(
            () =>
                new Promise(done => {
                    resolve = done
                })
        )
        makeNode("near", 0)
        makeNode("far", 4000)
        translator = new ImmersiveTranslator({
            ...config,
            enableViewportTranslation: false,
            maxRequestsPerSecond: 1
        })
        const start = translator.startImmersiveTranslation()
        await vi.advanceTimersByTimeAsync(20)
        await translator.updateConfig({ ...config, maxRequestsPerSecond: 1 })
        resolve("译文 near")
        await start
        await vi.advanceTimersByTimeAsync(1200)
        expect(requested()).toEqual(["near"])
        expect(document.body.textContent).toContain("译文 near")
    })

    it("does not render an old response after a session is cleared and restarted", async () => {
        let resolve!: (text: string) => void
        service.translate.mockImplementationOnce(
            () =>
                new Promise(done => {
                    resolve = done
                })
        )
        makeNode("near", 0)
        translator = new ImmersiveTranslator(config)
        await translator.startImmersiveTranslation()
        await vi.advanceTimersByTimeAsync(20)
        translator.clearAllTranslations()
        await translator.startImmersiveTranslation()
        await vi.advanceTimersByTimeAsync(50)
        resolve("过期结果")
        await vi.advanceTimersByTimeAsync(100)
        expect(document.body.textContent).not.toContain("过期结果")
        expect(document.body.textContent).toContain("译文 near")
    })

    it("translates replacement text in a reused element without retaining its previous translation", async () => {
        const item = makeNode("reused", 0)
        translator = new ImmersiveTranslator(config)
        await translator.startImmersiveTranslation()
        await vi.advanceTimersByTimeAsync(100)
        item.container.firstChild!.textContent = "replacement"
        nodes = [
            {
                ...item,
                originText: "replacement",
                textNodes: [{ ...item.textNodes![0], content: "replacement" }]
            }
        ]
        await vi.advanceTimersByTimeAsync(1200)
        expect(requested()).toEqual(["reused", "replacement"])
        expect(document.body.textContent).not.toContain("译文 reused")
        expect(document.body.textContent).toContain("译文 replacement")
    })

    it("uses a changed target language for later reading tasks and discards the previous session", async () => {
        makeNode("near", 0)
        translator = new ImmersiveTranslator(config)
        await translator.startImmersiveTranslation()
        await vi.advanceTimersByTimeAsync(100)
        await translator.updateConfig({ ...config, targetLanguage: "ja" })
        await vi.advanceTimersByTimeAsync(100)
        expect(service.translate.mock.calls.at(-1)![2]).toBe("ja")
    })
})
