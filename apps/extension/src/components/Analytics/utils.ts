export const fmt = (value: string | number | null | undefined) =>
    value == null
        ? "—"
        : typeof value === "string" && /^\d+$/.test(value)
          ? new Intl.NumberFormat("zh-CN").format(BigInt(value))
          : new Intl.NumberFormat("zh-CN", { maximumFractionDigits: 1 }).format(
                Number(value)
            )

export const localTime = (value: string | null) =>
    value ? new Date(value).toLocaleString("zh-CN", { hour12: false }) : "—"

export const percent = (value: number | null) =>
    value == null ? "—" : `${(value * 100).toFixed(1)}%`

export function relative(value: string, max: bigint) {
    return max ? Number((BigInt(value) * BigInt(10000)) / max) / 100 : 0
}
