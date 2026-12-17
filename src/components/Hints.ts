import { StatusBar, getState } from "easy-tui/react"
import * as tui from "easy-tui/tui"
import { detail, Detail } from "../state/detail"
import { sets } from "../state/tables"

/** Barra inferior con los atajos disponibles. */
export function Hints(i: number, inDetail: boolean, width: number): string[] {
    const d: Detail = getState(detail)
    let h: string[][] = []
    if (inDetail) {
        h.push(["esc", "volver"])
        if (d.kind == "obra" || d.kind == "operario" || d.kind == "tarea") { h.push(["E", "editar ficha"]) }
        if (d.subLabels.length > 1) { h.push(["←→", "pestaña"]) }
    } else {
        h.push(["←→/1-6", "pestaña"])
    }
    if (i >= 0) {
        if (sets[i].openKind != "" && !inDetail) { h.push(["⏎", "abrir"]) }
        h.push(["↑↓", "mover"])
        h.push(["s/S", "ordenar"])
        h.push(["/", "buscar"])
        if (sets[i].filterName != "") { h.push(["f/F", "estado"]) }
        if (sets[i].dates) {
            h.push(["p/P", "periodo"])
            h.push(["d", "fechas"])
        }
        if (sets[i].paged) { h.push(["[ ]", "página"]) }
        h.push(["x", "limpiar"])
        if (sets[i].entity != "") {
            h.push(["a", "añadir"])
            h.push(["e", "editar"])
            h.push(["supr", "borrar"])
        }
    }
    h.push(["r", "recargar"])
    if (!inDetail) { h.push(["q", "salir"]) }
    return StatusBar({ left: [tui.keyHints(h, width - 2)], width: width })
}
