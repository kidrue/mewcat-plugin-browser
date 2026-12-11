// @vitest-environment jsdom
import React from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { TranslateTextPanel } from "../src/components/TranslateTextPanel"
import { parseSelectionAnalysis } from "../src/features/selection-translation/selectionAnalysis"
import { TranslationServiceUnavailableError } from "../src/features/translation-services/translationService"
import { AiModel_Platform_Enum } from "../src/types/aiModel"
import type { ExtensionConfig } from "../src/types/config"

const mocks = vi.hoisted(() => ({
    config: {} as ExtensionConfig,
    translateText: vi.fn(),
    summarizeSelection: vi.fn(),
    explainConcept: vi.fn()
}))
vi.mock("@/state/config", () => ({ useConfig: () => mocks.config }))
vi.mock(
    "@/features/translation-services/translationService",
    async importOriginal => ({
        ...(await importOriginal<
            typeof import("../src/features/translation-services/translationService")
        >()),
        translateText: mocks.translateText,
        summarizeSelection: mocks.summarizeSelection,
        streamConceptExplanation: mocks.explainConcept
    })
)
const act = (
    React as typeof React & {
        unstable_act: typeof import("react-dom/test-utils").act
    }
).unstable_act
const flushEffects = () =>
    act(async () => {
        await Promise.resolve()
    })
function deferred<T>() {
    let resolve!: (value: T) => void
    const promise = new Promise<T>(done => {
        resolve = done
    })
    return { promise, resolve }
}
let root: Root | undefined
const host = () => document.querySelector<HTMLDivElement>("#host")!
async function render(
    props: React.ComponentProps<typeof TranslateTextPanel> = {}
) {
    root ??= createRoot(host())
    await act(async () =>
        root!.render(<TranslateTextPanel data="gravity" {...props} />)
    )
    await flushEffects()
    return host()
}
async function renderExplanation(explanation: string, onFinished?: () => void) {
    mocks.explainConcept.mockResolvedValueOnce(
        `[EXPLAIN]\n[TRANSLATION]\n引力\n[TERMS]\n${explanation}`
    )
    return { host: await render({ onFinished }) }
}
beforeEach(() => {
    document.body.innerHTML = "<div id=host></div>"
    Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })
    mocks.config = {
        targetLanguage: "zh-CN",
        currentModel: "configured-model",
        aiRole: "DEFAULT",
        aiModelList: [
            {
                id: "configured-model",
                name: "Configured model",
                enabled: true,
                type: AiModel_Platform_Enum.OPENAI,
                params: { apiKey: "test-key", modelName: "test-model" }
            }
        ]
    } as ExtensionConfig
    mocks.translateText.mockReset().mockResolvedValue("凡尔赛条约")
    mocks.summarizeSelection.mockReset()
    mocks.explainConcept
        .mockReset()
        .mockResolvedValue(
            "[EXPLAIN]\n[TRANSLATION]\n引力\n[TERMS]\n## 简释\n\n物体之间的吸引作用。"
        )
})
afterEach(async () => {
    if (root) await act(async () => root!.unmount())
    root = undefined
    vi.useRealTimers()
})

