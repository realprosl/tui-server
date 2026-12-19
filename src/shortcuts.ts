// Atajos de teclado generales. Los diálogos tienen los suyos y, mientras se ven,
// estos no funcionan.
import { useKey, exit } from "easy-tui/tui"
import { MAIN_LABELS } from "./config"
import { peekTable, highlighted, cycleFilter, cyclePreset, applyPreset, clearFilters, changePage, rowSummary } from "./state/tables"
import { detail } from "./state/detail"
import { current, datesOpen, goTab, moveTab, startSearch, stopSearch, back, escape } from "./state/nav"
import { openForm } from "./state/form"
import { openConfirm } from "./state/confirm"
import { reload } from "./state/writes"

/** El id de la fila resaltada, o "" si no se puede editar. */
function selectedId(row: string[]): string {
    const cur = current.peek()
    if (cur < 0 || row.length == 0) { return "" }
    const d = peekTable(cur)
    return d.entity != "" && d.idCell < row.length ? row[d.idCell] : ""
}

function add(): void {
    const cur = current.peek()
    if (cur >= 0) { openForm(peekTable(cur).entity, "") }
}

function edit(): void {
    const cur = current.peek()
    const id = selectedId(highlighted(cur))
    if (id != "") { openForm(peekTable(cur).entity, id) }
}

function askDelete(): void {
    const cur = current.peek()
    const row = highlighted(cur)
    const id = selectedId(row)
    if (id != "") { openConfirm(peekTable(cur).entity, id, rowSummary(cur, row)) }
}

function editDetail(): void {
    const d = detail.peek()
    if (d.open) { openForm(d.kind, d.id) }
}

function openDates(): void {
    const cur = current.peek()
    if (cur >= 0 && peekTable(cur).dates) { datesOpen.set(true) }
}

export function useShortcuts(): void {
    useKey("escape", () => { escape(current.peek() < 0 ? "" : peekTable(current.peek()).query) })
    // Con el buscador abierto, ↑/↓ pasan a la tabla (el campo no las usa).
    useKey("up", () => { stopSearch() })
    useKey("down", () => { stopSearch() })
    useKey("q", () => { if (detail.peek().open) { back() } else { exit() } })
    useKey("left", () => { moveTab(-1) })
    useKey("right", () => { moveTab(1) })
    MAIN_LABELS.forEach((label: string, i: number) => {
        useKey(`${i + 1}`, () => { if (!detail.peek().open) { goTab(i) } })
    })
    useKey("/", () => { startSearch() })
    useKey("a", () => { add() })
    useKey("e", () => { edit() })
    useKey("E", () => { editDetail() })
    useKey("delete", () => { askDelete() })
    useKey("D", () => { askDelete() })
    useKey("f", () => { cycleFilter(current.peek(), 1) })
    useKey("F", () => { cycleFilter(current.peek(), -1) })
    useKey("p", () => { cyclePreset(current.peek(), 1) })
    useKey("P", () => { cyclePreset(current.peek(), -1) })
    useKey("h", () => { applyPreset(current.peek(), 1) })
    useKey("d", () => { openDates() })
    useKey("x", () => { clearFilters(current.peek()) })
    useKey("r", () => { reload(current.peek()) })
    useKey("]", () => { changePage(current.peek(), 1) })
    useKey("[", () => { changePage(current.peek(), -1) })
}
