import React from "react"

import * as SC from "./styles"
import type { FormRowProps } from "./types"

export const FormRow: React.FC<FormRowProps> = ({
    label,
    description,
    compact,
    required,
    controlId,
    children,
    className,
    style
}) => {
    const Layout = compact ? SC.CompactRow : SC.Row
    return (
        <Layout className={className} style={style}>
            <SC.Term>
                <SC.Label $required={!!required} htmlFor={controlId}>
                    {label}
                </SC.Label>
                {description && (
                    <SC.Description
                        id={controlId ? `${controlId}-description` : undefined}
                    >
                        {description}
                    </SC.Description>
                )}
            </SC.Term>
            <SC.Field>{children}</SC.Field>
        </Layout>
    )
}

FormRow.displayName = "FormRow"
