// Las dos pantallas: las pestañas principales y la ficha.
import { Column, getState } from "easy-tui/react"
import * as tui from "easy-tui/tui"
import { MAIN_LABELS } from "./config"
import { sets } from "./state/tables"
import { detail, Detail } from "./state/detail"
import { TopBar } from "./components/TopBar"
import { TabStrip } from "./components/TabStrip"
import { SearchBar } from "./components/SearchBar"
import { DataTable } from "./components/DataTable"
import { InfoPanel } from "./components/InfoPanel"

export function MainScreen(tab: number, width: number, height: number, searching: boolean, hidden: boolean, onSearchDone: () => void): string[] {
    let screen: string[] = TopBar(width)
    tui.append(screen, TabStrip(MAIN_LABELS, tab, width))
    const bar = SearchBar(tab, width, searching, onSearchDone)
    tui.append(screen, bar)
    screen.push(sets[tab].statusLine())
    tui.append(screen, DataTable(tab, width, height - 5 - bar.length, hidden))
    return screen
}

/** `cur` es la tabla de la pestaña activa de la ficha, o -1 si no tiene. */
export function DetailScreen(cur: number, sub: number, width: number, height: number, searching: boolean, hidden: boolean, onSearchDone: () => void): string[] {
    const d: Detail = getState(detail)
    let screen: string[] = TopBar(width)
    screen.push(" " + tui.breadcrumb(["Planing", d.section, d.title], width - 2))
    const bodyH = height - 3
    if (cur < 0) {
        tui.append(screen, InfoPanel(width, bodyH))
        return screen
    }
    const cols = tui.split(width, [2, 3], 1)
    let right: string[] = []
    if (d.subLabels.length > 1) {
        tui.append(right, TabStrip(d.subLabels, sub, cols[1]))
    } else {
        tui.append(right, ["", ""])
    }
    const bar = SearchBar(cur, cols[1], searching, onSearchDone)
    for (let b = 0; b < bar.length; b++) { right.push(tui.fitWidth(bar[b], cols[1])) }
    right.push(tui.fitWidth(sets[cur].statusLine(), cols[1]))
    tui.append(right, DataTable(cur, cols[1], bodyH - 3 - bar.length, hidden))
    tui.append(screen, Column({}, tui.hstack([InfoPanel(cols[0], bodyH), right], 1)))
    return screen
}
