import React from "react"
import { styled } from "styled-components"

import { AddModel } from "../AddModel"
import type { AIModelEmptyStateProps } from "./types"

const SCxEmptyStatePanel = styled.div`
    display: grid;
    grid-template-columns: auto minmax(0, 1fr);
    align-items: start;
    gap: var(--space-3);
    max-width: 36rem;
`

const SCxEmptyStateMark = styled.span`
    width: 10px;
    height: 10px;
    margin: 7px 2px 0;
    background: var(--primary-color);
    border-radius: 2px;
    transform: rotate(45deg);
`

const SCxEmptyStateTitle = styled.h3`
    margin: 0;
    color: var(--text-primary);
    font-family: var(--font-display);
    font-size: var(--font-size-2xl);
    line-height: var(--line-height-tight);
`

const SCxEmptyStateDescription = styled.p`
    margin: var(--space-2) 0 var(--space-4);
    color: var(--text-secondary);
    font-size: var(--font-size-base);
    line-height: var(--line-height-relaxed);
`

export const AIModelEmptyState: React.FC<AIModelEmptyStateProps> = ({
    onItemClick
}) => {
    return (
        <SCxEmptyStatePanel>
            <SCxEmptyStateMark aria-hidden="true" />
            <div>
                <SCxEmptyStateTitle>添加你的第一个 AI 模型</SCxEmptyStateTitle>
                <SCxEmptyStateDescription>
                    配置 AI 模型可获得更灵活的翻译能力；也可直接使用 Google
                    或微软免费翻译
                </SCxEmptyStateDescription>
                <AddModel label="添加 AI 模型" onItemClick={onItemClick} />
            </div>
        </SCxEmptyStatePanel>
    )
}
