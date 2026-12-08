import React from "react"

import * as SC from "./styles"
import type { OptionsSidebarProps } from "./types"

export const OptionsSidebar: React.FC<OptionsSidebarProps> = ({
    title,
    subtitle,
    navigationItems,
    activeTab,
    onTabChange,
    className
}) => {
    return (
        <SC.SidebarContainer className={className}>
            <SC.BrandLockup>
                <SC.SpineLogo size={42} />
                <SC.LockupInfo>
                    <SC.LockupTitle>{title}</SC.LockupTitle>
                    <SC.LockupSubtitle>{subtitle}</SC.LockupSubtitle>
                </SC.LockupInfo>
            </SC.BrandLockup>
            <SC.NavList role="tablist" aria-label={title}>
                {navigationItems.map(item => (
                    <SC.NavItem
                        key={item.id}
                        role="tab"
                        aria-selected={activeTab === item.id}
                        $active={activeTab === item.id}
                        onClick={() => onTabChange(item.id)}
                    >
                        <SC.NavDot
                            $active={activeTab === item.id}
                            aria-hidden="true"
                        />
                        {item.label}
                    </SC.NavItem>
                ))}
            </SC.NavList>
        </SC.SidebarContainer>
    )
}
