// Hace las descargas pendientes. Se llama al principio del render.
import { useAnimation } from "easy-tui/react"
import { pendingTable, pendingHealth, pendingDetail, pendingShown, markShown, healthDone, tableDone } from "./pending"
import { checkHealth } from "./health"
import { loadDetail } from "./detail"
import { loadTable } from "./tables"

export function runPending(): void {
    if (pendingTable < 0 && !pendingHealth && !pendingDetail) { return }
    if (!pendingShown) {
        // Primer frame: se pinta "Cargando…"; el siguiente tick descarga.
        markShown()
        useAnimation()
        return
    }
    if (pendingHealth) {
        healthDone()
        checkHealth()
    }
    if (pendingDetail) { loadDetail() }
    if (pendingTable >= 0) {
        const i = pendingTable
        tableDone()
        loadTable(i)
    }
}
