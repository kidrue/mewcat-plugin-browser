const anchorName = "--mewcat-image-translate"
const offscreen = "-10000px"

// 旧浏览器或网页限制锚点作用域时，直接同步宿主坐标，避免触发 React 渲染。
function trackImageBounds(host: HTMLElement, target: HTMLElement) {
    const update = () => {
        const rect = target.getBoundingClientRect()
        host.style.left = `${rect.right}px`
        host.style.top = `${rect.bottom}px`
    }
    update()
    window.addEventListener("scroll", update, true)
    window.addEventListener("resize", update)
    return () => {
        window.removeEventListener("scroll", update, true)
        window.removeEventListener("resize", update)
        host.style.removeProperty("left")
        host.style.removeProperty("top")
    }
}

export function positionImageButton(host: HTMLElement, target: HTMLElement) {
    if (!globalThis.CSS?.supports?.("position-anchor", anchorName)) {
        return trackImageBounds(host, target)
    }

    // 保留网页原有的锚点，按钮隐藏后只撤销扩展自己的修改。
    const style = target.style
    const hadInlineStyle = target.hasAttribute("style")
    const previous = style.getPropertyValue("anchor-name")
    const priority = style.getPropertyPriority("anchor-name")
    const names = getComputedStyle(target).getPropertyValue("anchor-name")
    const value =
        names && names !== "none" ? `${names}, ${anchorName}` : anchorName
    style.setProperty("anchor-name", value, "important")
    host.style.setProperty("position-anchor", anchorName)
    host.style.left = `anchor(right, ${offscreen})`
    host.style.top = `anchor(bottom, ${offscreen})`
    const release = () => {
        if (style.getPropertyValue("anchor-name") === value) {
            style.setProperty("anchor-name", previous, priority)
            if (!hadInlineStyle && !target.getAttribute("style")) {
                target.removeAttribute("style")
            }
        }
        host.style.removeProperty("position-anchor")
        host.style.removeProperty("left")
        host.style.removeProperty("top")
    }
    if (getComputedStyle(host).left === offscreen) {
        release()
        return trackImageBounds(host, target)
    }
    return release
}
