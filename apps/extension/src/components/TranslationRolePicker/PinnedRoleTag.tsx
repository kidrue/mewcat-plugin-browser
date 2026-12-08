import type React from "react"
import { useCallback } from "react"

import { CloseIcon } from "@/components/Icon"

import { roleLabels } from "./constants"
import * as SC from "./styles"
import type { PinnedRoleTagProps } from "./types"

export const PinnedRoleTag: React.FC<PinnedRoleTagProps> = ({
    role,
    selected,
    disabled,
    onSelect,
    onRemove
}) => {
    const label = roleLabels.get(role)
    const select = useCallback(() => onSelect(role), [onSelect, role])
    const remove = useCallback(
        (event: React.MouseEvent<HTMLButtonElement>) => {
            onRemove(role, document.activeElement === event.currentTarget)
        },
        [onRemove, role]
    )

    return (
        <SC.RoleTag>
            <SC.RoleAction
                type="button"
                aria-pressed={selected}
                onClick={select}
                disabled={disabled}
            >
                {label}
            </SC.RoleAction>
            <SC.RemoveRoleButton
                type="button"
                aria-label={`从常用翻译角色移除${label}`}
                onClick={remove}
            >
                <CloseIcon />
            </SC.RemoveRoleButton>
        </SC.RoleTag>
    )
}
