export function normalizeSummaryResult(value: string): string {
    return value
        .replace(/<br\s*\/?>|<\/(?:p|div|li)>/gi, "\n")
        .replace(/<\/?[a-z][\w-]*(?:\s[^<>]*)?\/?>/gi, "")
        .replace(/^#{1,6}[ \t]+/gm, "")
        .replace(/(\*\*|`)([^\n]+?)\1/g, "$2")
        .replace(/\r\n?/g, "\n")
        .replace(/[^\S\n]+/g, " ")
        .replace(/ *\n */g, "\n")
        .replace(/\n{3,}/g, "\n\n")
        .trim()
}

const eastAsianScript =
    /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]/u

function splitLongParagraph(text: string): string {
    // 按弹窗约四行的阅读长度估算段数，只在完整句子之间插入空行。
    const limit = eastAsianScript.test(text) ? 150 : 300
    if (text.length <= limit) {
        return text
    }

    const target = text.length / Math.ceil(text.length / limit)
    const sentences = new Intl.Segmenter(undefined, { granularity: "sentence" })
    const paragraphs: string[] = []
    let current = ""
    for (const { segment } of sentences.segment(text)) {
        // 选离目标长度更近的句末，避免把末尾几句话挤成过短的一段。
        if (current && current.length + segment.length / 2 > target) {
            // 分句器可能把下一句的左引号或左括号附在前一句末尾。
            const opening = current.match(/[\p{Pi}\p{Ps}]+$/u)?.[0] ?? ""
            paragraphs.push(
                current.slice(0, current.length - opening.length).trimEnd()
            )
            current = opening
        }
        current += segment
    }
    paragraphs.push(current)
    return paragraphs.join("\n\n")
}

export function formatPageSummary(value: string): string {
    return normalizeSummaryResult(value)
        .split(/\n+/)
        .map(splitLongParagraph)
        .join("\n\n")
}
