import { View, component, theme, Text, Muted, Row, Empty } from "easy-tui/tui"
import { toFixed } from "estatic:number"
import { PAGE_SIZE } from "../config"
import { table } from "../state/tables"

/** Filtro de fechas, número de filas, página y suma. */
export function StatusLine(i: number): View {
    return component(() => {
        const t = theme()
        const d = table(i)
        const shown = d.visible.length
        const ranged = d.desde != "" || d.hasta != ""
        const range = `${d.desde == "" ? "…" : d.desde} → ${d.hasta == "" ? "…" : d.hasta}`
        const parts: View[] = [
            when(d.dates, Part("fechas: ", Text(range, { color: ranged ? t.accent : t.muted, bold: ranged }), "")),
            when(d.loaded, Part("", Text(`${shown}`, { color: t.fg, bold: true }), shown != d.rows.length ? ` de ${d.rows.length} filas` : " filas")),
            when(d.paged, Part("pág. ", Text(`${Math.floor(d.offset / PAGE_SIZE) + 1}`, { color: t.fg }), "")),
            when(d.loaded && d.sumCell >= 0, Part("Σ total: ", Text(`${toFixed(d.sum(), 2)} €`, { color: t.success, bold: true }), ""))
        ].flat()
        return Row({ gap: 0 }, Text(" "),
            ...parts.map((part: View, k: number): View =>
                Row({ gap: 0 }, k > 0 ? Text("  ·  ", { color: t.subtle }) : Empty(), part)))
    })
}

function when(show: boolean, part: View): View[] {
    return show ? [part] : []
}

function Part(before: string, value: View, after: string): View {
    return Row({ gap: 0 }, Muted(before), value, Muted(after))
}
