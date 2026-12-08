import React from "react"
import styled from "styled-components"

import { iconMap } from "./constants"
import type { IconProps } from "./types"

const SCxIconContainer = styled.div.withConfig({
    shouldForwardProp: prop => prop !== "clickable"
})<{ size: number | string; clickable: boolean }>`
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: ${props =>
        typeof props.size === "number" ? `${props.size}px` : props.size};
    height: ${props =>
        typeof props.size === "number" ? `${props.size}px` : props.size};
    cursor: ${props => (props.clickable ? "pointer" : "default")};
    flex-shrink: 0;

    svg {
        width: 100%;
        height: 100%;
        fill: currentColor;
        transition: all 0.2s ease;
    }

    &:hover svg {
        ${props => (props.clickable ? "transform: scale(1.1);" : "")}
    }
`

export const Icon: React.FC<IconProps> = ({
    name,
    size = 24,
    color = "currentColor",
    className,
    style,
    onClick
}) => {
    const IconComponent = iconMap[name]

    if (!IconComponent) {
        console.warn(
            `Icon "${name}" not found. Available icons:`,
            Object.keys(iconMap)
        )
        return null
    }

    return (
        <SCxIconContainer
            size={size}
            clickable={!!onClick}
            className={className}
            style={{ color, ...style }}
            onClick={onClick}
        >
            <IconComponent />
        </SCxIconContainer>
    )
}
