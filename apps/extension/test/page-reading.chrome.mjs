import assert from "node:assert/strict"
import http from "node:http"
import { createRequire } from "node:module"
import { setTimeout as sleep } from "node:timers/promises"
import { fileURLToPath } from "node:url"

const require = createRequire(import.meta.url)
const { chromium } = require(process.env.PLAYWRIGHT_CORE || "playwright-core")
const extension = fileURLToPath(
    new URL("../.output/chrome-mv3", import.meta.url)
)
const source = label =>
    `Source ${label} has enough English words to demonstrate the reading behavior.`
const paragraph = label => `<p>${source(label)}</p>`
function fixture(url) {
    const run = Number(url.searchParams.get("run"))
    const paragraphs = (count, group) =>
        Array.from({ length: count }, (_, i) =>
            paragraph(`${run} ${group} ${i}`)
        ).join("")
    const body =
        url.pathname === "/frame"
            ? paragraphs(2, "frame")
            : `<main>${paragraphs(80, "article")}</main><section>${paragraphs(30, "inner")}</section><iframe src="/frame?run=${run}"></iframe>`
    return `<!doctype html><html lang=en><meta charset=utf-8><style>p{min-height:85px}section{height:300px;overflow:auto}iframe{height:300px;width:90%}</style><body>${body}</body></html>`
}

