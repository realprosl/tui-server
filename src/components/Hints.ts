import { View, StatusBar, KeyHints, useTerminalSize } from "easy-tui/tui"
import { Dataset } from "../model/dataset"
import { detail } from "../state/detail"
import { table } from "../state/tables"
import { current } from "../state/nav"

/** Un atajo, solo si toca mostrarlo. */
function when(show: boolean, key: string, label: string): string[][] {
    let found: string[][] = []
    if (show) { found = [[key, label]] }
    return found
}

/** Los atajos propios de la tabla visible. */
function tableHints(d: rc<Dataset>, inDetail: boolean): string[][] {
    return [
        when(d.openKind != "" && !inDetail, "⏎", "abrir"),
        [["↑↓", "mover"], ["s/S", "ordenar"], ["/", "buscar"]],
        when(d.filterName != "", "f/F", "estado"),
        when(d.dates, "p/P", "periodo"),
        when(d.dates, "d", "fechas"),
        when(d.paged, "[ ]", "página"),
        [["x", "limpiar"]],
        when(d.entity != "", "a", "añadir"),
        when(d.entity != "", "e", "editar"),
        when(d.entity != "", "supr", "borrar")
    ].flat()
}

/** Barra inferior con los atajos disponibles. */
export function Hints(): View {
    const [width, height] = useTerminalSize()
    const d = detail.get()
    const i = current.get()
    const none: string[][] = []
    const hints: string[][] = [
        when(d.open, "esc", "volver"),
        when(d.open, "E", "editar ficha"),
        when(d.open && d.subLabels.length > 1, "←→", "pestaña"),
        when(!d.open, "←→/1-6", "pestaña"),
        i < 0 ? none : tableHints(table(i), d.open),
        [["r", "recargar"]],
        when(!d.open, "q", "salir")
    ].flat()
    return StatusBar({ width: width }, KeyHints({ hints: hints, width: width - 2 }))
}
