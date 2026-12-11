import React, { useEffect, useLayoutEffect, useRef } from "react"
import type { Components } from "react-markdown"
import Markdown from "react-markdown"

import { SelectionCopy } from "@/components/SelectionToolbar"
import { notifySelectionTranslationFinished } from "@/features/selection-translation"
import { useSelectionTranslation } from "@/hooks/useSelectionTranslation"
import { useConfig } from "@/state/config"

import LoadingDots from "../LoadingDots"
import TranslationMark from "../TranslationMark"
import * as SC from "./styles"
import type { TranslateTextPanelProps } from "./types"

const explanationMarkdownComponents: Components = {
    a: ({ href, title, children }) =>
        href ? (
            <a
                href={href}
                title={title}
                target="_blank"
                rel="noopener noreferrer"
            >
                {children}
            </a>
        ) : (
            <>{children}</>
        ),
    img: ({ alt }) => <>{alt}</>
}

export const TranslateTextPanel: React.FC<TranslateTextPanelProps> = ({
    data,
    pageTitle,
    context,
    active = true,
    action,
    actionConfig,
    onFinished,
    onResultChange
}) => {
    const currentConfig = useConfig()
    const config = actionConfig ?? currentConfig

    const { result, retry } = useSelectionTranslation(
        config,
        { text: data ?? "", pageTitle, context },
        config.targetLanguage,
        active,
        action
    )
    const { mode, value, explanation, loading, error, notice } = result
    const layoutTimer = useRef<ReturnType<typeof setTimeout>>()

    useEffect(() => {
        onResultChange?.(result)
    }, [result, onResultChange])

    useLayoutEffect(() => {
        if (loading && value) {
            if (layoutTimer.current === undefined) {
                layoutTimer.current = setTimeout(() => {
                    layoutTimer.current = undefined
                    notifySelectionTranslationFinished(onFinished)
                }, 32)
            }
        } else {
            clearTimeout(layoutTimer.current)
            layoutTimer.current = undefined
            notifySelectionTranslationFinished(onFinished)
        }
    }, [loading, value, explanation, error, notice, onFinished])
    useLayoutEffect(
        () => () => {
            clearTimeout(layoutTimer.current)
            layoutTimer.current = undefined
        },
        [onFinished, active, data, context]
    )

    return (
        <SC.Container aria-busy={loading} data-action={action}>
            {action && action !== "translate" && value ? (
                <SC.ExplanationText>
                    <Markdown
                        skipHtml
                        components={explanationMarkdownComponents}
                    >
                        {value}
                    </Markdown>
                </SC.ExplanationText>
            ) : mode === "explain" && value ? (
                <>
                    <SC.Text loading={false}>译文：{value}</SC.Text>
                    {explanation && (
                        <SC.ExplanationText>
                            <div>术语解释：</div>
                            <Markdown
                                skipHtml
                                components={explanationMarkdownComponents}
                            >
                                {explanation}
                            </Markdown>
                        </SC.ExplanationText>
                    )}
                    <SC.AiNotice>
                        {loading ? "解释中..." : "AI 生成，未联网核验"}
                    </SC.AiNotice>
                </>
            ) : (
                <SC.TranslationContent>
                    {value && (
                        <SC.Text loading={loading}>
                            {action ? value : `译文：${value}`}
                            {!action && !loading && !error && (
                                <TranslationMark placement="corner" />
                            )}
                        </SC.Text>
                    )}
                    {loading && (
                        <SC.LoadingContainer role="status">
                            <LoadingDots
                                loading={true}
                                color="#2878c8"
                                size={4}
                            />
                            <SC.LoadingText>
                                {mode === "summary"
                                    ? "正在提炼要点…"
                                    : mode === "explain"
                                      ? "正在解释…"
                                      : mode === "analyzing"
                                        ? "识别术语中..."
                                        : mode === "translate"
                                          ? "翻译中..."
                                          : "正在处理选中文字…"}
                            </SC.LoadingText>
                        </SC.LoadingContainer>
                    )}
                    {error && (
                        <SC.ErrorText role="alert">
                            {error}{" "}
                            {result.canRetry !== false && (
                                <SC.RetryButton
                                    type="button"
                                    onClick={retry}
                                    disabled={loading || !active}
                                >
                                    {action ? "重试" : "重试翻译"}
                                </SC.RetryButton>
                            )}
                        </SC.ErrorText>
                    )}
                </SC.TranslationContent>
            )}
            {notice && <SC.AiNotice role="status">{notice}</SC.AiNotice>}
            {action && data && (
                <SC.Footer>
                    <SC.Source>
                        <summary>查看原文</summary>
                        <blockquote>{data}</blockquote>
                    </SC.Source>
                    <SelectionCopy active={active} result={result} />
                </SC.Footer>
            )}
        </SC.Container>
    )
}
