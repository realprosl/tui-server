// Confirmación de borrado.
import { createStore, getState, setState, resetFocus } from "easy-tui/react"
import { httpSend } from "../api/http"
import { entityPath } from "../model/fields"
import { base } from "../config"
import { afterWrite } from "./writes"

export class Confirm {
    open: boolean = false
    entity: string = ""
    id: string = ""
    text: string = ""
    error: string = ""
}

export const confirm = createStore<Confirm>(new Confirm())

export function openConfirm(entity: string, id: string, text: string): void {
    if (entity == "" || id == "") { return }
    let c: Confirm = new Confirm()
    c.open = true
    c.entity = entity
    c.id = id
    c.text = text
    setState(confirm, c)
    resetFocus()
}

export function closeConfirm(): void {
    setState(confirm, new Confirm())
    resetFocus()
}

export function doDelete(cur: number): void {
    let c: Confirm = getState(confirm)
    const f = httpSend("DELETE", base + entityPath(c.entity) + "/" + c.id, "")
    if (!f.ok) {
        c.error = f.error
        setState(confirm, c)
        return
    }
    closeConfirm()
    afterWrite(cur)
}
