import type { CustomSelectionAction } from "@/types/config"

export const builtinSelectionActions = [
    {
        action: "translate",
        label: "翻译",
        heading: "译文",
        art: "sidepanel-post-office.webp"
    },
    {
        action: "explain",
        label: "解释",
        heading: "语境解释",
        art: "reading-guide.webp"
    },
    {
        action: "summary",
        label: "总结",
        heading: "选段要点",
        art: "usage-ledger.webp"
    }
] as const

export type BuiltinSelectionAction =
    (typeof builtinSelectionActions)[number]["action"]
export type SelectionAction = BuiltinSelectionAction | `custom:${string}`

export const customSelectionKey = (id: string): `custom:${string}` =>
    `custom:${id}`

export function getSelectionActionItems(actions: CustomSelectionAction[] = []) {
    return [
        ...builtinSelectionActions,
        ...actions.map(({ id, title }) => ({
            action: customSelectionKey(id),
            label: title,
            heading: title,
            art: "reading-guide.webp"
        }))
    ]
}
