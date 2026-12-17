// Formulario de alta y edición. Obra y operario se escriben por id o por
// parte del nombre y se resuelven con una lista descargada al abrirlo.
import { createStore, getState, setState, resetFocus } from "easy-tui/react"
import { parse, objectGet } from "estatic:json"
import { parseFloat, isInteger, isNaN } from "estatic:number"
import { httpGet, httpSend } from "../api/http"
import { fetchRows } from "../api/rows"
import { rawText } from "../helpers/format"
import { today, isDate } from "../helpers/dates"
import { isNumberText } from "../helpers/validate"
import { lookupMatches } from "../helpers/lookup"
import { FormField, choiceValues, entityFields, entityPath } from "../model/fields"
import { base } from "../config"
import { detail, Detail } from "./detail"
import { afterWrite } from "./writes"

export class Form {
    open: boolean = false
    entity: string = ""
    id: string = ""
    fields: FormField[] = []
    values: string[] = []
    error: string = ""
}

export const form = createStore<Form>(new Form())

// Listas para resolver obra/operario por id o nombre: [id, nombre]
let obraLookup: string[][] = []
let operarioLookup: string[][] = []
/** Listas de tareas: [list_id, list_title] */
let listaLookup: string[][] = []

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

export function lookupFor(kind: string): string[][] {
    if (kind == "lista") { return listaLookup }
    return kind == "obra" ? obraLookup : operarioLookup
}

/** Abre el formulario. `id` == "" es un alta; si no, carga el registro. */
export function openForm(entity: string, id: string): void {
    if (entity == "") { return }
    let fields: FormField[] = []
    const all = entityFields(entity)
    for (let i = 0; i < all.length; i++) {
        if (!(all[i].addOnly && id != "")) { fields.push(all[i]) }
    }
    let values: string[] = []
    for (let i = 0; i < fields.length; i++) { values.push("") }
    let error = ""
    if (needsLookups(fields)) {
        const e = loadLookups(fields)
        if (e != "") { error = e }
    }
    if (id != "") {
        const f = httpGet(base + entityPath(entity) + "/" + id)
        if (!f.ok) {
            error = f.error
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
                error = "respuesta no válida"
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
            const d: Detail = getState(detail)
            if (d.open && f.kind == d.kind) { values[i] = d.id }
        }
    }
    // Un estado que no está en la lista (datos antiguos) se añade como opción.
    for (let i = 0; i < fields.length; i++) {
        if (fields[i].kind == "choice" && values[i] != "" && choiceValues(fields[i]).indexOf(values[i]) < 0) {
            if (fields[i].optionValues.length > 0) { fields[i].optionValues.push(values[i]) }
            fields[i].options.push(values[i])
        }
    }
    let next: Form = new Form()
    next.open = true
    next.entity = entity
    next.id = id
    next.fields = fields
    next.values = values
    next.error = error
    setState(form, next)
    resetFocus()
}

export function closeForm(): void {
    setState(form, new Form())
    resetFocus()
}

export function setFormValue(i: number, v: string): void {
    let next: Form = getState(form)
    if (i >= 0 && i < next.values.length) { next.values[i] = v }
    setState(form, next)
}

class Body {
    json: string = ""
    error: string = ""
}

/** Valida el formulario y devuelve el cuerpo JSON o el error. */
function formBody(current: constRef<Form>): Body {
    let out: Body = new Body()
    let parts: string[] = []
    for (let i = 0; i < current.fields.length; i++) {
        const f = current.fields[i]
        const raw = current.values[i].trim()
        const name = "«" + f.label + "»"
        let lit = "null"
        if (raw == "") {
            if (f.required) { out.error = name + " es obligatorio"; return out }
        } else if (f.kind == "num" || f.kind == "int") {
            const n = parseFloat(raw.replaceAll(",", "."))
            if (!isNumberText(raw) || isNaN(n)) { out.error = name + " debe ser un número"; return out }
            if (f.kind == "int" && !isInteger(n)) { out.error = name + " debe ser un número entero"; return out }
            lit = numberToString(n)
        } else if (f.kind == "date") {
            if (!isDate(raw)) { out.error = name + " debe tener formato AAAA-MM-DD"; return out }
            lit = JSON.stringify(raw)
        } else if (f.kind == "obra" || f.kind == "operario" || f.kind == "lista") {
            const m = lookupMatches(lookupFor(f.kind), raw)
            if (m.length != 1) {
                out.error = name + (m.length == 0 ? ": no hay ninguna que coincida" : ": hay " + numberToString(m.length) + " coincidencias, concreta más")
                return out
            }
            lit = f.kind == "lista" ? JSON.stringify(m[0][0]) : m[0][0]
        } else if (f.kind == "notes") {
            lit = JSON.stringify(raw.replaceAll("\\n", "\n"))
        } else {
            lit = JSON.stringify(raw)
        }
        parts.push(JSON.stringify(f.key) + ":" + lit)
    }
    out.json = "{" + parts.join(",") + "}"
    return out
}

function showError(error: string): void {
    let next: Form = getState(form)
    next.error = error
    setState(form, next)
}

export function submitForm(cur: number): void {
    const current: Form = getState(form)
    const body = formBody(current)
    if (body.error != "") { showError(body.error); return }
    const url = base + entityPath(current.entity) + (current.id != "" ? "/" + current.id : "")
    const f = httpSend(current.id != "" ? "PUT" : "POST", url, body.json)
    if (!f.ok) { showError(f.error); return }
    closeForm()
    afterWrite(cur)
}
