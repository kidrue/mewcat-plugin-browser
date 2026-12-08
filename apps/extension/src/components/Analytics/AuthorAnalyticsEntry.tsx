import React from "react"

import * as SC from "./styles"
import type { AuthorAnalyticsEntryProps } from "./types"

export const AuthorAnalyticsEntry: React.FC<AuthorAnalyticsEntryProps> = ({
    author
}) => {
    return (
        <SC.Author
            type="button"
            onClick={() => {
                location.hash = "analytics"
            }}
        >
            {author}
        </SC.Author>
    )
}
