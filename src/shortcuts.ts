// Atajos de teclado de la pantalla principal y de la ficha (sin diálogos).
import { useKey, getState, resetFocus, exit } from "easy-tui/react"
import { MAIN_COUNT } from "./config"
import { sets, cycleFilter, cyclePreset, applyPreset, clearFilters, changePage, rowSummary } from "./state/tables"
import { detail, Detail } from "./state/detail"
import { highlighted } from "./state/selection"
import { openForm } from "./state/form"
import { openConfirm } from "./state/confirm"
import { reload } from "./state/writes"

/** Lo que los atajos pueden pedir a la navegación. */
export interface Actions {
    goTab: (n: number) => void;
    goSub: (n: number) => void;
    back: () => void;
    search: () => void;
    dates: () => void;
}

function edit(cur: number): void {
    const row = highlighted()
    if (cur < 0 || sets[cur].entity == "" || row.length == 0) { return }
    const c = sets[cur].idCell
    if (c < row.length) { openForm(sets[cur].entity, row[c]) }
}

function askDelete(cur: number): void {
    const row = highlighted()
    if (cur < 0 || sets[cur].entity == "" || row.length == 0) { return }
    const c = sets[cur].idCell
    if (c < row.length) { openConfirm(sets[cur].entity, row[c], rowSummary(cur, row)) }
}

function editDetail(): void {
    const d: Detail = getState(detail)
    if (d.open && (d.kind == "obra" || d.kind == "operario" || d.kind == "tarea")) { openForm(d.kind, d.id) }
}

export function useShortcuts(cur: number, tab: number, sub: number, actions: constRef<Actions>): void {
    const inDetail = getState(detail).open
    const goTab = actions.goTab
    const goSub = actions.goSub
    const back = actions.back
    const search = actions.search
    const dates = actions.dates

    useKey("/", () => { if (cur >= 0) { search() } })
    useKey("a", () => {
        if (cur >= 0 && sets[cur].entity != "") { openForm(sets[cur].entity, "") }
    })
    useKey("e", () => { edit(cur) })
    useKey("E", () => { editDetail() })
    useKey("delete", () => { askDelete(cur) })
    useKey("D", () => { askDelete(cur) })
    useKey("q", () => {
        if (inDetail) { back(); return }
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
        dates()
    })
}
