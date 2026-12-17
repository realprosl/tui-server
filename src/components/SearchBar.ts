import { TextInput, component, theme } from "easy-tui/react"
import * as tui from "easy-tui/tui"
import { sets, setQuery } from "../state/tables"

function SearchField(i: number, width: number, onDone: () => void): string[] {
    const done = (v: string) => { onDone() }
    return TextInput({ value: sets[i].query, onChange: (v: string) => { setQuery(i, v) }, width: width, placeholder: "buscar…", onSubmit: done })
}

/** Barra de búsqueda + pastillas de estado y periodo. */
export function SearchBar(i: number, width: number, searching: boolean, onDone: () => void): string[] {
    if (i < 0) { return [""] }
    const t = theme()
    const fieldW = Math.max(16, Math.min(36, Math.floor(width / 3)))
    let field = ""
    if (searching) {
        const input = component("buscador", () => SearchField(i, fieldW - 3, onDone))
        field = tui.text(" ⌕ ", { color: t.primary, bold: true }) + input[0]
    } else {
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
