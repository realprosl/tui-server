import { View, Signal, useSignal, theme, Modal, TextInput, Text, Muted, KeyHints } from "easy-tui/tui"
import { isDate } from "../helpers/dates"
import { peekTable, applyRange } from "../state/tables"
import { current, datesOpen } from "../state/nav"

/** Rango de fechas a mano. Su estado nace al abrirlo y se borra al cerrarlo. */
export function DatesDialog(): View {
    const cur = current.peek()
    const desde = useSignal(peekTable(cur).desde)
    const hasta = useSignal(peekTable(cur).hasta)
    const error = useSignal("")
    const close = () => { datesOpen.set(false) }
    const apply = () => {
        const from = desde.peek().trim()
        const to = hasta.peek().trim()
        if ((from != "" && !isDate(from)) || (to != "" && !isDate(to))) {
            error.set("Formato AAAA-MM-DD (o vacío)")
            return
        }
        applyRange(cur, from, to)
        close()
    }
    return Modal({ title: "Filtrar por fechas", width: 46, onClose: close },
        DateInput("Desde", desde, apply),
        DateInput("Hasta", hasta, apply),
        error.get() != "" ? Text(error.get(), { color: theme().danger }) : Muted("Vacío = sin límite"),
        KeyHints({ hints: [["tab/↑↓", "campo"], ["⏎", "aplicar"], ["esc", "cancelar"]] }))
}

function DateInput(label: string, value: Signal<string>, apply: () => void): View {
    return TextInput({ bind: value, width: 32, label: label, placeholder: "AAAA-MM-DD", maxLength: 10,
        onSubmit: (v: string) => { apply() } })
}
