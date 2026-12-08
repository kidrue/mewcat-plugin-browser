import type React from "react"
import styled from "styled-components"

import type { BrandLogoProps } from "./types"

const SCxLogoImage = styled.img<{ $size: number }>`
    display: block;
    width: ${props => props.$size}px;
    height: ${props => props.$size}px;
    flex: none;
    object-fit: cover;
    border-radius: 24%;
    user-select: none;
    -webkit-user-drag: none;
`

export const BrandLogo: React.FC<BrandLogoProps> = ({
    className,
    size = 40
}) => {
    return (
        <SCxLogoImage
            className={className}
            $size={size}
            src={chrome.runtime.getURL("icons/128.png")}
            alt=""
            aria-hidden="true"
            draggable={false}
        />
    )
}
