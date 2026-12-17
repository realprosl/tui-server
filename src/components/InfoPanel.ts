import { Box, Alert, Column, KeyValue, Muted, Text, ProgressBar, Paragraph, getState } from "easy-tui/react"
import { toFixed } from "estatic:number"
import { detail, Detail } from "../state/detail"
import { Nothing } from "./Nothing"

export interface InfoPanelProps {
    width: number;
    height: number;
}

/** Los datos de la ficha abierta. */
export function InfoPanel(props: InfoPanelProps): string[] {
    return Box({ width: props.width, height: props.height, title: "Ficha" },
        InfoContent({ width: props.width - 4 }))
}

interface InfoProps {
    width: number;
}

function InfoContent(props: InfoProps): string[] {
    const d: Detail = getState(detail)
    if (d.error != "") { return Alert({ message: d.error, width: props.width, variant: "danger", title: "Error" }) }
    if (d.pairs.length == 0) { return Muted("Cargando…") }
    return Column({ gap: 0 },
        KeyValue({ pairs: d.pairs, width: props.width }),
        d.kind == "obra" && d.pctMo >= 0 ? Costs({ width: props.width }) : Nothing(),
        d.kind == "tarea" ? Notes({ width: props.width }) : Nothing())
}

/** Coste de la obra sobre el contrato, frente a su objetivo. */
function Costs(props: InfoProps): string[] {
    const d: Detail = getState(detail)
    const moBad = d.objMo > 0 && d.pctMo > d.objMo
    const matBad = d.objMat > 0 && d.pctMat > d.objMat
    return Column({ gap: 0 },
        [""],
        Text("Coste sobre contrato", { bold: true }),
        Muted("Mano de obra: " + toFixed(d.pctMo, 1) + "% (objetivo " + toFixed(d.objMo, 0) + "%)"),
        ProgressBar({ value: Math.min(1, d.pctMo / 100), width: props.width, variant: moBad ? "danger" : "success" }),
        Muted("Materiales: " + toFixed(d.pctMat, 1) + "% (objetivo " + toFixed(d.objMat, 0) + "%)"),
        ProgressBar({ value: Math.min(1, d.pctMat / 100), width: props.width, variant: matBad ? "danger" : "success" }))
}

function Notes(props: InfoProps): string[] {
    const d: Detail = getState(detail)
    return Column({ gap: 0 },
        [""],
        Text("Notas", { bold: true }),
        d.notes == "" ? Muted("(sin notas)") : Paragraph({ value: d.notes, width: props.width }))
}
