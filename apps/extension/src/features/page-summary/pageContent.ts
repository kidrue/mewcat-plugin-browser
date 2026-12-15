import { EDITABLE_SELECTOR } from "@/features/paragraph-translation"

export interface PageContentSnapshot {
    title: string
    text: string
    anchor: Element | null
}

const CONTENT_SELECTORS = [
    "article",
    "main",
    '[role="main"]',
    ".article",
    ".post-content",
    ".entry-content"
]

const EXCLUDED_CONTENT = `${EDITABLE_SELECTOR},script,style,noscript,template,.mewcat-container,.mewcat-page-summary,#translation-control-center-overlay,mewcat-selection-translate,mewcat-image-translate,[data-mewcat-paragraph-preview]`

function readPageText(anchor: Element): string {
    const copy = anchor.cloneNode(true) as Element
    copy.querySelectorAll(EXCLUDED_CONTENT).forEach(element => element.remove())
    // 保留段落边界，避免相邻标题、段落和表格单元格的文字粘连。
    copy.querySelectorAll(
        "h1,h2,h3,h4,h5,h6,p,li,div,section,br,th,td,pre,blockquote"
    ).forEach(element => element.after("\n"))
    return (copy.textContent ?? "")
        .replace(/[^\S\n]+/g, " ")
        .replace(/(?: *\n)+ */g, "\n")
        .trim()
}

export function extractPageContent(document: Document): PageContentSnapshot {
    const candidates = CONTENT_SELECTORS.map(selector =>
        document.querySelector(selector)
    ).filter(
        (element): element is Element =>
            !!element && !element.closest(EXCLUDED_CONTENT)
    )
    const anchor =
        candidates.sort(
            (left, right) =>
                (right.textContent?.length ?? 0) -
                (left.textContent?.length ?? 0)
        )[0] ??
        (document.body?.closest(EXCLUDED_CONTENT) ? null : document.body)
    return {
        title: document.title.trim(),
        text: anchor ? readPageText(anchor) : "",
        anchor
    }
}
