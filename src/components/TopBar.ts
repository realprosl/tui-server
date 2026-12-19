import { View, Header, Row, Tag, Text, Muted } from "easy-tui/tui"
import { health } from "../state/health"
import { base } from "../config"

/** Cabecera con el estado de la conexión. */
export function TopBar(width: number): View {
    const h = health.get()
    return Header({ title: "Planing", width: width },
        Row({ gap: 2 },
            h.message == "" ? Muted("comprobando…") : Tag({ variant: h.ok ? "success" : "danger" }, Text(h.message)),
            Muted(base)))
}
