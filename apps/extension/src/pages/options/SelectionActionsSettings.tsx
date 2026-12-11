import { useSetAtom } from "jotai"
import { nanoid } from "nanoid"
import React, { useCallback, useState } from "react"
import styled from "styled-components"

import { Button, OptionsSection } from "@/components"
import { builtinSelectionActions } from "@/features/selection-translation"
import { getSelectionPromptPreview } from "@/features/translation-services"
import { updateSelectionActionAtom, useConfig } from "@/state"
import type { CustomSelectionAction } from "@/types/config"

const SCxActions = styled.div`
    display: grid;
    gap: var(--space-2);
    details,
    article,
    form {
        border: 1px solid var(--border-light);
        border-radius: var(--radius-md);
        padding: var(--space-3);
    }
    summary {
        cursor: pointer;
    }
    pre {
        white-space: pre-wrap;
        overflow-wrap: anywhere;
        color: var(--text-secondary);
        font: inherit;
        margin-bottom: 0;
    }
    article,
    footer {
        display: flex;
        align-items: center;
        flex-wrap: wrap;
        gap: var(--space-2);
    }
    article strong {
        flex: 1;
        overflow-wrap: anywhere;
    }
    form,
    label {
        display: grid;
        gap: var(--space-2);
    }
    input,
    textarea {
        width: 100%;
        box-sizing: border-box;
        background: var(--control-surface-bg);
        color: var(--text-primary);
        border: 1px solid var(--border-color);
        border-radius: var(--radius-md);
        font: inherit;
        padding: var(--space-2) var(--space-3);
    }
    textarea {
        resize: vertical;
    }
    [role="alert"] {
        color: var(--error);
    }
`

export const SelectionActionsSettings: React.FC = () => {
    const config = useConfig()
    const update = useSetAtom(updateSelectionActionAtom)
    const [draft, setDraft] = useState<CustomSelectionAction | null>(null)
    const [previous, setPrevious] = useState<CustomSelectionAction | null>(null)
    const [saving, setSaving] = useState(false)
    const [error, setError] = useState("")

    const edit = useCallback((item: CustomSelectionAction | null) => {
        setPrevious(item)
        setDraft(item ?? { id: nanoid(), title: "", prompt: "" })
        setError("")
    }, [])
    const persist = useCallback(
        async (
            before: CustomSelectionAction | null,
            next: CustomSelectionAction | null
        ) => {
            setSaving(true)
            setError("")
            try {
                await update({ previous: before, next })
                setDraft(null)
            } catch (cause) {
                const detail = cause instanceof Error ? cause.message : ""
                setError(detail ? `保存失败：${detail}` : "保存失败，请重试。")
            } finally {
                setSaving(false)
            }
        },
        [update]
    )

    return (
        <OptionsSection
            title="工具栏动作"
            artwork="desk"
            icon="book"
            description="展开查看内置动作的提示词，或添加自己的划词工具。"
        >
            <SCxActions>
                {builtinSelectionActions.map(({ action, label }) => (
                    <details key={action}>
                        <summary>{label} · 内置</summary>
                        {action === "translate" && config.enableAutoAiRole && (
                            <p>
                                预览使用当前角色。启用自动角色后，提示词会随网页内容调整。
                            </p>
                        )}
                        <pre>
                            {getSelectionPromptPreview(
                                action,
                                config,
                                config.targetLanguage
                            )}
                        </pre>
                    </details>
                ))}
                {config.selectionActions?.map(item => (
                    <article key={item.id}>
                        <strong>{item.title}</strong>
                        <Button
                            size="sm"
                            type="secondary"
                            disabled={!!draft || saving}
                            onClick={() => edit(item)}
                        >
                            编辑
                        </Button>
                        <Button
                            size="sm"
                            type="ghost"
                            disabled={!!draft || saving}
                            onClick={() => void persist(item, null)}
                        >
                            删除
                        </Button>
                    </article>
                ))}
                {draft ? (
                    <form
                        onSubmit={event => {
                            event.preventDefault()
                            if (
                                draft.title.trim() &&
                                draft.prompt.trim() &&
                                !saving
                            ) {
                                void persist(previous, draft)
                            }
                        }}
                    >
                        <label htmlFor="selection-action-title">按钮标题</label>
                        <input
                            id="selection-action-title"
                            autoFocus
                            required
                            value={draft.title}
                            disabled={saving}
                            onChange={event =>
                                setDraft({
                                    ...draft,
                                    title: event.target.value
                                })
                            }
                        />
                        <label htmlFor="selection-action-prompt">提示词</label>
                        <textarea
                            id="selection-action-prompt"
                            rows={4}
                            required
                            value={draft.prompt}
                            disabled={saving}
                            placeholder="例如：保留原意，让表达更自然，只返回润色后的文本。"
                            onChange={event =>
                                setDraft({
                                    ...draft,
                                    prompt: event.target.value
                                })
                            }
                        />
                        <footer>
                            <Button
                                htmlType="submit"
                                type="primary"
                                disabled={
                                    saving ||
                                    !draft.title.trim() ||
                                    !draft.prompt.trim()
                                }
                            >
                                保存
                            </Button>
                            <Button
                                htmlType="button"
                                type="secondary"
                                disabled={saving}
                                onClick={() => {
                                    setDraft(null)
                                    setError("")
                                }}
                            >
                                取消
                            </Button>
                        </footer>
                    </form>
                ) : (
                    <footer>
                        <Button disabled={saving} onClick={() => edit(null)}>
                            添加动作
                        </Button>
                    </footer>
                )}
                {error && <p role="alert">{error}</p>}
            </SCxActions>
        </OptionsSection>
    )
}
