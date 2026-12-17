// Listas de la API convertidas en filas de tabla.
import { parse, arrayLength, arrayGet, objectGet, isArray } from "estatic:json"
import { httpGet } from "./http"
import { cellFor } from "../helpers/format"

export class RowsResult {
    rows: string[][] = []
    error: string = ""
}

export function fetchRows(url: string, keys: constRef<string[]>): RowsResult {
    let res: RowsResult = new RowsResult()
    const f = httpGet(url)
    if (!f.ok) { res.error = f.error; return res }
    const p = parse(f.body)
    if (!p.isOk()) { res.error = "respuesta no válida de " + url; return res }
    const v = p.value()
    if (!isArray(v)) { res.error = "se esperaba una lista en " + url; return res }
    let rows: string[][] = []
    const n = arrayLength(v)
    for (let i = 0; i < n; i++) {
        const o = arrayGet(v, i)
        let row: string[] = []
        for (let k = 0; k < keys.length; k++) { row.push(cellFor(keys[k], objectGet(o, keys[k]))) }
        rows.push(row)
    }
    res.rows = rows
    return res
}
