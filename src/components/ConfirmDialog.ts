import { Column, Text, Paragraph, KeyHints, useKey, getState, theme } from "easy-tui/react"
import * as tui from "easy-tui/tui"
import { entityName } from "../model/fields"
import { confirm, closeConfirm, doDelete, Confirm } from "../state/confirm"
import { Nothing } from "./Nothing"

export interface ConfirmDialogProps {
    table: number;
    width: number;
}

/** "¿Borrar?" con sus propios atajos: solo existen mientras se ve. */
export function ConfirmDialog(props: ConfirmDialogProps): string[] {
    const cur: number = props.table
    useKey("s", () => { doDelete(cur) })
    useKey("S", () => { doDelete(cur) })
    useKey("enter", () => { doDelete(cur) })
    useKey("n", () => { closeConfirm() })

    const c: Confirm = getState(confirm)
    const t = theme()
    const w = Math.max(40, Math.min(64, props.width - 4))
    return tui.modal(Column({ gap: 0 },
        Text("¿Borrar " + entityName(c.entity) + " " + c.id + "?", { bold: true }),
        Paragraph({ value: c.text, width: w - 6 }),
        [""],
        c.error != "" ? Paragraph({ value: c.error, width: w - 6, color: t.danger }) : Nothing(),
        KeyHints({ hints: [["s/⏎", "borrar"], ["n/esc", "cancelar"]] })
    ), { title: "Borrar", width: w, variant: "danger" })
}
