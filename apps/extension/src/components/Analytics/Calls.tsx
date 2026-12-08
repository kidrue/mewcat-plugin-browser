import React from "react"

import { DeviceId } from "./DeviceId"
import * as SC from "./styles"
import type { CallsProps } from "./types"
import { fmt, localTime } from "./utils"

export const Calls: React.FC<CallsProps> = ({ data }) => {
    return (
        <SC.Card $artwork="analyticsRecords">
            <h3>调用记录</h3>
            <SC.Muted>
                时间按浏览器时区显示；仅展示受控元数据，按时间正序分页。
            </SC.Muted>
            {data.items.length ? (
                <SC.TableScroll>
                    <table>
                        <thead>
                            <tr>
                                <th>时间 / 设备</th>
                                <th>接口</th>
                                <th>结果</th>
                                <th>字符 / token</th>
                                <th>耗时</th>
                                <th>详情</th>
                            </tr>
                        </thead>
                        <tbody>
                            {data.items.map(item => (
                                <tr key={item.id}>
                                    <td>
                                        <SC.Mono>
                                            {localTime(item.createdAt)}
                                        </SC.Mono>
                                        <SC.Muted>
                                            <DeviceId
                                                clientId={item.clientId}
                                                truncated
                                            />
                                        </SC.Muted>
                                    </td>
                                    <td>
                                        <SC.Mono>{item.route}</SC.Mono>
                                    </td>
                                    <td>
                                        {item.statusCode} ·{" "}
                                        {item.statusCode < 400
                                            ? "成功"
                                            : item.statusCode < 500
                                              ? "被拒绝"
                                              : "失败"}
                                        {item.errorCode && (
                                            <SC.Muted>
                                                <SC.Mono>
                                                    {item.errorCode}
                                                </SC.Mono>
                                            </SC.Muted>
                                        )}
                                    </td>
                                    <td>
                                        <SC.Mono>
                                            {item.translation
                                                ? `${fmt(item.translation.characters)} / ${item.translation.promptTokens == null || item.translation.completionTokens == null ? "未知" : fmt(item.translation.promptTokens + item.translation.completionTokens)}`
                                                : "—"}
                                        </SC.Mono>
                                    </td>
                                    <td>
                                        <SC.Mono>
                                            {fmt(item.durationMs)} ms
                                        </SC.Mono>
                                    </td>
                                    <td>
                                        <details>
                                            <summary>执行元数据</summary>
                                            <SC.Muted>
                                                设备 ID：
                                                <DeviceId
                                                    clientId={item.clientId}
                                                />
                                            </SC.Muted>
                                            {item.translation && (
                                                <>
                                                    <SC.Muted>
                                                        语言：
                                                        {item.translation
                                                            .sourceLanguage ??
                                                            "未知"}{" "}
                                                        →{" "}
                                                        {item.translation
                                                            .targetLanguage ??
                                                            "未知"}
                                                    </SC.Muted>
                                                    <SC.Muted>
                                                        模型：
                                                        {item.translation
                                                            .model ?? "未知"}
                                                    </SC.Muted>
                                                </>
                                            )}
                                            {item.analysis ? (
                                                <>
                                                    <SC.Muted>
                                                        主题：
                                                        {item.analysis.topics
                                                            .map(
                                                                topic =>
                                                                    `${topic.topic} (${Math.round(topic.confidence * 100)}%)`
                                                            )
                                                            .join("、")}
                                                    </SC.Muted>
                                                    <SC.Muted>
                                                        关键词：
                                                        {item.analysis.keywords.join(
                                                            "、"
                                                        ) || "暂无"}
                                                    </SC.Muted>
                                                </>
                                            ) : (
                                                <SC.Muted>
                                                    暂无内容分析结果
                                                </SC.Muted>
                                            )}
                                        </details>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </SC.TableScroll>
            ) : (
                <SC.Muted>当前筛选下暂无调用记录</SC.Muted>
            )}
        </SC.Card>
    )
}
