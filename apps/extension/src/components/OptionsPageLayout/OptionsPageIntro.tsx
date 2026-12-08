import React from "react"

import { SkyBackdrop } from "@/components/SkyArtwork"

import * as SC from "./styles"
import type { OptionsPageIntroProps } from "./types"

export const OptionsPageIntro: React.FC<OptionsPageIntroProps> = ({
    title,
    description,
    scene = "postOffice",
    icon,
    children
}) => {
    return (
        <SC.Intro>
            <SC.Artwork aria-hidden="true">
                <SkyBackdrop scene={scene} />
            </SC.Artwork>
            <SC.IntroHeading>
                {icon && <SC.IntroIcon kind={icon} />}
                <SC.Title>{title}</SC.Title>
            </SC.IntroHeading>
            <SC.Description>{description}</SC.Description>
            {children && <SC.Actions>{children}</SC.Actions>}
        </SC.Intro>
    )
}