describe("automatic selection explanation", () => {
    it("does not analyze with another model when a built-in service is selected", async () => {
        mocks.config = { ...mocks.config, currentModel: "google-translate" }
        await render()
        expect(mocks.explainConcept).not.toHaveBeenCalled()
        expect(mocks.translateText).toHaveBeenCalledWith(
            mocks.config,
            expect.any(Array),
            "zh-CN"
        )
    })

    it("shows an unavailable translation service without masking it as a network failure", async () => {
        mocks.config = {
            ...mocks.config,
            currentModel: "missing",
            aiModelList: []
        }
        mocks.translateText.mockRejectedValueOnce(
            new TranslationServiceUnavailableError()
        )
        await render()
        expect(host().textContent).toContain("没有对应的翻译服务")
    })
    it("explains terms automatically in one request with context and no translation or explanation button", async () => {
        const onResultChange = vi.fn()
        await render({
            data: "gravity",
            pageTitle: "Physics",
            context: "mass and gravity",
            onResultChange
        })
        expect(mocks.explainConcept).toHaveBeenCalledTimes(1)
        expect(mocks.explainConcept).toHaveBeenCalledWith(
            mocks.config,
            {
                text: "gravity",
                pageTitle: "Physics",
                context: "mass and gravity",
                detectTerms: true
            },
            "zh-CN",
            expect.any(Object)
        )
        expect(mocks.translateText).not.toHaveBeenCalled()
        expect(host().querySelector("h2")?.textContent).toBe("简释")
        expect(host().querySelector("button")).toBeNull()
        expect(host().textContent).not.toContain("[EXPLAIN]")
        expect(onResultChange).toHaveBeenLastCalledWith(
            expect.objectContaining({
                mode: "explain",
                loading: false,
                value: "引力",
                explanation: "## 简释\n\n物体之间的吸引作用。"
            })
        )
    })
    it("waits for analysis before translating ordinary text with the selected service", async () => {
        const pending = deferred<string>()
        mocks.explainConcept.mockReturnValueOnce(pending.promise)
        await render({ data: "hello", onResultChange: vi.fn() })
        expect(mocks.translateText).not.toHaveBeenCalled()
        await act(async () => {
            pending.resolve("[TRANSLATE]")
            await pending.promise
        })
        expect(mocks.translateText).toHaveBeenCalledWith(
            mocks.config,
            [{ role: "user", content: "hello" }],
            "zh-CN"
        )
        expect(host().textContent).toContain("凡尔赛条约")
        expect(host().textContent).not.toContain("术语解释：")
        expect(
            host().querySelectorAll(".mewcat-translation-mark")
        ).toHaveLength(1)
    })
    it("translates immediately without an AI model and gives a configuration hint", async () => {
        mocks.config = { ...mocks.config, aiModelList: [] }
        await render()
        expect(mocks.explainConcept).not.toHaveBeenCalled()
        expect(host().textContent).toContain("凡尔赛条约")
        expect(host().textContent).toContain(
            "当前翻译服务不支持术语解释或模型不可用"
        )
    })
    it.each(["", "## unmarked", "[EXPLAIN]\n ", "[TRANSLATE]\ninvalid body"])(
        "falls back once for malformed analysis %j",
        async response => {
            mocks.explainConcept.mockResolvedValueOnce(response)
            await render()
            expect(mocks.translateText).toHaveBeenCalledTimes(1)
            expect(host().textContent).toContain(
                "术语解释暂不可用，已使用普通翻译"
            )
            expect(host().textContent).not.toContain(response || "[EXPLAIN]")
        }
    )
    it("discards partial explanation on stream failure and safely falls back once", async () => {
        mocks.explainConcept.mockImplementationOnce(
            async (_c, _i, _l, options) => {
                options.onDelta("[EXPLAIN]\n## 不完整解释")
                throw new Error("https://private-proxy.example/internal")
            }
        )
        await render()
        expect(mocks.translateText).toHaveBeenCalledTimes(1)
        expect(host().textContent).toContain("凡尔赛条约")
        expect(host().textContent).not.toContain("不完整解释")
        expect(host().textContent).not.toContain("private-proxy")
    })
    it("retries only the failed translation without repeating the AI request", async () => {
        mocks.explainConcept.mockResolvedValueOnce("[TRANSLATE]")
        mocks.translateText.mockRejectedValueOnce(new Error("private failure"))
        await render()
        expect(host().textContent).not.toContain("private failure")
        await act(async () =>
            host().querySelector<HTMLButtonElement>("button")!.click()
        )
        expect(mocks.translateText).toHaveBeenCalledTimes(2)
        expect(mocks.explainConcept).toHaveBeenCalledTimes(1)
        expect(host().textContent).toContain("凡尔赛条约")
    })
    it("buffers split route markers and throttles streaming layout updates", async () => {
        const pending = deferred<string>()
        let delta!: (text: string) => void
        mocks.explainConcept.mockImplementationOnce((_c, _i, _l, options) => {
            delta = options.onDelta
            return pending.promise
        })
        const onFinished = vi.fn()
        await render({ onFinished })
        vi.useFakeTimers()
        onFinished.mockClear()
        for (const chunk of [
            "[EX",
            "PLAIN]",
            "\n[TRANSLATION]\n引力\n[TE",
            "RMS]",
            "\n## 简释",
            "\n\n",
            "引",
            "力"
        ]) {
            await act(async () => delta(chunk))
        }
        expect(host().querySelector("h2")?.textContent).toBe("简释")
        expect(host().textContent).not.toContain("[EX")
        expect(onFinished).not.toHaveBeenCalled()
        await act(async () => vi.advanceTimersByTimeAsync(32))
        expect(onFinished).toHaveBeenCalledTimes(1)
        await act(async () => {
            pending.resolve(
                "[EXPLAIN]\n[TRANSLATION]\n引力\n[TERMS]\n## 简释\n\n引力"
            )
            await pending.promise
        })
        expect(onFinished).toHaveBeenCalledTimes(2)
    })
    it("streams the full translation before the explanations arrive", async () => {
        const pending = deferred<string>()
        let delta!: (text: string) => void
        mocks.explainConcept.mockImplementationOnce((_c, _i, _l, options) => {
            delta = options.onDelta
            return pending.promise
        })
        await render()
        await act(async () =>
            delta("[EXPLAIN]\n[TRANSLATION]\n模型使用注意力机制。\n[TE")
        )
        expect(host().textContent).toContain("译文：模型使用注意力机制。")
        expect(host().textContent).not.toContain("[TE")
        expect(host().textContent).not.toContain("术语解释：")
        await act(async () => {
            delta("RMS]\n**attention**：分配权重的机制。")
            pending.resolve(
                "[EXPLAIN]\n[TRANSLATION]\n模型使用注意力机制。\n[TERMS]\n**attention**：分配权重的机制。"
            )
        })
        expect(host().textContent).toContain(
            "术语解释：attention：分配权重的机制。"
        )
        expect(
            host().querySelector("[aria-busy]")?.getAttribute("aria-busy")
        ).toBe("false")
        expect(mocks.translateText).not.toHaveBeenCalled()
    })
    it.each(["text", "context", "model", "language"])(
        "cancels stale analysis when %s changes",
        async change => {
            const pending = deferred<string>()
            let stream!: {
                signal: AbortSignal
                onDelta: (text: string) => void
            }
            mocks.explainConcept.mockImplementationOnce(
                (_c, _i, _l, options) => {
                    stream = options
                    return pending.promise
                }
            )
            await render({ context: "old" })
            await act(async () => stream.onDelta("[EXPLAIN]\n## 旧解释"))
            if (change === "model")
                mocks.config = {
                    ...mocks.config,
                    currentModel: "new-model",
                    aiModelList: mocks.config.aiModelList.map(model => ({
                        ...model,
                        id: "new-model"
                    }))
                }
            if (change === "language")
                mocks.config = { ...mocks.config, targetLanguage: "en" }
            await render({
                data: change === "text" ? "new text" : "gravity",
                context: change === "context" ? "new" : "old"
            })
            expect(stream.signal.aborted).toBe(true)
            await act(async () => {
                stream.onDelta("迟到片段")
                pending.resolve("[TRANSLATE]")
                await pending.promise
            })
            expect(host().textContent).not.toContain("旧解释")
            expect(host().textContent).not.toContain("迟到")
            expect(mocks.translateText).not.toHaveBeenCalled()
            expect(mocks.explainConcept).toHaveBeenCalledTimes(2)
        }
    )
    it.each(["hide", "unmount"])(
        "aborts analysis on %s without triggering fallback",
        async action => {
            const pending = deferred<string>()
            let signal!: AbortSignal
            mocks.explainConcept.mockImplementationOnce(
                (_c, _i, _l, options) => {
                    signal = options.signal
                    return pending.promise
                }
            )
            await render()
            if (action === "hide") await render({ active: false })
            else {
                await act(async () => root!.unmount())
                root = undefined
            }
            expect(signal.aborted).toBe(true)
            await act(async () => {
                pending.resolve("[TRANSLATE]")
                await pending.promise
            })
            expect(mocks.translateText).not.toHaveBeenCalled()
        }
    )
    it("ignores an old ordinary translation that finishes after a new selection", async () => {
        const pending = deferred<string>()
        mocks.explainConcept.mockResolvedValueOnce("[TRANSLATE]")
        mocks.translateText.mockReturnValueOnce(pending.promise)
        await render({ data: "hello" })
        await render({ data: "gravity" })
        await act(async () => {
            pending.resolve("旧译文")
            await pending.promise
        })
        expect(host().textContent).not.toContain("旧译文")
        expect(host().textContent).toContain("物体之间")
    })
    it("renders ordinary translation as plain text", async () => {
        mocks.explainConcept.mockResolvedValueOnce("[TRANSLATE]")
        mocks.translateText.mockResolvedValueOnce("**hello**")
        await render()
        expect(host().textContent).toContain("**hello**")
        expect(host().querySelector("strong")).toBeNull()
    })
    it("renders basic Markdown only for concept explanations", async () => {
        mocks.translateText.mockResolvedValueOnce("**凡尔赛条约**")
        const { host } = await renderExplanation(
            [
                "# 类别",
                "",
                "**历史事件**，又称*和平条约*。",
                "",
                "- 背景",
                "- 语境",
                "",
                "1. 起因",
                "2. 影响",
                "",
                "> 需要结合上下文理解。",
                "",
                "行内代码：`treaty`。",
                "",
                "```text",
                "  first line",
                "    second line",
                "```"
            ].join("\n")
        )

        expect(host.textContent).not.toContain("**凡尔赛条约**")
        expect(host.querySelector("h1")?.textContent).toBe("类别")
        expect(host.querySelector("strong")?.textContent).toBe("历史事件")
        expect(host.querySelector("em")?.textContent).toBe("和平条约")
        expect(
            Array.from(host.querySelectorAll("ul > li"), li => li.textContent)
        ).toEqual(["背景", "语境"])
        expect(
            Array.from(host.querySelectorAll("ol > li"), li => li.textContent)
        ).toEqual(["起因", "影响"])
        expect(host.querySelector("blockquote p")?.textContent).toBe(
            "需要结合上下文理解。"
        )
        expect(host.querySelector("p > code")?.textContent).toBe("treaty")
        expect(host.querySelector("pre > code")?.textContent).toBe(
            "  first line\n    second line\n"
        )
        expect(host.textContent).toContain("AI 生成，未联网核验")
    })

    it("opens safe explanation links in an isolated new tab", async () => {
        const { host } = await renderExplanation(
            '[参考资料](https://example.com/history "历史资料")'
        )
        const link = host.querySelector("a")

        expect(link?.textContent).toBe("参考资料")
        expect(link?.getAttribute("href")).toBe("https://example.com/history")
        expect(link?.getAttribute("title")).toBe("历史资料")
        expect(link?.getAttribute("target")).toBe("_blank")
        expect(link?.getAttribute("rel")).toBe("noopener noreferrer")
    })

    it.each(["javascript:alert%281%29", "data:text/html;base64,PHNjcmlwdD4="])(
        "does not turn an unsafe URL into a navigation: %s",
        async url => {
            const { host } = await renderExplanation(`[危险链接](${url})`)

            expect(host.textContent).toContain("危险链接")
            expect(host.querySelector("a[href]")).toBeNull()
            expect(host.textContent).not.toContain(url)
        }
    )

    it("skips raw HTML while still rendering surrounding Markdown", async () => {
        const { host } = await renderExplanation(
            [
                "**可读解释**",
                "",
                '<script>alert("unsafe")</script>',
                "",
                '<iframe src="https://example.com/embed"></iframe>',
                "",
                '<img src="https://example.com/tracker.png" onerror="alert(1)">',
                "",
                "普通文本<span>保留文字</span>。"
            ].join("\n")
        )

        expect(host.querySelector("strong")?.textContent).toBe("可读解释")
        expect(host.querySelector("script, iframe, img, [onerror]")).toBeNull()
        expect(host.textContent).not.toContain("<script>")
        expect(host.textContent).not.toContain("unsafe")
        expect(host.textContent).toContain("普通文本保留文字。")
    })

    it("shows image alt text without loading remote images", async () => {
        const { host } = await renderExplanation(
            "背景：![历史示意图](https://example.com/tracker.png)"
        )

        expect(host.textContent).toContain("背景：历史示意图")
        expect(host.querySelector("img")).toBeNull()
        expect(host.innerHTML).not.toContain("https://example.com/tracker.png")
    })
})

