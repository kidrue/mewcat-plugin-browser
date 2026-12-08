import React from "react"

import { DeviceId } from "./DeviceId"
import * as SC from "./styles"
import type { DevicesProps } from "./types"
import { fmt } from "./utils"

export const Devices: React.FC<DevicesProps> = ({ data, onProfile }) => {
    return (
        <SC.Card $artwork="analyticsDevices">
            <h3>设备画像</h3>
            <SC.Muted>
                按设备 ID
                排列区间内有活动记录的设备。业务调用包含注册、额度查询和反馈。
            </SC.Muted>
            {data.items.length ? (
                <SC.TableScroll>
                    <table>
                        <thead>
                            <tr>
                                <th>设备</th>
                                <th>业务调用</th>
                                <th>翻译字符</th>
                                <th>最近记录（UTC 日）</th>
                                <th>状态</th>
                                <th>操作</th>
                            </tr>
                        </thead>
                        <tbody>
                            {data.items.map(item => (
                                <tr key={item.client.id}>
                                    <td>
                                        <button
                                            type="button"
                                            onClick={() =>
                                                onProfile(item.client.id)
                                            }
                                        >
                                            {item.client.name}
                                        </button>
                                        <SC.Muted>
                                            <DeviceId
                                                clientId={item.client.id}
                                                truncated
                                            />
                                        </SC.Muted>
                                    </td>
                                    <td>
                                        <SC.Mono>{fmt(item.requests)}</SC.Mono>
                                    </td>
                                    <td>
                                        <SC.Mono>
                                            {fmt(item.characters)}
                                        </SC.Mono>
                                    </td>
                                    <td>{item.lastObservedDay}</td>
                                    <td>
                                        {item.client.revokedAt
                                            ? "已撤销"
                                            : "正常"}
                                    </td>
                                    <td>
                                        <button
                                            type="button"
                                            onClick={() =>
                                                onProfile(item.client.id)
                                            }
                                        >
                                            查看画像 ›
                                        </button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </SC.TableScroll>
            ) : (
                <SC.Muted>暂无设备记录</SC.Muted>
            )}
        </SC.Card>
    )
}
