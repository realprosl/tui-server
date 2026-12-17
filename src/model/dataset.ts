// Un conjunto de datos: una tabla por endpoint, con sus filtros y su estado.
import { TableColumn, theme } from "easy-tui/react"
import * as tui from "easy-tui/tui"
import { toFixed, parseFloat, isNaN } from "estatic:number"
import { fetchRows } from "../api/rows"
import { DATE_PRESETS } from "../helpers/dates"
import { PAGE_SIZE } from "../config"

/** Etiqueta de una opción de estado para su pastilla. */
function optionLabel(key: string, v: string): string {
    if (v == "") { return "Todos" }
    if (key == "status") { return v == "completed" ? "completada" : (v == "needsAction" ? "pendiente" : v) }
    return v
}

function makeColumns(titles: constRef<string[]>, aligns: string): TableColumn[] {
    let cols: TableColumn[] = []
    for (let i = 0; i < titles.length; i++) {
        if (aligns.charAt(i) == "r") {
            cols.push({ title: titles[i], align: "right" })
        } else {
            cols.push({ title: titles[i] })
        }
    }
    return cols
}

export class Dataset {
    title: string
    path: string
    /** Claves JSON de cada celda: primero las visibles, luego las ocultas (ids, notas). */
    keys: string[]
    columns: TableColumn[]
    rows: string[][] = []
    /** Filtro de estado (query `filterName`); "" en las opciones = todos. */
    filterName: string = ""
    filterOptions: string[] = []
    filterIndex: number = 0
    dates: boolean = false
    paged: boolean = false
    offset: number = 0
    desde: string = ""
    hasta: string = ""
    /** Pastilla de periodo activa (índice en DATE_PRESETS; -1 = rango a mano). */
    datePreset: number = 0
    /** Búsqueda local sobre las filas descargadas (todas las palabras). */
    query: string = ""
    /** Qué abre enter y en qué celda de la fila está su id. */
    openKind: string = ""
    openCell: number = 0
    /** Celda que se suma en la línea de estado (-1 = ninguna). */
    sumCell: number = -1
    /** Entidad editable ("obra", "operario", "planing", "material"; "" = solo lectura) y celda con su id. */
    entity: string = ""
    idCell: number = 0
    loaded: boolean = false
    loading: boolean = false
    error: string = ""

    constructor(title: string, path: string, keys: string[], titles: string[], aligns: string) {
        this.title = title
        this.path = path
        this.keys = keys
        this.columns = makeColumns(titles, aligns)
    }

    filterValue(): string {
        return this.filterIndex < this.filterOptions.length ? this.filterOptions[this.filterIndex] : ""
    }

    url(base: string): string {
        let params: string[] = []
        const fv = this.filterValue()
        if (this.filterName != "" && fv != "") { params.push(this.filterName + "=" + fv) }
        if (this.dates && this.desde != "") { params.push("desde=" + this.desde) }
        if (this.dates && this.hasta != "") { params.push("hasta=" + this.hasta) }
        if (this.paged) {
            params.push("limit=" + numberToString(PAGE_SIZE))
            params.push("offset=" + numberToString(this.offset))
        }
        return base + this.path + (params.length > 0 ? "?" + params.join("&") : "")
    }

    load(base: string): void {
        const r = fetchRows(this.url(base), this.keys)
        this.loading = false
        this.loaded = true
        this.error = r.error
        this.rows = r.rows
    }

    /** Filas que pasan la búsqueda (sin distinguir mayúsculas; todas las palabras). */
    visibleRows(): string[][] {
        const q = this.query.trim().toLowerCase()
        if (q == "") { return this.rows }
        const words = q.split(" ")
        const ncols = this.columns.length
        let out: string[][] = []
        for (let i = 0; i < this.rows.length; i++) {
            let hay = ""
            for (let c = 0; c < ncols && c < this.rows[i].length; c++) { hay = hay + " " + this.rows[i][c] }
            hay = hay.toLowerCase()
            let ok = true
            for (let w = 0; w < words.length; w++) {
                if (words[w] != "" && !hay.includes(words[w])) { ok = false; break }
            }
            if (ok) { out.push(this.rows[i]) }
        }
        return out
    }

    /** Pastillas: estado y periodo; la activa resaltada. */
    pillsLine(): string {
        const t = theme()
        let out = ""
        if (this.filterName != "") {
            for (let i = 0; i < this.filterOptions.length; i++) {
                const label = " " + optionLabel(this.filterName, this.filterOptions[i]) + " "
                out = out + (i == this.filterIndex ? tui.pill(label, "primary") : tui.text(" " + label + " ", { color: t.muted })) 
            }
        }
        if (this.dates) {
            if (out != "") { out = out + tui.text("  │  ", { color: t.subtle }) }
            for (let i = 0; i < DATE_PRESETS.length; i++) {
                const label = " " + DATE_PRESETS[i] + " "
                out = out + (i == this.datePreset ? tui.pill(label, "info") : tui.text(" " + label + " ", { color: t.muted }))
            }
            if (this.datePreset < 0) { out = out + tui.pill(" A medida ", "info") }
        }
        return out
    }

    /** Línea de estado: filtros, nº de filas, página y suma. */
    statusLine(): string {
        const t = theme()
        const sep = tui.text("  ·  ", { color: t.subtle })
        let parts: string[] = []
        if (this.dates) {
            const d = this.desde == "" ? "…" : this.desde
            const h = this.hasta == "" ? "…" : this.hasta
            const on = this.desde != "" || this.hasta != ""
            parts.push(tui.muted("fechas: ") + tui.text(d + " → " + h, { color: on ? t.accent : t.muted, bold: on }))
        }
        const visible = this.visibleRows()
        if (this.loaded) {
            const total = visible.length != this.rows.length ? tui.muted(" de " + numberToString(this.rows.length)) : ""
            parts.push(tui.text(numberToString(visible.length), { color: t.fg, bold: true }) + total + tui.muted(" filas"))
        }
        if (this.paged) {
            parts.push(tui.muted("pág. ") + tui.text(numberToString(Math.floor(this.offset / PAGE_SIZE) + 1), { color: t.fg }))
        }
        if (this.sumCell >= 0 && this.loaded) {
            let sum = 0
            for (let i = 0; i < visible.length; i++) {
                const x = parseFloat(visible[i][this.sumCell])
                if (!isNaN(x)) { sum = sum + x }
            }
            parts.push(tui.muted("Σ total: ") + tui.text(toFixed(sum, 2) + " €", { color: t.success, bold: true }))
        }
        return " " + parts.join(sep)
    }
}
