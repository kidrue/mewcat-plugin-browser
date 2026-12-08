import styled from "styled-components"

import BrandLogo from "../../components/BrandLogo"
import { getSkySceneUrl, SkyMascot } from "../../components/SkyArtwork"

// ============================================
// Layout
// ============================================
export const Container = styled.div`
    width: 100%;
    height: 100dvh;
    display: flex;
    flex-direction: column;
    background:
        linear-gradient(
            180deg,
            rgba(242, 248, 254, 0.48),
            rgba(242, 248, 254, 0.08) 85%
        ),
        url("${getSkySceneUrl("sidepanel")}") center bottom / cover no-repeat,
        var(--bg-primary);
    font-family: var(--font-family);
    color: var(--text-primary);
`

export const Header = styled.div`
    display: flex;
    align-items: center;
    gap: var(--space-3);
    padding: var(--space-4);
    background: var(--control-surface-bg);
    flex-shrink: 0;
    /* 信纸折痕 */
    position: relative;
    border-bottom: 1px solid var(--rule-strong);

    &::after {
        content: "";
        position: absolute;
        left: 0;
        bottom: -4px;
        width: 8px;
        height: 8px;
        background: var(--primary-color);
        border-radius: var(--radius-full);
    }
`

export const HeaderLogo = styled(BrandLogo)`
    border-radius: var(--radius-lg);
    box-shadow: var(--shadow-primary-sm);
`

export const HeaderTitle = styled.h1`
    font-family: var(--font-display);
    font-size: var(--font-size-lg);
    font-weight: var(--font-weight-semibold);
    letter-spacing: 0.06em;
    color: var(--text-primary);
    margin: 0;
    flex: 1;
`

export const HeaderInfo = styled.div`
    flex: 1;
    min-width: 0;
`

export const HeaderMeta = styled.span`
    display: block;
    margin-top: var(--space-1);
    color: var(--text-tertiary);
    font-size: var(--font-size-xs);
    letter-spacing: 0.04em;
`

export const HeaderMascot = styled(SkyMascot)`
    width: 38px;
    height: 46px;
    flex: none;
    object-fit: cover;
    object-position: 50% 7%;
    border-radius: var(--radius-lg);
    background: var(--primary-light);
`

// ============================================
// Quick Translate
// ============================================
export const TranslatePane = styled.div`
    --options-input-background: var(--control-surface-bg);

    flex: 1;
    min-height: 0;
    display: flex;
    flex-direction: column;
    padding: var(--space-4);
    gap: var(--space-3);
    overflow-y: auto;
`

export const LanguageRow = styled.div`
    --language-control-size: 32px;
    --select-trigger-height: var(--language-control-size);

    flex: none;
    display: flex;
    align-items: center;
    gap: var(--space-2);
    padding: var(--space-2);
    border: 1px solid var(--border-light);
    border-radius: var(--radius-lg);
`

export const LangBox = styled.div`
    flex: 1;
    min-width: 0;
`

export const SwapButton = styled.button`
    width: var(--language-control-size);
    height: var(--language-control-size);
    border: 1px solid var(--border-color);
    border-radius: var(--radius-md);
    background: var(--control-surface-bg);
    color: var(--text-tertiary);
    cursor: pointer;
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
    transition: all var(--transition-fast);

    svg {
        width: 14px;
        height: 14px;
    }

    &:hover {
        border-color: var(--primary-color);
        color: var(--primary-color);
        background: var(--control-surface-active-bg);
    }
`

export const TextAreaWrapper = styled.div`
    flex: none;
    position: relative;
    display: flex;
    flex-direction: column;
`

export const Textarea = styled.textarea`
    width: 100%;
    min-height: 120px;
    padding: var(--space-3);
    padding-right: var(--space-8);
    background: var(--control-surface-bg);
    border: 1px solid var(--border-color);
    border-radius: var(--radius-lg);
    font-size: var(--font-size-sm);
    font-family: var(--font-family);
    line-height: var(--line-height-relaxed);
    color: var(--text-primary);
    resize: none;
    box-sizing: border-box;
    transition: border-color var(--transition-fast);

    &::placeholder {
        color: var(--text-secondary);
    }

    &:focus {
        outline: none;
        border-color: var(--primary-color);
        box-shadow: 0 0 0 3px var(--seal-ring);
    }
`

