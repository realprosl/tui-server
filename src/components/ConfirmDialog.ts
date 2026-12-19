import { View, useKey, useTerminalSize, theme, Modal, Text, Paragraph, Empty, KeyHints } from "easy-tui/tui"
import { entityName } from "../model/fields"
import { confirm, closeConfirm, doDelete } from "../state/confirm"
import { current } from "../state/nav"

/** "¿Borrar?" con sus propios atajos. */
export function ConfirmDialog(): View {
    const accept = () => { doDelete(current.peek()) }
    useKey("s", accept)
    useKey("S", accept)
    useKey("enter", accept)
    useKey("n", () => { closeConfirm() })

    const c = confirm.get()
    const [columns, rows] = useTerminalSize()
    const width = Math.max(40, Math.min(64, columns - 4))
    return Modal({ title: "Borrar", width: width, variant: "danger", onClose: () => { closeConfirm() } },
        Text(`¿Borrar ${entityName(c.entity)} ${c.id}?`, { bold: true }),
        Paragraph({ width: width - 6 }, c.text),
        Text(""),
        c.error != "" ? Paragraph({ width: width - 6, color: theme().danger }, c.error) : Empty(),
        KeyHints({ hints: [["s/⏎", "borrar"], ["n/esc", "cancelar"]] }))
}
