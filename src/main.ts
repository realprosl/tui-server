// Cliente (easy-ui) para la API de planing (server-data), en el terminal o en el navegador.
//
// Uso:  build/planing-tui [--web [--port n]] [url-base]
//
// Sin url usa la variable de entorno $server (p. ej. "root@1.2.3.4"): se quita el
// "usuario@" y se completa con http:// y el puerto 8080.
//
// Las peticiones se hacen con `curl` (spawnSync), igual que el servidor usa
// `sqlite3`: son síncronas y van a localhost, así que basta para una TUI.
//
// Obras, operarios, planing, materiales y tareas se pueden dar de alta (a),
// modificar (e) y borrar (supr / D) desde sus tablas. Las tareas son la copia
// local de Google Tasks (tabla google_tasks): los cambios no llegan a Google.
//
//   config.ts     constantes, dirección del servidor y opciones
//   api/          peticiones HTTP
//   helpers/      formato, fechas, validación
//   model/        tablas y formularios (qué datos hay)
//   state/        estado global (stores y señales) y sus acciones
//   components/   piezas de la pantalla, las mismas en el terminal y en la web
//   screens.ts, shortcuts.ts, app.ts
import { mount } from "easy-ui/tui"
import { serve } from "easy-ui/html"
import { web, port } from "./config"
import { App } from "./app"
import { css } from "./web"

if (web) {
    const url = serve(App, { port: port, title: "Planing", css: css })
    if (url.isOk()) {
        print("Planing está en " + url.value() + "\nctrl+c lo cierra. Quien tenga esa dirección puede cambiar los datos.")
    } else {
        printError(url.error())
    }
} else {
    mount(App)
}
