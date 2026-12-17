import * as tui from "easy-tui/tui"

export interface TabStripProps {
    labels: string[];
    active: number;
    width: number;
}

/**
 * Pestañas solo de dibujo: se cambian con atajos, no con el foco. No usa el
 * componente Tabs de la librería porque ese entra en el orden del foco.
 */
export function TabStrip(props: TabStripProps): string[] {
    let m = new tui.Tabs(props.labels)
    m.active = props.active
    return m.view(props.width, true)
}
