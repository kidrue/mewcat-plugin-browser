// @vitest-environment jsdom

import React from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { TRANSLATION_STYLE_OPTIONS } from "../src/constants/options"
import type { PageActionExecutor } from "../src/features/reading/pageActions"
import { AiModel_Platform_Enum, type BaseModel } from "../src/types/aiModel"
import type { ExtensionConfig } from "../src/types/config"
import { DEFAULT_TRANSLATION_STYLE } from "../src/types/translationStyle"

const mocks = vi.hoisted(() => ({
    config: null as ExtensionConfig | null,
    updateConfig: vi.fn()
}))

vi.mock("jotai", async importOriginal => ({
    ...(await importOriginal<typeof import("jotai")>()),
    useAtom: () => [mocks.config],
    useSetAtom: () => mocks.updateConfig
}))

vi.mock("@/state", () => ({
    configAtom: Symbol("configAtom"),
    updateConfigAtom: Symbol("updateConfigAtom"),
    getTranslationServiceOptions: (models: BaseModel[]) =>
        models.map(model => ({ value: model.id, label: model.name }))
}))

const act = (
    React as typeof React & {
        unstable_act: typeof import("react-dom/test-utils").act
    }
).unstable_act

const usableModel: BaseModel = {
    id: "summary-model",
    type: AiModel_Platform_Enum.OPENAI,
    enabled: true,
    name: "Summary model",
    params: {
        apiKey: "configured-key",
        isOfficial: true,
        modelName: "gpt-5"
    }
}

function createConfig(
    overrides: Partial<ExtensionConfig> = {}
): ExtensionConfig {
    return {
        isSelectedTranslate: true,
        targetLanguage: "zh-CN",
        detectedLanguage: "auto",
        aiRole: "DEFAULT" as ExtensionConfig["aiRole"],
        aiModelList: [usableModel],
        selectionTriggerMode: "direct",
        autoTranslateDelay: 700,
        currentModel: usableModel.id,
        enableContext: true,
        enablePageSummary: false,
        alwaysTranslateUrls: [],
        ...overrides
    }
}

let root: Root | undefined

beforeEach(() => {
    document.body.innerHTML = "<div id=host></div>"
    Object.assign(globalThis, {
        IS_REACT_ACT_ENVIRONMENT: true,
        chrome: {
            runtime: {
                getURL: vi.fn((path: string) => path),
                sendMessage: vi.fn()
            },
            tabs: {
                create: vi.fn().mockResolvedValue({}),
                query: vi.fn().mockResolvedValue([])
            }
        }
    })
    mocks.config = createConfig()
    mocks.updateConfig.mockReset()
})

afterEach(async () => {
    if (root) {
        await act(async () => root?.unmount())
        root = undefined
    }
})

async function renderSettingsPanel(executePageAction?: PageActionExecutor) {
    const { default: SettingsPanel } = await import(
        "../src/components/SettingsPanel"
    )
    root = createRoot(document.querySelector<HTMLDivElement>("#host")!)
    await act(async () =>
        root?.render(
            <SettingsPanel
                variant="embedded"
                currentTabUrl={new URL("https://example.com/article")}
                executePageAction={executePageAction}
            />
        )
    )
}

async function clickAdvancedSettings() {
    const button = document.querySelector<HTMLButtonElement>(
        'button[aria-label="高级设置"]'
    )
    expect(button).not.toBeNull()
    await act(async () => button!.click())
}

