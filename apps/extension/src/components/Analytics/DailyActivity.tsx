import React, { useState } from "react"

import { dailyColumns, trends } from "./constants"
import * as SC from "./styles"
import type { DailyActivityProps } from "./types"
import { fmt } from "./utils"

export const DailyActivity: React.FC<DailyActivityProps> = ({ days }) => {
    const [trend, setTrend] = useState<(typeof trends)[number]>(trends[0])
    const max = Math.max(
        1,
        ...days.flatMap(day => trend.series.map(series => day[series.key]))
    )
    return (
        <SC.Card $artwork="analyticsTrends">
            <SC.Row>
                <h3>每日设备趋势</h3>
                {trends.map(item => (
                    <SC.Button
                        key={item.label}
                        type="button"
                        aria-pressed={trend === item}
                        onClick={() => setTrend(item)}
                    >
                        {item.label}
                    </SC.Button>
                ))}
            </SC.Row>
            {days.length ? (
                <>
                    <SC.ChartLegend>
                        {trend.series.map(series => (
                            <span key={series.key}>{series.label}</span>
                        ))}
                    </SC.ChartLegend>
                    <SC.ChartBars
                        role="img"
                        aria-label={`每日${trend.label}趋势`}
                    >
                        {days.map(day => (
                            <div
                                key={day.day}
                                title={[
                                    day.day,
                                    ...trend.series.map(
                                        series =>
                                            `${series.label} ${fmt(day[series.key])}`
                                    )
                                ].join(" · ")}
                            >
                                {trend.series.map(series => (
                                    <span
                                        key={series.key}
                                        style={{
                                            height: `${(day[series.key] / max) * 100}%`
                                        }}
                                    />
                                ))}
                            </div>
                        ))}
                    </SC.ChartBars>
                    <SC.ChartAxis aria-hidden="true">
                        <span>{days[0].day}</span>
                        {days.length > 1 && <span>{days.at(-1)?.day}</span>}
                    </SC.ChartAxis>
                    <details>
                        <summary>查看每日设备数据</summary>
                        <SC.TableScroll>
                            <table>
                                <caption>UTC 每日设备统计</caption>
                                <thead>
                                    <tr>
                                        <th scope="col">日期</th>
                                        {dailyColumns.map(column => (
                                            <th key={column.key} scope="col">
                                                {column.label}
                                            </th>
                                        ))}
                                    </tr>
                                </thead>
                                <tbody>
                                    {days.map(day => (
                                        <tr key={day.day}>
                                            <td>{day.day}</td>
                                            {dailyColumns.map(column => (
                                                <td key={column.key}>
                                                    <SC.Mono>
                                                        {fmt(day[column.key])}
                                                    </SC.Mono>
                                                </td>
                                            ))}
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </SC.TableScroll>
                    </details>
                </>
            ) : (
                <SC.Muted>此区间暂无每日设备数据</SC.Muted>
            )}
            <SC.Muted>
                仅覆盖已授权设备的上报。每日页数按设备和页面去重，区间页数还会跨日去重。
            </SC.Muted>
        </SC.Card>
    )
}
