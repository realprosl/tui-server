// Las dos pantallas: las pestañas principales y la ficha.
import { Column, Row, Text, getState } from "easy-tui/react"
import * as tui from "easy-tui/tui"
import { MAIN_LABELS } from "./config"
import { sets } from "./state/tables"
import { detail, Detail } from "./state/detail"
import { TopBar } from "./components/TopBar"
import { TabStrip } from "./components/TabStrip"
import { SearchBar } from "./components/SearchBar"
import { DataTable } from "./components/DataTable"
import { InfoPanel } from "./components/InfoPanel"

export interface ScreenProps {
    /** Pestaña de la pantalla principal. */
    tab: number;
    /** Tabla visible, o -1 si no tiene. */
    table: number;
    /** Pestaña de la ficha. */
    sub: number;
    width: number;
    height: number;
    searching: boolean;
    /** Hay un diálogo encima. */
    hidden: boolean;
    onSearchDone: () => void;
}

export function MainScreen(props: ScreenProps): string[] {
    const tab: number = props.tab
    const width: number = props.width
    const bar = SearchBar({ table: tab, width: width, searching: props.searching, onDone: props.onSearchDone })
    return Column({ gap: 0 },
        TopBar({ width: width }),
        TabStrip({ labels: MAIN_LABELS, active: tab, width: width }),
        bar,
        Text(sets[tab].statusLine()),
        DataTable({ table: tab, width: width, height: props.height - 5 - bar.length, hidden: props.hidden }))
}

export function DetailScreen(props: ScreenProps): string[] {
    const d: Detail = getState(detail)
    const width: number = props.width
    const bodyH = props.height - 3
    const cols = tui.split(width, [2, 3], 1)
    return Column({ gap: 0 },
        TopBar({ width: width }),
        Text(" " + tui.breadcrumb(["Planing", d.section, d.title], width - 2)),
        props.table < 0
            ? InfoPanel({ width: width, height: bodyH })
            : Row({ gap: 1 },
                InfoPanel({ width: cols[0], height: bodyH }),
                DetailTable({ tab: props.tab, table: props.table, sub: props.sub, width: cols[1], height: bodyH,
                    searching: props.searching, hidden: props.hidden, onSearchDone: props.onSearchDone })))
}

/** La columna derecha de la ficha: pestañas, buscador y tabla. */
function DetailTable(props: ScreenProps): string[] {
    const d: Detail = getState(detail)
    const cur: number = props.table
    const width: number = props.width
    const bar = SearchBar({ table: cur, width: width, searching: props.searching, onDone: props.onSearchDone })
    return Column({ gap: 0 },
        d.subLabels.length > 1 ? TabStrip({ labels: d.subLabels, active: props.sub, width: width }) : ["", ""],
        bar.map((line: string) => tui.fitWidth(line, width)),
        Text(tui.fitWidth(sets[cur].statusLine(), width)),
        DataTable({ table: cur, width: width, height: props.height - 3 - bar.length, hidden: props.hidden }))
}
