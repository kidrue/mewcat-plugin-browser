import type React from "react"
import { useCallback, useState } from "react"
import styled from "styled-components"

import {
    formatKeyboardShortcut,
    shortcutFromEvent
} from "@/utils/keyboardShortcut"

import type { ShortcutInputProps } from "./types"

const SCxControls = styled.div`
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2);
    align-items: center;
    max-width: 100%;
    input {
        min-width: 80px;
        width: 140px;
        flex: 1;
    }
    input,
    button {
        height: 36px;
        padding: 0 var(--space-3);
        border: 1px solid var(--border-color);
        border-radius: var(--radius-md);
        font: inherit;
        color: var(--text-primary);
        background: var(--bg-secondary);
    }
    input:focus-visible,
    button:focus-visible {
        outline: 2px solid var(--primary-color);
        outline-offset: 2px;
    }
    button {
        cursor: pointer;
        white-space: nowrap;
    }
    :disabled {
        opacity: 0.5;
        cursor: default;
    }
`

const SCxErrorMessage = styled.p`
    margin: 0;
    font-size: var(--font-size-xs);
    color: var(--error);
`

export const ShortcutInput: React.FC<ShortcutInputProps> = ({
    id,
    label,
    value,
    defaultValue,
    resetLabel,
    disabled,
    allowClear,
    conflictingShortcut,
    conflictMessage,
    onChange
}) => {
    const [recording, setRecording] = useState(false)
    const [error, setError] = useState("")
    const displayValue = value ? formatKeyboardShortcut(value) : "已禁用"
    const save = useCallback(
        (next: string) => {
            if (next && next === conflictingShortcut) {
                setError(
                    conflictMessage ?? "此快捷键已被使用，请选择其他按键。"
                )
                return
            }
            setError("")
            setRecording(false)
            onChange(next)
        },
        [conflictMessage, conflictingShortcut, onChange]
    )
    return (
        <>
            <SCxControls>
                <input
                    id={id}
                    aria-label={label}
                    aria-describedby={`${id}-description${error ? ` ${id}-error` : ""}`}
                    aria-invalid={Boolean(error)}
                    readOnly
                    disabled={disabled}
                    value={recording ? "请按快捷键…" : displayValue}
                    onFocus={() => setRecording(true)}
                    onBlur={() => setRecording(false)}
                    onKeyDown={event => {
                        if (event.key === "Tab") {
                            return
                        }
                        event.preventDefault()
                        event.stopPropagation()
                        if (event.key === "Escape") {
                            event.currentTarget.blur()
                            return
                        }
                        if (
                            event.repeat ||
                            event.nativeEvent.isComposing ||
                            event.nativeEvent.keyCode === 229
                        ) {
                            return
                        }
                        const shortcut = shortcutFromEvent(event.nativeEvent)
                        if (shortcut) {
                            save(shortcut)
                        }
                    }}
                />
                <button
                    type="button"
                    disabled={disabled}
                    aria-label={resetLabel}
                    onClick={() => save(defaultValue)}
                >
                    恢复默认
                </button>
                {allowClear && (
                    <button
                        type="button"
                        disabled={disabled}
                        aria-label={`禁用${label}`}
                        onClick={() => save("")}
                    >
                        清除
                    </button>
                )}
            </SCxControls>
            {error && (
                <SCxErrorMessage id={`${id}-error`} role="alert">
                    {error}
                </SCxErrorMessage>
            )}
        </>
    )
}
