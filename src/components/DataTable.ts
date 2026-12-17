import { keepAlive, Box, Table, Alert, Center, Text, Muted, theme } from "easy-tui/react"
import { sets } from "../state/tables"
import { openDetail } from "../state/detail"
import { highlight, clearHighlight } from "../state/selection"

export interface DataTableProps {
    table: number;
    width: number;
    height: number;
    /** Hay un diálogo encima: la tabla no es enfocable. */
    hidden: boolean;
}

function TableBody(props: DataTableProps): string[] {
    const i: number = props.table
    const inner: number = props.width - 4
    const bodyH: number = Math.max(3, props.height - 2)
    const hidden: boolean = props.hidden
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

/** Una tabla en su caja. */
export function DataTable(props: DataTableProps): string[] {
    const i: number = props.table
    const width: number = props.width
    const height: number = props.height
    const hidden: boolean = props.hidden
    if (!hidden) { clearHighlight() }
    // keepAlive: la selección y el orden se conservan al cambiar de pestaña.
    const content = keepAlive("tabla" + numberToString(i), () => TableBody({ table: i, width: width, height: height, hidden: hidden }))
    const shown = sets[i].visibleRows().length
    const footer = shown != sets[i].rows.length ? numberToString(shown) + " de " + numberToString(sets[i].rows.length) + " filas" : numberToString(shown) + " filas"
    return Box({ width: width, height: height, title: sets[i].title, focused: !hidden, footer: footer }, content)
}
