// Cliente TUI (modo React de easy-tui) para la API de planing (server-data).
//
// Uso:  build/planing-tui [url-base]
//
// Sin argumento usa la variable de entorno $server (p. ej. "root@1.2.3.4"):
// se quita el "usuario@" y se completa con http:// y el puerto 8080.
//
// Las peticiones se hacen con `curl` (spawnSync), igual que el servidor usa
// `sqlite3`: son síncronas y van a localhost, así que basta para una TUI.
//
// Obras, operarios, planing, materiales y tareas se pueden dar de alta (a),
// modificar (e) y borrar (supr / D) desde sus tablas. Las tareas son la copia
// local de Google Tasks (tabla google_tasks): los cambios no llegan a Google.
//
//   config.ts     constantes y dirección del servidor
//   api/          peticiones HTTP
//   helpers/      formato, fechas, validación
//   model/        tablas y formularios (qué datos hay)
//   state/        estado global (stores) y sus acciones
//   components/   piezas de la pantalla
//   screens.ts, shortcuts.ts, app.ts
import { mount } from "easy-tui/react"
import { App } from "./app"

mount(App)
