import React from "react"

import * as SC from "./styles"
import type { LanguagesProps } from "./types"
import { fmt, relative } from "./utils"

export const Languages: React.FC<LanguagesProps> = ({ items }) => {
    const max = items.reduce(
        (sum, item) => sum + BigInt(item.requests),
        BigInt(0)
    )
    return (
        <SC.Distribution>
            {items.length ? (
                items.map(item => (
                    <div key={item.languagePair.join(":")}>
                        <div className="label">
                            <span>{item.languagePair.join(" → ")}</span>
                            <SC.Mono>{fmt(item.requests)}</SC.Mono>
                        </div>
                        <div className="track">
                            <div
                                className="bar"
                                style={{
                                    width: `${relative(item.requests, max)}%`
                                }}
                            />
                        </div>
                    </div>
                ))
            ) : (
                <SC.Muted>暂无语言样本</SC.Muted>
            )}
        </SC.Distribution>
    )
}
