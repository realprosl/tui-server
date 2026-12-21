import { View, theme, FILL, Box, Alert, Column, KeyValue, Muted, Text, ProgressBar, Paragraph, Empty } from "easy-ui/ui"
import { toFixed } from "estatic:number"
import { detail, Detail } from "../state/detail"

export interface InfoPanelProps {
    width: number;
    height: number;
}

/** Los datos de la ficha abierta. */
export function InfoPanel(props: InfoPanelProps): View {
    return Box({ width: props.width, height: props.height, title: "Ficha" }, Info(detail.get()))
}

function Info(d: Detail): View {
    if (d.error != "") { return Alert({ variant: "danger", title: "Error" }, d.error) }
    if (d.pairs.length == 0) { return Muted("Cargando…") }
    return Column({ width: FILL },
        KeyValue({ pairs: d.pairs }),
        d.kind == "obra" && d.pctMo >= 0 ? Costs(d) : Empty(),
        d.kind == "tarea" ? Notes(d) : Empty())
}

/** Coste de la obra sobre el contrato, frente a su objetivo. */
function Costs(d: Detail): View {
    return Column({},
        Text(""),
        Text("Coste sobre contrato", { bold: true }),
        Cost("Mano de obra", d.pctMo, d.objMo),
        Cost("Materiales", d.pctMat, d.objMat))
}

function Cost(label: string, value: number, goal: number): View {
    return Column({},
        Muted(`${label}: ${toFixed(value, 1)}% (objetivo ${toFixed(goal, 0)}%)`),
        ProgressBar({ value: value / 100, variant: goal > 0 && value > goal ? "danger" : "success" }))
}

function Notes(d: Detail): View {
    return Column({},
        Text(""),
        Text("Notas", { bold: true }),
        d.notes == "" ? Muted("(sin notas)") : Paragraph({ color: theme().fg }, d.notes))
}
