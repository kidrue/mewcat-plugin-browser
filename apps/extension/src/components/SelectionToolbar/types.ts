import type { SelectionResult } from "@/hooks/useSelectionTranslation"

export interface SelectionCopyProps {
    result: SelectionResult
    active: boolean
}

export interface SelectionToolbarProps {
    pinned: boolean
    onTogglePinned: () => void
    onClose: () => void
}

export type ActionIconProps = { name: "copy" | "check" | "pin" | "close" }
