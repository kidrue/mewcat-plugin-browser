import { CHAT_COMPLETIONS_MAX_INPUT } from "@mewcat/client"

import { buildPageSummaryPrompt, type SummaryStage } from "./pageSummaryPrompts"
import type { PageType } from "./pageTypes"
import { formatPageSummary, normalizeSummaryResult } from "./summaryResult"

function* splitText(text: string, limit: number): Generator<string> {
    let offset = 0
    while (text.length - offset > limit) {
        // 给尾段留出上下文，在接近容量上限处优先沿段落和句子切分。
        const end = Math.min(
            offset + limit,
            text.length - Math.floor(limit / 3)
        )
        const part = text.slice(offset, end)
        const sentenceEnd = Math.max(
            ...["。", "！", "？", ". ", "! ", "? "].map(mark =>
                part.lastIndexOf(mark)
            )
        )
        const paragraphEnd = part.lastIndexOf("\n")
        const boundary =
            paragraphEnd >= part.length / 2
                ? paragraphEnd
                : [sentenceEnd, part.lastIndexOf(" ")].find(
                      index => index >= part.length * 0.8
                  )
        let length = boundary === undefined ? part.length : boundary + 1
        if (/[\uD800-\uDBFF]/u.test(part.charAt(length - 1))) {
            length--
        }
        yield part.slice(0, length)
        offset += length
    }
    yield text.slice(offset)
}

export async function summarizePage(
    text: string,
    title: string,
    pageType: PageType,
    targetLanguage: string,
    generate: (stage: SummaryStage, content: string) => Promise<string>
): Promise<string> {
    const capacity = (stage: SummaryStage) =>
        CHAT_COMPLETIONS_MAX_INPUT -
        buildPageSummaryPrompt(pageType, title, "", targetLanguage, stage)
            .length
    if (text.length <= capacity("full")) {
        return formatPageSummary(await generate("full", text))
    }

    const extractLimit = capacity("extract")
    const mergeLimit = capacity("merge")
    if (extractLimit < 2 || mergeLimit < 2) {
        throw new Error("页面总结提示词超出输入上限")
    }

    let source = text
    while (true) {
        const notes: string[] = []
        for (const part of splitText(source, extractLimit)) {
            const note = normalizeSummaryResult(await generate("extract", part))
            if (!note) {
                return ""
            }
            notes.push(note)
        }
        const combined = notes.join("\n\n")
        if (combined.length <= mergeLimit) {
            return formatPageSummary(await generate("merge", combined))
        }
        // 分段要点仍过长时继续归并，模型复述全文时停止重复请求。
        if (combined.length >= source.length) {
            throw new Error("分段要点过长，无法合并为全文总结")
        }
        source = combined
    }
}
