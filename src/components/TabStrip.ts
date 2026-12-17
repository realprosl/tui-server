import * as tui from "easy-tui/tui"

/** Pestañas solo de dibujo: se cambian con atajos, no con el foco. */
export function TabStrip(labels: string[], active: number, width: number): string[] {
    let m = new tui.Tabs(labels)
    m.active = active
    return m.view(width, true)
}
