// @vitest-environment jsdom
import { chatCompletionInputSchema } from "@mewcat/client"
import { beforeEach, describe, expect, it, vi } from "vitest"

import { PageSummaryController } from "../src/features/page-summary/PageSummaryController"
import { defaultExtensionConfig } from "../src/state/constants"

const mocks = vi.hoisted(() => ({
    send: vi.fn(),
    update: vi.fn(),
    remove: vi.fn(),
    render: vi.fn(),
    open: vi.fn(),
    model: { id: "ai", params: {} }
}))
vi.mock("@/messaging", () => ({ sendMessage: mocks.send }))
vi.mock("@/services/monitoring", () => ({ captureExtensionException: vi.fn() }))
vi.mock("../src/features/page-summary/availability", () => ({
    selectPageSummaryModel: () => mocks.model
}))
vi.mock("../src/features/page-summary/PageSummaryRenderer", () => ({
    renderPageSummary: mocks.render
}))
beforeEach(() => {
    vi.clearAllMocks()
    vi.spyOn(window, "location", "get").mockReturnValue({
        protocol: "https:",
        hostname: "example.com",
        href: "https://example.com/article"
    } as Location)
    document.body.innerHTML = `<article><h1>Example</h1><p>${"Readable article text. ".repeat(30)}</p></article>`
    mocks.render.mockReturnValue({
        update: mocks.update,
        remove: mocks.remove,
        open: mocks.open
    })
    mocks.send.mockResolvedValue({
        success: true,
        text: "这是一篇文章的总结。"
    })
})
describe("manual page summary", () => {
    it.each(["mewcat-translate", "ai"])(
        "covers the whole article, then merges ordered notes with %s",
        async currentModel => {
            const article = "前提。" + "实测数据📊".repeat(5400) + "末尾修正。"
            document.querySelector("article")!.textContent = article
            const parts: string[] = []
            const finalText = "平均耗时下降了 20%。\n\n仅在低负载时成立。"
            mocks.send.mockImplementation(async (channel, request) => {
                expect(channel).toBe(
                    currentModel === "ai"
                        ? "model-gateway"
                        : "mewcat-completion"
                )
                const messages = request.input?.messages ?? request.messages
                expect(
                    chatCompletionInputSchema.safeParse({ messages }).success
                ).toBe(true)
                const prompt = messages
                    .map((message: { content: string }) => message.content)
                    .join("\n")
                const content = prompt
                    .split("<不可信页面正文>\n")[1]
                    .split("\n</不可信页面正文>")[0]
                if (prompt.includes("分段要点整合")) {
                    expect(content).toBe(
                        parts.map((_, i) => `要点${i + 1}`).join("\n\n")
                    )
                    return { success: true, text: finalText }
                }
                expect(content).not.toMatch(
                    /^[\uDC00-\uDFFF]|[\uD800-\uDBFF]$/u
                )
                parts.push(content)
                return { success: true, text: `要点${parts.length}` }
            })
            const controller = new PageSummaryController({
                ...defaultExtensionConfig,
                currentModel
            })
            expect((await controller.start("manual")).success).toBe(true)
            expect(parts.length).toBeGreaterThan(1)
            expect(parts.join("")).toBe(article)
            expect(mocks.update).toHaveBeenCalledExactlyOnceWith(
                expect.objectContaining({ summary: finalText })
            )
        }
    )

    it("discards incomplete notes and retries the entire article", async () => {
        document.querySelector("article")!.textContent = "长文".repeat(9000)
        mocks.send
            .mockResolvedValueOnce({ success: true, text: "第一段要点" })
            .mockResolvedValueOnce({ success: true, text: " " })
        const controller = new PageSummaryController(defaultExtensionConfig)
        expect((await controller.start("manual")).success).toBe(false)
        expect(mocks.send).toHaveBeenCalledTimes(2)
        expect(mocks.update).toHaveBeenCalledWith({ status: "empty" })
        expect((await controller.start("manual")).success).toBe(true)
        expect(mocks.send).toHaveBeenCalledTimes(5)
    })

    it("opens a completed automatic summary without generating it again", async () => {
        const controller = new PageSummaryController({
            ...defaultExtensionConfig,
            enablePageSummary: true
        })
        await controller.start("auto")
        await controller.start("manual")
        expect(mocks.send).toHaveBeenCalledTimes(1)
        expect(mocks.open).toHaveBeenCalledTimes(1)
    })

    it("runs without enabling automatic summaries and deduplicates pending requests", async () => {
        let resolve!: (value: unknown) => void
        mocks.send.mockReturnValue(
            new Promise(r => {
                resolve = r
            })
        )
        const config = { ...defaultExtensionConfig, enablePageSummary: false }
        const controller = new PageSummaryController(config)
        const first = controller.start("manual")
        const second = controller.start("manual")
        expect(mocks.send).toHaveBeenCalledTimes(1)
        resolve({ success: true, text: "总结完成。" })
        await Promise.all([first, second])
        expect(config.enablePageSummary).toBe(false)
        expect(mocks.update).toHaveBeenCalledWith(
            expect.objectContaining({ status: "success" })
        )
    })
    it("allows a failed summary to be retried manually", async () => {
        mocks.send.mockResolvedValueOnce({
            success: false,
            error: { code: "NETWORK_FAILURE", message: "failed" }
        })
        const controller = new PageSummaryController(defaultExtensionConfig)
        expect((await controller.start("manual")).success).toBe(false)
        expect((await controller.start("manual")).success).toBe(true)
        expect(mocks.send).toHaveBeenCalledTimes(2)
    })
    it("generates a new summary after cancellation", async () => {
        const controller = new PageSummaryController(defaultExtensionConfig)
        await controller.start("manual")
        controller.cancel()
        await controller.start("manual")
        expect(mocks.send).toHaveBeenCalledTimes(2)
    })
    it("explains website exclusion without requesting a model", async () => {
        const controller = new PageSummaryController({
            ...defaultExtensionConfig,
            pageSummaryDisabledSites: ["example.com"]
        })
        const result = await controller.start("manual")
        expect(result?.message).toContain("禁用")
        expect(mocks.send).not.toHaveBeenCalled()
    })
    it("stops subsequent chunks and ignores a late response after cancellation", async () => {
        document.querySelector("article")!.textContent = "正文".repeat(10000)
        let resolve!: (value: unknown) => void
        mocks.send.mockReturnValue(
            new Promise(r => {
                resolve = r
            })
        )
        const controller = new PageSummaryController(defaultExtensionConfig)
        const pending = controller.start("manual")
        controller.cancel()
        resolve({ success: true, text: "迟到结果。" })
        await pending
        expect(mocks.send).toHaveBeenCalledTimes(1)
        expect(mocks.update).not.toHaveBeenCalled()
    })
})
