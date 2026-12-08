import React from "react"

import * as SC from "./styles"
import type { OptionsFeatureCardsProps } from "./types"

export const OptionsFeatureCards: React.FC<OptionsFeatureCardsProps> = ({
    label,
    children
}) => {
    return (
        <SC.FeatureCardContainer>
            <SC.FeatureCardGrid role="group" aria-label={label}>
                {children}
            </SC.FeatureCardGrid>
        </SC.FeatureCardContainer>
    )
}
