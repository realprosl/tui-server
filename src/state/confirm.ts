// Confirmación de borrado.
import { createStore } from "easy-tui/tui"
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

export function closeConfirm(): void { confirm.reset() }

export function openConfirm(entity: string, id: string, text: string): void {
    if (entity == "" || id == "") { return }
    let c: Confirm = new Confirm()
    c.open = true
    c.entity = entity
    c.id = id
    c.text = text
    confirm.set(c)
}

export function doDelete(cur: number): void {
    let c: Confirm = confirm.peek()
    const f = httpSend("DELETE", `${base}${entityPath(c.entity)}/${c.id}`, "")
    if (!f.ok) {
        c.error = f.error
        confirm.set(c)
        return
    }
    closeConfirm()
    afterWrite(cur)
}
