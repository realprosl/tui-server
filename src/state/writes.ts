// Qué hay que volver a descargar.
import { getState, requestRender } from "easy-tui/react"
import { detail } from "./detail"
import { invalidateExcept, requestLoad } from "./tables"
import { queueHealth, queueDetail, restartPending } from "./pending"

/** Tras escribir: recarga la tabla visible y marca el resto como pendiente. */
export function afterWrite(cur: number): void {
    invalidateExcept(cur)
    queueHealth()
    if (getState(detail).open) { queueDetail() }
    if (cur >= 0) { requestLoad(cur) } else { restartPending(); requestRender() }
}

export function reload(i: number): void {
    queueHealth()
    if (i >= 0) { requestLoad(i) } else { restartPending(); requestRender() }
}
