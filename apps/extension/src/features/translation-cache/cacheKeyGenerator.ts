// 缓存键生成器
// 负责生成标准化的缓存键

import { hashText, normalizeText } from "./textNormalizer"
import type { CacheKeyParams } from "./types"

// 生成缓存键（异步版本，使用 SHA-256）
// 格式: sourceLang|targetLang|textHash|modelId|aiRole|context
// 推荐用于持久化缓存等异步场景，哈希质量最高
/** @param params 缓存键参数 */
/** @returns 标准化的缓存键 */
export async function generateCacheKey(
    params: CacheKeyParams
): Promise<string> {
    const {
        text,
        sourceLang,
        targetLang,
        modelId,
        aiRole = "default",
        context = ""
    } = params

    const keyText = normalizeText(text)
    let textKey = keyText
    if (keyText.length > 100) {
        // HTTP 页没有 SubtleCrypto；保留完整文本，避免弱哈希碰撞导致串译文。
        textKey = globalThis.crypto?.subtle
            ? await hashText(keyText)
            : `text:${keyText.length}:${keyText}`
    }

    // 语言、模型、角色和上下文共同限定译文。
    const parts = [
        sourceLang.toLowerCase(),
        targetLang.toLowerCase(),
        textKey,
        String(modelId),
        aiRole,
        context
    ]

    return parts.join("|")
}

// 内存键保留完整原文，避免同步哈希碰撞导致串译。
/** @param params 缓存键参数 */
/** @returns 标准化的缓存键 */
export function generateCacheKeySync(params: CacheKeyParams): string {
    const {
        text,
        sourceLang,
        targetLang,
        modelId,
        aiRole = "default",
        context = ""
    } = params

    const textKey = normalizeText(text)

    // 语言、模型、角色和上下文共同限定译文。
    const parts = [
        sourceLang.toLowerCase(),
        targetLang.toLowerCase(),
        textKey,
        String(modelId),
        aiRole,
        context
    ]

    return parts.join("|")
}

// 解析缓存键
/** @param key 缓存键 */
/** @returns 解析后的参数对象 */
export function parseCacheKey(key: string): {
    sourceLang: string
    targetLang: string
    textKey: string
    modelId: string
    aiRole: string
    context: string
} {
    const parts = key.split("|")

    return {
        sourceLang: parts[0] || "",
        targetLang: parts[1] || "",
        textKey: parts[2] || "",
        modelId: parts[3] || "",
        aiRole: parts[4] || "default",
        context: parts[5] || ""
    }
}

// 检查两个缓存键是否匹配（忽略某些字段）
/** @param key1 缓存键1 */
/** @param key2 缓存键2 */
/** @param ignoreFields 要忽略的字段 */
/** @returns 是否匹配 */
export function matchCacheKey(
    key1: string,
    key2: string,
    ignoreFields: Array<
        "sourceLang" | "targetLang" | "modelId" | "aiRole" | "context"
    > = []
): boolean {
    const parsed1 = parseCacheKey(key1)
    const parsed2 = parseCacheKey(key2)

    const fields: Array<keyof typeof parsed1> = [
        "sourceLang",
        "targetLang",
        "textKey",
        "modelId",
        "aiRole",
        "context"
    ]

    for (const field of fields) {
        if (ignoreFields.includes(field as never)) {
            continue
        }
        if (parsed1[field] !== parsed2[field]) {
            return false
        }
    }

    return true
}
