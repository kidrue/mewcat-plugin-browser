import type { SelectionAction } from "@/features/selection-translation"
import type { SelectionResult } from "@/hooks/useSelectionTranslation"

export interface TranslateTextPanelProps {
    data?: string
    pageTitle?: string
    context?: string
    action?: SelectionAction
    active?: boolean
    onFinished?: () => void
    onResultChange?: (result: SelectionResult) => void
}
