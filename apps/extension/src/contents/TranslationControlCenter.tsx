import { useAtom } from "jotai"
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { useClickAway, useLatest } from "react-use"
import { StyleSheetManager } from "styled-components"

import { languages } from "@/constants"
import {
    notifyFrameTranslation,
    type FrameTranslationState
} from "@/features/frame-translation"
import { PAGE_SUMMARY_DOCK_EVENT } from "@/features/page-summary"
import {
    ImmersiveTranslator,
    isSameTranslationPage
} from "@/features/page-translation"
import {
    DEFAULT_PARAGRAPH_SHORTCUT,
    installParagraphShortcut
} from "@/features/paragraph-translation"
import {
    readingStatus,
    type PageActionRequest,
    type ReadingState
} from "@/features/reading"
import { captureExtensionException } from "@/services/monitoring"

import Icon from "../components/Icon"
import Tooltip from "../components/Tooltip"
import { useDrag } from "../hooks/useDrag"
import { configAtom } from "../state"
import { detectPageLanguage } from "../utils/detectPageLanguage"
import { Toast, ToastType } from "../utils/toast"
import * as SC from "./styles"

import "@/styles/theme.scss"

export const getShadowHostId = () => "translation-control-center-overlay"

export const TranslationControlCenter: React.FC = () => {
    const [config] = useAtom(configAtom)

    const configRef = useLatest(config)

    const locationHrefRef = useRef(window.location.href)

    const autoTranslateDelayRef = useLatest(config.autoTranslateDelay)

    const { ref, position, isDragging, isDragged } = useDrag()

    const isAlwayTranslateSite = useMemo(
        () => config.alwaysTranslateUrls?.includes(window.location.hostname),
        [config.alwaysTranslateUrls]
    )

    const immersiveTranslatorRef = useRef<ImmersiveTranslator | null>(null)
    const frameSession = useRef<FrameTranslationState>({
        sessionId: `${Date.now()}:${Math.random()}`,
        revision: 0,
        enabled: false,
        sourceLanguage: "auto",
        manual: false
    })

    const syncFrames = useCallback(
        (
            enabled: boolean,
            sourceLanguage = frameSession.current.sourceLanguage,
            manual = frameSession.current.manual
        ) => {
            frameSession.current = {
                ...frameSession.current,
                revision: frameSession.current.revision + 1,
                enabled,
                sourceLanguage,
                manual
            }
            notifyFrameTranslation(frameSession.current)
        },
        []
    )

    useEffect(() => {
        const listener = (
            message: { type?: string },
            _sender: chrome.runtime.MessageSender,
            respond: (state: FrameTranslationState) => void
        ) => {
            if (message?.type === "MEWCAT_FRAME_STATE") {
                respond(frameSession.current)
            }
        }
        chrome.runtime.onMessage.addListener(listener)
        return () => chrome.runtime.onMessage.removeListener(listener)
    }, [])

    const pageSession = useRef({
        active: false,
        busy: false,
        source: "auto",
        detectedSource: undefined as string | undefined,
        paused: false,
        generation: 0,
        reason: ""
    })

    const resolveSourceLanguage = useCallback(() => {
        if (pageSession.current.source !== "auto") {
            return pageSession.current.source
        }
        // 翻译期间保留原文语言；未翻译时允许异步加载的正文更新检测结果。
        if (!pageSession.current.active) {
            pageSession.current.detectedSource = detectPageLanguage()
        }
        return pageSession.current.detectedSource ?? "auto"
    }, [])

    const [isTranslate, setIsTranslate] = React.useState(false)
    const [loading, setLoading] = useState(false)
    const [refreshing, setRefreshing] = useState(false)

    const refreshTask = useRef(0)

    const [showActions, setShowActions] = useState(false)

    const hideIconTimerRef = useRef<NodeJS.Timeout | null>(null)

    // 判断面板应该显示在左侧还是右侧
    const alignRight = useMemo(() => {
        return position.x > window.innerWidth / 2
    }, [position.x])

    useEffect(() => {
        document.dispatchEvent(new Event(PAGE_SUMMARY_DOCK_EVENT))
    }, [])

    // 使用 useClickAway 检测点击外部区域
    useClickAway(ref, e => {
        const rootElement = document.querySelector(`#${getShadowHostId()}`)
        if (rootElement && rootElement.contains(e.target as Node)) {
            return
        }
        if (showActions) {
            setShowActions(false)
        }
    })

    // 清理定时器
    useEffect(() => {
        return () => {
            if (hideIconTimerRef.current) {
                clearTimeout(hideIconTimerRef.current)
            }
        }
    }, [])

    // 处理鼠标进入容器
    const handleMouseEnter = useCallback(() => {
        if (hideIconTimerRef.current) {
            clearTimeout(hideIconTimerRef.current)
            hideIconTimerRef.current = null
        }
        setShowActions(true)
    }, [])

    // 处理鼠标离开容器
    const handleMouseLeave = useCallback(() => {
        // 延迟隐藏，给用户时间移动到下方入口。
        hideIconTimerRef.current = setTimeout(() => {
            setShowActions(false)
        }, 200)
    }, [])

    const openExtensionPage = useCallback(
        (type: "OPEN_SIDE_PANEL" | "OPEN_OPTIONS") => {
            const fail = (message = "无法连接扩展，请刷新网页后重试。") =>
                Toast.show({ type: ToastType.ERROR, message })
            try {
                chrome.runtime.sendMessage(
                    { type },
                    (response?: { success: boolean; message?: string }) => {
                        if (chrome.runtime.lastError || !response?.success) {
                            fail(response?.message)
                        }
                    }
                )
            } catch {
                fail()
            }
        },
        []
    )

    // 开始翻译任务
    const doTranslate = useCallback(
        async (manual = false) => {
            const immersiveTranslator = immersiveTranslatorRef.current
            if (
                !immersiveTranslator ||
                configRef.current.extensionEnabled === false
            ) {
                console.error("ImmersiveTranslator not initialized")
                return false
            }

            if (pageSession.current.busy) {
                return true
            }
            const sourceLanguage = resolveSourceLanguage()
            const generation = ++pageSession.current.generation
            pageSession.current.active = true
            pageSession.current.busy = true
            pageSession.current.reason = ""
            immersiveTranslator.setSourceLanguage(sourceLanguage)
            // 自动检测留给各自框架，正文与评论可能使用不同语言。
            syncFrames(true, pageSession.current.source, manual)
            try {
                setIsTranslate(true)
                const res = await immersiveTranslator.startImmersiveTranslation(
                    {
                        manual
                    }
                )
                const started =
                    res || manual || document.querySelector("iframe") !== null
                if (
                    !res &&
                    started &&
                    generation === pageSession.current.generation
                ) {
                    pageSession.current.reason = "已开启翻译，等待可翻译内容。"
                }
                if (!started && generation === pageSession.current.generation) {
                    pageSession.current.active = false
                    syncFrames(false)
                    pageSession.current.reason =
                        "未开始翻译，请检查网站规则或页面是否有可翻译内容。"
                    setIsTranslate(false)
                }
                return started
            } catch (err) {
                captureExtensionException(err, {
                    feature: "page-translation",
                    operation: "translate",
                    pageUrl: location.href
                })
                console.error("Translation failed:", err)
                if (generation === pageSession.current.generation) {
                    pageSession.current.active = false
                    syncFrames(false)
                    pageSession.current.reason =
                        "翻译失败，请重试或切换翻译服务。"
                    setIsTranslate(false)
                }
                return false
            } finally {
                if (generation === pageSession.current.generation) {
                    pageSession.current.busy = false
                }
            }
        },
        [configRef, resolveSourceLanguage, syncFrames]
    )

    const onClearTranslate = useCallback(
        (preserveRefresh = false, preserveParagraphTargets = false) => {
            if (!preserveRefresh) {
                refreshTask.current++
                setRefreshing(false)
            }
            pageSession.current.generation++
            pageSession.current.active = false
            pageSession.current.busy = false
            pageSession.current.paused = true
            syncFrames(false)
            pageSession.current.reason = ""
            setLoading(false)
            if (immersiveTranslatorRef.current) {
                immersiveTranslatorRef.current.clearAllTranslations({
                    preserveParagraphTargets
                })
                setIsTranslate(false)
            }
        },
        [syncFrames]
    )

    useEffect(() => {
        if (config.extensionEnabled === false) {
            onClearTranslate()
        }
    }, [config.extensionEnabled, onClearTranslate])

    useEffect(() => {
        if (frameSession.current.enabled && config.extensionEnabled !== false) {
            syncFrames(true)
        }
    }, [config, syncFrames])

    useEffect(() => {
        chrome.runtime.sendMessage(
            { type: "TRANSLATE_END", isTranslate },
            () => {
                void chrome.runtime.lastError
            }
        )
    }, [isTranslate])

    const onToggleTranslate = useCallback(async () => {
        if (isDragged.current || refreshing) {
            return
        }
        if (pageSession.current.active) {
            onClearTranslate()
            return
        }

        pageSession.current.paused = false
        return doTranslate(true)
    }, [doTranslate, isDragged, onClearTranslate, refreshing])

    const onRefreshTranslate = useCallback(
        async (event: React.MouseEvent<HTMLButtonElement>) => {
            event.stopPropagation()
            const immersiveTranslator = immersiveTranslatorRef.current
            if (!immersiveTranslator || refreshing) {
                return
            }

            setRefreshing(true)
            const refresh = ++refreshTask.current
            let generation = pageSession.current.generation
            try {
                await immersiveTranslator.clearCurrentPageTranslationCache()
                if (pageSession.current.generation !== generation) {
                    return
                }
                if (immersiveTranslator.getTranslationScope() === "paragraph") {
                    await immersiveTranslator.restartParagraphTranslations()
                    return
                }
                onClearTranslate(true)
                pageSession.current.paused = false

                const task = doTranslate(true)
                generation = pageSession.current.generation
                const translated = await task
                if (pageSession.current.generation !== generation) {
                    return
                }
                if (!translated) {
                    setIsTranslate(false)
                    Toast.show({
                        type: ToastType.ERROR,
                        message: "刷新翻译失败，请稍后重试"
                    })
                    return
                }

                Toast.show({
                    type: ToastType.SUCCESS,
                    message: "已刷新当前页面翻译"
                })
            } catch (error) {
                if (pageSession.current.generation !== generation) {
                    return
                }
                captureExtensionException(error, {
                    feature: "page-translation",
                    operation: "refresh",
                    pageUrl: location.href
                })
                console.error("刷新当前页面翻译失败:", error)
                Toast.show({
                    type: ToastType.ERROR,
                    message: "刷新翻译失败，请稍后重试"
                })
            } finally {
                if (refreshTask.current === refresh) {
                    setRefreshing(false)
                }
            }
        },
        [doTranslate, refreshing, onClearTranslate]
    )

    const onToggleTranslateRef = useLatest(onToggleTranslate)

    const executePageAction = useCallback(
        async (request: PageActionRequest): Promise<ReadingState> => {
            const engine = immersiveTranslatorRef.current
            if (
                !engine ||
                (request.pageUrl &&
                    !isSameTranslationPage(request.pageUrl, location.href))
            ) {
                return {
                    status: "unavailable",
                    translated: 0,
                    failed: 0,
                    reason: "页面已变化，请重新打开翻译面板。"
                }
            }
            if (request.action === "clear") {
                onClearTranslate()
            }
            if (
                request.action === "start" &&
                (!pageSession.current.active ||
                    engine.getTranslationScope() === "paragraph")
            ) {
                pageSession.current.paused = false
                void doTranslate(true)
            }
            if (request.action === "retry") {
                void engine.retryFailedTranslations().catch(() => {
                    pageSession.current.reason = "重试失败，请稍后再试。"
                })
            }
            if (
                request.action === "source" &&
                (request.sourceLanguage === "auto" ||
                    languages.languages.some(
                        item => item.value === request.sourceLanguage
                    ))
            ) {
                const active = pageSession.current.active
                const paragraph =
                    active && engine.getTranslationScope() === "paragraph"
                if (!paragraph) {
                    onClearTranslate()
                }
                pageSession.current.source = request.sourceLanguage!
                if (request.sourceLanguage === "auto") {
                    pageSession.current.detectedSource = undefined
                }
                engine.setSourceLanguage(resolveSourceLanguage())
                if (active) {
                    pageSession.current.paused = false
                    if (paragraph) {
                        void engine.restartParagraphTranslations().catch(() => {
                            pageSession.current.reason =
                                "段落翻译失败，请重试。"
                        })
                    } else {
                        void doTranslate(true)
                    }
                }
            }
            const progress = engine.getReadingProgress()
            return {
                ...readingStatus(
                    pageSession.current.active,
                    pageSession.current.busy || progress.busy,
                    progress.translated,
                    progress.failed
                ),
                sourceLanguage: resolveSourceLanguage(),
                reason: pageSession.current.reason
            }
        },
        [doTranslate, onClearTranslate, resolveSourceLanguage]
    )

    const executePageActionRef = useLatest(executePageAction)

    useEffect(() => {
        const listener = (
            request: PageActionRequest,
            _sender: chrome.runtime.MessageSender,
            respond: (state: ReadingState) => void
        ) => {
            if (request.type !== "MEWCAT_PAGE_ACTION") {
                return
            }
            void executePageActionRef
                .current(request)
                .then(respond)
                .catch(() =>
                    respond({
                        status: "unavailable",
                        translated: 0,
                        failed: 0,
                        reason: "操作失败，请重试。"
                    })
                )
            return true
        }
        chrome.runtime.onMessage.addListener(listener)
        return () => chrome.runtime.onMessage.removeListener(listener)
    }, [executePageActionRef])

    // 初始化 ImmersiveTranslator
    useEffect(() => {
        let mounted = true
        immersiveTranslatorRef.current = new ImmersiveTranslator({
            ...configRef.current,
            onRequestStateChange: active => {
                if (mounted) {
                    setLoading(active)
                }
            },
            prioritizeVisibleArea: true,
            debug: true
        })

        return () => {
            mounted = false
            syncFrames(false)
            if (immersiveTranslatorRef.current) {
                immersiveTranslatorRef.current.clearAllTranslations()
                immersiveTranslatorRef.current = null
            }
        }
    }, [configRef, syncFrames])

    // 监听来自background的右键菜单消息。右键翻译或关闭
    useEffect(() => {
        const handleMessage = (
            message: { type: string; targetLanguage?: string; text?: string },
            _sender: chrome.runtime.MessageSender,
            sendResponse: (response: {
                error?: string
                isTranslate?: boolean
            }) => void
        ) => {
            if (message.type === "TOGGLE_IMMERSIVE_TRANSLATE") {
                sendResponse({ isTranslate })
                onToggleTranslateRef.current()
            }
            return
        }
        chrome.runtime.onMessage.addListener(handleMessage)

        return () => {
            chrome.runtime.onMessage.removeListener(handleMessage)
        }
    }, [onToggleTranslateRef, isTranslate])

    // 监听来自background的获取翻译状态的消息
    useEffect(() => {
        const handleMessage = function (
            message: { type: string; tabId?: string; text?: string },
            _sender: chrome.runtime.MessageSender,
            sendResponse: (response: {
                error?: string
                isTranslate?: boolean
            }) => void
        ) {
            if (message.type === "GET_TRANSLATE_STATE") {
                sendResponse({ isTranslate })
            }
        }
        chrome.runtime.onMessage.addListener(handleMessage)
        return () => {
            chrome.runtime.onMessage.removeListener(handleMessage)
        }
    }, [isTranslate])

    // 监听配置变化（包括模型切换）
    const settingsKey = JSON.stringify({
        currentModel: config.currentModel,
        targetLanguage: config.targetLanguage,
        aiRole: config.aiRole,
        enableAutoAiRole: config.enableAutoAiRole,
        enableThinking: config.enableThinking,
        enableContext: config.enableContext,
        mewcatTranslationPrompt: config.mewcatTranslationPrompt,
        model: config.aiModelList.find(
            model => model.id === config.currentModel
        )
    })
    const previousSettingsKey = useRef(settingsKey)

    useEffect(() => {
        if (
            config.extensionEnabled === false ||
            config.enableParagraphTranslation === false
        ) {
            return
        }
        return installParagraphShortcut(
            config.paragraphTranslationShortcut ?? DEFAULT_PARAGRAPH_SHORTCUT,
            target => {
                const engine = immersiveTranslatorRef.current
                if (!engine || refreshing) {
                    return
                }
                const generation = pageSession.current.generation
                engine.setSourceLanguage(resolveSourceLanguage())
                const wasActive = pageSession.current.active
                pageSession.current.active = true
                pageSession.current.paused = false
                setIsTranslate(true)
                void engine
                    .translateParagraph(target)
                    .then(translated => {
                        if (generation !== pageSession.current.generation) {
                            return
                        }
                        if (
                            !translated &&
                            !wasActive &&
                            !engine.translationNodes.length
                        ) {
                            pageSession.current.active = false
                            setIsTranslate(false)
                        }
                    })
                    .catch(error => {
                        captureExtensionException(error, {
                            feature: "page-translation",
                            operation: "paragraph-translate",
                            pageUrl: location.href
                        })
                        Toast.show({
                            type: ToastType.ERROR,
                            message: "段落翻译失败，请重试或切换翻译服务"
                        })
                    })
            },
            config.enableParagraphHoverPreview ?? false
        )
    }, [
        config.extensionEnabled,
        config.enableParagraphTranslation,
        config.enableParagraphHoverPreview,
        config.paragraphTranslationShortcut,
        refreshing,
        resolveSourceLanguage
    ])
    useEffect(() => {
        const engine = immersiveTranslatorRef.current
        const restart =
            engine?.getTranslationScope() === "page" &&
            previousSettingsKey.current !== settingsKey &&
            pageSession.current.active &&
            !pageSession.current.paused
        previousSettingsKey.current = settingsKey
        if (!engine) {
            return
        }
        if (restart) {
            onClearTranslate(false, true)
            pageSession.current.paused = false
        }
        const generation = pageSession.current.generation
        let active = true
        void engine
            .updateConfig({ ...config, prioritizeVisibleArea: true })
            .then(() => {
                if (
                    active &&
                    restart &&
                    generation === pageSession.current.generation &&
                    !pageSession.current.paused
                ) {
                    void doTranslate(true)
                }
            })
            .catch(error => {
                if (active) {
                    pageSession.current.reason = "更新翻译设置失败，请重试。"
                }
                captureExtensionException(error, {
                    feature: "page-translation",
                    operation: "update-config",
                    pageUrl: location.href
                })
            })
        return () => {
            active = false
        }
    }, [config, settingsKey, doTranslate, onClearTranslate])

    //自动翻译 -- start
    useEffect(() => {
        let timer = null

        if (
            (document.readyState === "interactive" ||
                document.readyState === "complete") &&
            isAlwayTranslateSite
        ) {
            timer = setTimeout(() => {
                if (!pageSession.current.paused) {
                    doTranslate()
                }
            }, autoTranslateDelayRef.current)
        }

        return () => {
            clearTimeout(timer)
        }
    }, [autoTranslateDelayRef, doTranslate, isAlwayTranslateSite])

    // 监听url变化自动翻译
    useEffect(() => {
        let timer = null
        const handleMessage = (message: {
            type: string
            targetLanguage?: string
            text?: string
        }) => {
            if (message.type === "TAB_UPDATED") {
                const href = window.location.href
                const previousHref = locationHrefRef.current
                locationHrefRef.current = href
                if (isSameTranslationPage(previousHref, href)) {
                    return
                }
                clearTimeout(timer)
                onClearTranslate()
                pageSession.current.source = "auto"
                pageSession.current.detectedSource = undefined
                pageSession.current.paused = false
                if (isAlwayTranslateSite && !pageSession.current.paused) {
                    const generation = pageSession.current.generation
                    timer = setTimeout(async () => {
                        if (
                            pageSession.current.paused ||
                            pageSession.current.generation !== generation ||
                            !isSameTranslationPage(window.location.href, href)
                        ) {
                            return
                        }
                        await doTranslate()
                    }, autoTranslateDelayRef.current)
                }
                return
            }
        }
        chrome.runtime.onMessage.addListener(handleMessage)

        return () => {
            chrome.runtime.onMessage.removeListener(handleMessage)
            clearTimeout(timer)
        }
    }, [
        autoTranslateDelayRef,
        isAlwayTranslateSite,
        doTranslate,
        onClearTranslate
    ])

    // 自动翻译 -- end
    const getRootElement = useCallback(
        () =>
            (document.querySelector(`#${getShadowHostId()}`)?.shadowRoot ??
                undefined) as unknown as HTMLElement | undefined,
        []
    )

    return (
        <StyleSheetManager target={getRootElement()}>
            <SC.Container
                ref={ref}
                x={position.x}
                y={position.y}
                isDragging={isDragging}
                $expanded={showActions || isDragging}
                $right={alignRight}
                onClick={onToggleTranslate}
                onMouseEnter={handleMouseEnter}
                onMouseLeave={handleMouseLeave}
            >
                {(loading || isTranslate) && (
                    <SC.RefreshIcon
                        type="button"
                        $visible={showActions}
                        disabled={refreshing}
                        aria-label="清除当前页缓存并重新翻译"
                        title={
                            refreshing
                                ? "正在刷新翻译"
                                : "清除当前页缓存并重新翻译"
                        }
                        onClick={onRefreshTranslate}
                        onMouseEnter={handleMouseEnter}
                    >
                        <Icon name="refresh" size={16} />
                    </SC.RefreshIcon>
                )}

                <Tooltip
                    content={
                        refreshing
                            ? "正在刷新翻译"
                            : loading || isTranslate
                              ? "清理翻译"
                              : "开启翻译"
                    }
                    position={alignRight ? "left" : "right"}
                    trigger="hover"
                    disabled={isDragging}
                >
                    <SC.FloatingButton
                        data-mewcat-drag-handle
                        role="button"
                        tabIndex={0}
                        onKeyDown={event => {
                            if (event.key === "Enter" || event.key === " ") {
                                event.preventDefault()
                                isDragged.current = false
                                event.currentTarget.click()
                            }
                        }}
                        aria-label={
                            loading
                                ? "翻译中"
                                : isTranslate
                                  ? "清理翻译"
                                  : "开启翻译"
                        }
                    >
                        <SC.GrindRing $active={loading} aria-hidden="true" />
                        <SC.InkWash
                            key={isTranslate ? "washed" : "idle"}
                            $active={isTranslate && !loading}
                            aria-hidden="true"
                        />
                        <SC.FloatingBrandLogo size={50} />

                        {isTranslate && (
                            <SC.TickIcon>
                                <Icon
                                    name={"check"}
                                    size={12}
                                    color="#ffffff"
                                />
                            </SC.TickIcon>
                        )}
                    </SC.FloatingButton>
                </Tooltip>

                <SC.Actions
                    $visible={showActions}
                    onMouseEnter={handleMouseEnter}
                >
                    <SC.ActionButton
                        type="button"
                        tabIndex={showActions ? 0 : -1}
                        aria-label="打开侧边栏"
                        title="打开侧边栏"
                        onClick={e => {
                            e.stopPropagation()
                            openExtensionPage("OPEN_SIDE_PANEL")
                        }}
                    >
                        <svg
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                            aria-hidden="true"
                        >
                            <rect x="3" y="4" width="18" height="16" rx="2" />
                            <path d="M15 4v16" />
                        </svg>
                    </SC.ActionButton>
                    <SC.ActionButton
                        type="button"
                        tabIndex={showActions ? 0 : -1}
                        aria-label="进入高级设置"
                        title="进入高级设置"
                        onClick={e => {
                            e.stopPropagation()
                            openExtensionPage("OPEN_OPTIONS")
                        }}
                    >
                        <svg
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                            aria-hidden="true"
                        >
                            <circle cx="12" cy="12" r="3" />
                            <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z" />
                        </svg>
                    </SC.ActionButton>
                    <SC.SummarySlot data-mewcat-page-summary-slot />
                </SC.Actions>
            </SC.Container>
        </StyleSheetManager>
    )
}

export default TranslationControlCenter
