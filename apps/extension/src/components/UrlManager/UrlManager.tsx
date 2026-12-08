import React, { useCallback, useState } from "react"

import Icon from "../Icon"
import * as SC from "./styles"
import type { UrlManagerProps } from "./types"

export const UrlManager: React.FC<UrlManagerProps> = ({
    urls,
    onUrlsChange,
    placeholder = "输入网址，如：example.com",
    emptyText = "暂无配置",
    className
}) => {
    const [newUrl, setNewUrl] = useState("")

    const handleAddUrl = useCallback(() => {
        if (newUrl.trim()) {
            onUrlsChange([...urls, newUrl.trim()])
            setNewUrl("")
        }
    }, [newUrl, onUrlsChange, urls])

    const handleDeleteUrl = useCallback(
        (index: number) => {
            const newUrls = urls.filter((_, i) => i !== index)
            onUrlsChange(newUrls)
        },
        [onUrlsChange, urls]
    )

    const handleKeyDown = useCallback(
        (e: React.KeyboardEvent) => {
            if (e.key === "Enter") {
                handleAddUrl()
            }
        },
        [handleAddUrl]
    )

    return (
        <div className={className}>
            <SC.ListContainer>
                {urls.length > 0 ? (
                    urls.map((url, index) => (
                        <SC.ListItem key={index}>
                            <SC.ListItemText>{url}</SC.ListItemText>
                            <SC.DeleteButton
                                onClick={() => handleDeleteUrl(index)}
                                title="删除"
                            >
                                <Icon name="delete" size={14} />
                            </SC.DeleteButton>
                        </SC.ListItem>
                    ))
                ) : (
                    <SC.ListItem>
                        <SC.ListItemText className="empty">
                            {emptyText}
                        </SC.ListItemText>
                    </SC.ListItem>
                )}
            </SC.ListContainer>
            <SC.AddForm>
                <SC.Input
                    type="text"
                    placeholder={placeholder}
                    value={newUrl}
                    onChange={e => setNewUrl(e.target.value)}
                    onKeyDown={handleKeyDown}
                />
                <SC.AddButton disabled={!newUrl.trim()} onClick={handleAddUrl}>
                    <SC.AddIcon />
                    添加
                </SC.AddButton>
            </SC.AddForm>
        </div>
    )
}
