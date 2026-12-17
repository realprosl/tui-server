import { Column, Text, Paragraph, KeyHints, useKey, getState, theme } from "easy-tui/react"
import * as tui from "easy-tui/tui"
import { entityName } from "../model/fields"
import { confirm, closeConfirm, doDelete, Confirm } from "../state/confirm"

/** "¿Borrar?" con sus propios atajos: solo existen mientras se ve. */
export function ConfirmDialog(cur: number, width: number): string[] {
    useKey("s", () => { doDelete(cur) })
    useKey("S", () => { doDelete(cur) })
    useKey("enter", () => { doDelete(cur) })
    useKey("n", () => { closeConfirm() })

    const c: Confirm = getState(confirm)
    const t = theme()
    const w = Math.max(40, Math.min(64, width - 4))
    let body: string[][] = []
    body.push(Text("¿Borrar " + entityName(c.entity) + " " + c.id + "?", { bold: true }))
    body.push(Paragraph({ value: c.text, width: w - 6 }))
    body.push([""])
    if (c.error != "") { body.push(Paragraph({ value: c.error, width: w - 6, color: t.danger })) }
    body.push(KeyHints({ hints: [["s/⏎", "borrar"], ["n/esc", "cancelar"]] }))
    return tui.modal(Column({ gap: 0 }, ...body), { title: "Borrar", width: w, variant: "danger" })
}
