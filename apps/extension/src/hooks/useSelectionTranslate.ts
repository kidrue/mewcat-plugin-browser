import {
    useCallback,
    useEffect,
    useLayoutEffect,
    useRef,
    useState
} from "react"

import type { SelectionAction } from "@/features/selection-translation"
import {
    calculatePosition,
    getSelectionContext,
    getSelectionSnapshot,
    hasSelectionChanged,
    isSelectionUiEvent,
    positionSelectionToolbar
} from "@/utils/dom"
import type { SelectionSnapshot } from "@/utils/dom"

import type { ExtensionConfig } from "../types/config"

export interface SelectionState {
    text: string
    context: string
    position: {
        top: number
        left: number
    }
    cardPosition?: { top: number; left: number; maxHeight: number }
    offscreen?: boolean
    isVisible: boolean
    action?: SelectionAction
    actionConfig?: ExtensionConfig
}

export interface UseSelectionTranslateOptions {
    config: ExtensionConfig
}

// 划词翻译 Hook
// 根据配置处理不同的触发模式和交互方式
export function useSelectionTranslate({
    config
}: UseSelectionTranslateOptions) {
    const triggerMode = config.selectionTriggerMode
    const rangeRef = useRef<Range | null>(null)
    const pointerRef = useRef({ fromStart: false, dx: 0, dy: 0 })
    const cardRef = useRef<HTMLElement>(null)
    const containerRef = useRef<HTMLDivElement>(null)
    const ignoreMouseUpRef = useRef(false)
    const [pinned, setPinned] = useState(false)
    const pinnedRef = useRef(false)
    const togglePinned = useCallback(() => {
        pinnedRef.current = !pinnedRef.current
        setPinned(pinnedRef.current)
    }, [])
    const selectionAtMouseDownRef = useRef<SelectionSnapshot | null>(null)
    const [state, setState] = useState<SelectionState>({
        text: "",
        context: "",
        position: { top: 0, left: 0 },
        isVisible: false
    })

    // 检查当前网站是否被禁用
    const isCurrentSiteDisabled = useCallback(() => {
        if (!config.selectionDisabledSites?.length) {
            return false
        }

        const currentUrl = window.location.href
        const currentHostname = window.location.hostname

        return config.selectionDisabledSites.some(site => {
            // 支持通配符匹配
            if (site.startsWith("*")) {
                const domain = site.substring(1)
                return currentHostname.endsWith(domain)
            }
            // 完整域名匹配
            if (site.includes(".")) {
                return (
                    currentHostname === site ||
                    currentHostname.endsWith("." + site)
                )
            }
            // URL包含匹配
            return currentUrl.includes(site)
        })
    }, [config.selectionDisabledSites])

    // 检查是否应该触发
    const shouldTrigger = useCallback(() => {
        // 检查是否启用
        if (!config.isSelectedTranslate) {
            return false
        }

        // 检查当前网站是否被禁用
        if (isCurrentSiteDisabled()) {
            return false
        }

        return true
    }, [config.isSelectedTranslate, isCurrentSiteDisabled])

    // 计算位置
    const computeRect = useCallback(() => {
        setState(prev => {
            const container = containerRef.current
            if (!container) {
                return prev
            }
            const range = rangeRef.current
            if (!range || !prev.isVisible) {
                return prev
            }
            const bounds = range.getBoundingClientRect()
            const fragments = Array.from(range.getClientRects?.() ?? []).filter(
                rect => rect.width && rect.height
            )
            const { fromStart, dx, dy } = pointerRef.current
            const edge = (fromStart ? fragments[0] : fragments.at(-1)) ?? bounds
            const x = (fromStart ? edge.left : edge.right) + dx
            const y = edge.top + dy
            const bar = container.getBoundingClientRect()
            const position = positionSelectionToolbar(x, y, bar)
            const card = cardRef.current
            let cardPosition: SelectionState["cardPosition"]
            if (card) {
                const anchor = new DOMRect(
                    position.left,
                    position.top,
                    bar.width,
                    bar.height
                )
                const maxHeight = Math.max(
                    1,
                    Math.max(anchor.top, window.innerHeight - anchor.bottom) -
                        16
                )
                const height = Math.min(
                    card.scrollHeight + card.offsetHeight - card.clientHeight,
                    maxHeight
                )
                const panel = new DOMRect(0, 0, card.offsetWidth, height)
                cardPosition = {
                    ...calculatePosition(anchor, panel),
                    maxHeight
                }
            }
            const offscreen =
                !pinnedRef.current &&
                (bounds.bottom <= 0 || bounds.top >= window.innerHeight)

            if (
                prev.position.top === position.top &&
                prev.position.left === position.left &&
                prev.cardPosition?.left === cardPosition?.left &&
                prev.cardPosition?.top === cardPosition?.top &&
                prev.cardPosition?.maxHeight === cardPosition?.maxHeight &&
                prev.offscreen === offscreen
            ) {
                return prev
            }
            return {
                ...prev,
                position,
                cardPosition,
                offscreen
            }
        })
    }, [])

    const settingSelection = useCallback(
        (snapshot: SelectionSnapshot | null, event: MouseEvent) => {
            if (!snapshot || !containerRef.current) {
                return null
            }
            const selection = window.getSelection()
            if (!selection?.rangeCount) {
                return null
            }
            const range = selection.getRangeAt(0)
            rangeRef.current = range
            const fromStart =
                selection.focusNode === range.startContainer &&
                selection.focusOffset === range.startOffset
            const fragments = Array.from(range.getClientRects?.() ?? []).filter(
                rect => rect.width && rect.height
            )
            const edge =
                (fromStart ? fragments[0] : fragments.at(-1)) ?? snapshot.rect
            pointerRef.current = {
                fromStart,
                dx: event.clientX - (fromStart ? edge.left : edge.right),
                dy: event.clientY - edge.top
            }
            setState(prev => ({
                ...prev,
                action: undefined,
                actionConfig: undefined,
                text: snapshot.text,
                context: getSelectionContext(snapshot)
            }))
            return snapshot.text
        },
        []
    )

    // 显示翻译面板
    const showTranslatePanel = useCallback(() => {
        if (!shouldTrigger()) {
            return
        }
        setState(prev => {
            if (!prev.text) {
                return prev
            }
            return {
                ...prev,
                isVisible: true
            }
        })
    }, [shouldTrigger])

    const selectAction = useCallback(
        (action: SelectionAction) => {
            // 自定义动作只在点击时读取配置，编辑提示词不会重发已经打开的请求。
            const actionConfig = action.startsWith("custom:")
                ? config
                : undefined
            setState(prev =>
                prev.isVisible ? { ...prev, action, actionConfig } : prev
            )
        },
        [config]
    )

    useLayoutEffect(() => {
        if (!state.isVisible || !containerRef.current) {
            return
        }
        computeRect()
        const observer =
            typeof ResizeObserver === "undefined"
                ? undefined
                : new ResizeObserver(computeRect)
        observer?.observe(containerRef.current)
        if (cardRef.current) {
            observer?.observe(cardRef.current)
        }
        window.addEventListener("resize", computeRect)
        window.addEventListener("scroll", computeRect, true)
        return () => {
            observer?.disconnect()
            window.removeEventListener("resize", computeRect)
            window.removeEventListener("scroll", computeRect, true)
        }
    }, [state.isVisible, state.text, state.action, pinned, computeRect])

    // 隐藏所有
    const hideAll = useCallback(() => {
        rangeRef.current = null
        pinnedRef.current = false
        setPinned(false)
        setState(prev => ({
            ...prev,
            text: "",
            context: "",
            cardPosition: undefined,
            offscreen: false,
            position: { top: 0, left: 0 },
            isVisible: false,
            action: undefined
        }))
    }, [])

    // 监听键盘事件
    useEffect(() => {
        if (!config.isSelectedTranslate) {
            return
        }
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === "Escape") {
                hideAll()
            }
        }
        const handleKeyUp = (e: KeyboardEvent) => {
            if (pinnedRef.current) {
                return
            }
            // 根据配置的触发模式检查对应的按键
            const triggerKeyText = e.key.toUpperCase()
            // 检查是否为精确的 Shift 触发
            const isShiftTrigger =
                triggerMode === "shift" && triggerKeyText === "SHIFT"

            // 检查是否为精确的 Ctrl 触发
            const isCtrlTrigger =
                triggerMode === "ctrl" &&
                ["CONTROL", "CTRL"].includes(triggerKeyText)

            // 如果既不是 Shift 触发，也不是 Ctrl 触发，则返回
            if (!(isShiftTrigger || isCtrlTrigger)) {
                return
            }
            showTranslatePanel()
        }
        document.addEventListener("keydown", handleKeyDown)
        document.addEventListener("keyup", handleKeyUp)

        return () => {
            document.removeEventListener("keydown", handleKeyDown)
            document.removeEventListener("keyup", handleKeyUp)
        }
    }, [config.isSelectedTranslate, hideAll, showTranslatePanel, triggerMode])

    // 监听鼠标事件
    useEffect(() => {
        if (!config.isSelectedTranslate) {
            return
        }
        const handleMouseDown = (e: MouseEvent) => {
            if (pinnedRef.current) {
                return
            }
            selectionAtMouseDownRef.current = getSelectionSnapshot(
                window.getSelection()
            )
            if (isSelectionUiEvent(e, [containerRef.current])) {
                ignoreMouseUpRef.current = true
                return
            }
            ignoreMouseUpRef.current = false

            // 如果不是选择文本的操作，隐藏面板
            hideAll()
        }

        const handleMouseUp = (event: MouseEvent) => {
            if (pinnedRef.current) {
                return
            }
            if (ignoreMouseUpRef.current) {
                ignoreMouseUpRef.current = false
                selectionAtMouseDownRef.current = null
                return
            }

            const currentSelection = getSelectionSnapshot(window.getSelection())
            const selectionChanged = hasSelectionChanged(
                selectionAtMouseDownRef.current,
                currentSelection
            )
            selectionAtMouseDownRef.current = null
            if (!selectionChanged || !shouldTrigger()) {
                return
            }

            // 仅在本次鼠标操作产生新选区时计算位置
            const selectedText = settingSelection(currentSelection, event)
            if (
                selectedText &&
                triggerMode !== "shift" &&
                triggerMode !== "ctrl"
            ) {
                showTranslatePanel()
            }
        }

        document.addEventListener("mousedown", handleMouseDown)
        document.addEventListener("mouseup", handleMouseUp)

        return () => {
            document.removeEventListener("mousedown", handleMouseDown)
            document.removeEventListener("mouseup", handleMouseUp)
        }
    }, [
        containerRef,
        showTranslatePanel,
        hideAll,
        settingSelection,
        triggerMode,
        shouldTrigger,
        config.isSelectedTranslate
    ])

    // 监听配置变化，清理与新配置不兼容的临时 UI
    useEffect(() => {
        if (!shouldTrigger()) {
            hideAll()
        }
    }, [hideAll, shouldTrigger])

    return {
        pinned,
        state,
        containerRef,
        cardRef,
        actions: {
            togglePinned,
            hideAll,
            selectAction
        }
    }
}
