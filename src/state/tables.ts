// Las tablas y lo que se puede hacer con ellas (filtrar, paginar, recargar).
//
// Cada tabla va en su señal: cambiar una solo repinta lo que la enseña. Un
// Dataset se comparte (rc) y se modifica aquí; `changed` avisa.
import { Signal, signal } from "easy-tui/tui"
import { Dataset } from "../model/dataset"
import { obrasSet, resumenSet, operariosSet, planingSet, materialesSet, tareasSet } from "../model/datasets"
import { DATE_PRESETS, presetRange } from "../helpers/dates"
import { base, MAIN_COUNT, PAGE_SIZE } from "../config"
import { enqueue } from "./queue"

function emptySet(): rc<Dataset> {
    const d: rc<Dataset> = new Dataset("", "", [], [], "")
    return d
}

/** 0..5 = pestañas principales; 6 y 7 = tablas de la ficha abierta. */
const slots: Signal<rc<Dataset>>[] = [
    signal<rc<Dataset>>(obrasSet()), signal<rc<Dataset>>(resumenSet()), signal<rc<Dataset>>(operariosSet()),
    signal<rc<Dataset>>(planingSet()), signal<rc<Dataset>>(materialesSet()), signal<rc<Dataset>>(tareasSet()),
    signal<rc<Dataset>>(emptySet()), signal<rc<Dataset>>(emptySet())
]
// Fila resaltada de cada tabla. No es una señal: solo la leen los atajos.
let highlights: string[][] = slots.map((s: Signal<rc<Dataset>>): string[] => [])

/** La tabla `i`. En un componente, lo suscribe a sus cambios. */
export function table(i: number): rc<Dataset> { return slots[i].get() }

/** La tabla `i` sin suscribirse, para los atajos. */
export function peekTable(i: number): rc<Dataset> { return slots[i].peek() }

function changed(i: number): void { slots[i].set(slots[i].peek()) }

export function requestLoad(i: number): void {
    if (i < 0) { return }
    let d: rc<Dataset> = peekTable(i)
    if (d.path == "") { return }
    d.loading = true
    changed(i)
    enqueue("tabla", () => { download(i) })
}

function download(i: number): void {
    let d: rc<Dataset> = peekTable(i)
    if (d.path == "") { return }   // la ficha se ha cerrado
    d.load(base)
    changed(i)
}

export function ensureLoaded(i: number): void {
    if (i >= 0 && !peekTable(i).loaded) { requestLoad(i) }
}

/** Sustituye las tablas de la ficha abierta. */
export function setDetailSets(sets: rc<Dataset>[]): void {
    for (let i = MAIN_COUNT; i < slots.length; i++) {
        highlights[i] = []
        slots[i].set(i - MAIN_COUNT < sets.length ? sets[i - MAIN_COUNT] : emptySet())
    }
}

/** Marca como sin cargar todas las tablas menos `cur`. */
export function invalidateExcept(cur: number): void {
    for (let i = 0; i < slots.length; i++) {
        let d: rc<Dataset> = peekTable(i)
        if (i != cur) { d.loaded = false }
    }
}

export function highlight(i: number, row: string[]): void { highlights[i] = row }

/** La fila resaltada de la tabla `i`, o [] si ahora no enseña filas. */
export function highlighted(i: number): string[] {
    if (i < 0) { return [] }
    const d = peekTable(i)
    return d.loading || d.error != "" || d.visible.length == 0 ? [] : highlights[i]
}

export function setQuery(i: number, query: string): void {
    if (i < 0) { return }
    let d: rc<Dataset> = peekTable(i)
    d.setQuery(query)
    changed(i)
}

export function cycleFilter(i: number, delta: number): void {
    if (i < 0) { return }
    let d: rc<Dataset> = peekTable(i)
    if (d.filterName == "") { return }
    const n = d.filterOptions.length
    d.filterIndex = (d.filterIndex + delta + n) % n
    d.offset = 0
    requestLoad(i)
}

export function applyPreset(i: number, preset: number): void {
    if (i < 0) { return }
    let d: rc<Dataset> = peekTable(i)
    if (!d.dates) { return }
    const r = presetRange(preset)
    d.datePreset = preset
    d.desde = r[0]
    d.hasta = r[1]
    d.offset = 0
    requestLoad(i)
}

export function cyclePreset(i: number, delta: number): void {
    if (i < 0) { return }
    const n = DATE_PRESETS.length
    applyPreset(i, (Math.max(0, peekTable(i).datePreset) + delta + n) % n)
}

/** Rango de fechas escrito a mano. */
export function applyRange(i: number, desde: string, hasta: string): void {
    if (i < 0) { return }
    let d: rc<Dataset> = peekTable(i)
    d.desde = desde
    d.hasta = hasta
    d.datePreset = desde == "" && hasta == "" ? 0 : -1
    d.offset = 0
    requestLoad(i)
}

export function clearFilters(i: number): void {
    if (i < 0) { return }
    let d: rc<Dataset> = peekTable(i)
    d.filterIndex = 0
    d.datePreset = 0
    d.desde = ""
    d.hasta = ""
    d.offset = 0
    d.setQuery("")
    requestLoad(i)
}

export function changePage(i: number, delta: number): void {
    if (i < 0) { return }
    let d: rc<Dataset> = peekTable(i)
    if (!d.paged) { return }
    if (delta > 0 && d.rows.length < PAGE_SIZE) { return }
    if (delta < 0 && d.offset == 0) { return }
    d.offset = Math.max(0, d.offset + delta * PAGE_SIZE)
    requestLoad(i)
}

/** Resumen legible de la fila, para la confirmación de borrado. */
export function rowSummary(i: number, row: string[]): string {
    return row.slice(0, peekTable(i).columns.length).filter((cell: string): boolean => cell != "").join(" · ")
}
