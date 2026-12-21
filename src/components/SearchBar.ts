import { View, component, theme, visibleWidth, Text, Muted, Row, Column, Fit, Pill, Pressable, TextInput, Variant } from "easy-ui/ui"
import { Dataset } from "../model/dataset"
import { DATE_PRESETS } from "../helpers/dates"
import { table, setQuery, cycleFilter, applyPreset } from "../state/tables"
import { searching, stopSearch } from "../state/nav"

export interface SearchBarProps {
    table: number;
    width: number;
}

function fieldWidth(width: number): number {
    return Math.max(16, Math.min(36, Math.floor(width / 3)))
}

/** Etiqueta de una opción de estado. */
function optionLabel(key: string, v: string): string {
    if (v == "") { return "Todos" }
    if (key == "status") { return v == "completed" ? "completada" : (v == "needsAction" ? "pendiente" : v) }
    return v
}

function statusLabels(d: rc<Dataset>): string[] {
    if (d.filterName == "") { return [] }
    return d.filterOptions.map((option: string): string => optionLabel(d.filterName, option))
}

function dateLabels(d: rc<Dataset>): string[] {
    if (!d.dates) { return [] }
    return d.datePreset < 0 ? [...DATE_PRESETS, "A medida"] : DATE_PRESETS
}

/** Líneas que ocupa: si las pastillas no caben junto al campo, bajan a la siguiente. */
export function searchBarHeight(d: rc<Dataset>, width: number): number {
    const labels = [...statusLabels(d), ...dateLabels(d)]
    const gap = d.filterName != "" && d.dates ? 5 : 0
    const pills = labels.reduce((sum: number, label: string): number => sum + visibleWidth(label) + 4, gap)
    return fieldWidth(width) + 2 + pills <= width ? 1 : 2
}

/** Pastillas de una opción; la activa, resaltada. En la web se pulsan. */
function Pills(labels: string[], active: number, variant: Variant, choose: (n: number) => void): View {
    return Row({ gap: 0 }, ...labels.map((label: string, i: number): View =>
        Pressable(() => { choose(i) }, i == active ? Pill({ variant: variant }, Text(` ${label} `)) : Muted(`  ${label}  `))))
}

function SearchField(i: number, width: number): View {
    return TextInput({
        value: table(i).query, width: width, placeholder: "buscar…",
        onChange: (v: string) => { setQuery(i, v) },
        onSubmit: (v: string) => { stopSearch() }
    })
}

/** Barra de búsqueda y pastillas de estado y periodo. */
export function SearchBar(props: SearchBarProps): View {
    return component(() => {
        const t = theme()
        const i = props.table
        const d = table(i)
        const open = searching.get()
        const width = fieldWidth(props.width)
        const field = Fit({ width: width }, Row({ gap: 0 },
            Text(" ⌕ ", { color: open ? t.primary : (d.query == "" ? t.subtle : t.accent), bold: open }),
            open ? SearchField(i, width - 3)
                : (d.query == "" ? Muted("/ buscar…") : Text(d.query, { color: t.accent, bold: true }))))
        const pills = Row({ gap: 0 },
            Pills(statusLabels(d), d.filterIndex, "primary", (n: number) => { cycleFilter(i, n - table(i).filterIndex) }),
            Text(d.filterName != "" && d.dates ? "  │  " : "", { color: t.subtle }),
            Pills(dateLabels(d), d.datePreset < 0 ? DATE_PRESETS.length : d.datePreset, "info", (n: number) => { if (n < DATE_PRESETS.length) { applyPreset(i, n) } }))
        return searchBarHeight(d, props.width) == 1
            ? Row({ gap: 2 }, field, pills)
            : Column({}, field, Row({ gap: 1 }, Text(""), pills))
    })
}
