import { createRoot } from "react-dom/client"

import { createShadowRootUi, defineContentScript } from "#imports"

import { MonitoringErrorBoundary } from "@/components/MonitoringErrorBoundary"
import { getShadowHostId } from "@/contents/imageTranslate"
import { ImageTranslateContent } from "@/contents/ImageTranslateContent"
import { registerUiFonts } from "@/utils/fonts"

export default defineContentScript({
    matches: ["<all_urls>"],
    allFrames: false,
    cssInjectionMode: "ui",
    async main(ctx) {
        registerUiFonts()
        const ui = await createShadowRootUi(ctx, {
            name: "mewcat-image-translate",
            position: "inline",
            anchor: "body",
            append: "last",
            // 将样式重置放在宿主上，让定位规则和网页图片处于同一个 CSS 作用域。
            inheritStyles: true,
            onMount(container, _shadow, shadowHost) {
                shadowHost.id = getShadowHostId()
                shadowHost.style.cssText = `
                    all: initial;
                    position: fixed;
                    width: 0;
                    height: 0;
                    pointer-events: none;
                    z-index: 999999;
                `
                const app = document.createElement("div")
                container.append(app)
                const root = createRoot(app)
                root.render(
                    <MonitoringErrorBoundary
                        feature="image-translation"
                        operation="render"
                        fallbackRender={() => null}
                    >
                        <ImageTranslateContent />
                    </MonitoringErrorBoundary>
                )
                return root
            },
            onRemove(root) {
                root?.unmount()
            }
        })

        ui.mount()
    }
})
