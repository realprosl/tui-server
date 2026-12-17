// Constantes y dirección del servidor.
import process, { argument, argumentCount } from "estatic:process"

export const PAGE_SIZE: number = 500
export const MAIN_LABELS: string[] = ["Obras", "Resumen", "Operarios", "Planing", "Materiales", "Tareas"]
export const MAIN_COUNT: number = 6

const DEFAULT_HOST: string = "127.0.0.1"
const DEFAULT_PORT: string = "8080"

/** "root@1.2.3.4" → "http://1.2.3.4:8080"; respeta esquema y puerto si vienen. */
function toBaseUrl(target: string): string {
    let t = target.trim()
    if (t == "") { t = DEFAULT_HOST }
    let scheme = "http://"
    const sep = t.indexOf("://")
    if (sep >= 0) {
        scheme = t.slice(0, sep + 3)
        t = t.slice(sep + 3)
    }
    const at = t.lastIndexOf("@")
    if (at >= 0) { t = t.slice(at + 1) }
    while (t.endsWith("/")) { t = t.slice(0, t.length - 1) }
    if (t.indexOf(":") < 0) { t = t + ":" + DEFAULT_PORT }
    return scheme + t
}

function serverFromEnv(): string {
    const env = process.env
    const v = env["server"]
    return v === undefined ? "" : v
}

export const base: string = toBaseUrl(argumentCount() > 1 ? argument(1) : serverFromEnv())
