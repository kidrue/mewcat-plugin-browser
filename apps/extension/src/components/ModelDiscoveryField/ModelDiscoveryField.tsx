import React, { useEffect, useMemo, useRef, useState } from "react"
import styled from "styled-components"

import type { DiscoveredModel } from "@/features/model-management"
import { PROVIDER_REGISTRY } from "@/features/model-management"
import { useModelDiscovery } from "@/hooks/useModelDiscovery"

import ApiKeyInput from "../ApiKeyInput"
import Select from "../Select"
import type { ModelDiscoveryFieldProps } from "./types"
import {
    buildModelSelectionOptions,
    getVisionCapabilityLabel,
    toModelCapabilityPatch
} from "./utils"

const SCxFieldStack = styled.div`
    display: flex;
    flex-direction: column;
    gap: var(--space-2);
`

const SCxFieldMeta = styled.div`
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-3);
    min-height: 20px;
    color: var(--text-tertiary);
    font-size: var(--font-size-xs);
`

const SCxCapabilityBadge = styled.span<{
    $vision: DiscoveredModel["vision"]
}>`
    display: inline-flex;
    align-items: center;
    padding: 2px var(--space-2);
    border-radius: 999px;
    color: ${props =>
        props.$vision === "supported"
            ? "var(--success)"
            : "var(--text-secondary)"};
    background: var(--bg-tertiary);
`

const SCxRefreshButton = styled.button`
    padding: 0;
    border: 0;
    background: transparent;
    color: var(--primary-color);
    font: inherit;
    cursor: pointer;

    &:disabled {
        color: var(--text-tertiary);
        cursor: default;
    }
`

const SCxErrorText = styled.div`
    color: var(--error);
    font-size: var(--font-size-xs);
`

export const ModelDiscoveryField: React.FC<ModelDiscoveryFieldProps> = ({
    model,
    onChange
}) => {
    const onChangeRef = useRef(onChange)
    const definition = PROVIDER_REGISTRY[model.type]
    const { models, isLoading, errorMessage, manualEntry, refresh } =
        useModelDiscovery(model)
    const apiKey = model.params.apiKey.trim()
    const allowManualModelId = definition.discovery === "siliconflow"
    const [manualDraft, setManualDraft] = useState<{
        modelId: string
        value: string
    } | null>(null)

    useEffect(() => {
        onChangeRef.current = onChange
    }, [onChange])

    const options = useMemo(
        () => buildModelSelectionOptions(models, model.params.modelName),
        [model.params.modelName, models]
    )
    const selectedModel = models.find(
        discovered => discovered.id === model.params.modelName
    )
    const vision = selectedModel?.vision ?? "unknown"

    useEffect(() => {
        if (!selectedModel) {
            return
        }
        const capabilities = toModelCapabilityPatch(selectedModel.vision)
        if (
            capabilities &&
            model.capabilities?.vision !== capabilities.vision
        ) {
            onChangeRef.current(model.params.modelName, capabilities)
        }
    }, [model.capabilities?.vision, model.params.modelName, selectedModel])

    if (definition.discovery === "none") {
        return null
    }

    if (manualEntry && !allowManualModelId) {
        return (
            <SCxFieldStack id={`model-field-${model.id}`} tabIndex={-1}>
                <ApiKeyInput
                    id={`model-name-${model.id}`}
                    label="模型名称"
                    value={model.params.modelName}
                    disabledVisitable
                    onChange={value => onChange(value, undefined)}
                    placeholder="请输入自定义接口的模型名称"
                    helperText="该接口不支持自动获取模型列表，已切换为手动填写"
                />
                {errorMessage && (
                    <SCxErrorText role="alert">{errorMessage}</SCxErrorText>
                )}
            </SCxFieldStack>
        )
    }

    return (
        <SCxFieldStack id={`model-field-${model.id}`} tabIndex={-1}>
            <Select
                key={model.id}
                searchPlaceholder="搜索可用模型"
                emptyMessage="未找到匹配的模型"
                id={`model-name-${model.id}`}
                aria-label="模型名称"
                value={model.params.modelName}
                options={options}
                placeholder={
                    apiKey
                        ? isLoading
                            ? "正在获取模型列表…"
                            : "请选择模型"
                        : "填写 API Key 后自动获取模型"
                }
                disabled={!apiKey || isLoading || options.length === 0}
                onChange={selected => {
                    setManualDraft(null)
                    const value = String(selected)
                    const discovered = models.find(item => item.id === value)
                    onChange(
                        value,
                        discovered
                            ? toModelCapabilityPatch(discovered.vision)
                            : undefined
                    )
                }}
            />
            <SCxFieldMeta>
                <SCxCapabilityBadge $vision={vision}>
                    {getVisionCapabilityLabel(vision)}
                </SCxCapabilityBadge>
                <SCxRefreshButton
                    type="button"
                    disabled={!apiKey || isLoading}
                    onClick={refresh}
                >
                    {isLoading ? "获取中…" : "刷新模型列表"}
                </SCxRefreshButton>
            </SCxFieldMeta>
            {errorMessage && (
                <SCxErrorText role="alert">{errorMessage}</SCxErrorText>
            )}
            {allowManualModelId && (
                <div onBlur={() => setManualDraft(null)}>
                    <ApiKeyInput
                        id={`manual-model-name-${model.id}`}
                        label="手动填写模型 ID"
                        value={
                            manualDraft?.modelId === model.id
                                ? manualDraft.value
                                : model.params.modelName
                        }
                        disabledVisitable
                        onChange={value => {
                            setManualDraft({ modelId: model.id, value })
                            onChange(value, undefined)
                        }}
                        placeholder="请输入完整模型 ID"
                        helperText={
                            apiKey &&
                            !isLoading &&
                            !errorMessage &&
                            !models.length
                                ? "未返回可用模型，可手动填写"
                                : undefined
                        }
                    />
                </div>
            )}
        </SCxFieldStack>
    )
}
