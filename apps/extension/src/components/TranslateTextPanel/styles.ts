import styled from "styled-components"

import { UI_FONT_FAMILY } from "@/constants/fonts"

export const Container = styled.div`
    font-family: ${UI_FONT_FAMILY};
    padding: 12px 16px 16px;
    color: #203b57;
    position: relative;
    width: 100%;
    max-height: 360px;
    gap: 10px;
    background: linear-gradient(
        150deg,
        rgba(234, 246, 255, 0.62),
        rgba(255, 255, 255, 0.96) 70%
    );
    display: flex;
    flex-direction: column;
    align-items: stretch;
    overflow: hidden auto;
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
    padding: 4px 20px 4px 12px;
    border-inline-start: 3px solid #80b7e1;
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
    padding-inline-start: 12px;
    border-inline-start: 3px solid #80b7e1;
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
