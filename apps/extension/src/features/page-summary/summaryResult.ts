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
