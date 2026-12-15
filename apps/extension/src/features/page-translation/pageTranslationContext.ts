import { extractPageContent } from "@/features/page-summary"
import { normalizeTranslationContext } from "@/features/translation-services"

/** 只提取原文，避免把已生成的译文、提示层和编辑内容作为上下文。 */
export function extractTranslationContext(
    document: Document
): string | undefined {
    const { title, text } = extractPageContent(document)
    return normalizeTranslationContext(
        [title, text].filter(Boolean).join("\n\n")
    )
}
