// @vitest-environment jsdom

import { describe, expect, it } from "vitest"

import { extractPageContent } from "../src/features/page-summary/pageContent"
import { classifyPageType } from "../src/features/page-summary/pageTypes"

describe("page summary content extraction", () => {
    it("extracts the article and real content anchor", () => {
        const document = new DOMParser().parseFromString(
            "<!doctype html><html><head><title>Guide</title></head><body><main><article><h1>Guide</h1><p>Useful content.</p></article></main></body></html>",
            "text/html"
        )

        const snapshot = extractPageContent(document)

        expect(snapshot.title).toBe("Guide")
        expect(snapshot.text).toContain("Useful content.")
        expect(snapshot.anchor?.tagName).toBe("ARTICLE")
    })

    it("keeps the end of long articles and separates paragraphs without collecting drafts or scripts", () => {
        const body = "材料".repeat(10000)
        const doc = new DOMParser().parseFromString(
            `<article><h1>背景</h1><p>${body}</p><script>unrelated()</script><div contenteditable>草稿</div><div class="mewcat-container">译文</div><p>最终结论</p></article>`,
            "text/html"
        )
        expect(extractPageContent(doc).text).toBe(`背景\n${body}\n最终结论`)
        expect(doc.querySelector("article")?.textContent).toContain("草稿")
    })

    it("recognizes V2EX threads and structured discussions before incidental technical keywords", () => {
        const doc = new DOMParser().parseFromString(
            "<title>讨论</title><article>有人提到了 API。</article>",
            "text/html"
        )
        Object.defineProperty(doc, "URL", {
            value: "https://www.v2ex.com/t/1264744#reply33"
        })
        expect(classifyPageType(doc)).toBe("discussion")

        const thread = new DOMParser().parseFromString(
            '<script type="application/ld+json">{"@type":"DiscussionForumPosting"}</script><p>API</p>',
            "text/html"
        )
        expect(classifyPageType(thread)).toBe("discussion")
    })

    it("classifies news, academic, technical, product, discussion and general pages", () => {
        const createDocument = (jsonLd: string, body: string) =>
            new DOMParser().parseFromString(
                `<html><head><script type="application/ld+json">${jsonLd}</script></head><body>${body}</body></html>`,
                "text/html"
            )

        expect(
            classifyPageType(createDocument('{"@type":"NewsArticle"}', "news"))
        ).toBe("news")
        expect(
            classifyPageType(
                createDocument('{"@type":"ScholarlyArticle"}', "abstract")
            )
        ).toBe("academic")
        expect(
            classifyPageType(createDocument("", "API reference documentation"))
        ).toBe("technical")
        expect(
            classifyPageType(createDocument("", "Buy this product pricing"))
        ).toBe("product")
        expect(
            classifyPageType(
                createDocument("", "Asked question answers replies")
            )
        ).toBe("discussion")
        expect(classifyPageType(createDocument("", "A regular page"))).toBe(
            "general"
        )
    })
})
