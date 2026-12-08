import * as React from "react"
import { useCallback, useEffect, useRef, useState } from "react"

import * as SC from "./styles"

import "@/styles/theme.scss"

import { AUTO_DETECT_OPTION, languages } from "@/constants"
import { MEWCAT_TRANSLATE_MODEL_ID } from "@/constants/translationServices"
import {
    getSelectedGenerativeModel,
    translateText
} from "@/features/translation-services"
import { useConfig } from "@/state/config"
import { AiRole } from "@/types/config"

import LoadingDots from "../../components/LoadingDots"
import Select from "../../components/Select"
import TranslationMark from "../../components/TranslationMark"
import { TranslationRolePicker } from "../../components/TranslationRolePicker"

const sourceOptions = [AUTO_DETECT_OPTION, ...languages.languages]
const targetOptions = languages.languages

export const SidePanel: React.FC = () => {
    const config = useConfig()

    const [inputText, setInputText] = useState("")
    const [result, setResult] = useState("")
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState("")
    const [copied, setCopied] = useState(false)
    const [sourceLang, setSourceLang] = useState("auto")
    const [targetLang, setTargetLang] = useState(config.targetLanguage)
    const [selectedRole, setSelectedRole] = useState(AiRole.DEFAULT)
    const [notice, setNotice] = useState("")

    const requestRef = useRef(0)
    const copyTimer = useRef<ReturnType<typeof setTimeout>>()
    const pasteTimer = useRef<ReturnType<typeof setTimeout>>()

    const supportsRoles =
        config.currentModel === MEWCAT_TRANSLATE_MODEL_ID ||
        Boolean(getSelectedGenerativeModel(config))
    const aiRole = supportsRoles ? selectedRole : AiRole.DEFAULT

    const invalidate = useCallback((keepResult = false) => {
        requestRef.current++
        clearTimeout(pasteTimer.current)
        pasteTimer.current = undefined
        setLoading(false)
        if (!keepResult) {
            setResult("")
        }
        setError("")
        setNotice("")
        setCopied(false)
    }, [])

    const translateInput = useCallback(
        async (value: string) => {
            const text = value.trim()
            invalidate()
            if (!text) {
                return
            }

            const request = requestRef.current

            setLoading(true)

            try {
                const newConfig = {
                    ...config,
                    sourceLanguage: sourceLang,
                    aiRole,
                    enableAutoAiRole: false
                }

                const translated = await translateText(
                    newConfig,
                    [{ role: "user", content: text }],
                    targetLang
                )
                if (request === requestRef.current) {
                    setResult(translated || "")
                }
            } catch (e) {
                if (
                    request === requestRef.current &&
                    (e as Error)?.name !== "AbortError"
                ) {
                    setError((e as Error)?.message || "翻译失败，请重试")
                }
            } finally {
                if (request === requestRef.current) {
                    setLoading(false)
                }
            }
        },
        [config, sourceLang, targetLang, aiRole, invalidate]
    )

    const handleTranslate = useCallback(() => {
        if (!loading) {
            void translateInput(inputText)
        }
    }, [inputText, loading, translateInput])

    const handleTextPaste = useCallback(
        (event: React.ClipboardEvent<HTMLTextAreaElement>) => {
            if (
                event.defaultPrevented ||
                !event.clipboardData.getData("text/plain")
            ) {
                return
            }
            invalidate()
            const request = requestRef.current
            const textarea = event.currentTarget
            const nativeEvent = event.nativeEvent
            // 在原生粘贴结束后读取全文，以保留选区替换和撤销功能。
            pasteTimer.current = setTimeout(() => {
                pasteTimer.current = undefined
                if (
                    nativeEvent.defaultPrevented ||
                    request !== requestRef.current
                ) {
                    return
                }
                const text = textarea.value
                setInputText(text)
                void translateInput(text)
            }, 0)
        },
        [invalidate, translateInput]
    )

    const handlePaste = useCallback(async () => {
        invalidate()
        const request = requestRef.current
        try {
            const text = await navigator.clipboard.readText()
            if (request !== requestRef.current) {
                return
            }
            setInputText(text)
            void translateInput(text)
        } catch {
            if (request === requestRef.current) {
                setNotice(
                    "无法读取剪贴板，请使用 Ctrl+V（Mac 使用 ⌘V）手动粘贴。"
                )
            }
        }
    }, [invalidate, translateInput])

    const handleSwapLang = useCallback(() => {
        if (sourceLang === "auto") {
            return
        }
        invalidate()
        setSourceLang(targetLang)
        setTargetLang(sourceLang)
        setInputText(result)
        setResult("")
    }, [sourceLang, targetLang, result, invalidate])

    const handleCopy = useCallback(async () => {
        if (!result) {
            return
        }
        const request = requestRef.current
        try {
            await navigator.clipboard.writeText(result)
            if (request !== requestRef.current) {
                return
            }
            setCopied(true)
            clearTimeout(copyTimer.current)
            copyTimer.current = setTimeout(() => setCopied(false), 1500)
        } catch {
            if (request === requestRef.current) {
                setNotice("复制失败，请选中译文手动复制。")
            }
        }
    }, [result])

    const handleKeyDown = useCallback(
        (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
            if (
                e.key !== "Enter" ||
                e.defaultPrevented ||
                e.shiftKey ||
                e.altKey ||
                e.nativeEvent.isComposing ||
                e.nativeEvent.keyCode === 229
            ) {
                return
            }

            e.preventDefault()
            if (!e.repeat) {
                handleTranslate()
            }
        },
        [handleTranslate]
    )

    useEffect(
        () => () => {
            requestRef.current++
            clearTimeout(copyTimer.current)
            clearTimeout(pasteTimer.current)
        },
        []
    )

    return (
        <SC.Container>
            <SC.Header>
                <SC.HeaderLogo size={28} />
                <SC.HeaderInfo>
                    <SC.HeaderTitle>翻译侧边栏</SC.HeaderTitle>
                    <SC.HeaderMeta>把每句话送到懂你的地方</SC.HeaderMeta>
                </SC.HeaderInfo>
                <SC.HeaderMascot />
            </SC.Header>

            <SC.TranslatePane>
                <SC.LanguageRow>
                    <SC.LangBox>
                        <Select
                            aria-label="源语言"
                            value={sourceLang}
                            onChange={value => {
                                if (typeof value !== "string") {
                                    return
                                }
                                invalidate()
                                setSourceLang(value)
                            }}
                            options={sourceOptions}
                            placeholder="源语言"
                            withinPortal
                        />
                    </SC.LangBox>
                    <SC.SwapButton
                        onClick={handleSwapLang}
                        title="交换语言"
                        disabled={sourceLang === "auto"}
                    >
                        <svg
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                        >
                            <path d="M7 16V4m0 0L3 8m4-4l4 4M17 8v12m0 0l4-4m-4 4l-4-4" />
                        </svg>
                    </SC.SwapButton>
                    <SC.LangBox>
                        <Select
                            aria-label="目标语言"
                            value={targetLang}
                            onChange={value => {
                                if (typeof value !== "string") {
                                    return
                                }
                                invalidate()
                                setTargetLang(value)
                            }}
                            options={targetOptions}
                            placeholder="目标语言"
                            withinPortal
                        />
                    </SC.LangBox>
                </SC.LanguageRow>

                <TranslationRolePicker
                    value={aiRole}
                    disabled={!supportsRoles}
                    onChange={role => {
                        if (role === aiRole) {
                            return
                        }
                        invalidate(true)
                        setSelectedRole(role)
                    }}
                />

                <SC.TextAreaWrapper>
                    <SC.Textarea
                        value={inputText}
                        onChange={e => {
                            const isPendingPaste =
                                pasteTimer.current !== undefined &&
                                (e.nativeEvent as InputEvent).inputType ===
                                    "insertFromPaste"
                            if (!isPendingPaste) {
                                invalidate()
                            }
                            setInputText(e.target.value)
                        }}
                        onPaste={handleTextPaste}
                        onKeyDown={handleKeyDown}
                        aria-label="原文"
                        placeholder="粘贴文本后自动翻译…&#10;Enter 翻译，Shift+Enter 换行"
                        rows={5}
                    />
                    {inputText && (
                        <SC.ClearButton
                            onClick={() => {
                                invalidate()
                                setInputText("")
                                setResult("")
                                setError("")
                            }}
                            title="清空"
                        >
                            <svg
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="2.5"
                            >
                                <path d="M18 6L6 18M6 6l12 12" />
                            </svg>
                        </SC.ClearButton>
                    )}
                </SC.TextAreaWrapper>

                <SC.ActionRow>
                    <SC.PasteButton onClick={handlePaste}>
                        <svg
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                        >
                            <path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2" />
                            <rect x="9" y="3" width="6" height="4" rx="1" />
                        </svg>
                        粘贴
                    </SC.PasteButton>
                    <SC.TranslateButton
                        onClick={handleTranslate}
                        $loading={loading}
                        disabled={loading || !inputText.trim()}
                    >
                        {loading ? (
                            <LoadingDots
                                loading
                                color="var(--text-inverse)"
                                size={4}
                            />
                        ) : (
                            <svg
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="2"
                            >
                                <path d="M5 3l14 9-14 9V3z" />
                            </svg>
                        )}
                        {loading ? "翻译中…" : "翻译"}
                    </SC.TranslateButton>
                </SC.ActionRow>

                <SC.Divider />
                {notice && <p role="status">{notice}</p>}

                <SC.ResultBox>
                    {loading ? (
                        <SC.LoadingBox>
                            <LoadingDots
                                loading
                                color="var(--primary-color)"
                                size={4}
                            />
                            翻译中…
                        </SC.LoadingBox>
                    ) : (
                        <SC.ResultText
                            $empty={!result && !error}
                            $error={!!error}
                        >
                            {error || result || "翻译结果将显示在这里"}
                        </SC.ResultText>
                    )}
                    {result && !loading && (
                        <SC.ResultActions>
                            <SC.IconButton
                                $success={copied}
                                onClick={handleCopy}
                            >
                                {copied ? (
                                    <>
                                        <svg
                                            viewBox="0 0 24 24"
                                            fill="none"
                                            stroke="currentColor"
                                            strokeWidth="2.5"
                                        >
                                            <path d="M20 6L9 17l-5-5" />
                                        </svg>
                                        已复制
                                    </>
                                ) : (
                                    <>
                                        <svg
                                            viewBox="0 0 24 24"
                                            fill="none"
                                            stroke="currentColor"
                                            strokeWidth="2"
                                        >
                                            <rect
                                                x="9"
                                                y="9"
                                                width="13"
                                                height="13"
                                                rx="2"
                                            />
                                            <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                                        </svg>
                                        复制
                                    </>
                                )}
                            </SC.IconButton>
                            {!error && <TranslationMark placement="plain" />}
                        </SC.ResultActions>
                    )}
                </SC.ResultBox>
            </SC.TranslatePane>
        </SC.Container>
    )
}

export default SidePanel
