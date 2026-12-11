import { useAtom } from "jotai"
import type React from "react"
import styled from "styled-components"

import "@/styles/theme.scss"

import SelectionToolbar from "@/components/SelectionToolbar"
import { getAssetUrl } from "@/components/SkyArtwork"
import { TranslateTextPanel } from "@/components/TranslateTextPanel"
import { languages } from "@/constants"
import { UI_FONT_FAMILY } from "@/constants/fonts"
import { getSelectionActionItems } from "@/features/selection-translation"
import { useSelectionTranslate } from "@/hooks/useSelectionTranslate"
import { configAtom } from "@/state"

export const getShadowHostId = () => "mewcat-overlay-selection"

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
    overflow-x: auto;
    box-sizing: border-box;
    background: rgba(249, 253, 255, 0.95);
    backdrop-filter: blur(12px);
    border: 1px solid #bed8ea;
    border-radius: var(--radius-lg, 12px);
    box-shadow: 0 4px 16px rgba(32, 59, 87, 0.16);
    button {
        flex-shrink: 0;
        max-width: min(18em, 70vw);
        overflow: hidden;
        text-overflow: ellipsis;
        display: block;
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
    background: #fffefa;
    overscroll-behavior: contain;
    border: 1px solid #c5ddeb;
    border-radius: var(--radius-xl, 14px);
    box-shadow: 0 8px 28px rgba(32, 59, 87, 0.15);
`

const SCxHeader = styled.div<{ $art: string }>`
    position: relative;
    isolation: isolate;
    box-sizing: border-box;
    min-height: 70px;
    padding: 10px 12px 10px 16px;
    display: flex;
    align-items: center;
    gap: 10px;
    color: #254d6a;
    background: #e5f1f8;
    border-bottom: 1px solid #31577518;
    [data-mode="explain"] & {
        color: #38625e;
        background: #e3eee9;
    }
    [data-mode="summary"] & {
        color: #785538;
        background: #f5e8d5;
    }
    &::before {
        content: "";
        position: absolute;
        inset: 0 0 0 33%;
        z-index: -1;
        background: url("${p => p.$art}") center 75% / cover no-repeat;
        mask-image: linear-gradient(to right, transparent, #000 44%);
    }
    img {
        width: 28px;
        height: 32px;
        object-fit: contain;
        background: #fffcf2;
        padding: 3px;
        border: 2px dotted #b2cad3;
        transform: rotate(-6deg);
    }
    h2 {
        overflow-wrap: anywhere;
        margin: 0;
        font: 600 17px/1.35 ${UI_FONT_FAMILY};
        letter-spacing: 0.06em;
    }
    small {
        font-size: 11px;
    }
    > :last-child {
        margin-left: auto;
        align-self: flex-start;
    }
`

export const SelectionTranslate: React.FC = () => {
    const [config] = useAtom(configAtom)
    const { state, pinned, containerRef, cardRef, actions } =
        useSelectionTranslate({
            config
        })
    const actionItems = getSelectionActionItems(config.selectionActions)
    const item = actionItems.find(entry => entry.action === state.action)
    const targetLabel =
        languages.languages.find(
            language => language.value === config.targetLanguage
        )?.label ?? config.targetLanguage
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
                        title={entry.label}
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
                    data-mode={item.action}
                    aria-label={item.heading}
                >
                    <SCxHeader
                        $art={getAssetUrl("assets/sky-letter/" + item.art)}
                    >
                        <img
                            src={getAssetUrl("assets/sky-letter/icon-mail.png")}
                            alt=""
                        />
                        <div>
                            <h2>{item.heading}</h2>
                            {!item.action.startsWith("custom:") && (
                                <small>目标语言 · {targetLabel}</small>
                            )}
                        </div>
                        <SelectionToolbar
                            pinned={pinned}
                            onTogglePinned={actions.togglePinned}
                            onClose={actions.hideAll}
                        />
                    </SCxHeader>
                    <TranslateTextPanel
                        key={item.action}
                        data={state.text}
                        action={item.action}
                        actionConfig={state.actionConfig}
                        pageTitle={document.title}
                        context={state.context}
                    />
                </SCxCard>
            )}
        </SCxOverlay>
    )
}

export default SelectionTranslate
