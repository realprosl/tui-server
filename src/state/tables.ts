// Las tablas y lo que se puede hacer con ellas (filtrar, paginar, recargar).
// `sets` solo se modifica aquí.
import { requestRender } from "easy-tui/react"
import { Dataset } from "../model/dataset"
import { obrasSet, resumenSet, operariosSet, planingSet, materialesSet, tareasSet } from "../model/datasets"
import { DATE_PRESETS, presetRange } from "../helpers/dates"
import { base, MAIN_COUNT, PAGE_SIZE } from "../config"
import { queueTable, tableDone, pendingTable } from "./pending"

/** 0..5 = pestañas principales; 6.. = tablas de la ficha abierta. */
export let sets: Dataset[] = [obrasSet(), resumenSet(), operariosSet(), planingSet(), materialesSet(), tareasSet()]

export function requestLoad(i: number): void {
    if (i < 0 || i >= sets.length) { return }
    sets[i].loading = true
    queueTable(i)
    requestRender()
}

export function ensureLoaded(i: number): void {
    if (i >= 0 && i < sets.length && !sets[i].loaded) { requestLoad(i) }
}

export function loadTable(i: number): void {
    if (i >= 0 && i < sets.length) { sets[i].load(base) }
}

/** Sustituye las tablas de la ficha abierta. */
export function setDetailSets(detailSets: Dataset[]): void {
    while (sets.length > MAIN_COUNT) { sets.pop() }
    for (let i = 0; i < detailSets.length; i++) { sets.push(detailSets[i]) }
    if (pendingTable >= sets.length) { tableDone() }
}

/** Marca como sin cargar todas las tablas menos `cur`. */
export function invalidateExcept(cur: number): void {
    for (let i = 0; i < sets.length; i++) {
        if (i != cur) { sets[i].loaded = false }
    }
}

export function setQuery(i: number, query: string): void {
    if (i < 0) { return }
    sets[i].query = query
    requestRender()
}

export function cycleFilter(i: number, delta: number): void {
    if (i < 0 || sets[i].filterName == "") { return }
    const n = sets[i].filterOptions.length
    sets[i].filterIndex = (sets[i].filterIndex + delta + n) % n
    sets[i].offset = 0
    requestLoad(i)
}

export function applyPreset(i: number, preset: number): void {
    if (i < 0 || !sets[i].dates) { return }
    const r = presetRange(preset)
    sets[i].datePreset = preset
    sets[i].desde = r[0]
    sets[i].hasta = r[1]
    sets[i].offset = 0
    requestLoad(i)
}

export function cyclePreset(i: number, delta: number): void {
    if (i < 0 || !sets[i].dates) { return }
    const n = DATE_PRESETS.length
    const from = sets[i].datePreset < 0 ? 0 : sets[i].datePreset
    applyPreset(i, (from + delta + n) % n)
}

/** Rango de fechas escrito a mano. */
export function applyRange(i: number, desde: string, hasta: string): void {
    if (i < 0) { return }
    sets[i].desde = desde
    sets[i].hasta = hasta
    sets[i].datePreset = desde == "" && hasta == "" ? 0 : -1
    sets[i].offset = 0
    requestLoad(i)
}

export function clearFilters(i: number): void {
    if (i < 0) { return }
    sets[i].filterIndex = 0
    sets[i].datePreset = 0
    sets[i].query = ""
    sets[i].desde = ""
    sets[i].hasta = ""
    sets[i].offset = 0
    requestLoad(i)
}

export function changePage(i: number, delta: number): void {
    if (i < 0 || !sets[i].paged) { return }
    if (delta > 0 && sets[i].rows.length < PAGE_SIZE) { return }
    if (delta < 0 && sets[i].offset == 0) { return }
    sets[i].offset = Math.max(0, sets[i].offset + delta * PAGE_SIZE)
    requestLoad(i)
}

/** Resumen legible de la fila, para la confirmación de borrado. */
export function rowSummary(i: number, row: constRef<string[]>): string {
    let parts: string[] = []
    for (let c = 0; c < sets[i].columns.length && c < row.length; c++) {
        if (row[c] != "") { parts.push(row[c]) }
    }
    return parts.join(" · ")
}
