import { Select, TextInput, Column, Text, Muted, KeyHints, getState, theme } from "easy-tui/react"
import * as tui from "easy-tui/tui"
import { choiceValues, entityName, newTitle } from "../model/fields"
import { lookupMatches } from "../helpers/lookup"
import { form, lookupFor, setFormValue, submitForm, Form } from "../state/form"

/** Texto bajo un campo de obra/operario: a quién apunta ahora. */
function lookupHint(kind: string, text: string): string {
    const t = theme()
    if (text.trim() == "") { return tui.muted(kind == "lista" ? "parte del nombre de la lista" : "id o parte del nombre") }
    const m = lookupMatches(lookupFor(kind), text)
    if (m.length == 0) { return tui.text("sin coincidencias", { color: t.danger }) }
    if (m.length == 1) { return tui.text("→ " + (kind == "lista" ? "" : m[0][0] + " · ") + m[0][1], { color: t.success }) }
    let names: string[] = []
    for (let i = 0; i < m.length && i < 3; i++) { names.push(m[i][1]) }
    return tui.text(numberToString(m.length) + " coincidencias: " + names.join(", ") + (m.length > 3 ? "…" : ""), { color: t.warning })
}

/** Formulario de alta y edición. */
export function FormDialog(cur: number, width: number): string[] {
    const t = theme()
    const current: Form = getState(form)
    const w = Math.max(40, Math.min(72, width - 4))
    const inner = w - 6
    const labelW = 20
    const fieldW = inner - labelW - 2
    const submit = (v: string) => { submitForm(cur) }
    let rows: string[][] = []
    for (let k = 0; k < current.fields.length; k++) {
        const f = current.fields[k]
        const idx = k
        const mark = f.required ? tui.text("*", { color: t.danger }) : " "
        if (f.kind == "choice") {
            const opts = f.options
            const vals = choiceValues(f)
            const sel = Math.max(0, vals.indexOf(current.values[k]))
            rows.push(Select({ label: tui.fitWidth(f.label, labelW - 3) + mark, options: opts, selected: sel, width: inner,
                onChange: (n: number) => { setFormValue(idx, vals[n]) } }))
        } else {
            const ph = f.kind == "date" ? "AAAA-MM-DD" : (f.kind == "num" || f.kind == "int" ? "0" : "")
            const input = TextInput({ value: current.values[k], width: fieldW, placeholder: ph, onSubmit: submit,
                onChange: (v: string) => { setFormValue(idx, v) } })
            rows.push(["  " + tui.text(tui.fitWidth(f.label, labelW - 3), { color: t.muted }) + mark + " " + input[0]])
            if (f.kind == "obra" || f.kind == "operario" || f.kind == "lista") {
                rows.push([" ".repeat(labelW + 1) + tui.fitWidth(lookupHint(f.kind, current.values[k]), fieldW)])
            }
        }
    }
    rows.push([""])
    rows.push(current.error != "" ? Text(current.error, { color: t.danger }) : Muted("* obligatorio · los números admiten coma decimal"))
    rows.push(KeyHints({ hints: [["tab/↑↓", "campo"], ["⏎", "guardar"], ["esc", "cancelar"]] }))
    const title = current.id != "" ? "Editar " + entityName(current.entity) + " " + current.id : newTitle(current.entity)
    return tui.modal(Column({ gap: 0 }, ...rows), { title: title, width: w })
}