const server = http.createServer((req, res) => {
    res.setHeader("Content-Type", "text/html; charset=utf-8")
    res.end(fixture(new URL(req.url, "http://localhost")))
})
await new Promise(resolve => server.listen(0, "127.0.0.1", resolve))
const base = "http://127.0.0.1:" + server.address().port
let context
try {
    context = await chromium.launchPersistentContext("", {
        executablePath: chromium.executablePath(),
        headless: true,
        viewport: { width: 960, height: 640 },
        args: [
            `--disable-extensions-except=${extension}`,
            `--load-extension=${extension}`,
            "--no-proxy-server",
            "--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1"
        ]
    })
    const worker =
        context.serviceWorkers()[0] ||
        (await context.waitForEvent("serviceworker"))
    await worker.evaluate(() => {
        self.requests = []
        // 固定传输延迟，保留后台消息、缓存、供应商解析和页面渲染链路。
        self.fetch = async (url, init) => {
            if (
                String(url) !==
                "https://translate.googleapis.com/translate_a/single"
            )
                throw Error("Unexpected fetch")
            const q = new URLSearchParams(init.body).get("q")
            self.requests.push(q)
            if (
                q.includes("held") &&
                self.requests.indexOf(q) === self.requests.length - 1
            )
                await new Promise(resolve => {
                    self.release = resolve
                })
            await new Promise(resolve => setTimeout(resolve, 30))
            return Response.json([[[q.replaceAll("Source", "Translated")]]])
        }
    })
    const page = await context.newPage()
    const client = await context.newCDPSession(page)
    await client.send("Performance.enable")
    const threadTime = async () =>
        (await client.send("Performance.getMetrics")).metrics.find(
            m => m.name === "ThreadTime"
        ).value
    const action = name =>
        worker.evaluate(
            async ({ base, name }) => {
                const [tab] = await chrome.tabs.query({ url: base + "/*" })
                return chrome.tabs.sendMessage(
                    tab.id,
                    { type: "MEWCAT_PAGE_ACTION", action: name },
                    { frameId: 0 }
                )
            },
            { base, name }
        )
    async function open(run) {
        await page.goto(base + "/?run=" + run)
        await page.waitForFunction(() => document.readyState === "complete")
        await page.bringToFront()
        await sleep(400)
        assert.equal((await action("status")).status, "idle")
    }
    // 校验每个段落的译文数量、顺序与所属原文。
    async function checkRows(frame, selector) {
        await frame
            .waitForFunction(
                selector => {
                    const rows = [...document.querySelectorAll(selector)]
                    return (
                        rows.length > 0 &&
                        rows.every(row => {
                            const outputs = row.querySelectorAll(
                                "[data-translate-id]"
                            )
                            return (
                                outputs.length === 1 &&
                                row.firstChild.nodeType === Node.TEXT_NODE &&
                                outputs[0].textContent ===
                                    row.firstChild.textContent.replace(
                                        "Source",
                                        "Translated"
                                    )
                            )
                        })
                    )
                },
                selector,
                { timeout: 12000 }
            )
            .catch(async error => {
                console.error(
                    selector,
                    await frame
                        .locator(selector)
                        .evaluateAll(rows =>
                            rows
                                .slice(0, 8)
                                .map(p => [
                                    p.firstChild?.textContent,
                                    p.querySelector("[data-translate-id]")
                                        ?.textContent,
                                    p.getBoundingClientRect().top
                                ])
                        ),
                    await action("status"),
                    await worker.evaluate(() => self.requests.slice(-3))
                )
                throw error
            })
    }
    async function clear() {
        await action("clear")
        await page.waitForFunction(
            () => !document.querySelector("[data-translate-id]")
        )
    }
    const count = () => worker.evaluate(() => self.requests.length)
    console.log(
        "Chrome",
        context.browser().version(),
        "mewCat",
        await worker.evaluate(() => chrome.runtime.getManifest().version)
    )
    const samples = []
    for (let run = 0; run <= 5; run++) {
        await open(run)
        const initial = await count()
        await page.evaluate(() => {
            self.started = performance.now()
            const observer = new MutationObserver(() => {
                if (document.querySelector("main p .mewcat-wrapper")) {
                    self.first = performance.now() - self.started
                    observer.disconnect()
                }
            })
            observer.observe(document.body, { subtree: true, childList: true })
        })
        await action("start")
        await checkRows(page, "main p:nth-child(-n+5)")
        const cpu = await threadTime()
        for (const row of [10, 20, 30, 40]) {
            await page
                .locator("main p")
                .nth(row)
                .evaluate(e => e.scrollIntoView())
            await sleep(35)
        }
        await checkRows(page, "main p:nth-child(n+41):nth-child(-n+45)")
        await page.evaluate(() => scrollTo(0, 0))
        await checkRows(page, "main p:nth-child(-n+5)")
        const sample = {
            firstMs: Math.round(await page.evaluate(() => self.first)),
            scrollCpuMs: Math.round(1000 * ((await threadTime()) - cpu)),
            requests: (await count()) - initial
        }
        if (run) samples.push(sample)
        await clear()
    }
    console.table(samples)
    for (const viewport of [true, false]) {
        await worker.evaluate(async viewport => {
            const key = "extension-config"
            const config = (await chrome.storage.sync.get(key))[key]
            await chrome.storage.sync.set({
                [key]: { ...config, enableViewportTranslation: viewport }
            })
        }, viewport)
        await open(viewport ? 10 : 11)
        await action("start")
        await checkRows(page, viewport ? "main p:first-child" : "main p")
        const section = page.locator("section")
        await section.scrollIntoViewIfNeeded()
        await section.evaluate(e => {
            e.scrollTop = 1500
        })
        const visibleRows = await section.locator("p").evaluateAll(rows => {
            const bounds = rows[0].parentElement.getBoundingClientRect()
            return rows.flatMap((row, index) => {
                const rect = row.getBoundingClientRect()
                return rect.top < bounds.bottom && rect.bottom > bounds.top
                    ? [`section p:nth-child(${index + 1})`]
                    : []
            })
        })
        assert.ok(visibleRows.length)
        await checkRows(page, visibleRows.join(","))
        await page.locator("iframe").scrollIntoViewIfNeeded()
        const frame = page.frames().find(f => f.url().includes("/frame?"))
        await checkRows(frame, "p")
        const frameSources = await frame
            .locator("p")
            .evaluateAll(rows => rows.map(p => p.firstChild.textContent))
        await page.evaluate(() => scrollTo(0, 0))
        async function hold(label) {
            await page.evaluate(text => {
                const row = document.createElement("p")
                row.id = "pending"
                row.textContent = text
                document.querySelector("main").prepend(row)
            }, source(label))
            for (let i = 0; i < 200; i++) {
                if (
                    await worker.evaluate(
                        () => typeof self.release === "function"
                    )
                )
                    return
                await sleep(50)
            }
            throw Error("Delayed request did not start")
        }
        const release = () =>
            worker.evaluate(() => {
                self.release()
                delete self.release
            })
        await hold("held replacement " + viewport)
        await page.locator("#pending").evaluate(
            (p, text) => {
                p.firstChild.data = text
            },
            source("replacement " + viewport)
        )
        await checkRows(page, "#pending")
        await release()
        await sleep(200)
        await checkRows(page, "#pending")
        await page.locator("#pending").evaluate(p => p.remove())
        await hold("held navigation " + viewport)
        await page.evaluate(
            text => {
                history.pushState({}, "", "/next")
                document.querySelector("#pending").textContent = text
            },
            source("new route " + viewport)
        )
        await sleep(250)
        await action("start")
        await checkRows(page, "#pending")
        await release()
        await sleep(200)
        await checkRows(page, "#pending")
        await page.locator("#pending").evaluate(p => p.remove())
        await hold("held clear " + viewport)
        await clear()
        await release()
        await sleep(250)
        assert.equal(await page.locator("[data-translate-id]").count(), 0)
        assert.equal(await frame.locator("[data-translate-id]").count(), 0)
        assert.deepEqual(
            await frame.locator("p").allTextContents(),
            frameSources
        )
        await action("start")
        await checkRows(page, "#pending")
        await page.locator("iframe").scrollIntoViewIfNeeded()
        await checkRows(frame, "p")
        await clear()
        console.log("PASS", viewport ? "viewport" : "full page")
    }
} finally {
    await context?.close()
    server.close()
}
