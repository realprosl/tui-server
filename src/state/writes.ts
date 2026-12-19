// Qué hay que volver a descargar.
import { detail, requestDetail } from "./detail"
import { requestHealth } from "./health"
import { invalidateExcept, requestLoad } from "./tables"

/** Tras escribir: recarga la tabla visible y marca el resto como pendiente. */
export function afterWrite(cur: number): void {
    invalidateExcept(cur)
    if (detail.peek().open) { requestDetail() }
    reload(cur)
}

export function reload(cur: number): void {
    requestLoad(cur)
    requestHealth()
}
