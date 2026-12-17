import { TextInput, component, theme } from "easy-tui/react"
import * as tui from "easy-tui/tui"
import { sets, setQuery } from "../state/tables"

export interface SearchBarProps {
    /** Tabla visible, o -1 si no hay. */
    table: number;
    width: number;
    searching: boolean;
    onDone: () => void;
}

function SearchField(props: SearchBarProps): string[] {
    const i: number = props.table
    const onDone = props.onDone
    const done = (v: string) => { onDone() }
    return TextInput({ value: sets[i].query, onChange: (v: string) => { setQuery(i, v) }, width: props.width, placeholder: "buscar…", onSubmit: done })
}

/** Barra de búsqueda + pastillas de estado y periodo. */
export function SearchBar(props: SearchBarProps): string[] {
    const i: number = props.table
    const width: number = props.width
    const searching: boolean = props.searching
    const onDone = props.onDone
    if (i < 0) { return [""] }
    const t = theme()
    const fieldW = Math.max(16, Math.min(36, Math.floor(width / 3)))
    let field = ""
    if (searching) {
        const input = component("buscador", () => SearchField({ table: i, width: fieldW - 3, searching: true, onDone: onDone }))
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
