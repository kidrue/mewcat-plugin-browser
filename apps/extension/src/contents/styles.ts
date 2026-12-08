import styled from "styled-components"

import BrandLogo from "../components/BrandLogo"

export const Container = styled.div.withConfig({
    shouldForwardProp: prop => !(prop === "isDragging")
})<{
    x: number
    y: number
    isDragging: boolean
    $expanded: boolean
    $right: boolean
}>`
    position: fixed;
    left: ${({ x }) => x}px;
    top: ${({ y }) => y}px;
    width: 54px;
    height: 54px;
    --mewcat-expanded-offset: ${({ $right }) => ($right ? "-24px" : "24px")};
    transform: ${({ $expanded, isDragging, $right }) =>
        isDragging
            ? "translateX(0)"
            : $expanded
              ? "translateX(var(--mewcat-expanded-offset))"
              : `translateX(${$right ? "50%" : "-50%"})`};
    z-index: 99999;
    visibility: visible;
    cursor: ${props => (props.isDragging ? "grabbing" : "grab")};
    transition: ${props => (props.isDragging ? "none" : "all 0.3s ease")};
    &:hover,
    &:focus-within {
        transform: ${({ isDragging }) =>
            isDragging
                ? "translateX(0)"
                : "translateX(var(--mewcat-expanded-offset))"};
    }
    /* Keep the hover area connected to the edge while the button moves inward. */
    &::before {
        content: "";
        position: absolute;
        top: 0;
        ${({ $right }) => ($right ? "right: -12px" : "left: -12px")};
        width: ${({ $expanded, isDragging }) =>
            $expanded && !isDragging ? "12px" : "0"};
        height: 100%;
    }
    &:hover::before,
    &:focus-within::before {
        width: ${({ isDragging }) => (isDragging ? "0" : "12px")};
    }
    @media (prefers-reduced-motion: reduce) {
        transition: none;
    }
`

export const FloatingButton = styled.div`
    position: relative;
    width: 54px;
    height: 54px;
    border-radius: var(--radius-xl);
    padding: 2px;
    box-sizing: border-box;
    overflow: visible;
    background: rgba(255, 255, 255, 0.94);
    box-shadow:
        0 0 0 1px var(--sky-line),
        var(--shadow-primary);
    opacity: 0.5;
    display: flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    transition:
        opacity var(--transition-base, 0.2s ease),
        transform var(--transition-base, 0.2s ease);
    user-select: none;

    ${Container}:hover &, ${Container}:focus-within & {
        opacity: 1;
    }

    &:active {
        transform: scale(0.96);
    }
`

export const FloatingBrandLogo = styled(BrandLogo)`
    border-radius: calc(var(--radius-xl, 16px) - 2px);
`

// 研墨：翻译进行中，外沿一圈虚线缓慢转动
export const GrindRing = styled.div<{ $active: boolean }>`
    position: absolute;
    inset: -7px;
    border: 1.5px dashed var(--primary-muted);
    border-radius: calc(var(--radius-xl, 16px) + 4px);
    pointer-events: none;
    opacity: ${p => (p.$active ? 0.75 : 0)};
    transition: opacity var(--transition-base, 0.2s ease);
    animation: ${p => (p.$active ? "mewcat-grind 5s linear infinite" : "none")};

    @keyframes mewcat-grind {
        to {
            transform: rotate(360deg);
        }
    }

    /* 降级后停转，但形态保留 —— 状态仍然可辨认 */
    @media (prefers-reduced-motion: reduce) {
        animation: none;
    }
`

// 落印：译文落定的一瞬，墨渍向外扩散一次
export const InkWash = styled.div<{ $active: boolean }>`
    position: absolute;
    inset: 0;
    border-radius: var(--radius-xl);
    background: rgba(126, 190, 235, 0.72);
    pointer-events: none;
    opacity: 0;
    ${p => p.$active && `animation: mewcat-wash 0.62s ease-out 1;`}

    @keyframes mewcat-wash {
        from {
            opacity: 0.42;
            transform: scale(1);
        }
        to {
            opacity: 0;
            transform: scale(1.85);
        }
    }

    @media (prefers-reduced-motion: reduce) {
        animation: none;
    }
`

// 已落印的持久标记 —— 动画结束后状态依然可读
export const TickIcon = styled.div`
    position: absolute;
    right: -5px;
    bottom: -5px;
    z-index: 1;
    width: 18px;
    height: 18px;
    display: flex;
    align-items: center;
    justify-content: center;
    background: var(--success);
    border-radius: var(--radius-sm);
    box-shadow: inset 0 0 0 1.5px rgba(255, 255, 255, 0.9);
`

export const Actions = styled.div<{ $visible: boolean }>`
    position: absolute;
    top: 68px;
    left: 50%;
    transform: translateX(-50%);
    display: grid;
    grid-template-columns: repeat(2, 30px);
    gap: 8px;
    opacity: ${props => (props.$visible ? 1 : 0)};
    visibility: ${props => (props.$visible ? "visible" : "hidden")};
    pointer-events: ${props => (props.$visible ? "auto" : "none")};
    transition: opacity var(--transition-base, 0.2s ease);
`

export const SummarySlot = styled.div`
    grid-column: 1 / -1;
    justify-self: center;
    width: 30px;
    height: 30px;
`

export const ActionButton = styled.button`
    width: 30px;
    height: 30px;
    padding: 0;
    border-radius: var(--radius-md);
    background: var(--bg-secondary);
    border: 1px solid var(--border-color);
    box-shadow: var(--shadow-sm);
    display: flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    transition:
        opacity var(--transition-base, 0.2s ease),
        border-color var(--transition-base, 0.2s ease),
        background var(--transition-base, 0.2s ease);

    &:hover {
        background: var(--primary-light);
        border-color: var(--primary-color);

        svg {
            color: var(--primary-color);
        }
    }

    svg {
        width: 16px;
        height: 16px;
        color: var(--text-tertiary);
        transition: color var(--transition-base, 0.2s ease);
    }

    &:focus-visible {
        outline: 2px solid var(--primary-color);
        outline-offset: 2px;
    }
`

export const RefreshIcon = styled.button<{ $visible: boolean }>`
    position: absolute;
    top: -44px;
    left: 50%;
    transform: translateX(-50%);
    width: 30px;
    height: 30px;
    padding: 0;
    border-radius: var(--radius-md);
    background: var(--bg-secondary);
    border: 1px solid var(--border-color);
    box-shadow: var(--shadow-sm);
    display: flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    transition:
        opacity var(--transition-base, 0.2s ease),
        border-color var(--transition-base, 0.2s ease),
        background var(--transition-base, 0.2s ease);
    opacity: ${props => (props.$visible ? 1 : 0)};
    visibility: ${props => (props.$visible ? "visible" : "hidden")};
    pointer-events: ${props => (props.$visible ? "auto" : "none")};

    &:hover:not(:disabled) {
        background: var(--primary-light);
        border-color: var(--primary-color);

        svg {
            color: var(--primary-color);
        }
    }

    &:disabled {
        cursor: wait;
        opacity: 0.6;
    }

    svg {
        color: var(--text-tertiary);
        transition: color var(--transition-base, 0.2s ease);
    }
`
