// Campos de los formularios de cada entidad.

export class FormField {
    key: string
    label: string
    /** text | num | int | date | obra | operario | choice */
    kind: string
    required: boolean
    options: string[] = []
    /** Valor que se guarda por cada opción (vacío = la propia opción). */
    optionValues: string[] = []
    /** Clave de la que se lee el valor al editar (si no, `key`). */
    readKey: string = ""
    /** Solo en el alta (el id de la obra). */
    addOnly: boolean = false

    constructor(key: string, label: string, kind: string, required: boolean) {
        this.key = key
        this.label = label
        this.kind = kind
        this.required = required
    }
}

function choiceField(key: string, label: string, options: string[]): FormField {
    let f = new FormField(key, label, "choice", false)
    f.options = options
    return f
}

/** Valores que guarda un campo de opciones. */
export function choiceValues(f: constRef<FormField>): string[] {
    return f.optionValues.length > 0 ? f.optionValues : f.options
}

export function entityFields(entity: string): FormField[] {
    let out: FormField[] = []
    if (entity == "obra") {
        let id = new FormField("id", "ID (vacío = auto)", "int", false)
        id.addOnly = true
        out.push(id)
        out.push(new FormField("nombre", "Nombre", "text", true))
        out.push(choiceField("estado", "Estado", ["activa", "inactiva", "terminada"]))
        out.push(new FormField("valor_contrato", "Contrato (€)", "num", false))
        out.push(new FormField("fecha_inicio", "Inicio", "date", false))
        out.push(new FormField("fecha_fin", "Fin", "date", false))
        out.push(new FormField("dias_estimados", "Días estimados", "int", false))
        out.push(new FormField("presupuesto_mano_obra", "Presup. mano obra", "num", false))
        out.push(new FormField("porcentaje_mano_obra", "% objetivo MO", "num", false))
        out.push(new FormField("porcentaje_materiales", "% objetivo mat.", "num", false))
    } else if (entity == "operario") {
        out.push(new FormField("nombre", "Nombre", "text", true))
        out.push(new FormField("oficio", "Oficio", "text", false))
        out.push(new FormField("rango", "Rango", "text", false))
        out.push(new FormField("gasto_diario", "Gasto diario (€)", "num", false))
        out.push(choiceField("estado", "Estado", ["activo", "inactivo"]))
    } else if (entity == "planing") {
        out.push(new FormField("fecha", "Fecha", "date", true))
        out.push(new FormField("obra_id", "Obra", "obra", true))
        out.push(new FormField("operario_id", "Operario", "operario", true))
    } else if (entity == "material") {
        let fecha = new FormField("fecha", "Fecha", "date", true)
        fecha.readKey = "fecha_iso"
        out.push(fecha)
        out.push(new FormField("obra_id", "Obra", "obra", true))
        out.push(new FormField("descripcion", "Descripción", "text", true))
        out.push(new FormField("unidades", "Unidades", "num", true))
        out.push(new FormField("unidad", "Unidad", "text", true))
        out.push(new FormField("precio", "Precio (€)", "num", true))
        out.push(choiceField("estado", "Estado", ["pedido", "pendiente", "entregado"]))
    } else if (entity == "tarea") {
        out.push(new FormField("title", "Título", "text", true))
        let lista = new FormField("list_id", "Lista", "lista", true)
        lista.readKey = "list_title"
        out.push(lista)
        let st = choiceField("status", "Estado", ["pendiente", "completada"])
        st.optionValues = ["needsAction", "completed"]
        out.push(st)
        out.push(new FormField("due", "Vence", "date", false))
        out.push(new FormField("notes", "Notas (\\n=salto)", "notes", false))
    }
    return out
}

export function entityPath(entity: string): string {
    if (entity == "obra") { return "/api/obras" }
    if (entity == "operario") { return "/api/operarios" }
    if (entity == "planing") { return "/api/planing" }
    if (entity == "tarea") { return "/api/tareas" }
    return "/api/materiales"
}

/** "Nueva obra", "Nuevo operario"… */
export function newTitle(entity: string): string {
    return (entity == "obra" || entity == "planing" || entity == "tarea" ? "Nueva " : "Nuevo ") + entityName(entity)
}

export function entityName(entity: string): string {
    if (entity == "obra") { return "obra" }
    if (entity == "operario") { return "operario" }
    if (entity == "planing") { return "asignación" }
    if (entity == "tarea") { return "tarea" }
    return "material"
}
