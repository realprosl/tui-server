// Peticiones a la API con `curl` (spawnSync): síncronas, van a localhost.
import { spawnSync, SpawnSyncReturns } from "estatic:child_process"
import { parse, objectGet, asString, isString, isObject } from "estatic:json"

export class Fetched {
    ok: boolean = false
    error: string = ""
    body: string = ""
}

export function httpGet(url: string): Fetched {
    let f: Fetched = new Fetched()
    const r: SpawnSyncReturns = spawnSync("curl", ["-sS", "--max-time", "8", "-w", "\n%{http_code}", url])
    if (r.error !== undefined || r.status != 0) {
        f.error = "sin conexión con " + url
        return f
    }
    const out = r.stdout
    const nl = out.lastIndexOf("\n")
    const code = nl >= 0 ? out.slice(nl + 1).trim() : ""
    f.body = nl >= 0 ? out.slice(0, nl) : out
    if (code != "200") {
        f.error = "HTTP " + code
        const p = parse(f.body)
        if (p.isOk()) {
            const v = p.value()
            if (isObject(v)) {
                const e = objectGet(v, "error")
                if (isString(e)) { f.error = f.error + ": " + asString(e) }
            }
        }
        return f
    }
    f.ok = true
    return f
}

/** POST/PUT/DELETE con cuerpo JSON. Acepta 200 y 201. */
export function httpSend(method: string, url: string, body: string): Fetched {
    let f: Fetched = new Fetched()
    let args: string[] = ["-sS", "--max-time", "8", "-X", method, "-w", "\n%{http_code}"]
    if (body != "") {
        args.push("-H")
        args.push("Content-Type: application/json")
        args.push("--data-binary")
        args.push(body)
    }
    args.push(url)
    const r: SpawnSyncReturns = spawnSync("curl", args)
    if (r.error !== undefined || r.status != 0) {
        f.error = "sin conexión con " + url
        return f
    }
    const out = r.stdout
    const nl = out.lastIndexOf("\n")
    const code = nl >= 0 ? out.slice(nl + 1).trim() : ""
    f.body = nl >= 0 ? out.slice(0, nl) : out
    if (code != "200" && code != "201") {
        f.error = "HTTP " + code
        const p = parse(f.body)
        if (p.isOk()) {
            const v = p.value()
            if (isObject(v)) {
                const e = objectGet(v, "error")
                if (isString(e)) { f.error = asString(e) }
            }
        }
        return f
    }
    f.ok = true
    return f
}
