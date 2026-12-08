import React from "react"

import * as SC from "./styles"
import type { OptionsSectionProps } from "./types"

export const OptionsSection: React.FC<OptionsSectionProps> = ({
    title,
    description,
    artwork,
    icon,
    rightSection,
    layout = "default",
    children,
    className
}) => {
    const titleId = React.useId()
    return (
        <SC.Section
            className={className}
            aria-labelledby={titleId}
            $artwork={artwork}
        >
            <SC.SectionHeader>
                {icon && <SC.HeadingIcon kind={icon} />}
                <SC.Heading>
                    <SC.SectionTitle id={titleId}>{title}</SC.SectionTitle>
                    {description && (
                        <SC.Description>{description}</SC.Description>
                    )}
                </SC.Heading>
                {rightSection && (
                    <SC.RightSection>{rightSection}</SC.RightSection>
                )}
            </SC.SectionHeader>
            <SC.SectionContent layout={layout}>{children}</SC.SectionContent>
        </SC.Section>
    )
}
