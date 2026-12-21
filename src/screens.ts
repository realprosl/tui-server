// Las dos pantallas: las pestañas principales y la ficha.
import { View, Style, component, useStore, useScreenSize, split, FILL, percent, Column, Row, Text, Tabs, Breadcrumb } from "easy-ui/ui"
import { Web } from "easy-ui/html"
import { MAIN_LABELS } from "./config"
import { table } from "./state/tables"
import { detail, sub, Detail } from "./state/detail"
import { current, tab, goTab, moveTab } from "./state/nav"
import { TopBar } from "./components/TopBar"
import { SearchBar, searchBarHeight } from "./components/SearchBar"
import { StatusLine } from "./components/StatusLine"
import { DataTable } from "./components/DataTable"
import { InfoPanel } from "./components/InfoPanel"

const ficha: Style[] = [new Web({ className: "ficha" })]

export function MainScreen(): View {
    const [width, height] = useScreenSize()
    const i = tab.get()
    return Column({ width: FILL },
        component("cabecera", () => TopBar()),
        Tabs({ labels: MAIN_LABELS, active: i, onChange: (n: number) => { goTab(n) } }),
        component("tabla", () => TableArea({ table: i, width: width, height: height - 4 })))
}

export function DetailScreen(): View {
    const [width, height] = useScreenSize()
    const section = useStore(detail, (d: Detail): string => d.section)
    const title = useStore(detail, (d: Detail): string => d.title)
    const hasTable = current.get() >= 0
    const body = height - 3
    const cols = split(width, [2, 3])
    return Column({ width: FILL },
        component("cabecera", () => TopBar()),
        Row({ gap: 0 }, Text(" "), Breadcrumb({ items: ["Planing", section, title] })),
        hasTable
            ? Row({ gap: 1, style: ficha },
                component("datos", () => InfoPanel({ width: percent(40), height: body })),
                component("tablas", () => DetailTables({ width: cols[1], height: body })))
            : component("datos", () => InfoPanel({ width: FILL, height: body })))
}

interface AreaProps {
    /** Columnas que le tocan: para decidir si la barra de búsqueda cabe en una línea. */
    width: number;
    height: number;
}

/** La columna derecha de la ficha: pestañas y tabla. */
function DetailTables(props: AreaProps): View {
    const labels = detail.get().subLabels
    const i = current.get()
    const height = props.height
    return Column({ width: FILL },
        labels.length > 1 ? Tabs({ labels: labels, active: sub.get(), onChange: (n: number) => { moveTab(n - sub.peek()) } }) : Text("\n"),
        component("tabla", () => TableArea({ table: i, width: props.width, height: height - 2 })))
}

interface TableAreaProps {
    table: number;
    width: number;
    height: number;
}

/** Buscador, línea de estado y tabla. */
function TableArea(props: TableAreaProps): View {
    const i = props.table
    const bar = searchBarHeight(table(i), props.width)
    return Column({ width: FILL },
        SearchBar({ table: i, width: props.width }),
        StatusLine(i),
        DataTable({ table: i, height: props.height - bar - 1 }))
}
