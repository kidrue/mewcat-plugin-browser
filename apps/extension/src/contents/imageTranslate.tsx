import { useAtomValue } from "jotai"
import React, {
    useCallback,
    useEffect,
    useLayoutEffect,
    useRef,
    useState
} from "react"

import { ImageTranslateButton } from "@/components/ImageTranslateButton"
import {
    ensureCanvasHookInjected,
    ensureCanvasId,
    queryCanvasMeta
} from "@/contents/bridges/canvas-hook-bridge"
import { positionImageButton } from "@/contents/imageButtonPosition"
import {
    createImageTranslationController,
    type ImageTranslationController
} from "@/contents/imageTranslationController"
import {
    createImageTranslationOverlay,
    hasSupportedTargetTransform
} from "@/contents/imageTranslationOverlay"
import {
    createVisionModelSelectionKey,
    isImageTranslationEnabled
} from "@/features/model-management"
import {
    translateStructuredImageViaBackground,
    validateImage
} from "@/services/imageTranslation"
import { captureExtensionException } from "@/services/monitoring"
import { configAtom } from "@/state"
import type { CanvasHookMeta } from "@/types/canvas-hook"
import { Toast, ToastType } from "@/utils/toast"

import "@/styles/theme.scss"

export const getShadowHostId = () => "mewcat-image-translate"

interface ImageTranslateState {
    currentTarget: HTMLImageElement | HTMLCanvasElement | null
    translating: boolean
}

function isImageElement(value: EventTarget | null): value is HTMLImageElement {
    return value instanceof HTMLImageElement
}

function isCanvasElement(
    value: EventTarget | null
): value is HTMLCanvasElement {
    return value instanceof HTMLCanvasElement
}

