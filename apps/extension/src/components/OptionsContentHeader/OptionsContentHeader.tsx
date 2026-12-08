import React from "react"

import * as SC from "./styles"
import type { OptionsContentHeaderProps } from "./types"

export const OptionsContentHeader: React.FC<OptionsContentHeaderProps> = ({
    title,
    version,
    status,
    className
}) => {
    return (
        <SC.HeaderContainer className={className}>
            <SC.Masthead>
                <SC.Brand>
                    <SC.BrandName>{title}</SC.BrandName>
                    {version && <SC.Version>{version}</SC.Version>}
                </SC.Brand>
                {status && <SC.Status>{status}</SC.Status>}
            </SC.Masthead>
            <SC.Seam aria-hidden="true" />
        </SC.HeaderContainer>
    )
}
