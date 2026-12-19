import { View, theme, Box, Alert, Column, KeyValue, Muted, Text, ProgressBar, Paragraph, Empty } from "easy-tui/tui"
import { toFixed } from "estatic:number"
import { detail, Detail } from "../state/detail"

export interface InfoPanelProps {
    width: number;
    height: number;
}

/** Los datos de la ficha abierta. */
export function InfoPanel(props: InfoPanelProps): View {
    return Box({ width: props.width, height: props.height, title: "Ficha" }, Info(detail.get(), props.width - 4))
}

function Info(d: Detail, width: number): View {
    if (d.error != "") { return Alert({ width: width, variant: "danger", title: "Error" }, d.error) }
    if (d.pairs.length == 0) { return Muted("Cargando…") }
    return Column({},
        KeyValue({ pairs: d.pairs, width: width }),
        d.kind == "obra" && d.pctMo >= 0 ? Costs(d, width) : Empty(),
        d.kind == "tarea" ? Notes(d, width) : Empty())
}

/** Coste de la obra sobre el contrato, frente a su objetivo. */
function Costs(d: Detail, width: number): View {
    return Column({},
        Text(""),
        Text("Coste sobre contrato", { bold: true }),
        Cost("Mano de obra", d.pctMo, d.objMo, width),
        Cost("Materiales", d.pctMat, d.objMat, width))
}

function Cost(label: string, value: number, goal: number, width: number): View {
    return Column({},
        Muted(`${label}: ${toFixed(value, 1)}% (objetivo ${toFixed(goal, 0)}%)`),
        ProgressBar({ value: value / 100, width: width, variant: goal > 0 && value > goal ? "danger" : "success" }))
}

function Notes(d: Detail, width: number): View {
    return Column({},
        Text(""),
        Text("Notas", { bold: true }),
        d.notes == "" ? Muted("(sin notas)") : Paragraph({ width: width, color: theme().fg }, d.notes))
}
