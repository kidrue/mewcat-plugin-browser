import { useAtom } from "jotai"
import type React from "react"
import { useCallback, useState } from "react"
import styled from "styled-components"

import "@/styles/theme.scss"

import SelectionToolbar from "@/components/SelectionToolbar"
import { TranslateTextPanel } from "@/components/TranslateTextPanel"
import { UI_FONT_FAMILY } from "@/constants/fonts"
import type { SelectionAction } from "@/features/selection-translation"
import { useSelectionTranslate } from "@/hooks/useSelectionTranslate"
import type { SelectionResult } from "@/hooks/useSelectionTranslation"
import { configAtom } from "@/state"

export const getShadowHostId = () => "mewcat-overlay-selection"

const actionItems = [
    { action: "translate", label: "翻译", heading: "译文" },
    { action: "explain", label: "解释", heading: "语境解释" },
    { action: "summary", label: "总结", heading: "选段要点" }
] as const

const SCxOverlay = styled.div`
    position: fixed;
    z-index: 99999;
    max-width: calc(100vw - 16px);
    display: flex;
    flex-direction: column;
    align-items: flex-end;
    gap: 6px;
    font-family: ${UI_FONT_FAMILY};
    pointer-events: none;
    > * {
        pointer-events: auto;
    }
    &[hidden] {
        display: none;
    }
`

const SCxBar = styled.div`
    display: flex;
    align-items: center;
    padding: 3px;
    gap: 2px;
    max-width: 100%;
    box-sizing: border-box;
    background: rgba(249, 253, 255, 0.95);
    backdrop-filter: blur(12px);
    border: 1px solid #bed8ea;
    border-radius: var(--radius-lg, 12px);
    box-shadow: 0 4px 16px rgba(32, 59, 87, 0.16);
    button {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        height: 32px;
        padding: 0 9px;
        white-space: nowrap;
        border: 0;
        border-radius: var(--radius-md, 8px);
        background: transparent;
        color: #34536c;
        font: 500 13px/1 ${UI_FONT_FAMILY};
        cursor: pointer;
    }
    button:hover,
    button[aria-pressed="true"] {
        background: #e4f2ff;
        color: #185e99;
    }
    button:focus-visible {
        outline: 2px solid #2878c8;
    }
`

const SCxCard = styled.section`
    position: fixed;
    width: min(338px, calc(100vw - 16px));
    max-height: min(60vh, calc(100vh - 68px));
    overflow: auto;
    box-sizing: border-box;
    background: rgba(252, 254, 255, 0.98);
    border: 1px solid #c5ddeb;
    border-radius: var(--radius-xl, 14px);
    box-shadow: 0 8px 28px rgba(32, 59, 87, 0.15);
`

const SCxHeader = styled.div`
    padding: 7px 12px 7px 16px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    border-bottom: 1px solid #dbeaf4;
    background: linear-gradient(100deg, #eaf5ff, #f9fcff);
    h2 {
        display: flex;
        align-items: center;
        gap: 7px;
        margin: 0;
        color: #265e89;
        font: 600 14px/1.5 ${UI_FONT_FAMILY};
    }
`

export const SelectionTranslate: React.FC = () => {
    const [config] = useAtom(configAtom)
    const { state, pinned, containerRef, cardRef, actions } =
        useSelectionTranslate({
            config
        })
    const item = actionItems.find(entry => entry.action === state.action)
    const [snapshot, setSnapshot] = useState<{
        text: string
        action?: SelectionAction
        result: SelectionResult
    }>()
    const onResultChange = useCallback(
        (result: SelectionResult) => {
            setSnapshot({ text: state.text, action: state.action, result })
        },
        [state.text, state.action]
    )
    const result =
        snapshot?.text === state.text && snapshot.action === state.action
            ? snapshot.result
            : { mode: state.action ?? "translate", value: "", loading: true }

    return (
        <SCxOverlay
            ref={containerRef}
            hidden={!state.isVisible}
            style={{
                ...state.position,
                visibility: state.offscreen ? "hidden" : undefined
            }}
        >
            <SCxBar
                role="group"
                aria-label="选中文本操作"
                onMouseDown={event => event.preventDefault()}
            >
                {actionItems.map(entry => (
                    <button
                        key={entry.action}
                        type="button"
                        aria-pressed={state.action === entry.action}
                        onClick={() => actions.selectAction(entry.action)}
                    >
                        {entry.label}
                    </button>
                ))}
            </SCxBar>
            {item && state.isVisible && (
                <SCxCard
                    ref={cardRef}
                    style={state.cardPosition}
                    aria-label={item.heading}
                >
                    <SCxHeader>
                        <h2>{item.heading}</h2>
                        <SelectionToolbar
                            result={result}
                            active={state.isVisible}
                            pinned={pinned}
                            onTogglePinned={actions.togglePinned}
                            onClose={actions.hideAll}
                        />
                    </SCxHeader>
                    <TranslateTextPanel
                        key={item.action}
                        data={state.text}
                        action={item.action}
                        pageTitle={document.title}
                        context={state.context}
                        onResultChange={onResultChange}
                    />
                </SCxCard>
            )}
        </SCxOverlay>
    )
}

export default SelectionTranslate
