import { useCallback, useEffect, useMemo, useRef, useState } from "react"

import {
    customSelectionKey,
    parseSelectionAnalysis,
    translateSelectedText,
    type SelectionAction
} from "@/features/selection-translation"
import type { ConceptExplanationInput } from "@/features/translation-services"
import {
    runCustomSelectionAction,
    streamConceptExplanation,
    summarizeSelection,
    supportsSelectionGeneration,
    translateText,
    TranslationServiceUnavailableError,
    type TranslationRuntimeConfig
} from "@/features/translation-services"

export interface SelectionResult {
    mode: "analyzing" | SelectionAction
    value: string
    explanation?: string
    loading: boolean
    notice?: string
    error?: string
    canRetry?: boolean
}

export function useSelectionTranslation(
    config: TranslationRuntimeConfig,
    { text, pageTitle, context }: ConceptExplanationInput,
    targetLanguage: string,
    active: boolean,
    action?: SelectionAction
) {
    const request = useMemo(
        () => ({
            config,
            text,
            pageTitle,
            context,
            targetLanguage,
            active,
            action,
            initial: {
                mode: action ?? "analyzing",
                value: "",
                loading: active && !!text
            } as SelectionResult
        }),
        [config, text, pageTitle, context, targetLanguage, active, action]
    )
    const [snapshot, setSnapshot] = useState({
        request,
        result: request.initial
    })
    const retryTranslation = useRef<() => void>()

    useEffect(() => {
        const controller = new AbortController()
        const { signal } = controller
        const publish = (result: SelectionResult) => {
            if (!signal.aborted) {
                setSnapshot({ request, result })
            }
        }
        retryTranslation.current = undefined
        publish(request.initial)
        if (!active || !text) {
            return () => controller.abort()
        }

        let translating = false
        const translate = async (notice?: string) => {
            if (signal.aborted || translating) {
                return
            }
            translating = true
            retryTranslation.current = () => void translate(notice)
            publish({ mode: "translate", value: "", loading: true, notice })
            try {
                const value = await translateSelectedText(
                    {
                        translateText: (messages, language) =>
                            translateText(config, messages, language)
                    },
                    text,
                    { targetLanguage }
                )
                if (!value.trim()) {
                    throw new Error("Empty selection translation")
                }
                publish({ mode: "translate", value, loading: false, notice })
            } catch (error) {
                publish({
                    mode: "translate",
                    value: "",
                    loading: false,
                    notice,
                    error:
                        error instanceof TranslationServiceUnavailableError
                            ? error.message
                            : "翻译失败，请稍后重试"
                })
            } finally {
                translating = false
            }
        }

        const generate = async (
            mode: Exclude<SelectionAction, "translate">
        ) => {
            if (!supportsSelectionGeneration(config)) {
                publish({
                    mode,
                    value: "",
                    loading: false,
                    canRetry: false,
                    error: "请在设置中选择支持文本生成的 AI 模型。"
                })
                return
            }
            retryTranslation.current = () => void generate(mode)
            publish({ mode, value: "", loading: true })
            try {
                let partial = ""
                let value: string
                switch (mode) {
                    case "summary":
                        value = await summarizeSelection(
                            config,
                            text,
                            targetLanguage
                        )
                        break
                    case "explain":
                        value = await streamConceptExplanation(
                            config,
                            { text, pageTitle, context },
                            targetLanguage,
                            {
                                signal,
                                onDelta: delta => {
                                    partial += delta
                                    publish({
                                        mode,
                                        value: partial,
                                        loading: true
                                    })
                                }
                            }
                        )
                        break
                    default: {
                        const custom = config.selectionActions?.find(
                            item => customSelectionKey(item.id) === mode
                        )
                        if (!custom) {
                            publish({
                                mode,
                                value: "",
                                loading: false,
                                canRetry: false,
                                error: "此动作已删除。"
                            })
                            return
                        }
                        value = await runCustomSelectionAction(
                            config,
                            custom.prompt,
                            text
                        )
                        break
                    }
                }
                if (!value.trim()) {
                    throw new Error("Empty selection result")
                }
                publish({ mode, value, loading: false })
            } catch {
                publish({
                    mode,
                    value: "",
                    loading: false,
                    error:
                        mode === "summary"
                            ? "总结失败，请重试"
                            : mode === "explain"
                              ? "解释失败，请重试"
                              : "动作执行失败，请重试"
                })
            }
        }

        const run = async () => {
            if (!supportsSelectionGeneration(config)) {
                await translate("当前翻译服务不支持术语解释或模型不可用")
                return
            }
            let accumulated = ""
            try {
                const response = await streamConceptExplanation(
                    config,
                    { text, pageTitle, context, detectTerms: true },
                    targetLanguage,
                    {
                        signal,
                        onDelta: delta => {
                            if (signal.aborted) {
                                return
                            }
                            accumulated += delta
                            const parsed = parseSelectionAnalysis(accumulated)
                            if (parsed.mode === "explain" && parsed.value) {
                                publish({ ...parsed, loading: true })
                            }
                        }
                    }
                )
                if (signal.aborted) {
                    return
                }
                const parsed = parseSelectionAnalysis(response, true)
                if (parsed.mode === "explain") {
                    publish({ ...parsed, loading: false })
                } else {
                    await translate()
                }
            } catch {
                if (!signal.aborted) {
                    await translate("术语解释暂不可用，已使用普通翻译")
                }
            }
        }
        switch (action) {
            case "translate":
                void translate()
                break
            case undefined:
                void run()
                break
            default:
                void generate(action)
        }
        return () => controller.abort()
    }, [
        request,
        active,
        config,
        text,
        pageTitle,
        context,
        targetLanguage,
        action
    ])

    const retry = useCallback(() => retryTranslation.current?.(), [])
    return {
        result:
            snapshot.request === request ? snapshot.result : request.initial,
        retry
    }
}
