import type React from "react"
import { useCallback, useLayoutEffect, useRef, useState } from "react"
import styled from "styled-components"

import { ActionIcon } from "./ActionIcon"
import type { SelectionCopyProps } from "./types"

const SCxCopy = styled.div`
    position: relative;
    button {
        font: inherit;
        font-size: 12px;
        color: #456579;
        border: 0;
        background: transparent;
        display: flex;
        gap: 5px;
        align-items: center;
        padding: 4px 6px;
        cursor: pointer;
    }
    button:focus-visible {
        outline: 2px solid #2878c8;
    }
    button:disabled {
        opacity: 0.48;
        cursor: default;
    }
    svg {
        width: 15px;
        height: 15px;
    }
`

const SCxNotice = styled.span`
    position: absolute;
    bottom: calc(100% + 2px);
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

export const SelectionCopy: React.FC<SelectionCopyProps> = ({
    result,
    active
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
    return (
        <SCxCopy>
            <button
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
                {notice === "已复制" ? "已复制" : "复制"}
            </button>
            {notice && <SCxNotice role="status">{notice}</SCxNotice>}
        </SCxCopy>
    )
}
