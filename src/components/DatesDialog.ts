import { useState, TextInput, Column, Text, Muted, KeyHints, theme } from "easy-tui/react"
import * as tui from "easy-tui/tui"
import { isDate } from "../helpers/dates"
import { sets, applyRange } from "../state/tables"

export interface DatesDialogProps {
    table: number;
    onClose: () => void;
}

/** Rango de fechas a mano. Su estado nace al abrirlo y se borra al cerrarlo. */
export function DatesDialog(props: DatesDialogProps): string[] {
    const cur: number = props.table
    const onClose = props.onClose
    const [desde, setDesde] = useState(sets[cur].desde)
    const [hasta, setHasta] = useState(sets[cur].hasta)
    const [error, setError] = useState("")
    const apply = (v: string) => {
        const d = desde.trim()
        const h = hasta.trim()
        if ((d != "" && !isDate(d)) || (h != "" && !isDate(h))) {
            setError("Formato AAAA-MM-DD (o vacío)")
            return
        }
        applyRange(cur, d, h)
        onClose()
    }
    const msg = error != "" ? Text(error, { color: theme().danger }) : Muted("Vacío = sin límite")
    return tui.modal(Column({ gap: 0 },
        TextInput({ value: desde, onChange: setDesde, width: 32, placeholder: "AAAA-MM-DD", label: "Desde", maxLength: 10, onSubmit: apply }),
        TextInput({ value: hasta, onChange: setHasta, width: 32, placeholder: "AAAA-MM-DD", label: "Hasta", maxLength: 10, onSubmit: apply }),
        msg,
        KeyHints({ hints: [["tab/↑↓", "campo"], ["⏎", "aplicar"], ["esc", "cancelar"]] })
    ), { title: "Filtrar por fechas", width: 46 })
}
