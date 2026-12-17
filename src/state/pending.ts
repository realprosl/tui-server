// Cargas pendientes: se pinta primero "Cargando…" y se descarga en el
// siguiente frame (las peticiones son síncronas). Solo este archivo cambia
// estas variables; el resto usa sus funciones.

export let pendingTable: number = 0
export let pendingHealth: boolean = true
export let pendingDetail: boolean = false
export let pendingShown: boolean = false

export function queueTable(i: number): void {
    pendingTable = i
    pendingShown = false
}

export function queueHealth(): void {
    pendingHealth = true
}

export function queueDetail(): void {
    pendingDetail = true
}

/** Vuelve a mostrar "Cargando…" antes de la siguiente descarga. */
export function restartPending(): void {
    pendingShown = false
}

export function markShown(): void {
    pendingShown = true
}

export function healthDone(): void {
    pendingHealth = false
}

export function detailDone(): void {
    pendingDetail = false
}

export function tableDone(): void {
    pendingTable = -1
}
