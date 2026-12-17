// Validación de texto de formulario.

/** Número decimal: signo opcional, dígitos y como mucho un separador ("12", "-3.5", "4,75"). */
export function isNumberText(text: string): boolean {
    let digits = 0
    let seps = 0
    for (let i = 0; i < text.length; i++) {
        const c = text.charCodeAt(i)
        if (c >= 48 && c <= 57) { digits++ }
        else if (c == 46 || c == 44) { seps++; if (seps > 1) { return false } }
        else if (!(c == 45 && i == 0)) { return false }
    }
    return digits > 0
}

export function isAllDigits(text: string): boolean {
    if (text.length == 0) { return false }
    for (let i = 0; i < text.length; i++) {
        const c = text.charCodeAt(i)
        if (c < 48 || c > 57) { return false }
    }
    return true
}
