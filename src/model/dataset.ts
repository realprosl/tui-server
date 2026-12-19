// Un conjunto de datos: una tabla por endpoint, con sus filtros y su estado.
import { TableColumn } from "easy-tui/tui"
import { parseFloat, isNaN } from "estatic:number"
import { fetchRows } from "../api/rows"
import { PAGE_SIZE } from "../config"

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
    /** Las filas que pasan la búsqueda. */
    visible: string[][] = []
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
        if (this.filterName != "" && fv != "") { params.push(`${this.filterName}=${fv}`) }
        if (this.dates && this.desde != "") { params.push(`desde=${this.desde}`) }
        if (this.dates && this.hasta != "") { params.push(`hasta=${this.hasta}`) }
        if (this.paged) {
            params.push(`limit=${PAGE_SIZE}`)
            params.push(`offset=${this.offset}`)
        }
        const query = params.length > 0 ? `?${params.join("&")}` : ""
        return `${base}${this.path}${query}`
    }

    load(base: string): void {
        const r = fetchRows(this.url(base), this.keys)
        this.loading = false
        this.loaded = true
        this.error = r.error
        this.rows = r.rows
        this.visible = this.search(this.query)
    }

    setQuery(query: string): void {
        this.query = query
        this.visible = this.search(query)
    }

    /** Filas que pasan la búsqueda (sin distinguir mayúsculas; todas las palabras). */
    private search(query: string): string[][] {
        const q = query.trim().toLowerCase()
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

    /** Suma de la celda `sumCell` en las filas visibles (0 si no tiene). */
    sum(): number {
        let total = 0
        if (this.sumCell < 0) { return total }
        for (let i = 0; i < this.visible.length; i++) {
            const x = parseFloat(this.visible[i][this.sumCell])
            if (!isNaN(x)) { total = total + x }
        }
        return total
    }
}
