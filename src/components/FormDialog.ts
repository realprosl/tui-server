import { View, VAlign, surface, component, useStore, useScreenSize, theme, Modal, Select, TextInput, Column, Row, Fit, Text, Muted, Empty, KeyHints } from "easy-ui/ui"
import { FormField, choiceValues, entityName, newTitle } from "../model/fields"
import { lookupMatches } from "../helpers/lookup"
import { form, closeForm, lookupFor, setFormValue, submitForm, Form } from "../state/form"
import { current } from "../state/nav"

const LABEL_WIDTH = 20

/** Formulario de alta y edición. */
export function FormDialog(): View {
    // `peek`: los campos no cambian mientras está abierto.
    const f = form.peek()
    const error = useStore(form, (s: Form): string => s.error)
    const [columns, rows] = useScreenSize()
    const width = Math.max(40, Math.min(72, columns - 4))
    const title = f.id != "" ? `Editar ${entityName(f.entity)} ${f.id}` : newTitle(f.entity)
    return Modal({ title: title, width: width, onClose: () => { closeForm() } },
        ...f.fields.map((field: FormField, i: number): View => Field({ index: i, field: field, width: width - 6 })),
        Text(""),
        error != "" ? Text(error, { color: theme().danger }) : Muted("* obligatorio · los números admiten coma decimal"),
        KeyHints({ hints: [["tab/↑↓", "campo"], ["⏎", "guardar"], ["esc", "cancelar"]] }))
}

interface FieldProps {
    /** Posición del campo en el formulario. */
    index: number;
    field: FormField;
    /** Ancho útil del diálogo. */
    width: number;
}

/** Un campo: desplegable o texto, este con su pista debajo si busca algo. */
function Field(props: FieldProps): View {
    return component(props.field.key, () => {
        const i = props.index
        const f = props.field
        const value = useStore(form, (s: Form): string => i < s.values.length ? s.values[i] : "")
        const t = theme()
        const width = props.width - LABEL_WIDTH - 2
        // En la web la etiqueta va a media altura de la caja; en el terminal, arriba
        // (al abrir el desplegable la fila crece y la etiqueta no debe bajar).
        const valign: VAlign = surface() == "web" ? "middle" : "top"
        if (f.kind == "choice") {
            const values = choiceValues(f)
            // La misma fila que los campos de texto, para que las etiquetas queden en columna.
            return Row({ gap: 0, valign: valign },
                Text("  "),
                Fit({ width: LABEL_WIDTH - 3 }, Muted(f.label)),
                Text("  "),
                Select({ label: "", options: f.options, width: width,
                    selected: Math.max(0, values.indexOf(value)), onChange: (n: number) => { setFormValue(i, values[n]) } }))
        }
        const lookup = f.kind == "obra" || f.kind == "operario" || f.kind == "lista"
        return Column({},
            Row({ gap: 0, valign: valign },
                Text("  "),
                Fit({ width: LABEL_WIDTH - 3 }, Muted(f.label)),
                Text(f.required ? "* " : "  ", { color: t.danger }),
                TextInput({
                    value: value, width: width, placeholder: placeholder(f.kind),
                    onChange: (v: string) => { setFormValue(i, v) },
                    onSubmit: (v: string) => { submitForm(current.peek()) }
                })),
            lookup ? Row({ gap: 0 }, Text(" ".repeat(LABEL_WIDTH + 1)), Fit({ width: width }, LookupHint(f.kind, value))) : Empty())
    })
}

function placeholder(kind: string): string {
    if (kind == "date") { return "AAAA-MM-DD" }
    return kind == "num" || kind == "int" ? "0" : ""
}

/** Bajo un campo de obra u operario: a quién apunta ahora. */
function LookupHint(kind: string, value: string): View {
    const t = theme()
    if (value.trim() == "") { return Muted(kind == "lista" ? "parte del nombre de la lista" : "id o parte del nombre") }
    const found = lookupMatches(lookupFor(kind), value)
    if (found.length == 0) { return Text("sin coincidencias", { color: t.danger }) }
    if (found.length == 1) {
        return Text(kind == "lista" ? `→ ${found[0][1]}` : `→ ${found[0][0]} · ${found[0][1]}`, { color: t.success })
    }
    const names = found.slice(0, 3).map((match: string[]): string => match[1]).join(", ")
    return Text(`${found.length} coincidencias: ${names}${found.length > 3 ? "…" : ""}`, { color: t.warning })
}
