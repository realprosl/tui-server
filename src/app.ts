// Componente raíz: qué pantalla se ve y qué diálogo hay encima.
import { View, component, keepAlive, useEffect, useStore, Screen, Layers, Empty } from "easy-tui/tui"
import { requestLoad } from "./state/tables"
import { requestHealth } from "./state/health"
import { detail, Detail } from "./state/detail"
import { form, Form } from "./state/form"
import { confirm, Confirm } from "./state/confirm"
import { datesOpen } from "./state/nav"
import { useShortcuts } from "./shortcuts"
import { MainScreen, DetailScreen } from "./screens"
import { Hints } from "./components/Hints"
import { DatesDialog } from "./components/DatesDialog"
import { FormDialog } from "./components/FormDialog"
import { ConfirmDialog } from "./components/ConfirmDialog"

export function App(): View {
    const inDetail = useStore(detail, (d: Detail): boolean => d.open)
    const formOpen = useStore(form, (f: Form): boolean => f.open)
    const confirmOpen = useStore(confirm, (c: Confirm): boolean => c.open)
    useShortcuts()
    useEffect(() => {
        requestLoad(0)
        requestHealth()
    }, [])

    return Layers(
        Screen(
            // keepAlive: al volver de la ficha, las tablas siguen donde estaban.
            inDetail ? component("ficha", DetailScreen) : keepAlive("principal", MainScreen),
            component("atajos", Hints)),
        datesOpen.get() ? component("fechas", DatesDialog) : Empty(),
        formOpen ? component("formulario", FormDialog) : Empty(),
        confirmOpen ? component("borrar", ConfirmDialog) : Empty())
}
