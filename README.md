# planing-tui

Cliente para la API de planing de `../server-data`, en el terminal o en el navegador. Usa
[easy-ui](https://github.com/realprosl/easy-ui) (antes easy-tui) fijado a `v0.9.0` y hace las
peticiones con `curl`.

```bash
etsc install                                # descarga easy-ui v0.9.0 (la primera vez)
etsc build --release
./build/planing-tui                         # en el terminal; usa $server (root@1.2.3.4 → http://1.2.3.4:8080)
./build/planing-tui http://servidor:9000    # o una URL explícita
./build/planing-tui --web                   # en el navegador (puerto 8090; --port n para otro)
```

`etsc install` reescribe el alias de `estatic.config.json` y `tsconfig.json`
con la ruta absoluta de tu máquina; no hace falta subir ese cambio.

## En el navegador

Los componentes son los mismos que en el terminal; la web solo añade su CSS (`src/web.ts`).
Funcionan las mismas teclas y, además, el ratón: un clic en una pestaña o en una pastilla de
filtro la elige, y en la tabla un clic elige la fila y otro la abre. En el móvil se ve en una
columna.

Escucha solo en este equipo y la dirección que enseña lleva una clave. **Quien la tenga puede
cambiar los datos**: no la compartas. Para abrirlo desde otro equipo, `ssh -L 8090:127.0.0.1:8090 equipo`.

## Estructura

```
src/
  main.ts        arranque (terminal o --web)
  web.ts         CSS de la versión web
  app.ts         componente raíz: navegación y diálogos
  screens.ts     pantalla principal y ficha
  shortcuts.ts   atajos de teclado
  config.ts      constantes y dirección del servidor
  api/           peticiones HTTP
  helpers/       formato, fechas, validación, búsqueda por nombre
  model/         qué tablas y formularios hay
  state/         estado global (stores y señales), sus acciones y la cola de descargas
  components/    una pieza de pantalla por archivo
```

En los formularios: tab/↑↓ cambia de campo, ⏎ guarda y esc cancela. Obra y
operario se escriben por id o por parte del nombre (debajo se ve a quién
apuntan). Dentro de una ficha, el alta ya trae la obra/operario rellenos. La
API no deja borrar una obra u operario que aún tenga asignaciones o materiales.

Las tareas se guardan solo en la copia local (`google_tasks`): los cambios no
llegan a Google Tasks y una nueva sincronización desde Google podría
sobrescribirlos. La lista se elige escribiendo parte de su nombre y, en las
notas, los saltos de línea se escriben como `\n`.

La dirección sale de la variable de entorno `$server`: se quita el `usuario@`
y, si faltan, se añaden `http://` y el puerto `8080`. Sin `$server` ni
argumento usa `127.0.0.1:8080`.

| Tecla | Acción |
|---|---|
| ←/→, 1–6 | Pestaña: Obras, Resumen, Operarios, Planing, Materiales, Tareas |
| ↑/↓, re/av pág, inicio/fin | Moverse por la tabla |
| ⏎ | Abrir ficha (obra, operario o tarea) |
| s / S | Ordenar por la siguiente columna / invertir |
| / | Buscar en la tabla (filtra en vivo; ⏎ o ↓ vuelve a la tabla, esc borra) |
| f / F | Pastilla de estado siguiente / anterior |
| p / P | Pastilla de periodo: Todo, Hoy, 7 días, Este mes, Mes pasado |
| d | Filtrar por fechas a medida (desde/hasta) |
| h | Solo hoy |
| [ / ] | Página anterior / siguiente (Planing y Materiales, 500 filas) |
| x | Quitar filtros y búsqueda |
| a | Añadir (obra, operario, asignación de planing, material o tarea, según la tabla) |
| e | Editar la fila seleccionada |
| supr / D | Borrar la fila seleccionada (pide confirmación: s/⏎ sí, n/esc no) |
| E | Editar la obra, operario o tarea de la ficha abierta |
| r | Recargar |
| esc / q | Volver de la ficha / salir |

---

# Proyecto Estatic

Compila el proyecto desde este directorio:

```bash
etsc build
etsc run
etsc build --release   # optimizado (compiler.releaseFlags, por defecto -O2)
```

Sin `--release` el C++ se compila con `-O0`, que tarda bastante menos: úsalo
mientras desarrollas.

El driver instalado utiliza el frontend y el runtime preparados por install.sh.

## Soporte del editor

El proyecto incluye:

- `tsconfig.json` — configura el editor (VSCode/Neovim) para usar
  `moduleResolution: "bundler"` y, sobre todo, `"lib": ["es2022"]` y
  `"types": []`. Eso evita que tsserver añada APIs de DOM o de Node
  (`Buffer`, `__dirname`, etc.) que el dialecto no implementa.
- `types/estatic.d.ts` — declaraciones de los built-ins del dialecto
  (modificadores de memoria `ptr<T>`, `constPtr<T>`, `ref<T>`,
  `constRef<T>`; `readonly<T>`; envoltorios `Optional<T>`, `Result`,
  `Promise`, `Map`, `Set`; handles `Timer`, red/TLS y
  cancelación; `fs.*Sync`, `path.*`, `process.*`, `JSON`, `Console`
  y `console`; transferidor `move<T>(x: ptr<T>)`) y los helpers
  del runtime (`print`, `numberToString`, helpers de Optional/JsonValue).
  `declare global` los expone sin imports.

Para refrescar las declaraciones después de actualizar el compilador:

```bash
etsc update-types .
```

Si el archivo cambió, el comando conserva antes
`types/estatic.d.ts.bak`.

Si tu editor sigue marcando errores sobre tipos del dialecto, abre la
paleta de comandos y elige "TypeScript: Restart TS Server".