export const ClearButton = styled.button`
    position: absolute;
    top: var(--space-2);
    right: var(--space-2);
    width: 20px;
    height: 20px;
    border: none;
    background: var(--gray-200);
    border-radius: var(--radius-sm);
    color: var(--text-tertiary);
    cursor: pointer;
    display: flex;
    align-items: center;
    justify-content: center;
    transition: all var(--transition-fast);

    svg {
        width: 10px;
        height: 10px;
    }

    &:hover {
        background: var(--gray-300);
        color: var(--text-primary);
    }
`

export const ActionRow = styled.div`
    flex: none;
    display: flex;
    gap: var(--space-2);
`

export const PasteButton = styled.button`
    flex: 1;
    padding: var(--space-2) var(--space-3);
    background: var(--bg-secondary);
    border: 1px solid var(--border-color);
    border-radius: var(--radius-md);
    font-size: var(--font-size-sm);
    color: var(--text-secondary);
    cursor: pointer;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: var(--space-2);
    transition: all var(--transition-fast);

    svg {
        width: 14px;
        height: 14px;
    }

    &:hover {
        border-color: var(--primary-color);
        color: var(--primary-color);
        background: var(--primary-light);
    }
`

export const TranslateButton = styled.button<{ $loading?: boolean }>`
    flex: 2;
    padding: var(--space-2) var(--space-4);
    background: var(--primary-color);
    border: none;
    border-radius: var(--radius-md);
    font-size: var(--font-size-sm);
    font-weight: var(--font-weight-medium);
    color: var(--text-inverse);
    cursor: ${p => (p.$loading ? "not-allowed" : "pointer")};
    opacity: ${p => (p.$loading ? 0.7 : 1)};
    display: flex;
    align-items: center;
    justify-content: center;
    gap: var(--space-2);
    transition: all var(--transition-fast);

    svg {
        width: 14px;
        height: 14px;
    }

    &:hover:not(:disabled) {
        background: var(--primary-hover);
        box-shadow: var(--shadow-primary-sm);
    }

    &:active:not(:disabled) {
        transform: scale(0.98);
    }
`

export const Divider = styled.div`
    flex: none;
    height: 1px;
    background: var(--border-light);
`

export const ResultBox = styled.div`
    flex: 1 0 100px;
    box-sizing: border-box;
    min-height: 0;
    display: flex;
    flex-direction: column;
    background: var(--control-surface-bg);
    border: 1px solid var(--border-color);
    border-radius: var(--radius-lg);
    padding: var(--space-3);
    position: relative;
`

export const ResultText = styled.div<{ $empty?: boolean; $error?: boolean }>`
    flex: 1;
    min-height: 0;
    overflow-y: auto;
    font-size: var(--font-size-sm);
    line-height: var(--line-height-relaxed);
    color: ${p =>
        p.$error
            ? "var(--error)"
            : p.$empty
              ? "var(--text-secondary)"
              : "var(--text-primary)"};
    white-space: pre-wrap;
    word-break: break-word;
`

export const ResultActions = styled.div`
    flex: none;
    display: flex;
    align-items: center;
    justify-content: flex-end;
    margin-top: var(--space-2);
    gap: var(--space-2);
`

export const IconButton = styled.button<{ $success?: boolean }>`
    padding: var(--space-1) var(--space-2);
    border: 1px solid var(--border-color);
    border-radius: var(--radius-sm);
    background: transparent;
    font-size: var(--font-size-xs);
    color: ${p => (p.$success ? "var(--success)" : "var(--text-tertiary)")};
    border-color: ${p =>
        p.$success ? "var(--success-border)" : "var(--border-color)"};
    cursor: pointer;
    display: flex;
    align-items: center;
    gap: 4px;
    transition: all var(--transition-fast);

    svg {
        width: 12px;
        height: 12px;
    }

    &:hover {
        color: var(--primary-color);
        border-color: var(--primary-color);
        background: var(--primary-light);
    }
`

export const LoadingBox = styled.div`
    display: flex;
    align-items: center;
    justify-content: center;
    gap: var(--space-2);
    padding: var(--space-4);
    color: var(--text-tertiary);
    font-size: var(--font-size-xs);
`
