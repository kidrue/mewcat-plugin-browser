import type React from "react"
import { useCallback, useLayoutEffect, useRef, useState } from "react"
import styled from "styled-components"

import { ActionIcon } from "./ActionIcon"
import type { SelectionToolbarProps } from "./types"

const SCxActions = styled.div`
    position: relative;
    display: flex;
    align-items: center;
    gap: 4px;
    flex-shrink: 0;
`

const SCxActionButton = styled.button`
    width: 30px;
    height: 30px;
    padding: 6px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    border: none;
    border-radius: var(--radius-md, 8px);
    background: transparent;
    color: #6f879c;
    cursor: pointer;
    transition:
        color 0.16s ease,
        background 0.16s ease;

    &:hover:not(:disabled),
    &[aria-pressed="true"] {
        color: #2878c8;
        background: #eaf4fd;
    }
    &:focus-visible {
        outline: 2px solid #2878c8;
        outline-offset: 2px;
    }
    &:disabled {
        opacity: 0.4;
        cursor: default;
    }
    svg {
        width: 16px;
        height: 16px;
        flex-shrink: 0;
    }
`

const SCxNotice = styled.span`
    position: absolute;
    top: calc(100% + 6px);
    right: 0;
    z-index: 1;
    width: max-content;
    max-width: 210px;
    padding: 6px 9px;
    border-radius: var(--radius-md, 8px);
    background: #eef7ff;
    color: #203b57;
    font-size: 11px;
    line-height: 1.6;
    box-shadow: 0 3px 12px rgba(32, 59, 87, 0.12);
    pointer-events: none;
`

export const SelectionToolbar: React.FC<SelectionToolbarProps> = ({
    result,
    active,
    pinned,
    onTogglePinned,
    onClose
}) => {
    const [notice, setNotice] = useState("")
    const [copying, setCopying] = useState(false)

    const version = useRef(0)
    const noticeTimer = useRef<ReturnType<typeof setTimeout>>()

    const advanceVersion = useCallback(() => ++version.current, [])

    useLayoutEffect(() => {
        advanceVersion()
        setNotice("")
        setCopying(false)
        return () => {
            advanceVersion()
            clearTimeout(noticeTimer.current)
        }
    }, [result, active, advanceVersion])

    const copy = useCallback(async () => {
        const currentVersion = ++version.current
        clearTimeout(noticeTimer.current)
        setCopying(true)
        setNotice("")
        try {
            const content =
                result.mode === "explain" && result.explanation
                    ? `译文：${result.value}\n\n术语解释：${result.explanation}`
                    : result.value
            await navigator.clipboard.writeText(content)
            if (currentVersion !== version.current) {
                return
            }
            setNotice("已复制")
            noticeTimer.current = setTimeout(() => setNotice(""), 1800)
        } catch {
            if (currentVersion === version.current) {
                setNotice("复制失败，请选中内容手动复制")
            }
        } finally {
            if (currentVersion === version.current) {
                setCopying(false)
            }
        }
    }, [result.explanation, result.mode, result.value])
    const copyLabel = notice === "已复制" ? "已复制" : "复制结果"
    const pinLabel = pinned ? "取消固定" : "固定面板"

    return (
        <SCxActions role="group" aria-label="划词面板操作">
            <SCxActionButton
                type="button"
                title={copyLabel}
                aria-label={copyLabel}
                disabled={
                    !active ||
                    result.loading ||
                    !result.value ||
                    !!result.error ||
                    copying
                }
                onClick={() => void copy()}
            >
                <ActionIcon name={notice === "已复制" ? "check" : "copy"} />
            </SCxActionButton>
            <SCxActionButton
                type="button"
                title={pinLabel}
                aria-label={pinLabel}
                aria-pressed={pinned}
                onClick={onTogglePinned}
            >
                <ActionIcon name="pin" />
            </SCxActionButton>
            <SCxActionButton
                type="button"
                title="关闭划词面板"
                aria-label="关闭划词面板"
                onClick={onClose}
            >
                <ActionIcon name="close" />
            </SCxActionButton>
            {notice && <SCxNotice role="status">{notice}</SCxNotice>}
        </SCxActions>
    )
}
