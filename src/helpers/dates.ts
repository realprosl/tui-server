// Fechas y periodos (usa `date` para respetar la zona horaria).
import { spawnSync, SpawnSyncReturns } from "estatic:child_process"

// Fecha local de hoy (AAAA-MM-DD) usando `date`, para respetar la zona horaria.
export function today(): string {
    const r: SpawnSyncReturns = spawnSync("date", ["+%F"])
    return r.status == 0 ? r.stdout.trim() : ""
}

/** Fecha relativa con GNU date: dateExpr("-6 days") → AAAA-MM-DD. */
export function dateExpr(expr: string): string {
    const r: SpawnSyncReturns = spawnSync("date", ["-d", expr, "+%F"])
    return r.status == 0 ? r.stdout.trim() : ""
}

/** Pastillas de periodo para las tablas con fechas. */
export const DATE_PRESETS: string[] = ["Todo", "Hoy", "7 días", "Este mes", "Mes pasado"]

/** Rango [desde, hasta] de una pastilla de periodo. */
export function presetRange(preset: number): string[] {
    const t = today()
    if (preset == 1) { return [t, t] }
    if (preset == 2) { return [dateExpr("-6 days"), t] }
    const first = t.length == 10 ? t.slice(0, 8) + "01" : ""
    if (preset == 3) { return [first, t] }
    if (preset == 4) { return [dateExpr(first + " -1 month"), dateExpr(first + " -1 day")] }
    return ["", ""]
}

export function isDate(text: string): boolean {
    if (text.length != 10) { return false }
    for (let i = 0; i < 10; i++) {
        const c = text.charCodeAt(i)
        if (i == 4 || i == 7) {
            if (c != 45) { return false }
        } else if (c < 48 || c > 57) {
            return false
        }
    }
    return true
}
