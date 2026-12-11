import type { SelectionAction } from "@/features/selection-translation"
import type { SelectionResult } from "@/hooks/useSelectionTranslation"
import type { ExtensionConfig } from "@/types/config"

export interface TranslateTextPanelProps {
    data?: string
    pageTitle?: string
    context?: string
    action?: SelectionAction
    actionConfig?: ExtensionConfig
    active?: boolean
    onFinished?: () => void
    onResultChange?: (result: SelectionResult) => void
}
