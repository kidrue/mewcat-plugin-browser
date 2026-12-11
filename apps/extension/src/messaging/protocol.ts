import type {
    DeviceActivityAnalytics,
    DeviceActivityQuery
} from "@mewcat/client"

import type {
    TextTranslationUsageEntry,
    TextTranslationUsageRequest
} from "@/features/token-usage"
import type { BaseModel } from "@/types/aiModel"
import type {
    AnalyticsIdentityResponse,
    AnalyticsQueryMessage,
    AnalyticsResponse
} from "@/types/analytics"
import type { CanvasHookError } from "@/types/canvas-hook"
import type {
    CustomSelectionAction,
    DeepPartial,
    ExtensionConfig
} from "@/types/config"
import type { FeedbackResponse, FeedbackSubmission } from "@/types/feedback"
import type { MewCatUsageResponse } from "@/types/mewcatUsage"
import type { UnifiedRequestBody, UnifiedResponse } from "@/types/request"

import type { ImageTranslationErrorCode } from "./imageTranslationContracts"
import type {
    MewCatCompletionRequest,
    MewCatCompletionResponse
} from "./mewcatCompletion"
import type {
    ModelGatewayRequest,
    ModelGatewayResponse
} from "./modelGatewayContracts"

export interface CanvasHookEventRequest {
    type: "canvas-hook-error"
    pageUrl?: string
    error: CanvasHookError
}

export interface CanvasHookEventResponse {
    success: boolean
}

export interface InjectMainWorldHookRequest {
    pageUrl?: string
}

export interface InjectMainWorldHookResponse {
    success: boolean
    injected?: boolean
    skipped?: boolean
    reason?: string
    error?: string
}

export interface TranslateImageRequest {
    imageUrl?: string
    targetLanguage: string
    /** 处理此次图片翻译的视觉模型 ID。 */
    modelId: string
    devicePixelRatio?: number
    pageUrl?: string
    requestId?: string
    canvasMeta?: {
        canvasId?: string
        sourceUrl?: string
        renderType?: "canvas-2d" | "canvas-webgl" | "unknown"
        sourceContextType?: string
        targetContextType?: string
    }
}

// 旧图片 URL 翻译链路沿用此类型，新的结构化请求使用 TranslateImageRequest。
export interface LegacyTranslateImageRequest {
    imageUrl?: string
    targetLanguage: string
    devicePixelRatio?: number
    pageUrl?: string
    requestId?: string
    canvasMeta?: {
        canvasId?: string
        sourceUrl?: string
        renderType?: "canvas-2d" | "canvas-webgl" | "unknown"
        sourceContextType?: string
        targetContextType?: string
    }
}

export type ImageTextWritingMode = "horizontal" | "vertical"

// 归一化图片坐标，顺序为 [ymin, xmin, ymax, xmax]，每项均为 0–1000 的整数。
export type NormalizedImageBox = [
    ymin: number,
    xmin: number,
    ymax: number,
    xmax: number
]

export interface ImageTranslationBlock {
    box: NormalizedImageBox
    sourceText: string
    translatedText: string
    writingMode: ImageTextWritingMode
    backgroundColor: string
    textColor: string
}

export interface ImageTranslationResult {
    sourceWidth: number
    sourceHeight: number
    modelId: string
    cacheHit: boolean
    blocks: ImageTranslationBlock[]
}

export type { ImageTranslationErrorCode } from "./imageTranslationContracts"

export interface TranslateImageSuccessResponse {
    success: true
    result: ImageTranslationResult
}

export interface TranslateImageFailureResponse {
    success: false
    errorCode: ImageTranslationErrorCode
    message: string
}

export type TranslateImageResponse =
    | TranslateImageSuccessResponse
    | TranslateImageFailureResponse

// 此响应仅供尚未产生分块结果的旧图片翻译链路使用。
export interface LegacyTranslateImageResponse {
    success: boolean
    translatedImageUrl?: string
    error?: string
}

export type ConfigUpdateRequest =
    | {
          type: "selection-action"
          previous: CustomSelectionAction | null
          next: CustomSelectionAction | null
      }
    | { type: "patch"; updates: DeepPartial<ExtensionConfig> }
    | { type: "model"; updates: { id: string } & DeepPartial<BaseModel> }

export type DeviceActivityRequest =
    | { type: "page-translated" }
    | { type: "get-status" }
    | { type: "set-enabled"; enabled: boolean }

export interface DeviceActivityStatus {
    enabled: boolean
    message?: string
}

export type DeviceActivityQueryResponse =
    | { success: true; data: DeviceActivityAnalytics }
    | { success: false; message: string }

export interface ExtensionProtocolMap {
    "mewcat-completion"(data: MewCatCompletionRequest): MewCatCompletionResponse
    "mewcat-usage"(): MewCatUsageResponse
    "analytics-query"(data: AnalyticsQueryMessage): AnalyticsResponse
    "analytics-cancel"(data: { requestId: string }): { success: boolean }
    "analytics-identity"(): AnalyticsIdentityResponse
    "device-activity"(data: DeviceActivityRequest): DeviceActivityStatus
    "device-activity-query"(data: {
        requestId: string
        query: DeviceActivityQuery
    }): DeviceActivityQueryResponse
    "submit-feedback"(data: FeedbackSubmission): FeedbackResponse
    "update-config"(data: ConfigUpdateRequest): ExtensionConfig
    "canvas-hook-event"(data: CanvasHookEventRequest): CanvasHookEventResponse
    "inject-main-world-hook"(
        data: InjectMainWorldHookRequest
    ): InjectMainWorldHookResponse
    "translate-image"(data: TranslateImageRequest): TranslateImageResponse
    "translate-image-legacy"(
        data: LegacyTranslateImageRequest
    ): LegacyTranslateImageResponse
    "translate-request"(data: UnifiedRequestBody): UnifiedResponse
    "text-translation-usage"(
        data: TextTranslationUsageRequest
    ): TextTranslationUsageEntry[] | undefined
    "model-gateway"(data: ModelGatewayRequest): ModelGatewayResponse
}
