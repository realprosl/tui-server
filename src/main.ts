// Cliente TUI (modo React de easy-tui) para la API de planing (server-data).
//
// Uso:  build/planing-tui [url-base]
//
// Sin argumento usa la variable de entorno $server (p. ej. "root@1.2.3.4"):
// se quita el "usuario@" y se completa con http:// y el puerto 8080.
//
// Las peticiones se hacen con `curl` (spawnSync), igual que el servidor usa
// `sqlite3`: son síncronas y van a localhost, así que basta para una TUI.
//
// Obras, operarios, planing, materiales y tareas se pueden dar de alta (a),
// modificar (e) y borrar (supr / D) desde sus tablas. Las tareas son la copia
// local de Google Tasks (tabla google_tasks): los cambios no llegan a Google.

import {
    useState, useText, useToggle, useKey, useSlot, useAnimation, useTerminalSize, mount, exit, requestRender,
    Box, Text, Muted, Column, Center, Header, StatusBar, KeyHints, Breadcrumb, KeyValue, Alert, ProgressBar,
    Paragraph, Table, TextInput, Select, TableColumn, theme
} from "easy-tui/react"
import * as tui from "easy-tui/tui"
import { spawnSync, SpawnSyncReturns } from "estatic:child_process"
import { parse, arrayLength, arrayGet, objectGet, asString, asNumber, isNull, isNumber, isString, isBool, asBool, isArray, isObject } from "estatic:json"
import { toFixed, isInteger, parseFloat, isNaN } from "estatic:number"
import process, { argument, argumentCount } from "estatic:process"

const DEFAULT_HOST: string = "127.0.0.1"
const DEFAULT_PORT: string = "8080"
const PAGE_SIZE: number = 500

// ─── HTTP + JSON ─────────────────────────────────────────────────────────

class Fetched {
    ok: boolean = false
    error: string = ""
    body: string = ""
}

function httpGet(url: string): Fetched {
    let f: Fetched = new Fetched()
    const r: SpawnSyncReturns = spawnSync("curl", ["-sS", "--max-time", "8", "-w", "\n%{http_code}", url])
    if (r.error !== undefined || r.status != 0) {
        f.error = "sin conexión con " + url
        return f
    }
    const out = r.stdout
    const nl = out.lastIndexOf("\n")
    const code = nl >= 0 ? out.slice(nl + 1).trim() : ""
    f.body = nl >= 0 ? out.slice(0, nl) : out
    if (code != "200") {
        f.error = "HTTP " + code
        const p = parse(f.body)
        if (p.isOk()) {
            const v = p.value()
            if (isObject(v)) {
                const e = objectGet(v, "error")
                if (isString(e)) { f.error = f.error + ": " + asString(e) }
            }
        }
        return f
    }
    f.ok = true
    return f
}

/** POST/PUT/DELETE con cuerpo JSON. Acepta 200 y 201. */
function httpSend(method: string, url: string, body: string): Fetched {
    let f: Fetched = new Fetched()
    let args: string[] = ["-sS", "--max-time", "8", "-X", method, "-w", "\n%{http_code}"]
    if (body != "") {
        args.push("-H")
        args.push("Content-Type: application/json")
        args.push("--data-binary")
        args.push(body)
    }
    args.push(url)
    const r: SpawnSyncReturns = spawnSync("curl", args)
    if (r.error !== undefined || r.status != 0) {
        f.error = "sin conexión con " + url
        return f
    }
    const out = r.stdout
    const nl = out.lastIndexOf("\n")
    const code = nl >= 0 ? out.slice(nl + 1).trim() : ""
    f.body = nl >= 0 ? out.slice(0, nl) : out
    if (code != "200" && code != "201") {
        f.error = "HTTP " + code
        const p = parse(f.body)
        if (p.isOk()) {
            const v = p.value()
            if (isObject(v)) {
                const e = objectGet(v, "error")
                if (isString(e)) { f.error = asString(e) }
            }
        }
        return f
    }
    f.ok = true
    return f
}

/** Valor JSON → texto sin formatear (para rellenar formularios). */
function rawText(v: constRef<JsonValue>): string {
    if (isNull(v)) { return "" }
    if (isString(v)) { return asString(v) }
    if (isNumber(v)) { return numberToString(asNumber(v)) }
    if (isBool(v)) { return asBool(v) ? "1" : "0" }
    return ""
}

const MONEY_KEYS: string[] = ["valor_contrato", "total_mano_obra", "total_materiales", "precio", "total", "gasto_diario", "presupuesto_mano_obra", "unidades"]

function isMoneyKey(key: string): boolean {
    for (let i = 0; i < MONEY_KEYS.length; i++) {
        if (MONEY_KEYS[i] == key) { return true }
    }
    return false
}

// Valor JSON → texto de celda.
function cellFor(key: string, v: constRef<JsonValue>): string {
    if (isNull(v)) { return "" }
    if (isString(v)) {
        const s = asString(v)
        if ((key == "due" || key == "completed" || key == "updated") && s.length >= 10) { return s.slice(0, 10) }
        if (key == "status") { return s == "completed" ? "completada" : (s == "needsAction" ? "pendiente" : s) }
        return s
    }
    if (isNumber(v)) {
        const n = asNumber(v)
        if (key.startsWith("pct_") || key.startsWith("porcentaje_")) { return toFixed(n, 1) + "%" }
        if (isMoneyKey(key)) { return isInteger(n) && key == "unidades" ? toFixed(n, 0) : toFixed(n, 2) }
        return isInteger(n) ? toFixed(n, 0) : toFixed(n, 2)
    }
    if (isBool(v)) { return asBool(v) ? "sí" : "no" }
    return ""
}

class RowsResult {
    rows: string[][] = []
    error: string = ""
}

