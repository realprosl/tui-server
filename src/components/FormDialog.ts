import { Select, TextInput, Column, Row, Text, Muted, KeyHints, getState, theme } from "easy-tui/react"
import * as tui from "easy-tui/tui"
import { choiceValues, entityName, newTitle } from "../model/fields"
import { lookupMatches } from "../helpers/lookup"
import { form, lookupFor, setFormValue, submitForm, Form } from "../state/form"
import { Nothing } from "./Nothing"

/** Texto bajo un campo de obra/operario: a quién apunta ahora. */
function lookupHint(kind: string, text: string): string {
    const t = theme()
    if (text.trim() == "") { return tui.muted(kind == "lista" ? "parte del nombre de la lista" : "id o parte del nombre") }
    const m = lookupMatches(lookupFor(kind), text)
    if (m.length == 0) { return tui.text("sin coincidencias", { color: t.danger }) }
    if (m.length == 1) { return tui.text("→ " + (kind == "lista" ? "" : m[0][0] + " · ") + m[0][1], { color: t.success }) }
    const names: string[] = m.slice(0, 3).map((match: string[]) => match[1])
    return tui.text(numberToString(m.length) + " coincidencias: " + names.join(", ") + (m.length > 3 ? "…" : ""), { color: t.warning })
}

const LABEL_WIDTH = 20

export interface FieldProps {
    /** Posición del campo en el formulario. */
    index: number;
    /** Ancho útil del diálogo. */
    width: number;
    onSubmit: (value: string) => void;
}

/** Un campo: desplegable o texto, este con su pista debajo si busca algo. */
function Field(props: FieldProps): string[] {
    const t = theme()
    const current: Form = getState(form)
    const idx: number = props.index
    const f = current.fields[idx]
    const value: string = current.values[idx]
    const fieldW = props.width - LABEL_WIDTH - 2
    const label = tui.fitWidth(f.label, LABEL_WIDTH - 3)
    const mark = f.required ? tui.text("*", { color: t.danger }) : " "
    if (f.kind == "choice") {
        const vals = choiceValues(f)
        return Select({ label: label + mark, options: f.options, selected: Math.max(0, vals.indexOf(value)), width: props.width,
            onChange: (n: number) => { setFormValue(idx, vals[n]) } })
    }
    const lookup = f.kind == "obra" || f.kind == "operario" || f.kind == "lista"
    const placeholder = f.kind == "date" ? "AAAA-MM-DD" : (f.kind == "num" || f.kind == "int" ? "0" : "")
    return Column({ gap: 0 },
        Row({ gap: 0 },
            Text("  " + tui.text(label, { color: t.muted }) + mark + " "),
            TextInput({ value: value, width: fieldW, placeholder: placeholder, onSubmit: props.onSubmit,
                onChange: (v: string) => { setFormValue(idx, v) } })),
        lookup ? Text(" ".repeat(LABEL_WIDTH + 1) + tui.fitWidth(lookupHint(f.kind, value), fieldW)) : Nothing())
}

export interface FormDialogProps {
    table: number;
    width: number;
}

/** Formulario de alta y edición. */
export function FormDialog(props: FormDialogProps): string[] {
    const t = theme()
    const current: Form = getState(form)
    const cur: number = props.table
    const w = Math.max(40, Math.min(72, props.width - 4))
    const submit = (v: string) => { submitForm(cur) }
    const title = current.id != "" ? "Editar " + entityName(current.entity) + " " + current.id : newTitle(current.entity)
    const fields: string[][] = current.values.map((value: string, k: number) => Field({ index: k, width: w - 6, onSubmit: submit }))
    return tui.modal(Column({ gap: 0 },
        fields.flat(),
        [""],
        current.error != "" ? Text(current.error, { color: t.danger }) : Muted("* obligatorio · los números admiten coma decimal"),
        KeyHints({ hints: [["tab/↑↓", "campo"], ["⏎", "guardar"], ["esc", "cancelar"]] })
    ), { title: title, width: w })
}
