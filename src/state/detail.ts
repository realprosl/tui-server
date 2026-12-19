// Ficha abierta (obra, operario o tarea).
import { createStore, signal } from "easy-tui/tui"
import { parse, objectGet, asNumber, isNumber } from "estatic:json"
import { httpGet } from "../api/http"
import { cellFor } from "../helpers/format"
import { base, MAIN_COUNT } from "../config"
import { enqueue } from "./queue"
import { Dataset } from "../model/dataset"
import { obraPlaningSet, obraMaterialesSet, operarioPlaningSet } from "../model/datasets"
import { setDetailSets, requestLoad } from "./tables"

const OBRA_FIELDS: string[] = ["id", "nombre", "estado", "valor_contrato", "fecha_inicio", "fecha_fin", "dias_estimados", "presupuesto_mano_obra", "total_mano_obra", "total_materiales"]
const OBRA_LABELS: string[] = ["ID", "Nombre", "Estado", "Contrato", "Inicio", "Fin", "Días estimados", "Presup. mano obra", "Total mano obra", "Total materiales"]
const OPERARIO_FIELDS: string[] = ["id", "nombre", "oficio", "rango", "gasto_diario", "estado"]
const OPERARIO_LABELS: string[] = ["ID", "Nombre", "Oficio", "Rango", "Gasto diario", "Estado"]
const TAREA_FIELDS: string[] = ["title", "list_title", "status", "due", "completed", "updated"]
const TAREA_LABELS: string[] = ["Título", "Lista", "Estado", "Vence", "Completada", "Actualizada"]

export class Detail {
    open: boolean = false
    kind: string = ""
    id: string = ""
    title: string = ""
    section: string = ""
    pairs: string[][] = []
    notes: string = ""
    error: string = ""
    pctMo: number = -1
    pctMat: number = -1
    objMo: number = 0
    objMat: number = 0
    /** Pestañas de la ficha. */
    subLabels: string[] = []
}

export const detail = createStore<Detail>(new Detail())
/** Pestaña abierta dentro de la ficha. */
export const sub = signal(0)

export function openDetail(kind: string, id: string, row: constRef<string[]>, section: string): void {
    if (kind == "" || (kind != "tarea" && id == "")) { return }
    let d: Detail = new Detail()
    d.open = true
    d.kind = kind
    d.id = id
    d.section = section
    let tables: rc<Dataset>[] = []
    if (kind == "obra") {
        d.title = `Obra ${id}`
        tables.push(obraPlaningSet(id))
        tables.push(obraMaterialesSet(id))
        d.subLabels = ["Planing", "Materiales"]
    } else if (kind == "operario") {
        d.title = `Operario ${id}`
        tables.push(operarioPlaningSet(id))
        d.subLabels = ["Planing"]
    } else {
        // Tarea: se pinta ya con la fila y se recarga de la API (para ver los cambios al editarla).
        d.title = row.length > 1 ? row[1] : "Tarea"
        d.pairs = [["Título", row[1]], ["Lista", row[2]], ["Estado", row[3]], ["Vence", row[0]], ["Completada", row[5]], ["Actualizada", row[6]]]
        d.notes = row[4]
    }
    const hasTables = tables.length > 0
    setDetailSets(tables)
    sub.set(0)
    detail.set(d)
    requestDetail()
    if (hasTables) { requestLoad(MAIN_COUNT) }
}

/** Descarga la ficha en cuanto se haya pintado lo que hay. */
export function requestDetail(): void { enqueue("ficha", loadDetail) }

function loadDetail(): void {
    let d: Detail = detail.peek()
    if (!d.open) { return }
    const path = d.kind == "obra" ? "/api/obras/" : (d.kind == "tarea" ? "/api/tareas/" : "/api/operarios/")
    const f = httpGet(`${base}${path}${d.id}`)
    if (!f.ok) {
        d.error = f.error
        detail.set(d)
        return
    }
    const p = parse(f.body)
    if (!p.isOk()) {
        d.error = "respuesta no válida"
        detail.set(d)
        return
    }
    const v = p.value()
    let pairs: string[][] = []
    if (d.kind == "obra") {
        for (let i = 0; i < OBRA_FIELDS.length; i++) {
            pairs.push([OBRA_LABELS[i], cellFor(OBRA_FIELDS[i], objectGet(v, OBRA_FIELDS[i]))])
        }
        const mo = objectGet(v, "pct_mano_obra")
        const mat = objectGet(v, "pct_materiales")
        const omo = objectGet(v, "porcentaje_mano_obra")
        const omat = objectGet(v, "porcentaje_materiales")
        d.pctMo = isNumber(mo) ? asNumber(mo) : -1
        d.pctMat = isNumber(mat) ? asNumber(mat) : -1
        d.objMo = isNumber(omo) ? asNumber(omo) : 0
        d.objMat = isNumber(omat) ? asNumber(omat) : 0
        d.title = cellFor("nombre", objectGet(v, "nombre"))
    } else if (d.kind == "tarea") {
        for (let i = 0; i < TAREA_FIELDS.length; i++) {
            pairs.push([TAREA_LABELS[i], cellFor(TAREA_FIELDS[i], objectGet(v, TAREA_FIELDS[i]))])
        }
        d.notes = cellFor("notes", objectGet(v, "notes"))
        d.title = cellFor("title", objectGet(v, "title"))
    } else {
        for (let i = 0; i < OPERARIO_FIELDS.length; i++) {
            pairs.push([OPERARIO_LABELS[i], cellFor(OPERARIO_FIELDS[i], objectGet(v, OPERARIO_FIELDS[i]))])
        }
        d.title = cellFor("nombre", objectGet(v, "nombre"))
    }
    d.pairs = pairs
    detail.set(d)
}

export function closeDetail(): void {
    detail.reset()
    const none: rc<Dataset>[] = []
    setDetailSets(none)
}
