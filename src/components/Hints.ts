import { StatusBar, getState } from "easy-tui/react"
import * as tui from "easy-tui/tui"
import { detail, Detail } from "../state/detail"
import { sets } from "../state/tables"

export interface HintsProps {
    /** Tabla visible, o -1 si no hay. */
    table: number;
    inDetail: boolean;
    width: number;
}

/** Un atajo, solo si toca mostrarlo. */
function when(show: boolean, key: string, label: string): string[][] {
    let found: string[][] = []
    if (show) { found = [[key, label]] }
    return found
}

/** Los atajos propios de la tabla visible. */
function tableHints(i: number, inDetail: boolean): string[][] {
    let found: string[][] = []
    if (i < 0) { return found }
    found = [
        when(sets[i].openKind != "" && !inDetail, "⏎", "abrir"),
        [["↑↓", "mover"], ["s/S", "ordenar"], ["/", "buscar"]],
        when(sets[i].filterName != "", "f/F", "estado"),
        when(sets[i].dates, "p/P", "periodo"),
        when(sets[i].dates, "d", "fechas"),
        when(sets[i].paged, "[ ]", "página"),
        [["x", "limpiar"]],
        when(sets[i].entity != "", "a", "añadir"),
        when(sets[i].entity != "", "e", "editar"),
        when(sets[i].entity != "", "supr", "borrar")
    ].flat()
    return found
}

/** Barra inferior con los atajos disponibles. */
export function Hints(props: HintsProps): string[] {
    const d: Detail = getState(detail)
    const inDetail: boolean = props.inDetail
    const editable = d.kind == "obra" || d.kind == "operario" || d.kind == "tarea"
    const hints: string[][] = [
        when(inDetail, "esc", "volver"),
        when(inDetail && editable, "E", "editar ficha"),
        when(inDetail && d.subLabels.length > 1, "←→", "pestaña"),
        when(!inDetail, "←→/1-6", "pestaña"),
        tableHints(props.table, inDetail),
        [["r", "recargar"]],
        when(!inDetail, "q", "salir")
    ].flat()
    return StatusBar({ left: [tui.keyHints(hints, props.width - 2)], width: props.width })
}
