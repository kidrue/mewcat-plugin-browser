export {
    EXPLAIN_MARKER,
    TERMS_MARKER,
    TRANSLATE_MARKER,
    TRANSLATION_MARKER,
    parseSelectionAnalysis
} from "./selectionAnalysis"
export {
    getSelectionPanelVisibility,
    notifySelectionTranslationFinished,
    translateSelectedText
} from "./selectionTranslation"

export type SelectionAction = "translate" | "explain" | "summary"
