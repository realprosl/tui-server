import { Box, Alert, Column, KeyValue, Muted, Text, ProgressBar, Paragraph, getState } from "easy-tui/react"
import { toFixed } from "estatic:number"
import { detail, Detail } from "../state/detail"

/** Los datos de la ficha abierta. */
export function InfoPanel(width: number, height: number): string[] {
    const d: Detail = getState(detail)
    const inner = width - 4
    let content: string[] = []
    if (d.error != "") {
        content = Alert({ message: d.error, width: inner, variant: "danger", title: "Error" })
    } else if (d.pairs.length == 0) {
        content = Muted("Cargando…")
    } else {
        content = KeyValue({ pairs: d.pairs, width: inner })
        if (d.kind == "obra" && d.pctMo >= 0) {
            const moBad = d.objMo > 0 && d.pctMo > d.objMo
            const matBad = d.objMat > 0 && d.pctMat > d.objMat
            content = Column({ gap: 0 }, content,
                [""],
                Text("Coste sobre contrato", { bold: true }),
                Muted("Mano de obra: " + toFixed(d.pctMo, 1) + "% (objetivo " + toFixed(d.objMo, 0) + "%)"),
                ProgressBar({ value: Math.min(1, d.pctMo / 100), width: inner, variant: moBad ? "danger" : "success" }),
                Muted("Materiales: " + toFixed(d.pctMat, 1) + "% (objetivo " + toFixed(d.objMat, 0) + "%)"),
                ProgressBar({ value: Math.min(1, d.pctMat / 100), width: inner, variant: matBad ? "danger" : "success" }))
        }
        if (d.kind == "tarea") {
            const notes = d.notes == "" ? Muted("(sin notas)") : Paragraph({ value: d.notes, width: inner })
            content = Column({ gap: 0 }, content, [""], Text("Notas", { bold: true }), notes)
        }
    }
    return Box({ width: width, height: height, title: "Ficha" }, content)
}
