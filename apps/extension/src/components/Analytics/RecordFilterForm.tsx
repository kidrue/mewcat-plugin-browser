import { analyticsRoutes } from "@mewcat/client"
import React, { useState } from "react"

import * as SC from "./styles"
import type { RecordFilterFormProps } from "./types"

export const RecordFilterForm: React.FC<RecordFilterFormProps> = ({
    kind,
    initial,
    onApply
}) => {
    const [value, setValue] = useState(initial)
    return (
        <SC.Filters
            onSubmit={event => {
                event.preventDefault()
                onApply(value)
            }}
        >
            <SC.Field>
                设备 ID（精确匹配，可留空）
                <input
                    aria-label="设备 ID"
                    value={value.clientId}
                    onChange={event =>
                        setValue({ ...value, clientId: event.target.value })
                    }
                    placeholder="完整设备 UUID"
                    spellCheck={false}
                />
            </SC.Field>
            {kind === "calls" && (
                <>
                    <SC.Field>
                        接口
                        <select
                            aria-label="接口"
                            value={value.route}
                            onChange={event =>
                                setValue({
                                    ...value,
                                    route: event.target.value
                                })
                            }
                        >
                            <option value="">全部业务接口</option>
                            {analyticsRoutes.map(route => (
                                <option key={route} value={route}>
                                    {route}
                                </option>
                            ))}
                        </select>
                    </SC.Field>
                    <SC.Field>
                        结果
                        <select
                            aria-label="调用结果"
                            value={value.outcome}
                            onChange={event =>
                                setValue({
                                    ...value,
                                    outcome: event.target.value
                                })
                            }
                        >
                            <option value="">全部结果</option>
                            <option value="success">成功</option>
                            <option value="failed">全部失败（含拒绝）</option>
                            <option value="rejected">被拒绝（4xx）</option>
                        </select>
                    </SC.Field>
                </>
            )}
            <SC.Button type="submit">应用筛选</SC.Button>
        </SC.Filters>
    )
}
