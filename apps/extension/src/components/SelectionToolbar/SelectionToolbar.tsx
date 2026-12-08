import type React from "react"
import styled from "styled-components"

import { ActionIcon } from "./ActionIcon"
import type { SelectionToolbarProps } from "./types"

const SCxActions = styled.div`
    position: relative;
    display: flex;
    align-items: center;
    gap: 4px;
    flex-shrink: 0;
    border-radius: 8px;
    background: rgba(255, 254, 250, 0.94);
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

export const SelectionToolbar: React.FC<SelectionToolbarProps> = ({
    pinned,
    onTogglePinned,
    onClose
}) => {
    const pinLabel = pinned ? "取消固定" : "固定面板"

    return (
        <SCxActions role="group" aria-label="划词面板操作">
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
        </SCxActions>
    )
}
