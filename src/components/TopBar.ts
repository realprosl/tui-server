import { Header, getState } from "easy-tui/react"
import * as tui from "easy-tui/tui"
import { health, Health } from "../state/health"
import { base } from "../config"

export interface TopBarProps {
    width: number;
}

export function TopBar(props: TopBarProps): string[] {
    const h: Health = getState(health)
    const status = h.message == "" ? tui.muted("comprobando…") : (h.ok ? tui.tag(h.message, "success") : tui.tag(h.message, "danger"))
    return Header({ title: "Planing", right: status + "  " + tui.muted(base), width: props.width })
}