describe("quick settings page summary setting", () => {
    it("shares translation styles and the default with the options page", async () => {
        await renderSettingsPanel()
        const select = document.querySelector<HTMLSelectElement>(
            'select[aria-label="译文显示样式"]'
        )!
        expect(select.value).toBe(DEFAULT_TRANSLATION_STYLE)
        expect(Array.from(select.options, option => option.value)).toEqual(
            TRANSLATION_STYLE_OPTIONS.map(option => option.value)
        )
        await act(async () => {
            select.value = "marker"
            select.dispatchEvent(new Event("change", { bubbles: true }))
        })
        expect(mocks.updateConfig).toHaveBeenCalledWith({
            translationStyle: "marker"
        })
    })

    it("shows GitHub separately from the feedback and settings icon buttons in the popup header", async () => {
        await renderSettingsPanel()
        const github = document.querySelector('a[aria-label="GitHub 项目"]')
        const feedback = document.querySelector('button[aria-label="意见反馈"]')
        const settings = document.querySelector('button[aria-label="高级设置"]')
        expect(settings).not.toBeNull()
        expect(settings?.textContent).toBe("")
        expect(settings?.querySelector("svg")).not.toBeNull()
        expect(feedback?.nextElementSibling).toBe(settings)
        expect(github?.nextElementSibling).toBe(feedback?.parentElement)
    })

    it("enables summary when mewCat is selected", async () => {
        mocks.config = createConfig({ currentModel: "mewcat-translate" })
        await renderSettingsPanel()
        expect(
            document.querySelector<HTMLInputElement>(
                'input[aria-label="自动总结页面"]'
            )?.disabled
        ).toBe(false)
        expect(document.body.textContent).not.toContain(
            "没有对应的翻译服务支持页面总结"
        )
    })
    it("allows mewCat context without a custom AI model and enables automatic summary", async () => {
        mocks.config = createConfig({
            currentModel: "mewcat-translate",
            aiModelList: [],
            enableContext: false
        })
        await renderSettingsPanel()
        const context = document.querySelector<HTMLInputElement>(
            'input[aria-label="AI 智能上下文"]'
        )!
        expect(context.disabled).toBe(false)
        await act(async () => context.click())
        expect(mocks.updateConfig).toHaveBeenCalledWith({ enableContext: true })
        expect(
            document.querySelector<HTMLInputElement>(
                'input[aria-label="自动总结页面"]'
            )?.disabled
        ).toBe(false)
    })

    it("opens the independent feedback page from the popup", async () => {
        await renderSettingsPanel()
        const feedback = document.querySelector<HTMLButtonElement>(
            'button[aria-label="意见反馈"]'
        )
        expect(feedback).not.toBeNull()
        await act(async () => feedback?.click())
        expect(chrome.tabs.create).toHaveBeenCalledWith({
            url: "feedback.html"
        })
    })

    it("offers the same feedback page from About and reuses an open draft tab", async () => {
        const { About } = await import("../src/pages/options/About")
        const update = vi.fn().mockResolvedValue({})
        const focus = vi.fn().mockResolvedValue({})
        vi.mocked(chrome.tabs.query).mockResolvedValue([
            { id: 5, windowId: 2, url: "feedback.html" } as chrome.tabs.Tab
        ])
        Object.assign(chrome.tabs, { update })
        Object.assign(chrome, { windows: { update: focus } })
        root = createRoot(document.querySelector<HTMLDivElement>("#host")!)
        await act(async () => root?.render(<About />))
        const feedback = [...document.querySelectorAll("button")].find(button =>
            button.textContent?.includes("意见反馈")
        )
        expect(feedback).toBeDefined()
        await act(async () => feedback?.click())
        expect(update).toHaveBeenCalledWith(5, { active: true })
        expect(focus).toHaveBeenCalledWith(2, { focused: true })
        expect(chrome.tabs.create).not.toHaveBeenCalled()
    })

    it("shows the active page's detected language instead of the saved global language", async () => {
        mocks.config = createConfig({ detectedLanguage: "zh-CN" })
        await renderSettingsPanel(async () => ({
            status: "idle",
            translated: 0,
            failed: 0,
            sourceLanguage: "en"
        }))
        const source = document.querySelector<HTMLSelectElement>(
            'select[aria-label="网页语言"]'
        )!
        expect(source.value).toBe("en")
        expect(source.selectedOptions[0].textContent).toBe("英语")
        expect(mocks.updateConfig).not.toHaveBeenCalled()
    })

    it("keeps the original language row interactive and applies its override only to the current page", async () => {
        const execute = vi
            .fn<PageActionExecutor>()
            .mockImplementation(async request => ({
                status: "idle",
                translated: 0,
                failed: 0,
                sourceLanguage: request.sourceLanguage ?? "auto"
            }))
        await renderSettingsPanel(execute)
        const source = document.querySelector<HTMLSelectElement>(
            'select[aria-label="网页语言"]'
        )
        expect(source).not.toBeNull()
        expect(source?.disabled).toBe(false)
        await act(async () => {
            source!.value = "ja"
            source!.dispatchEvent(new Event("change", { bubbles: true }))
        })
        expect(execute).toHaveBeenLastCalledWith({
            type: "MEWCAT_PAGE_ACTION",
            action: "source",
            sourceLanguage: "ja"
        })
        expect(mocks.updateConfig).not.toHaveBeenCalled()
        expect(
            document.querySelector('input[aria-label="总是翻译此网站"]')
        ).not.toBeNull()
    })
    it("uses the saved summary state instead of context and writes its own field", async () => {
        await renderSettingsPanel()

        expect(document.body.textContent).toContain("自动总结页面")
        expect(document.body.textContent).toContain(
            "页面内容将发送到当前所选翻译模型"
        )
        const toggle = document.querySelector<HTMLInputElement>(
            'input[role="switch"][aria-label="自动总结页面"]'
        )
        expect(toggle).not.toBeNull()
        expect(toggle?.checked).toBe(false)

        await act(async () => toggle?.click())

        expect(mocks.updateConfig).toHaveBeenCalledWith({
            enablePageSummary: true
        })
    })

    it("keeps the saved toggle available while explaining a missing generative model", async () => {
        mocks.config = createConfig({
            aiModelList: [
                {
                    ...usableModel,
                    params: { ...usableModel.params, modelName: "   " }
                }
            ],
            currentModel: "google-translate",
            enablePageSummary: true
        })

        await renderSettingsPanel()

        const toggle = document.querySelector<HTMLInputElement>(
            'input[role="switch"][aria-label="自动总结页面"]'
        )
        expect(toggle?.checked).toBe(false)
        expect(toggle?.disabled).toBe(true)
        expect(document.body.textContent).toContain(
            "没有对应的翻译服务支持页面总结"
        )
    })

    it("opens popup settings when the background worker has no receiver", async () => {
        const openOptionsPage = vi.fn((callback: () => void) => callback())
        const sendMessage = vi.fn((_message: unknown, callback: () => void) => {
            Object.assign(chrome.runtime, {
                lastError: {
                    message:
                        "Could not establish connection. Receiving end does not exist."
                }
            })
            callback()
            Object.assign(chrome.runtime, { lastError: undefined })
        })
        Object.assign(chrome.runtime, { openOptionsPage, sendMessage })

        await renderSettingsPanel()
        await clickAdvancedSettings()

        expect(openOptionsPage).toHaveBeenCalledOnce()
        expect(sendMessage).not.toHaveBeenCalled()
        expect(chrome.tabs.create).not.toHaveBeenCalled()
    })

    it("falls back to an extension tab when opening the options page fails", async () => {
        const openOptionsPage = vi.fn((callback: () => void) => {
            Object.assign(chrome.runtime, {
                lastError: { message: "Could not open options page." }
            })
            callback()
            Object.assign(chrome.runtime, { lastError: undefined })
        })
        Object.assign(chrome.runtime, { openOptionsPage })

        await renderSettingsPanel()
        await clickAdvancedSettings()

        expect(chrome.tabs.create).toHaveBeenCalledExactlyOnceWith({
            url: "options.html"
        })
        expect(chrome.runtime.sendMessage).not.toHaveBeenCalled()
    })

    it("opens a popup settings tab directly when openOptionsPage is unavailable", async () => {
        await renderSettingsPanel()
        await clickAdvancedSettings()

        expect(chrome.tabs.create).toHaveBeenCalledExactlyOnceWith({
            url: "options.html"
        })
        expect(chrome.runtime.sendMessage).not.toHaveBeenCalled()
    })

    it("opens advanced settings through the runtime bridge in a content script", async () => {
        const sendMessage = vi.fn()
        Object.assign(globalThis, {
            chrome: {
                runtime: {
                    getURL: vi.fn((path: string) => path),
                    sendMessage
                },
                tabs: {}
            }
        })

        await renderSettingsPanel()
        await clickAdvancedSettings()

        expect(sendMessage).toHaveBeenCalledWith(
            { type: "OPEN_OPTIONS" },
            expect.any(Function)
        )
    })
})
