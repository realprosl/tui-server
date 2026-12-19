// Dónde está el usuario: pestaña, buscador y diálogo de fechas.
import { computed, signal, resetFocus } from "easy-tui/tui"
import { MAIN_COUNT } from "../config"
import { detail, sub, closeDetail } from "./detail"
import { ensureLoaded, setQuery } from "./tables"

/** Pestaña principal. */
export const tab = signal(0)
export const searching = signal(false)
export const datesOpen = signal(false)

/** Tabla visible, o -1 si la ficha no tiene. */
export const current = computed<number>((): number => {
    const d = detail.get()
    if (!d.open) { return tab.get() }
    return d.subLabels.length > 0 ? MAIN_COUNT + Math.min(sub.get(), d.subLabels.length - 1) : -1
})

export function goTab(n: number): void {
    tab.set(n)
    ensureLoaded(n)
}

/** Pestaña anterior o siguiente: de la ficha si está abierta. */
export function moveTab(delta: number): void {
    const d = detail.peek()
    if (!d.open) { goTab((tab.peek() + delta + MAIN_COUNT) % MAIN_COUNT); return }
    const next = sub.peek() + delta
    if (next < 0 || next >= d.subLabels.length) { return }
    sub.set(next)
    ensureLoaded(MAIN_COUNT + next)
}

export function startSearch(): void {
    if (current.peek() < 0) { return }
    searching.set(true)
    resetFocus()
}

export function stopSearch(): void {
    if (!searching.peek()) { return }
    searching.set(false)
    resetFocus()
}

/** Vuelve de la ficha a la pantalla principal. */
export function back(): void {
    closeDetail()
    ensureLoaded(tab.peek())
}

/** Escape deshace lo último: el buscador, la búsqueda o la ficha. */
export function escape(query: string): void {
    if (searching.peek() || query != "") {
        setQuery(current.peek(), "")
        stopSearch()
        return
    }
    if (detail.peek().open) { back() }
}