export const ImageTranslate: React.FC = () => {
    const config = useAtomValue(configAtom)
    const imageTranslationEnabled = isImageTranslationEnabled(config)
    const [state, setState] = useState<ImageTranslateState>({
        currentTarget: null,
        translating: false
    })

    // 用于存储隐藏按钮的定时器
    const hideTimeoutRef = useRef<NodeJS.Timeout | null>(null)
    const mountedRef = useRef(false)
    const controllerRef = useRef<ImageTranslationController | null>(null)
    if (!controllerRef.current) {
        controllerRef.current = createImageTranslationController({
            createOverlay: (target, result, onDestroy) =>
                createImageTranslationOverlay(target, result, { onDestroy }),
            isEligible: hasSupportedTargetTransform
        })
    }

    // 清除隐藏定时器
    const clearHideTimeout = useCallback(() => {
        if (hideTimeoutRef.current) {
            clearTimeout(hideTimeoutRef.current)
            hideTimeoutRef.current = null
        }
    }, [])

    const getCanvasMetaForTranslate = useCallback(
        async (canvas: HTMLCanvasElement): Promise<CanvasHookMeta | null> => {
            await ensureCanvasHookInjected(window.location.href)
            return queryCanvasMeta(canvas)
        },
        []
    )

    // 图片与按钮之间移动时保留同一个锚点，避免重复播放入场动画。
    const handleImageHover = useCallback(
        (e: MouseEvent) => {
            if (!imageTranslationEnabled) {
                return
            }

            const target = e.target as HTMLElement
            if (!(isImageElement(target) || isCanvasElement(target))) {
                return
            }

            if (
                !validateImage(target).valid ||
                !hasSupportedTargetTransform(target)
            ) {
                return
            }

            clearHideTimeout()
            setState(prev =>
                prev.currentTarget === target
                    ? prev
                    : { ...prev, currentTarget: target }
            )
        },
        [imageTranslationEnabled, clearHideTimeout]
    )

    const scheduleHide = useCallback(() => {
        clearHideTimeout()
        hideTimeoutRef.current = setTimeout(() => {
            hideTimeoutRef.current = null
            setState(prev =>
                prev.translating ? prev : { ...prev, currentTarget: null }
            )
        }, 300)
    }, [clearHideTimeout])

    const handleMouseLeave = useCallback(
        (e: MouseEvent) => {
            if (isImageElement(e.target) || isCanvasElement(e.target)) {
                scheduleHide()
            }
        },
        [scheduleHide]
    )

    // 处理翻译按钮点击
    const handleTranslateClick = useCallback(async () => {
        if (
            !imageTranslationEnabled ||
            !state.currentTarget ||
            state.translating
        ) {
            return
        }

        const target = state.currentTarget
        try {
            const action = await controllerRef.current!.translate(
                target,
                createVisionModelSelectionKey(
                    config.imageTranslationModelId!,
                    config.imageTranslationModelName!
                ),
                async () => {
                    setState(prev => ({ ...prev, translating: true }))
                    if (target instanceof HTMLImageElement) {
                        return translateStructuredImageViaBackground({
                            imageUrl: target.src,
                            targetLanguage: config.targetLanguage,
                            modelId: config.imageTranslationModelId!,
                            devicePixelRatio: window.devicePixelRatio,
                            pageUrl: window.location.href
                        })
                    }
                    const canvasId = ensureCanvasId(target)
                    const canvasMeta = await getCanvasMetaForTranslate(target)
                    return translateStructuredImageViaBackground({
                        imageUrl: canvasMeta?.sourceUrl,
                        targetLanguage: config.targetLanguage,
                        modelId: config.imageTranslationModelId!,
                        devicePixelRatio: window.devicePixelRatio,
                        pageUrl: window.location.href,
                        canvasMeta: {
                            canvasId,
                            sourceUrl: canvasMeta?.sourceUrl,
                            renderType: canvasMeta?.renderType || "unknown",
                            sourceContextType:
                                canvasMeta?.sourceContextType || "unknown",
                            targetContextType:
                                canvasMeta?.targetContextType || "unknown"
                        }
                    })
                }
            )

            if (action === "missing-model") {
                Toast.show({
                    type: ToastType.ERROR,
                    message: "请先在设置中选择视觉模型"
                })
                return
            }
            if (action === "in-flight") {
                return
            }
            if (action === "cancelled") {
                if (mountedRef.current) {
                    setState(prev => ({
                        ...prev,
                        translating: false,
                        currentTarget:
                            prev.currentTarget === target
                                ? null
                                : prev.currentTarget
                    }))
                }
                return
            }
            if (action === "unsupported") {
                setState(prev => ({
                    ...prev,
                    translating: false,
                    currentTarget: null
                }))
                Toast.show({
                    type: ToastType.ERROR,
                    message: "当前图片变换暂不支持翻译"
                })
                return
            }
            if (action === "restored") {
                setState(prev => ({
                    ...prev,
                    currentTarget: null
                }))
                Toast.show({ type: ToastType.SUCCESS, message: "已恢复原图" })
                return
            }

            setState(prev => ({
                ...prev,
                translating: false
            }))

            Toast.show({
                type: ToastType.SUCCESS,
                message:
                    target instanceof HTMLCanvasElement
                        ? "Canvas 翻译成功"
                        : "图片翻译成功"
            })
        } catch (error) {
            captureExtensionException(error, {
                feature: "image-translation",
                operation: "translate",
                pageUrl: location.href
            })
            console.error("[ImageTranslate] 翻译失败:", error)
            setState(prev => ({
                ...prev,
                translating: false
            }))

            Toast.show({
                type: ToastType.ERROR,
                message: error instanceof Error ? error.message : "图片翻译失败"
            })
        }
    }, [
        state.currentTarget,
        state.translating,
        config.targetLanguage,
        config.imageTranslationModelId,
        config.imageTranslationModelName,
        imageTranslationEnabled,
        getCanvasMetaForTranslate
    ])

    useEffect(() => {
        controllerRef.current?.destroyAll()
        setState(prev => ({ ...prev, translating: false }))
    }, [
        config.imageTranslationModelId,
        config.imageTranslationModelName,
        config.targetLanguage
    ])

    // 监听图片悬浮事件
    useEffect(() => {
        if (!imageTranslationEnabled) {
            return
        }

        ensureCanvasHookInjected(window.location.href).catch(error => {
            console.warn("[ImageTranslate] Canvas hook 注入失败:", error)
        })

        document.addEventListener("mouseover", handleImageHover)
        document.addEventListener("mouseout", handleMouseLeave)

        return () => {
            document.removeEventListener("mouseover", handleImageHover)
            document.removeEventListener("mouseout", handleMouseLeave)
        }
    }, [imageTranslationEnabled, handleImageHover, handleMouseLeave])

    useLayoutEffect(() => {
        if (!imageTranslationEnabled || !state.currentTarget) {
            return
        }
        const host = document.getElementById(getShadowHostId())
        if (host) {
            return positionImageButton(host, state.currentTarget)
        }
    }, [imageTranslationEnabled, state.currentTarget])

    useEffect(() => {
        mountedRef.current = true
        return () => {
            mountedRef.current = false
        }
    }, [])

    useEffect(() => {
        return () => {
            clearHideTimeout()
            controllerRef.current?.destroyAll()
        }
    }, [clearHideTimeout])

    useEffect(() => {
        if (imageTranslationEnabled) {
            return
        }
        clearHideTimeout()
        controllerRef.current?.destroyAll()
        setState(prev => ({
            ...prev,
            translating: false,
            currentTarget: null
        }))
    }, [clearHideTimeout, imageTranslationEnabled])

    if (!imageTranslationEnabled) {
        return null
    }

    return (
        <ImageTranslateButton
            visible={Boolean(state.currentTarget)}
            translating={state.translating}
            onClick={handleTranslateClick}
            onMouseEnter={clearHideTimeout}
            onMouseLeave={scheduleHide}
        />
    )
}
