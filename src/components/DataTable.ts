import { View, keepAlive, FILL, theme, Box, Table, Alert, Center, Text, Muted } from "easy-ui/ui"
import { table, highlight } from "../state/tables"
import { openDetail } from "../state/detail"

export interface DataTableProps {
    table: number;
    height: number;
}

/** Una tabla en su caja. */
export function DataTable(props: DataTableProps): View {
    const i = props.table
    const height = props.height
    const d = table(i)
    const shown = d.visible.length
    const footer = shown != d.rows.length ? `${shown} de ${d.rows.length} filas` : `${shown} filas`
    // keepAlive: la selección y el orden se conservan al cambiar de pestaña.
    return Box({ width: FILL, height: height, title: d.title, focused: true, footer: footer },
        keepAlive(`${i}:${d.path}`, () => TableBody({ table: i, height: Math.max(3, height - 2) })))
}

function TableBody(props: DataTableProps): View {
    const i = props.table
    const height = props.height
    const d = table(i)
    if (d.loading) {
        return Center({ width: FILL, height: height }, Text("⠿ Cargando…", { color: theme().primary }))
    }
    if (d.error != "") {
        return Alert({ variant: "danger", title: "No se pudieron cargar los datos" }, d.error)
    }
    if (d.visible.length == 0) {
        return Center({ width: FILL, height: height },
            Muted(d.rows.length > 0 ? `Nada coincide con «${d.query.trim()}»` : "Sin resultados"))
    }
    // Otro keepAlive, para no perder la fila elegida mientras se recarga.
    return keepAlive("filas", () => Table({
        columns: d.columns, rows: d.visible, height: height,
        onActivate: (row: string[]) => {
            openDetail(d.openKind, d.openCell < row.length ? row[d.openCell] : "", row, d.title)
        },
        onHighlight: (row: string[]) => { highlight(i, row) }
    }))
}