describe("selection translation and terms", () => {
    const response =
        "[EXPLAIN]\n[TRANSLATION]\n模型使用注意力机制和嵌入。\n[TERMS]\n- **attention**：分配权重的机制。\n- **embedding**：数据的向量表示。"
    it("shows a complete translation followed by separate concept explanations in one request", async () => {
        mocks.explainConcept.mockResolvedValueOnce(response)
        await render({ data: "The model uses attention and embeddings." })
        expect(host().textContent).toContain("译文：模型使用注意力机制和嵌入。")
        expect(host().textContent).toContain("术语解释：")
        expect(host().textContent).toContain("attention：分配权重的机制。")
        expect(host().textContent).toContain("embedding：数据的向量表示。")
        expect(mocks.translateText).not.toHaveBeenCalled()
        expect(mocks.explainConcept).toHaveBeenCalledTimes(1)
    })
    it("buffers every split of section markers without leaking them into fields", () => {
        for (let end = 0; end < response.length; end++) {
            const parsed = parseSelectionAnalysis(response.slice(0, end))
            if (parsed.mode === "explain") {
                expect(parsed.value).not.toMatch(/\[/)
                expect(parsed.explanation).not.toMatch(/\[|\]/)
            }
        }
        expect(parseSelectionAnalysis(response, true)).toEqual({
            mode: "explain",
            value: "模型使用注意力机制和嵌入。",
            explanation:
                "- **attention**：分配权重的机制。\n- **embedding**：数据的向量表示。"
        })
    })
    it("preserves long multiline translations and accepts CRLF section boundaries", () => {
        expect(
            parseSelectionAnalysis(
                "[EXPLAIN]\r\n[TRANSLATION]\r\n第一句完整译文。\r\n第二句保留段落。\r\n[TERMS]\r\n**term**：概念解释。",
                true
            )
        ).toEqual({
            mode: "explain",
            value: "第一句完整译文。\n第二句保留段落。",
            explanation: "**term**：概念解释。"
        })
    })
    it.each([
        "[EXPLAIN]\n解释但缺少译文",
        "[EXPLAIN]\n[TRANSLATION]\n\n[TERMS]\n术语解释",
        "[EXPLAIN]\n[TRANSLATION]\n完整译文\n[TERMS]\n",
        "[EXPLAIN]\n[TRANSLATION]\n[TRANSLATION]\n[TERMS]\n概念解释",
        "[EXPLAIN]\n[TRANSLATION]\n完整译文\n[TERMS]\n[TERMS]",
        "[EXPLAIN]\n[TERMS]\n概念解释\n[TRANSLATION]\n完整译文"
    ])(
        "falls back to full translation for missing or malformed sections: %s",
        async response => {
            mocks.explainConcept.mockResolvedValueOnce(response)
            await render()
            expect(host().textContent).toContain("凡尔赛条约")
            expect(host().textContent).not.toContain("[TERMS]")
            expect(mocks.translateText).toHaveBeenCalledTimes(1)
        }
    )
    it("never publishes repeated control markers or their streamed prefixes", () => {
        const malformed =
            "[EXPLAIN]\n[TRANSLATION]\n完整译文\n[TERMS]\n概念解释\n[TRANSLATION]"
        for (let end = 0; end <= malformed.length; end++) {
            const parsed = parseSelectionAnalysis(malformed.slice(0, end))
            if (parsed.mode === "explain") {
                expect(parsed.value).not.toContain("[")
                expect(parsed.explanation).not.toContain("[")
            }
        }
        expect(() => parseSelectionAnalysis(malformed, true)).toThrow()
    })
})

describe("explicit selection actions", () => {
    it.each(["summary", "explain"] as const)(
        "supports mewCat %s without a configured personal model",
        async action => {
            mocks.config = {
                ...mocks.config,
                currentModel: "mewcat-translate",
                aiModelList: []
            }
            const expected = action === "summary" ? "总结结果" : "解释结果"
            const generate =
                action === "summary"
                    ? mocks.summarizeSelection
                    : mocks.explainConcept
            generate.mockResolvedValueOnce(expected)
            const panel = await render({ action })
            expect(panel.textContent).toContain(expected)
        }
    )
    it("translates without first classifying the selection", async () => {
        const panel = await render({ action: "translate" })
        expect(panel.textContent).toContain("凡尔赛条约")
        expect(panel.querySelector("details blockquote")?.textContent).toBe(
            "gravity"
        )
        expect(mocks.explainConcept).not.toHaveBeenCalled()
    })

    it("ignores a late summary when switching to an explanation", async () => {
        const summary = deferred<string>()
        mocks.summarizeSelection.mockReturnValueOnce(summary.promise)
        await render({ action: "summary", context: "surrounding words" })
        expect(mocks.summarizeSelection).toHaveBeenCalledWith(
            mocks.config,
            "gravity",
            "zh-CN"
        )
        mocks.explainConcept.mockResolvedValueOnce(
            "## 简释\n\n引力使物体相互吸引。"
        )
        const panel = await render({ action: "explain" })
        summary.resolve("过期总结")
        await flushEffects()
        expect(panel.querySelector("h2")?.textContent).toBe("简释")
        expect(panel.textContent).not.toContain("过期总结")
        expect(mocks.translateText).not.toHaveBeenCalled()
    })

    it("renders summary points as a list", async () => {
        mocks.summarizeSelection.mockResolvedValueOnce("- 要点一\n- 要点二")
        const panel = await render({ action: "summary" })
        expect(panel.querySelectorAll("li")).toHaveLength(2)
    })
})
