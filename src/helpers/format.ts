// Valores JSON → texto de celda o de formulario.
import { isNull, isNumber, isString, isBool, asString, asNumber, asBool } from "estatic:json"
import { toFixed, isInteger } from "estatic:number"

/** Valor JSON → texto sin formatear (para rellenar formularios). */
export function rawText(v: constRef<JsonValue>): string {
    if (isNull(v)) { return "" }
    if (isString(v)) { return asString(v) }
    if (isNumber(v)) { return numberToString(asNumber(v)) }
    if (isBool(v)) { return asBool(v) ? "1" : "0" }
    return ""
}

const MONEY_KEYS: string[] = ["valor_contrato", "total_mano_obra", "total_materiales", "precio", "total", "gasto_diario", "presupuesto_mano_obra", "unidades"]

function isMoneyKey(key: string): boolean {
    for (let i = 0; i < MONEY_KEYS.length; i++) {
        if (MONEY_KEYS[i] == key) { return true }
    }
    return false
}

// Valor JSON → texto de celda.
export function cellFor(key: string, v: constRef<JsonValue>): string {
    if (isNull(v)) { return "" }
    if (isString(v)) {
        const s = asString(v)
        if ((key == "due" || key == "completed" || key == "updated") && s.length >= 10) { return s.slice(0, 10) }
        if (key == "status") { return s == "completed" ? "completada" : (s == "needsAction" ? "pendiente" : s) }
        return s
    }
    if (isNumber(v)) {
        const n = asNumber(v)
        if (key.startsWith("pct_") || key.startsWith("porcentaje_")) { return toFixed(n, 1) + "%" }
        if (isMoneyKey(key)) { return isInteger(n) && key == "unidades" ? toFixed(n, 0) : toFixed(n, 2) }
        return isInteger(n) ? toFixed(n, 0) : toFixed(n, 2)
    }
    if (isBool(v)) { return asBool(v) ? "sí" : "no" }
    return ""
}
