import styled from "styled-components"

import { getAssetUrl } from "@/components/SkyArtwork"
import { UI_FONT_FAMILY } from "@/constants/fonts"

export const Container = styled.div`
    font-family: ${UI_FONT_FAMILY};
    padding: 12px 16px 16px;
    color: #203b57;
    position: relative;
    width: 100%;
    gap: 10px;
    background: #fffefa;
    display: flex;
    flex-direction: column;
    align-items: stretch;
    &[data-action="translate"] {
        padding-top: 0;
        gap: 0;
    }
    &[data-action="translate"] > :first-child {
        padding: 16px 18px 24px;
        margin: 0 -16px;
        position: relative;
        isolation: isolate;
        background: linear-gradient(150deg, #fffdf6, #fbfcf9 65%, #eef6fa);
    }
    &[data-action="translate"] > :first-child::before {
        content: "";
        position: absolute;
        z-index: -1;
        inset: auto 0 0 auto;
        width: 58%;
        height: min(64px, 100%);
        background: url("${getAssetUrl("assets/sky-letter/cloud-coast.png")}")
            right 71% / 230px auto no-repeat;
        opacity: 0.38;
        mask-image: radial-gradient(
            ellipse at right bottom,
            #000 10%,
            transparent 76%
        );
        pointer-events: none;
    }
    padding-bottom: 6px;

    box-sizing: border-box;
`

export const TranslationContent = styled.div`
    min-width: 0;
    min-height: 0;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
`

export const Text = styled.div.withConfig({
    shouldForwardProp: prop => !(prop === "loading")
})<{ loading: boolean }>`
    min-width: 0;
    width: 100%;
    position: relative;
    box-sizing: border-box;
    [data-action="translate"] & {
        line-height: 1.9;
        font-size: 16px;
        background: repeating-linear-gradient(
            to bottom,
            transparent 0 calc(1.9em - 1px),
            #749bb225 calc(1.9em - 1px) 1.9em
        );
    }
    font-size: 15px;
    font-weight: 400;
    line-height: 1.8;
    white-space: pre-wrap;
    overflow-wrap: anywhere;
    opacity: ${props => (props.loading ? 0.5 : 1)};
    transition: opacity 0.2s ease;
`

export const ErrorText = styled.div`
    font-size: 14px;
    font-weight: 500;
    line-height: 1.6;
    color: #b84c5a;
`

export const LoadingContainer = styled.div`
    width: 100%;
    min-height: 50px;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
`

export const LoadingText = styled.span`
    font-size: 12px;
    color: #6f879c;
    font-weight: 500;
`

export const RetryButton = styled.button`
    height: 28px;
    padding: 0 12px;
    border: 1px solid #2878c8;
    border-radius: var(--radius-md);
    background: rgba(40, 120, 200, 0.08);
    color: #2878c8;
    cursor: pointer;
    font-size: 12px;
    font-weight: 600;

    &:hover:not(:disabled) {
        background: rgba(40, 120, 200, 0.14);
    }

    &:disabled {
        cursor: not-allowed;
        opacity: 0.55;
    }
`

export const ExplanationText = styled.div`
    min-width: 0;
    color: #203b57;
    font-size: 14px;
    line-height: 1.8;
    [data-action="explain"] & :is(h1, h2, h3, strong) {
        color: #38625e;
        background: linear-gradient(transparent 65%, #e3eee9 65%);
        width: fit-content;
    }
    [data-action="summary"] & li::marker {
        color: #a67642;
    }

    li::marker {
        color: #2878c8;
    }
    overflow-wrap: anywhere;

    h1,
    h2,
    h3,
    h4,
    h5,
    h6 {
        margin: 12px 0 6px;
        font-size: 14px;
        font-weight: 700;
        line-height: 1.5;
    }

    h1 {
        font-size: 16px;
    }

    h2 {
        font-size: 15px;
    }

    p,
    ul,
    ol,
    blockquote,
    pre {
        margin: 8px 0;
    }

    p,
    li {
        white-space: pre-line;
    }

    ul,
    ol {
        padding-left: 20px;
    }

    li + li {
        margin-top: 4px;
    }

    blockquote {
        padding-left: 10px;
        border-left: 3px solid #c1d7e8;
        color: #6f879c;
    }

    code {
        padding: 1px 4px;
        border-radius: 3px;
        background: rgba(40, 120, 200, 0.07);
        font-family: ui-monospace, monospace;
        font-size: 12px;
        white-space: pre-wrap;
    }

    pre {
        max-width: 100%;
        padding: 8px;
        overflow-x: auto;
        border-radius: 4px;
        background: rgba(32, 59, 87, 0.05);
        box-sizing: border-box;
        white-space: pre;
        overflow-wrap: normal;
    }

    pre code {
        padding: 0;
        background: none;
        white-space: inherit;
        overflow-wrap: normal;
    }

    a {
        color: #2878c8;
        text-decoration: underline;
        text-underline-offset: 2px;
    }

    > :first-child {
        margin-top: 0;
    }

    > :last-child {
        margin-bottom: 0;
    }
`

export const AiNotice = styled.div`
    margin-top: 8px;
    color: #6f879c;
    font-size: 10px;
`

export const Source = styled.details`
    font-size: 12px;
    color: #526d82;
    summary {
        cursor: pointer;
        width: fit-content;
    }
    summary:focus-visible {
        outline: 2px solid #2878c8;
    }
    blockquote {
        margin: 6px 0 0;
        padding: 8px 10px;
        border-radius: var(--radius-md);
        background: rgba(221, 238, 250, 0.55);
        line-height: 1.65;
        overflow-wrap: anywhere;
        white-space: pre-wrap;
    }
`

export const Footer = styled.footer`
    display: grid;
    grid-template-columns: 1fr auto;
    gap: 6px;
    align-items: start;
    padding-top: 7px;
    background: repeating-linear-gradient(
            to right,
            #bed0da 0 2px,
            transparent 2px 6px
        )
        left top/100% 1px no-repeat;
    > details {
        grid-column: 1/-1;
        grid-row: 1;
    }
    > details summary {
        padding: 4px 0;
        max-width: calc(100% - 90px);
    }
    > div {
        grid-column: 2;
        grid-row: 1;
    }
`
