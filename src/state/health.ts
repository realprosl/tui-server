// Estado de la conexión con el servidor.
import { createStore, setState } from "easy-tui/react"
import { parse, objectGet } from "estatic:json"
import { httpGet } from "../api/http"
import { cellFor } from "../helpers/format"
import { base } from "../config"

export interface Health { message: string; ok: boolean }

const initial: Health = { message: "", ok: false }
export const health = createStore<Health>(initial)

export function checkHealth(): void {
    const f = httpGet(base + "/api/health")
    if (!f.ok) {
        const failed: Health = { message: f.error, ok: false }
        setState(health, failed)
        return
    }
    let message = "conectado"
    const p = parse(f.body)
    if (p.isOk()) {
        const v = p.value()
        message = cellFor("obras", objectGet(v, "obras")) + " obras · " + cellFor("planing", objectGet(v, "planing")) + " asignaciones"
    }
    const next: Health = { message: message, ok: true }
    setState(health, next)
}
