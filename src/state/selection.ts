// Fila resaltada en la tabla visible. No es un store a propósito: se anota en
// cada render y un store volvería a pedir otro render.

let row: string[] = []

export function highlight(next: string[]): void {
    row = next
}

export function clearHighlight(): void {
    row = []
}

export function highlighted(): string[] {
    return row
}
