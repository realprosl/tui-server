// Resolver un registro por id o por parte del nombre.
import { isAllDigits } from "./validate"

/** Coincidencias de `text` en una lista [id, nombre]: id exacto o todas las palabras en el nombre. */
export function lookupMatches(list: constRef<string[][]>, text: string): string[][] {
    const q = text.trim().toLowerCase()
    let out: string[][] = []
    if (q == "") { return out }
    if (isAllDigits(q)) {
        for (let i = 0; i < list.length; i++) {
            if (list[i][0] == q) { out.push(list[i]); return out }
        }
    }
    const words = q.split(" ")
    for (let i = 0; i < list.length; i++) {
        const name = list[i][1].toLowerCase()
        let ok = true
        for (let w = 0; w < words.length; w++) {
            if (words[w] != "" && !name.includes(words[w])) { ok = false; break }
        }
        if (ok) {
            // Un nombre idéntico gana a los parciales.
            if (name == q) { out = [list[i]]; return out }
            out.push(list[i])
        }
    }
    return out
}
