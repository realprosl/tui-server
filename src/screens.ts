// Las dos pantallas: las pestañas principales y la ficha.
import { View, component, useStore, useTerminalSize, split, Column, Row, Text, Tabs, Breadcrumb } from "easy-tui/tui"
import { MAIN_LABELS } from "./config"
import { table } from "./state/tables"
import { detail, sub, Detail } from "./state/detail"
import { current, tab } from "./state/nav"
import { TopBar } from "./components/TopBar"
import { SearchBar, searchBarHeight } from "./components/SearchBar"
import { StatusLine } from "./components/StatusLine"
import { DataTable } from "./components/DataTable"
import { InfoPanel } from "./components/InfoPanel"

export function MainScreen(): View {
    const [width, height] = useTerminalSize()
    const i = tab.get()
    return Column({ width: width },
        component("cabecera", () => TopBar(width)),
        Tabs({ labels: MAIN_LABELS, active: i, width: width }),
        component("tabla", () => TableArea({ table: i, width: width, height: height - 4 })))
}

export function DetailScreen(): View {
    const [width, height] = useTerminalSize()
    const section = useStore(detail, (d: Detail): string => d.section)
    const title = useStore(detail, (d: Detail): string => d.title)
    const hasTable = current.get() >= 0
    const body = height - 3
    const cols = split(width, [2, 3])
    return Column({ width: width },
        component("cabecera", () => TopBar(width)),
        Row({ gap: 0 }, Text(" "), Breadcrumb({ items: ["Planing", section, title], width: width - 2 })),
        hasTable
            ? Row({},
                component("datos", () => InfoPanel({ width: cols[0], height: body })),
                component("tablas", () => DetailTables({ width: cols[1], height: body })))
            : component("datos", () => InfoPanel({ width: width, height: body })))
}

interface AreaProps {
    width: number;
    height: number;
}

/** La columna derecha de la ficha: pestañas y tabla. */
function DetailTables(props: AreaProps): View {
    const labels = detail.get().subLabels
    const i = current.get()
    const width = props.width
    const height = props.height
    return Column({ width: width },
        labels.length > 1 ? Tabs({ labels: labels, active: sub.get(), width: width }) : Text("\n"),
        component("tabla", () => TableArea({ table: i, width: width, height: height - 2 })))
}

interface TableAreaProps {
    table: number;
    width: number;
    height: number;
}

/** Buscador, línea de estado y tabla. */
function TableArea(props: TableAreaProps): View {
    const i = props.table
    const width = props.width
    const bar = searchBarHeight(table(i), width)
    return Column({ width: width },
        SearchBar({ table: i, width: width }),
        StatusLine(i),
        DataTable({ table: i, width: width, height: props.height - bar - 1 }))
}
