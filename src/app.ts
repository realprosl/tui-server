// Componente raíz: navegación, atajos y diálogos.
import { component, Column, useState, useKey, useTerminalSize, getState, resetFocus } from "easy-tui/react"
import * as tui from "easy-tui/tui"
import { MAIN_COUNT } from "./config"
import { sets, ensureLoaded, setQuery } from "./state/tables"
import { detail, closeDetail, Detail } from "./state/detail"
import { form, closeForm } from "./state/form"
import { confirm, closeConfirm } from "./state/confirm"
import { runPending } from "./state/loader"
import { useShortcuts, Actions } from "./shortcuts"
import { MainScreen, DetailScreen, ScreenProps } from "./screens"
import { Hints } from "./components/Hints"
import { DatesDialog } from "./components/DatesDialog"
import { FormDialog } from "./components/FormDialog"
import { ConfirmDialog } from "./components/ConfirmDialog"

export function App(): string[] {
    const [tab, setTab] = useState(0)
    const [sub, setSub] = useState(0)
    const [dates, setDates] = useState(false)
    const [searching, setSearching] = useState(false)
    const [width, height] = useTerminalSize()

    runPending()

    const d: Detail = getState(detail)
    const inDetail = d.open
    const cur = inDetail ? (d.subLabels.length > 0 ? MAIN_COUNT + Math.min(sub, d.subLabels.length - 1) : -1) : tab
    const formOpen = getState(form).open
    const confirmOpen = getState(confirm).open
    const dialog = dates || formOpen || confirmOpen

    const stopSearch = () => { setSearching(false); resetFocus() }
    const closeDates = () => { setDates(false); resetFocus() }
    const back = () => { setSub(0); closeDetail(); ensureLoaded(tab) }
    const tabs = d.subLabels.length

    useKey("escape", () => {
        if (confirmOpen) { closeConfirm(); return }
        if (formOpen) { closeForm(); return }
        if (dates) { closeDates(); return }
        if (searching) { setQuery(cur, ""); stopSearch(); return }
        if (cur >= 0 && sets[cur].query != "") { setQuery(cur, ""); return }
        if (inDetail) { back() }
    })
    // Con el buscador abierto, ↑/↓ pasan a la tabla (el campo no las usa).
    if (searching) {
        useKey("down", () => { stopSearch() })
        useKey("up", () => { stopSearch() })
    }
    if (!dialog) {
        const actions: Actions = {
            goTab: (n: number) => {
                if (n < 0 || n >= MAIN_COUNT) { return }
                setTab(n)
                ensureLoaded(n)
            },
            goSub: (n: number) => {
                if (n < 0 || n >= tabs) { return }
                setSub(n)
                ensureLoaded(MAIN_COUNT + n)
            },
            back: back,
            search: () => { if (!searching) { setSearching(true); resetFocus() } },
            dates: () => { setDates(true); resetFocus() }
        }
        useShortcuts(cur, tab, sub, actions)
    }

    const props: ScreenProps = {
        tab: tab, table: cur, sub: sub, width: width, height: height,
        searching: searching, hidden: dialog, onSearchDone: stopSearch
    }
    const content: string[] = inDetail ? DetailScreen(props) : MainScreen(props)
    const screen: string[] = tui.fit(
        Column({ gap: 0 }, content, Hints({ table: cur, inDetail: inDetail, width: width })),
        width, height, "left", "top")

    // Cada diálogo es un componente: su estado desaparece al cerrarlo.
    if (dates) {
        return tui.showModal(screen, component("fechas", () => DatesDialog({ table: cur, onClose: closeDates })), width, height)
    }
    if (formOpen) {
        return tui.showModal(screen, component("formulario", () => FormDialog({ table: cur, width: width })), width, height)
    }
    if (confirmOpen) {
        return tui.showModal(screen, component("borrar", () => ConfirmDialog({ table: cur, width: width })), width, height)
    }
    return screen
}
