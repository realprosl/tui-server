import { View, Header, Row, Tag, Text, Muted } from "easy-ui/ui"
import { health } from "../state/health"
import { base } from "../config"

/** Cabecera con el estado de la conexión. */
export function TopBar(): View {
    const h = health.get()
    return Header({ title: "Planing" },
        Row({ gap: 2 },
            h.message == "" ? Muted("comprobando…") : Tag({ variant: h.ok ? "success" : "danger" }, Text(h.message)),
            Muted(base)))
}
