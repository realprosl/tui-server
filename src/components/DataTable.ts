import { keepAlive, Box, Table, Alert, Center, Text, Muted, theme } from "easy-tui/react"
import { sets } from "../state/tables"
import { openDetail } from "../state/detail"
import { highlight, clearHighlight } from "../state/selection"

function TableBody(i: number, inner: number, bodyH: number, hidden: boolean): string[] {
    if (hidden) { return Center({ width: inner, height: bodyH }, Muted("…")) }
    if (sets[i].loading) { return Center({ width: inner, height: bodyH }, Text("⠿ Cargando…", { color: theme().primary })) }
    if (sets[i].error != "") {
        return Alert({ message: sets[i].error, width: inner, variant: "danger", title: "No se pudieron cargar los datos" })
    }
    if (sets[i].visibleRows().length == 0) {
        const msg = sets[i].rows.length > 0 ? "Nada coincide con «" + sets[i].query.trim() + "»" : "Sin resultados"
        return Center({ width: inner, height: bodyH }, Muted(msg))
    }
    const kind = sets[i].openKind
    const cell = sets[i].openCell
    const section = sets[i].title
    return Table({
        columns: sets[i].columns, rows: sets[i].visibleRows(), width: inner, height: bodyH,
        onActivate: (row: string[]) => {
            const id = cell < row.length ? row[cell] : ""
            openDetail(kind, id, row, section)
        },
        onHighlight: (row: string[]) => { highlight(row) }
    })
}

/** La tabla `i` en su caja. Con `hidden` (hay un diálogo) no es enfocable. */
export function DataTable(i: number, width: number, height: number, hidden: boolean): string[] {
    if (!hidden) { clearHighlight() }
    // keepAlive: la selección y el orden se conservan al cambiar de pestaña.
    const content = keepAlive("tabla" + numberToString(i), () => TableBody(i, width - 4, Math.max(3, height - 2), hidden))
    const shown = sets[i].visibleRows().length
    const footer = shown != sets[i].rows.length ? numberToString(shown) + " de " + numberToString(sets[i].rows.length) + " filas" : numberToString(shown) + " filas"
    return Box({ width: width, height: height, title: sets[i].title, focused: !hidden, footer: footer }, content)
}