function fetchRows(url: string, keys: constRef<string[]>): RowsResult {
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

// Fecha local de hoy (AAAA-MM-DD) usando `date`, para respetar la zona horaria.
function today(): string {
    const r: SpawnSyncReturns = spawnSync("date", ["+%F"])
    return r.status == 0 ? r.stdout.trim() : ""
}

/** Fecha relativa con GNU date: dateExpr("-6 days") → AAAA-MM-DD. */
function dateExpr(expr: string): string {
    const r: SpawnSyncReturns = spawnSync("date", ["-d", expr, "+%F"])
    return r.status == 0 ? r.stdout.trim() : ""
}

/** Pastillas de periodo para las tablas con fechas. */
const DATE_PRESETS: string[] = ["Todo", "Hoy", "7 días", "Este mes", "Mes pasado"]

/** Rango [desde, hasta] de una pastilla de periodo. */
function presetRange(preset: number): string[] {
    const t = today()
    if (preset == 1) { return [t, t] }
    if (preset == 2) { return [dateExpr("-6 days"), t] }
    const first = t.length == 10 ? t.slice(0, 8) + "01" : ""
    if (preset == 3) { return [first, t] }
    if (preset == 4) { return [dateExpr(first + " -1 month"), dateExpr(first + " -1 day")] }
    return ["", ""]
}

/** Etiqueta de una opción de estado para su pastilla. */
function optionLabel(key: string, v: string): string {
    if (v == "") { return "Todos" }
    if (key == "status") { return v == "completed" ? "completada" : (v == "needsAction" ? "pendiente" : v) }
    return v
}

function isDate(text: string): boolean {
    if (text.length != 10) { return false }
    for (let i = 0; i < 10; i++) {
        const c = text.charCodeAt(i)
        if (i == 4 || i == 7) {
            if (c != 45) { return false }
        } else if (c < 48 || c > 57) {
            return false
        }
    }
    return true
}


// ─── Conjuntos de datos (una tabla por endpoint) ─────────────────────────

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

class Dataset {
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

function obrasSet(): Dataset {
    let d = new Dataset("Obras", "/api/obras",
        ["id", "nombre", "estado", "valor_contrato", "fecha_inicio", "fecha_fin", "dias_estimados"],
        ["ID", "Nombre", "Estado", "Contrato", "Inicio", "Fin", "Días"], "rllrllr")
    d.filterName = "estado"
    d.filterOptions = ["", "activa", "inactiva", "terminada"]
    d.openKind = "obra"
    d.openCell = 0
    d.entity = "obra"
    return d
}

function resumenSet(): Dataset {
    let d = new Dataset("Resumen", "/api/resumen",
        ["id", "nombre", "valor_contrato", "total_mano_obra", "total_materiales", "pct_mano_obra", "pct_materiales"],
        ["ID", "Obra", "Contrato", "Mano de obra", "Materiales", "% MO", "% Mat."], "rlrrrrr")
    d.openKind = "obra"
    d.openCell = 0
    d.entity = "obra"
    return d
}

function operariosSet(): Dataset {
    let d = new Dataset("Operarios", "/api/operarios",
        ["id", "nombre", "oficio", "rango", "gasto_diario", "estado"],
        ["ID", "Nombre", "Oficio", "Rango", "Gasto/día", "Estado"], "rlllrl")
    d.filterName = "estado"
    d.filterOptions = ["", "activo", "inactivo"]
    d.openKind = "operario"
    d.openCell = 0
    d.entity = "operario"
    return d
}

function planingSet(): Dataset {
    let d = new Dataset("Planing", "/api/planing",
        ["fecha", "obra", "operario", "obra_id", "operario_id", "id"],
        ["Fecha", "Obra", "Operario"], "lll")
    d.dates = true
    d.paged = true
    d.openKind = "obra"
    d.openCell = 3
    d.entity = "planing"
    d.idCell = 5
    return d
}

function materialesSet(): Dataset {
    let d = new Dataset("Materiales", "/api/materiales",
        ["fecha_iso", "obra", "descripcion", "unidades", "unidad", "precio", "total", "estado", "obra_id", "id"],
        ["Fecha", "Obra", "Descripción", "Uds.", "Ud.", "Precio", "Total", "Estado"], "lllrlrrl")
    d.filterName = "estado"
    d.filterOptions = ["", "pedido", "pendiente", "Pendiente", "entregado"]
    d.dates = true
    d.paged = true
    d.openKind = "obra"
    d.openCell = 8
    d.sumCell = 6
    d.entity = "material"
    d.idCell = 9
    return d
}

function tareasSet(): Dataset {
    let d = new Dataset("Tareas", "/api/tareas",
        ["due", "title", "list_title", "status", "notes", "completed", "updated", "id"],
        ["Vence", "Título", "Lista", "Estado"], "llll")
    d.filterName = "status"
    d.filterOptions = ["", "needsAction", "completed"]
    d.openKind = "tarea"
    d.openCell = 7
    d.entity = "tarea"
    d.idCell = 7
    return d
}

function obraPlaningSet(id: string): Dataset {
    let d = new Dataset("Planing", "/api/obras/" + id + "/planing",
        ["fecha", "operario", "operario_id", "id"], ["Fecha", "Operario"], "ll")
    d.dates = true
    d.openKind = "operario"
    d.openCell = 2
    d.entity = "planing"
    d.idCell = 3
    return d
}

function obraMaterialesSet(id: string): Dataset {
    let d = new Dataset("Materiales", "/api/obras/" + id + "/materiales",
        ["fecha_iso", "descripcion", "unidades", "unidad", "precio", "total", "estado", "id"],
        ["Fecha", "Descripción", "Uds.", "Ud.", "Precio", "Total", "Estado"], "llrlrrl")
    d.filterName = "estado"
    d.filterOptions = ["", "pedido", "pendiente", "Pendiente", "entregado"]
    d.sumCell = 5
    d.entity = "material"
    d.idCell = 7
    return d
}

function operarioPlaningSet(id: string): Dataset {
    let d = new Dataset("Planing", "/api/operarios/" + id + "/planing",
        ["fecha", "obra", "obra_id", "id"], ["Fecha", "Obra"], "ll")
    d.dates = true
    d.openKind = "obra"
    d.openCell = 2
    d.entity = "planing"
    d.idCell = 3
    return d
}

// ─── Estado de la aplicación ─────────────────────────────────────────────
//
// En el modo React de easy-tui el estado que sobrevive entre renders vive en
// hooks (useState/useText/useToggle) o en variables de nivel superior: los
// datos descargados van aquí y la navegación de la UI en hooks.

const MAIN_LABELS: string[] = ["Obras", "Resumen", "Operarios", "Planing", "Materiales", "Tareas"]
const MAIN_COUNT: number = 6
/** Huecos de hook reservados para las tablas: 6 principales + 2 de la ficha. */
const TABLE_SLOTS: number = 8

const OBRA_FIELDS: string[] = ["id", "nombre", "estado", "valor_contrato", "fecha_inicio", "fecha_fin", "dias_estimados", "presupuesto_mano_obra", "total_mano_obra", "total_materiales"]
const OBRA_LABELS: string[] = ["ID", "Nombre", "Estado", "Contrato", "Inicio", "Fin", "Días estimados", "Presup. mano obra", "Total mano obra", "Total materiales"]
const OPERARIO_FIELDS: string[] = ["id", "nombre", "oficio", "rango", "gasto_diario", "estado"]
const OPERARIO_LABELS: string[] = ["ID", "Nombre", "Oficio", "Rango", "Gasto diario", "Estado"]
const TAREA_FIELDS: string[] = ["title", "list_title", "status", "due", "completed", "updated"]
const TAREA_LABELS: string[] = ["Título", "Lista", "Estado", "Vence", "Completada", "Actualizada"]

/** "root@1.2.3.4" → "http://1.2.3.4:8080"; respeta esquema y puerto si vienen. */
function toBaseUrl(target: string): string {
    let t = target.trim()
    if (t == "") { t = DEFAULT_HOST }
    let scheme = "http://"
    const sep = t.indexOf("://")
    if (sep >= 0) {
        scheme = t.slice(0, sep + 3)
        t = t.slice(sep + 3)
    }
    const at = t.lastIndexOf("@")
    if (at >= 0) { t = t.slice(at + 1) }
    while (t.endsWith("/")) { t = t.slice(0, t.length - 1) }
    if (t.indexOf(":") < 0) { t = t + ":" + DEFAULT_PORT }
    return scheme + t
}

function serverFromEnv(): string {
    const env = process.env
    const v = env["server"]
    return v === undefined ? "" : v
}

const base: string = toBaseUrl(argumentCount() > 1 ? argument(1) : serverFromEnv())

/** 0..5 = pestañas principales; 6.. = tablas de la ficha abierta. */
let sets: Dataset[] = [obrasSet(), resumenSet(), operariosSet(), planingSet(), materialesSet(), tareasSet()]

let health: string = ""
let healthOk: boolean = false

// Cargas pendientes: se pinta primero "Cargando…" y se descarga en el
// siguiente frame (las peticiones son síncronas).
let pending: number = 0
let pendingHealth: boolean = true
let pendingDetail: boolean = false
let pendingShown: boolean = false

// Ficha abierta
let detailOpen: boolean = false
let detailKind: string = ""
let detailId: string = ""
let detailTitle: string = ""
let detailSection: string = ""
let detailPairs: string[][] = []
let detailNotes: string = ""
let detailError: string = ""
let detailPctMo: number = -1
let detailPctMat: number = -1
let detailObjMo: number = 0
let detailObjMat: number = 0
let subLabels: string[] = []

function requestLoad(i: number): void {
    if (i < 0 || i >= sets.length) { return }
    sets[i].loading = true
    pending = i
    pendingShown = false
    requestRender()
}

function ensureLoaded(i: number): void {
    if (i >= 0 && i < sets.length && !sets[i].loaded) { requestLoad(i) }
}

function checkHealth(): void {
    const f = httpGet(base + "/api/health")
    if (!f.ok) {
        healthOk = false
        health = f.error
        return
    }
    healthOk = true
    health = "conectado"
    const p = parse(f.body)
    if (p.isOk()) {
        const v = p.value()
        health = cellFor("obras", objectGet(v, "obras")) + " obras · " + cellFor("planing", objectGet(v, "planing")) + " asignaciones"
    }
}

function openDetail(kind: string, id: string, row: constRef<string[]>, section: string): void {
    if (kind == "" || (kind != "tarea" && id == "")) { return }
    detailOpen = true
    detailKind = kind
    detailId = id
    detailSection = section
    detailPairs = []
    detailNotes = ""
    detailError = ""
    detailPctMo = -1
    detailPctMat = -1
    while (sets.length > MAIN_COUNT) { sets.pop() }
    if (kind == "obra") {
        detailTitle = "Obra " + id
        sets.push(obraPlaningSet(id))
        sets.push(obraMaterialesSet(id))
        subLabels = ["Planing", "Materiales"]
        pendingDetail = true
        requestLoad(MAIN_COUNT)
    } else if (kind == "operario") {
        detailTitle = "Operario " + id
        sets.push(operarioPlaningSet(id))
        subLabels = ["Planing"]
        pendingDetail = true
        requestLoad(MAIN_COUNT)
    } else {
        // Tarea: se pinta ya con la fila y se recarga de la API (para ver los cambios al editarla).
        subLabels = []
        detailTitle = row.length > 1 ? row[1] : "Tarea"
        detailPairs = [["Título", row[1]], ["Lista", row[2]], ["Estado", row[3]], ["Vence", row[0]], ["Completada", row[5]], ["Actualizada", row[6]]]
        detailNotes = row[4]
        pendingDetail = true
        pendingShown = false
    }
    requestRender()
}

function loadDetail(): void {
    pendingDetail = false
    const path = detailKind == "obra" ? "/api/obras/" : (detailKind == "tarea" ? "/api/tareas/" : "/api/operarios/")
    const f = httpGet(base + path + detailId)
    if (!f.ok) { detailError = f.error; return }
    const p = parse(f.body)
    if (!p.isOk()) { detailError = "respuesta no válida"; return }
    const v = p.value()
    let pairs: string[][] = []
    if (detailKind == "obra") {
        for (let i = 0; i < OBRA_FIELDS.length; i++) {
            pairs.push([OBRA_LABELS[i], cellFor(OBRA_FIELDS[i], objectGet(v, OBRA_FIELDS[i]))])
        }
        const mo = objectGet(v, "pct_mano_obra")
        const mat = objectGet(v, "pct_materiales")
        const omo = objectGet(v, "porcentaje_mano_obra")
        const omat = objectGet(v, "porcentaje_materiales")
        detailPctMo = isNumber(mo) ? asNumber(mo) : -1
        detailPctMat = isNumber(mat) ? asNumber(mat) : -1
        detailObjMo = isNumber(omo) ? asNumber(omo) : 0
        detailObjMat = isNumber(omat) ? asNumber(omat) : 0
    } else if (detailKind == "tarea") {
        for (let i = 0; i < TAREA_FIELDS.length; i++) {
            pairs.push([TAREA_LABELS[i], cellFor(TAREA_FIELDS[i], objectGet(v, TAREA_FIELDS[i]))])
        }
        detailNotes = cellFor("notes", objectGet(v, "notes"))
        detailTitle = cellFor("title", objectGet(v, "title"))
        detailPairs = pairs
        return
    } else {
        for (let i = 0; i < OPERARIO_FIELDS.length; i++) {
            pairs.push([OPERARIO_LABELS[i], cellFor(OPERARIO_FIELDS[i], objectGet(v, OPERARIO_FIELDS[i]))])
        }
    }
    detailTitle = cellFor("nombre", objectGet(v, "nombre"))
    detailPairs = pairs
}

function closeDetail(): void {
    detailOpen = false
    subLabels = []
    while (sets.length > MAIN_COUNT) { sets.pop() }
    if (pending >= MAIN_COUNT) { pending = -1 }
    pendingDetail = false
    requestRender()
}

/** Hace las descargas pendientes. Se llama al principio del render. */
function runPending(): void {
    if (pending < 0 && !pendingHealth && !pendingDetail) { return }
    if (!pendingShown) {
        // Primer frame: se pinta "Cargando…"; el siguiente tick descarga.
        pendingShown = true
        useAnimation()
        return
    }
    if (pendingHealth) {
        pendingHealth = false
        checkHealth()
    }
    if (pendingDetail) { loadDetail() }
    if (pending >= 0) {
        const i = pending
        pending = -1
        if (i < sets.length) { sets[i].load(base) }
    }
}

// ─── Acciones sobre la tabla visible ─────────────────────────────────────

function cycleFilter(i: number, delta: number): void {
    if (i < 0 || sets[i].filterName == "") { return }
    const n = sets[i].filterOptions.length
    sets[i].filterIndex = (sets[i].filterIndex + delta + n) % n
    sets[i].offset = 0
    requestLoad(i)
}

function applyPreset(i: number, preset: number): void {
    if (i < 0 || !sets[i].dates) { return }
    const r = presetRange(preset)
    sets[i].datePreset = preset
    sets[i].desde = r[0]
    sets[i].hasta = r[1]
    sets[i].offset = 0
    requestLoad(i)
}

function cyclePreset(i: number, delta: number): void {
    if (i < 0 || !sets[i].dates) { return }
    const n = DATE_PRESETS.length
    const from = sets[i].datePreset < 0 ? 0 : sets[i].datePreset
    applyPreset(i, (from + delta + n) % n)
}

function clearFilters(i: number): void {
    if (i < 0) { return }
    sets[i].filterIndex = 0
    sets[i].datePreset = 0
    sets[i].query = ""
    sets[i].desde = ""
    sets[i].hasta = ""
    sets[i].offset = 0
    requestLoad(i)
}

function changePage(i: number, delta: number): void {
    if (i < 0 || !sets[i].paged) { return }
    if (delta > 0 && sets[i].rows.length < PAGE_SIZE) { return }
    if (delta < 0 && sets[i].offset == 0) { return }
    sets[i].offset = Math.max(0, sets[i].offset + delta * PAGE_SIZE)
    requestLoad(i)
}

function reload(i: number): void {
    pendingHealth = true
    if (i >= 0) { requestLoad(i) } else { pendingShown = false; requestRender() }
}

// ─── Alta, modificación y baja ───────────────────────────────────────────
//
// Un formulario genérico: cada entidad define sus campos. Los valores se
// editan como texto y se validan/convierten al guardar. Obra y operario se
// escriben por id o por parte del nombre y se resuelven con una lista que
// se descarga al abrir el formulario.

class FormField {
    key: string
    label: string
    /** text | num | int | date | obra | operario | choice */
    kind: string
    required: boolean
    options: string[] = []
    /** Valor que se guarda por cada opción (vacío = la propia opción). */
    optionValues: string[] = []
    /** Clave de la que se lee el valor al editar (si no, `key`). */
    readKey: string = ""
    /** Solo en el alta (el id de la obra). */
    addOnly: boolean = false

    constructor(key: string, label: string, kind: string, required: boolean) {
        this.key = key
        this.label = label
        this.kind = kind
        this.required = required
    }
}

function choiceField(key: string, label: string, options: string[]): FormField {
    let f = new FormField(key, label, "choice", false)
    f.options = options
    return f
}

/** Valores que guarda un campo de opciones. */
function choiceValues(f: constRef<FormField>): string[] {
    return f.optionValues.length > 0 ? f.optionValues : f.options
}

function entityFields(entity: string): FormField[] {
    let out: FormField[] = []
    if (entity == "obra") {
        let id = new FormField("id", "ID (vacío = auto)", "int", false)
        id.addOnly = true
        out.push(id)
        out.push(new FormField("nombre", "Nombre", "text", true))
        out.push(choiceField("estado", "Estado", ["activa", "inactiva", "terminada"]))
        out.push(new FormField("valor_contrato", "Contrato (€)", "num", false))
        out.push(new FormField("fecha_inicio", "Inicio", "date", false))
        out.push(new FormField("fecha_fin", "Fin", "date", false))
        out.push(new FormField("dias_estimados", "Días estimados", "int", false))
        out.push(new FormField("presupuesto_mano_obra", "Presup. mano obra", "num", false))
        out.push(new FormField("porcentaje_mano_obra", "% objetivo MO", "num", false))
        out.push(new FormField("porcentaje_materiales", "% objetivo mat.", "num", false))
    } else if (entity == "operario") {
        out.push(new FormField("nombre", "Nombre", "text", true))
        out.push(new FormField("oficio", "Oficio", "text", false))
        out.push(new FormField("rango", "Rango", "text", false))
        out.push(new FormField("gasto_diario", "Gasto diario (€)", "num", false))
        out.push(choiceField("estado", "Estado", ["activo", "inactivo"]))
    } else if (entity == "planing") {
        out.push(new FormField("fecha", "Fecha", "date", true))
        out.push(new FormField("obra_id", "Obra", "obra", true))
        out.push(new FormField("operario_id", "Operario", "operario", true))
    } else if (entity == "material") {
        let fecha = new FormField("fecha", "Fecha", "date", true)
        fecha.readKey = "fecha_iso"
        out.push(fecha)
        out.push(new FormField("obra_id", "Obra", "obra", true))
        out.push(new FormField("descripcion", "Descripción", "text", true))
        out.push(new FormField("unidades", "Unidades", "num", true))
        out.push(new FormField("unidad", "Unidad", "text", true))
        out.push(new FormField("precio", "Precio (€)", "num", true))
        out.push(choiceField("estado", "Estado", ["pedido", "pendiente", "entregado"]))
    } else if (entity == "tarea") {
        out.push(new FormField("title", "Título", "text", true))
        let lista = new FormField("list_id", "Lista", "lista", true)
        lista.readKey = "list_title"
        out.push(lista)
        let st = choiceField("status", "Estado", ["pendiente", "completada"])
        st.optionValues = ["needsAction", "completed"]
        out.push(st)
        out.push(new FormField("due", "Vence", "date", false))
        out.push(new FormField("notes", "Notas (\\n=salto)", "notes", false))
    }
    return out
}

function entityPath(entity: string): string {
    if (entity == "obra") { return "/api/obras" }
    if (entity == "operario") { return "/api/operarios" }
    if (entity == "planing") { return "/api/planing" }
    if (entity == "tarea") { return "/api/tareas" }
    return "/api/materiales"
}

/** "Nueva obra", "Nuevo operario"… */
function newTitle(entity: string): string {
    return (entity == "obra" || entity == "planing" || entity == "tarea" ? "Nueva " : "Nuevo ") + entityName(entity)
}

function entityName(entity: string): string {
    if (entity == "obra") { return "obra" }
    if (entity == "operario") { return "operario" }
    if (entity == "planing") { return "asignación" }
    if (entity == "tarea") { return "tarea" }
    return "material"
}

// Formulario abierto
let formOpen: boolean = false
let formEntity: string = ""
let formId: string = ""
let formFields: FormField[] = []
let formValues: string[] = []
let formError: string = ""
let formMessage: string = ""

// Listas para resolver obra/operario por id o nombre: [id, nombre]
let obraLookup: string[][] = []
let operarioLookup: string[][] = []
/** Listas de tareas: [list_id, list_title] */
let listaLookup: string[][] = []

// Confirmación de borrado
let confirmOpen: boolean = false
let confirmEntity: string = ""
let confirmId: string = ""
let confirmText: string = ""
let confirmError: string = ""

/** Fila resaltada en la tabla visible (la rellena DataTable en cada render). */
let selRow: string[] = []

function setSelRow(row: string[]): void {
    selRow = row
}

function setFormValue(i: number, v: string): void {
    if (i >= 0 && i < formValues.length) { formValues[i] = v }
    requestRender()
}

function needsLookups(fields: constRef<FormField[]>): boolean {
    for (let i = 0; i < fields.length; i++) {
        if (fields[i].kind == "obra" || fields[i].kind == "operario" || fields[i].kind == "lista") { return true }
    }
    return false
}

function loadLookups(fields: constRef<FormField[]>): string {
    let lists = false
    for (let i = 0; i < fields.length; i++) {
        if (fields[i].kind == "lista") { lists = true }
    }
    if (lists) {
        const l = fetchRows(base + "/api/listas", ["list_id", "list_title"])
        if (l.error != "") { return l.error }
        listaLookup = l.rows
        return ""
    }
    const o = fetchRows(base + "/api/obras", ["id", "nombre"])
    if (o.error != "") { return o.error }
    const p = fetchRows(base + "/api/operarios", ["id", "nombre"])
    if (p.error != "") { return p.error }
    obraLookup = o.rows
    operarioLookup = p.rows
    return ""
}

/** Número decimal: signo opcional, dígitos y como mucho un separador ("12", "-3.5", "4,75"). */
function isNumberText(text: string): boolean {
    let digits = 0
    let seps = 0
    for (let i = 0; i < text.length; i++) {
        const c = text.charCodeAt(i)
        if (c >= 48 && c <= 57) { digits++ }
        else if (c == 46 || c == 44) { seps++; if (seps > 1) { return false } }
        else if (!(c == 45 && i == 0)) { return false }
    }
    return digits > 0
}

function isAllDigits(text: string): boolean {
    if (text.length == 0) { return false }
    for (let i = 0; i < text.length; i++) {
        const c = text.charCodeAt(i)
        if (c < 48 || c > 57) { return false }
    }
    return true
}

/** Coincidencias de `text` en una lista [id, nombre]: id exacto o todas las palabras en el nombre. */
function lookupMatches(list: constRef<string[][]>, text: string): string[][] {
    const q = text.trim().toLowerCase()
    let out: string[][] = []
    if (q == "") { return out }
    if (isAllDigits(q)) {
        for (let i = 0; i < list.length; i++) {
            if (list[i][0] == q) { out.push(list[i]); return out }
        }
    }
    const words = q.split(" ")
    for (let i = 0; i < list.length; i++) {
        const name = list[i][1].toLowerCase()
        let ok = true
        for (let w = 0; w < words.length; w++) {
            if (words[w] != "" && !name.includes(words[w])) { ok = false; break }
        }
        if (ok) {
            // Un nombre idéntico gana a los parciales.
            if (name == q) { out = [list[i]]; return out }
            out.push(list[i])
        }
    }
    return out
}

function lookupFor(kind: string): string[][] {
    if (kind == "lista") { return listaLookup }
    return kind == "obra" ? obraLookup : operarioLookup
}

/** Texto bajo un campo de obra/operario: a quién apunta ahora. */
function lookupHint(kind: string, text: string): string {
    const t = theme()
    if (text.trim() == "") { return tui.muted(kind == "lista" ? "parte del nombre de la lista" : "id o parte del nombre") }
    const m = lookupMatches(lookupFor(kind), text)
    if (m.length == 0) { return tui.text("sin coincidencias", { color: t.danger }) }
    if (m.length == 1) { return tui.text("→ " + (kind == "lista" ? "" : m[0][0] + " · ") + m[0][1], { color: t.success }) }
    let names: string[] = []
    for (let i = 0; i < m.length && i < 3; i++) { names.push(m[i][1]) }
    return tui.text(numberToString(m.length) + " coincidencias: " + names.join(", ") + (m.length > 3 ? "…" : ""), { color: t.warning })
}

/** Abre el formulario. `id` == "" es un alta; si no, carga el registro. */
function openForm(entity: string, id: string): void {
    if (entity == "") { return }
    let fields: FormField[] = []
    const all = entityFields(entity)
    for (let i = 0; i < all.length; i++) {
        if (!(all[i].addOnly && id != "")) { fields.push(all[i]) }
    }
    let values: string[] = []
    for (let i = 0; i < fields.length; i++) { values.push("") }
    formError = ""
    formMessage = ""
    if (needsLookups(fields)) {
        const e = loadLookups(fields)
        if (e != "") { formError = e }
    }
    if (id != "") {
        const f = httpGet(base + entityPath(entity) + "/" + id)
        if (!f.ok) {
            formError = f.error
        } else {
            const p = parse(f.body)
            if (p.isOk()) {
                const v = p.value()
                for (let i = 0; i < fields.length; i++) {
                    const k = fields[i].readKey != "" ? fields[i].readKey : fields[i].key
                    values[i] = rawText(objectGet(v, k))
                    if (fields[i].kind == "date" && values[i].length > 10) { values[i] = values[i].slice(0, 10) }
                    // El campo es de una línea: los saltos se editan como "\n".
                    if (fields[i].kind == "notes") { values[i] = values[i].replaceAll("\n", "\\n") }
                }
            } else {
                formError = "respuesta no válida"
            }
        }
    } else {
        // Valores iniciales del alta: hoy, la obra/operario de la ficha abierta…
        for (let i = 0; i < fields.length; i++) {
            const f = fields[i]
            if (f.kind == "date" && f.required) { values[i] = today() }
            if (f.kind == "choice") { values[i] = choiceValues(f)[0] }
            if (f.key == "unidad") { values[i] = "ud" }
            if (f.kind == "lista") { values[i] = "Mis tareas" }
            if (detailOpen && f.kind == detailKind) { values[i] = detailId }
        }
    }
    // Un estado que no está en la lista (datos antiguos) se añade como opción.
    for (let i = 0; i < fields.length; i++) {
        if (fields[i].kind == "choice" && values[i] != "" && choiceValues(fields[i]).indexOf(values[i]) < 0) {
            if (fields[i].optionValues.length > 0) { fields[i].optionValues.push(values[i]) }
            fields[i].options.push(values[i])
        }
    }
    formEntity = entity
    formId = id
    formFields = fields
    formValues = values
    formOpen = true
    requestRender()
}

function closeForm(): void {
    formOpen = false
    formFields = []
    formValues = []
    requestRender()
}

/** Valida el formulario y devuelve el cuerpo JSON ("" si hay error: ver formError). */
function formBody(): string {
    let parts: string[] = []
    for (let i = 0; i < formFields.length; i++) {
        const f = formFields[i]
        const raw = formValues[i].trim()
        const name = "«" + f.label + "»"
        let lit = "null"
        if (raw == "") {
            if (f.required) { formError = name + " es obligatorio"; return "" }
        } else if (f.kind == "num" || f.kind == "int") {
            const n = parseFloat(raw.replaceAll(",", "."))
            if (!isNumberText(raw) || isNaN(n)) { formError = name + " debe ser un número"; return "" }
            if (f.kind == "int" && !isInteger(n)) { formError = name + " debe ser un número entero"; return "" }
            lit = numberToString(n)
        } else if (f.kind == "date") {
            if (!isDate(raw)) { formError = name + " debe tener formato AAAA-MM-DD"; return "" }
            lit = JSON.stringify(raw)
        } else if (f.kind == "obra" || f.kind == "operario" || f.kind == "lista") {
            const m = lookupMatches(lookupFor(f.kind), raw)
            if (m.length != 1) {
                formError = name + (m.length == 0 ? ": no hay ninguna que coincida" : ": hay " + numberToString(m.length) + " coincidencias, concreta más")
                return ""
            }
            lit = f.kind == "lista" ? JSON.stringify(m[0][0]) : m[0][0]
        } else if (f.kind == "notes") {
            lit = JSON.stringify(raw.replaceAll("\\n", "\n"))
        } else {
            lit = JSON.stringify(raw)
        }
        parts.push(JSON.stringify(f.key) + ":" + lit)
    }
    return "{" + parts.join(",") + "}"
}

/** Tras escribir: recarga la tabla visible y marca el resto como pendiente. */
function afterWrite(cur: number): void {
    for (let i = 0; i < sets.length; i++) {
        if (i != cur) { sets[i].loaded = false }
    }
    pendingHealth = true
    if (detailOpen) { pendingDetail = true }
    if (cur >= 0) { requestLoad(cur) } else { pendingShown = false; requestRender() }
}

function submitForm(cur: number): void {
    formError = ""
    const body = formBody()
    if (body == "") { requestRender(); return }
    const url = base + entityPath(formEntity) + (formId != "" ? "/" + formId : "")
    const f = httpSend(formId != "" ? "PUT" : "POST", url, body)
    if (!f.ok) { formError = f.error; requestRender(); return }
    closeForm()
    afterWrite(cur)
}

function openConfirm(entity: string, id: string, text: string): void {
    if (entity == "" || id == "") { return }
    confirmEntity = entity
    confirmId = id
    confirmText = text
    confirmError = ""
    confirmOpen = true
    requestRender()
}

function closeConfirm(): void {
    confirmOpen = false
    requestRender()
}

function doDelete(cur: number): void {
    const f = httpSend("DELETE", base + entityPath(confirmEntity) + "/" + confirmId, "")
    if (!f.ok) { confirmError = f.error; requestRender(); return }
    closeConfirm()
    afterWrite(cur)
}

/** Resumen legible de la fila para la confirmación de borrado. */
function rowSummary(i: number, row: constRef<string[]>): string {
    let parts: string[] = []
    for (let c = 0; c < sets[i].columns.length && c < row.length; c++) {
        if (row[c] != "") { parts.push(row[c]) }
    }
    return parts.join(" · ")
}

// ─── Componentes ─────────────────────────────────────────────────────────

function TopBar(width: number): string[] {
    const status = health == "" ? tui.muted("comprobando…") : (healthOk ? tui.tag(health, "success") : tui.tag(health, "danger"))
    return Header({ title: "Planing", right: status + "  " + tui.muted(base), width: width })
}

function TabStrip(labels: string[], active: number, width: number): string[] {
    let m = new tui.Tabs(labels)
    m.active = active
    return m.view(width, true)
}

function Hints(i: number, inDetail: boolean, width: number): string[] {
    let h: string[][] = []
    if (inDetail) {
        h.push(["esc", "volver"])
        if (detailKind == "obra" || detailKind == "operario" || detailKind == "tarea") { h.push(["E", "editar ficha"]) }
        if (subLabels.length > 1) { h.push(["←→", "pestaña"]) }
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

/**
 * Las tablas guardan su selección y orden según el orden de los hooks, así
 * que cada conjunto de datos ocupa siempre el mismo hueco: se reservan
 * TABLE_SLOTS huecos y solo el de la tabla visible se dibuja con Table().
 */
function DataTable(i: number, slotIndex: number, width: number, height: number, hidden: boolean): string[] {
    for (let s = 0; s < slotIndex; s++) { useSlot() }
    const inner = width - 4
    const bodyH = Math.max(3, height - 2)
    let content: string[] = []
    let tableShown = false
    if (!hidden) { selRow = [] }
    if (hidden) {
        content = Center({ width: inner, height: bodyH }, Muted("…"))
    } else if (sets[i].loading) {
        content = Center({ width: inner, height: bodyH }, Text("⠿ Cargando…", { color: theme().primary }))
    } else if (sets[i].error != "") {
        content = Alert({ message: sets[i].error, width: inner, variant: "danger", title: "No se pudieron cargar los datos" })
    } else if (sets[i].visibleRows().length == 0) {
        const msg = sets[i].rows.length > 0 ? "Nada coincide con «" + sets[i].query.trim() + "»" : "Sin resultados"
        content = Center({ width: inner, height: bodyH }, Muted(msg))
    } else {
        const kind = sets[i].openKind
        const cell = sets[i].openCell
        const section = sets[i].title
        content = Table({
            columns: sets[i].columns, rows: sets[i].visibleRows(), width: inner, height: bodyH,
            onActivate: (row: string[]) => {
                const id = cell < row.length ? row[cell] : ""
                openDetail(kind, id, row, section)
            },
            onHighlight: (row: string[]) => { setSelRow(row) }
        })
        tableShown = true
    }
    if (!tableShown) { useSlot() }
    for (let s = slotIndex + 1; s < TABLE_SLOTS; s++) { useSlot() }
    const shown = sets[i].visibleRows().length
    const footer = shown != sets[i].rows.length ? numberToString(shown) + " de " + numberToString(sets[i].rows.length) + " filas" : numberToString(shown) + " filas"
    return Box({ width: width, height: height, title: sets[i].title, focused: !hidden, footer: footer }, content)
}

function InfoPanel(width: number, height: number): string[] {
    const inner = width - 4
    let content: string[] = []
    if (detailError != "") {
        content = Alert({ message: detailError, width: inner, variant: "danger", title: "Error" })
    } else if (detailPairs.length == 0) {
        content = Muted("Cargando…")
    } else {
        content = KeyValue({ pairs: detailPairs, width: inner })
        if (detailKind == "obra" && detailPctMo >= 0) {
            const moBad = detailObjMo > 0 && detailPctMo > detailObjMo
            const matBad = detailObjMat > 0 && detailPctMat > detailObjMat
            content = Column({ gap: 0 }, content,
                [""],
                Text("Coste sobre contrato", { bold: true }),
                Muted("Mano de obra: " + toFixed(detailPctMo, 1) + "% (objetivo " + toFixed(detailObjMo, 0) + "%)"),
                ProgressBar({ value: Math.min(1, detailPctMo / 100), width: inner, variant: moBad ? "danger" : "success" }),
                Muted("Materiales: " + toFixed(detailPctMat, 1) + "% (objetivo " + toFixed(detailObjMat, 0) + "%)"),
                ProgressBar({ value: Math.min(1, detailPctMat / 100), width: inner, variant: matBad ? "danger" : "success" }))
        }
        if (detailKind == "tarea") {
            const notes = detailNotes == "" ? Muted("(sin notas)") : Paragraph({ value: detailNotes, width: inner })
            content = Column({ gap: 0 }, content, [""], Text("Notas", { bold: true }), notes)
        }
    }
    return Box({ width: width, height: height, title: "Ficha" }, content)
}

/**
 * Barra de búsqueda + pastillas. Mientras se busca, el TextInput se dibuja
 * antes que la tabla, así que es el primer enfocable y recibe las teclas;
 * si no, se reserva su hueco con useSlot() y se pinta solo el texto.
 */
function SearchBar(i: number, width: number, searching: boolean, onDone: () => void): string[] {
    const t = theme()
    const fieldW = Math.max(16, Math.min(36, Math.floor(width / 3)))
    let field = ""
    if (i < 0) {
        useSlot()
        return [""]
    }
    if (searching) {
        const done = (v: string) => { onDone() }
        field = TextInput({ value: sets[i].query, onChange: (v: string) => { sets[i].query = v; requestRender() }, width: fieldW - 3, placeholder: "buscar…", onSubmit: done })[0]
        field = tui.text(" ⌕ ", { color: t.primary, bold: true }) + field
    } else {
        useSlot()
        const q = sets[i].query
        const shown = q == "" ? tui.muted("/ buscar…") : tui.text(q, { color: t.accent, bold: true })
        field = tui.text(" ⌕ ", { color: q == "" ? t.subtle : t.accent }) + tui.fitWidth(shown, fieldW - 3)
    }
    const pills = sets[i].pillsLine()
    const one = tui.fitWidth(field, fieldW) + "  " + pills
    // Si no caben en una línea, las pastillas bajan a la siguiente.
    if (tui.visibleWidth(one) <= width) { return [one] }
    return [field, " " + pills]
}

function DatesDialog(desde: string, setDesde: (v: string) => void, hasta: string, setHasta: (v: string) => void, error: string, onApply: () => void): string[] {
    const apply = (v: string) => { onApply() }
    const msg = error != "" ? Text(error, { color: theme().danger }) : Muted("Vacío = sin límite")
    return tui.modal(Column({ gap: 0 },
        TextInput({ value: desde, onChange: setDesde, width: 32, placeholder: "AAAA-MM-DD", label: "Desde", maxLength: 10, onSubmit: apply }),
        TextInput({ value: hasta, onChange: setHasta, width: 32, placeholder: "AAAA-MM-DD", label: "Hasta", maxLength: 10, onSubmit: apply }),
        msg,
        KeyHints({ hints: [["tab/↑↓", "campo"], ["⏎", "aplicar"], ["esc", "cancelar"]] })
    ), { title: "Filtrar por fechas", width: 46 })
}

/**
 * Formulario de alta/edición. Sus campos son los últimos hooks del render,
 * así que su número puede variar según la entidad.
 */
function FormDialog(cur: number, width: number): string[] {
    const t = theme()
    const w = Math.max(40, Math.min(72, width - 4))
    const inner = w - 6
    const labelW = 20
    const fieldW = inner - labelW - 2
    const submit = (v: string) => { submitForm(cur) }
    let rows: string[][] = []
    for (let k = 0; k < formFields.length; k++) {
        const f = formFields[k]
        const idx = k
        const mark = f.required ? tui.text("*", { color: t.danger }) : " "
        if (f.kind == "choice") {
            const opts = f.options
            const vals = choiceValues(f)
            const sel = Math.max(0, vals.indexOf(formValues[k]))
            rows.push(Select({ label: tui.fitWidth(f.label, labelW - 3) + mark, options: opts, selected: sel, width: inner,
                onChange: (n: number) => { setFormValue(idx, vals[n]) } }))
        } else {
            const ph = f.kind == "date" ? "AAAA-MM-DD" : (f.kind == "num" || f.kind == "int" ? "0" : "")
            const input = TextInput({ value: formValues[k], width: fieldW, placeholder: ph, onSubmit: submit,
                onChange: (v: string) => { setFormValue(idx, v) } })
            rows.push(["  " + tui.text(tui.fitWidth(f.label, labelW - 3), { color: t.muted }) + mark + " " + input[0]])
            if (f.kind == "obra" || f.kind == "operario" || f.kind == "lista") {
                rows.push([" ".repeat(labelW + 1) + tui.fitWidth(lookupHint(f.kind, formValues[k]), fieldW)])
            }
        }
    }
    rows.push([""])
    rows.push(formError != "" ? Text(formError, { color: t.danger }) : Muted("* obligatorio · los números admiten coma decimal"))
    rows.push(KeyHints({ hints: [["tab/↑↓", "campo"], ["⏎", "guardar"], ["esc", "cancelar"]] }))
    const title = formId != "" ? "Editar " + entityName(formEntity) + " " + formId : newTitle(formEntity)
    return tui.modal(Column({ gap: 0 }, ...rows), { title: title, width: w })
}

function ConfirmDialog(width: number): string[] {
    const t = theme()
    const w = Math.max(40, Math.min(64, width - 4))
    let body: string[][] = []
    body.push(Text("¿Borrar " + entityName(confirmEntity) + " " + confirmId + "?", { bold: true }))
    body.push(Paragraph({ value: confirmText, width: w - 6 }))
    body.push([""])
    if (confirmError != "") { body.push(Paragraph({ value: confirmError, width: w - 6, color: t.danger })) }
    body.push(KeyHints({ hints: [["s/⏎", "borrar"], ["n/esc", "cancelar"]] }))
    return tui.modal(Column({ gap: 0 }, ...body), { title: "Borrar", width: w, variant: "danger" })
}

function App(): string[] {
    // Hooks (siempre en el mismo orden).
    const [tab, setTab] = useState(0)
    const [sub, setSub] = useState(0)
    const [modal, setModal] = useToggle(false)
    const [desde, setDesde] = useText("")
    const [hasta, setHasta] = useText("")
    const [modalError, setModalError] = useText("")
    const [searching, setSearching] = useToggle(false)
    const [width, height] = useTerminalSize()

    runPending()

    const inDetail = detailOpen
    const cur = inDetail ? (subLabels.length > 0 ? MAIN_COUNT + Math.min(sub, subLabels.length - 1) : -1) : tab

    const goTab = (n: number) => {
        if (n < 0 || n >= MAIN_COUNT) { return }
        setTab(n)
        ensureLoaded(n)
    }
    const goSub = (n: number) => {
        if (n < 0 || n >= subLabels.length) { return }
        setSub(n)
        ensureLoaded(MAIN_COUNT + n)
    }
    const applyDates = () => {
        const d = desde.trim()
        const h = hasta.trim()
        if ((d != "" && !isDate(d)) || (h != "" && !isDate(h))) {
            setModalError("Formato AAAA-MM-DD (o vacío)")
            return
        }
        if (cur >= 0) {
            sets[cur].desde = d
            sets[cur].hasta = h
            sets[cur].datePreset = d == "" && h == "" ? 0 : -1
            sets[cur].offset = 0
            requestLoad(cur)
        }
        setModal(false)
    }

    // Atajos. Con un diálogo abierto solo se registran los suyos (useKey no
    // es un hook con hueco, así que puede ir dentro de un if).
    const finishSearch = () => { setSearching(false) }
    const dialog = modal || formOpen || confirmOpen
    useKey("escape", () => {
        if (confirmOpen) { closeConfirm(); return }
        if (formOpen) { closeForm(); return }
        if (modal) { setModal(false); return }
        if (searching) { if (cur >= 0) { sets[cur].query = "" } setSearching(false); return }
        if (cur >= 0 && sets[cur].query != "") { sets[cur].query = ""; requestRender(); return }
        if (detailOpen) { setSub(0); closeDetail(); ensureLoaded(tab) }
    })
    // Con el buscador abierto, ↑/↓ pasan a la tabla (el campo no las usa).
    // En los diálogos no se registran para que muevan el foco entre campos.
    if (searching) {
        useKey("down", () => { setSearching(false) })
        useKey("up", () => { setSearching(false) })
    }
    if (confirmOpen) {
        useKey("s", () => { doDelete(cur) })
        useKey("S", () => { doDelete(cur) })
        useKey("enter", () => { doDelete(cur) })
        useKey("n", () => { closeConfirm() })
    }
    if (!dialog) {
    useKey("/", () => { if (cur >= 0) { setSearching(true) } })
    useKey("a", () => {
        if (cur >= 0 && sets[cur].entity != "") { openForm(sets[cur].entity, "") }
    })
    useKey("e", () => {
        if (cur < 0 || sets[cur].entity == "" || selRow.length == 0) { return }
        const c = sets[cur].idCell
        if (c < selRow.length) { openForm(sets[cur].entity, selRow[c]) }
    })
    useKey("E", () => {
        if (detailOpen && (detailKind == "obra" || detailKind == "operario" || detailKind == "tarea")) { openForm(detailKind, detailId) }
    })
    const askDelete = () => {
        if (cur < 0 || sets[cur].entity == "" || selRow.length == 0) { return }
        const c = sets[cur].idCell
        if (c < selRow.length) { openConfirm(sets[cur].entity, selRow[c], rowSummary(cur, selRow)) }
    }
    useKey("delete", askDelete)
    useKey("D", askDelete)
    useKey("q", () => {
        if (detailOpen) { setSub(0); closeDetail(); ensureLoaded(tab); return }
        exit()
    })
    useKey("left", () => { if (inDetail) { goSub(sub - 1) } else { goTab(tab == 0 ? MAIN_COUNT - 1 : tab - 1) } })
    useKey("right", () => { if (inDetail) { goSub(sub + 1) } else { goTab((tab + 1) % MAIN_COUNT) } })
    useKey("1", () => { if (!inDetail) { goTab(0) } })
    useKey("2", () => { if (!inDetail) { goTab(1) } })
    useKey("3", () => { if (!inDetail) { goTab(2) } })
    useKey("4", () => { if (!inDetail) { goTab(3) } })
    useKey("5", () => { if (!inDetail) { goTab(4) } })
    useKey("6", () => { if (!inDetail) { goTab(5) } })
    useKey("f", () => { cycleFilter(cur, 1) })
    useKey("F", () => { cycleFilter(cur, -1) })
    useKey("p", () => { cyclePreset(cur, 1) })
    useKey("P", () => { cyclePreset(cur, -1) })
    useKey("h", () => { applyPreset(cur, 1) })
    useKey("x", () => { clearFilters(cur) })
    useKey("r", () => { reload(cur) })
    useKey("]", () => { changePage(cur, 1) })
    useKey("[", () => { changePage(cur, -1) })
    useKey("d", () => {
        if (cur < 0 || !sets[cur].dates) { return }
        setDesde(sets[cur].desde)
        setHasta(sets[cur].hasta)
        setModalError("")
        setModal(true)
    })
    }

    // Pantalla
    let screen: string[] = TopBar(width)
    if (!inDetail) {
        tui.append(screen, TabStrip(MAIN_LABELS, tab, width))
        const bar = SearchBar(cur, width, searching, finishSearch)
        tui.append(screen, bar)
        screen.push(sets[cur].statusLine())
        tui.append(screen, DataTable(cur, cur, width, height - 5 - bar.length, dialog))
    } else {
        screen.push(" " + tui.breadcrumb(["Planing", detailSection, detailTitle], width - 2))
        const bodyH = height - 3
        if (cur < 0) {
            tui.append(screen, InfoPanel(width, bodyH))
            useSlot()
            for (let s = 0; s < TABLE_SLOTS; s++) { useSlot() }
        } else {
            const cols = tui.split(width, [2, 3], 1)
            let right: string[] = []
            if (subLabels.length > 1) {
                tui.append(right, TabStrip(subLabels, sub, cols[1]))
            } else {
                tui.append(right, ["", ""])
            }
            const bar = SearchBar(cur, cols[1], searching, finishSearch)
            for (let b = 0; b < bar.length; b++) { right.push(tui.fitWidth(bar[b], cols[1])) }
            right.push(tui.fitWidth(sets[cur].statusLine(), cols[1]))
            tui.append(right, DataTable(cur, cur, cols[1], bodyH - 3 - bar.length, dialog))
            tui.append(screen, Column({}, tui.hstack([InfoPanel(cols[0], bodyH), right], 1)))
        }
    }
    tui.append(screen, Hints(cur, inDetail, width))
    screen = tui.fit(screen, width, height, "left", "top")

    // Diálogos: sus campos son los últimos hooks, así que pueden variar.
    if (modal) {
        screen = tui.showModal(screen, DatesDialog(desde, setDesde, hasta, setHasta, modalError, applyDates), width, height)
    } else if (formOpen) {
        screen = tui.showModal(screen, FormDialog(cur, width), width, height)
    } else if (confirmOpen) {
        screen = tui.showModal(screen, ConfirmDialog(width), width, height)
    }
    return screen
}

mount(App)
