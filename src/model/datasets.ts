// Las tablas de la aplicación y las de cada ficha.
import { Dataset } from "./dataset"

export function obrasSet(): Dataset {
    let d = new Dataset("Obras", "/api/obras",
        ["id", "nombre", "estado", "valor_contrato", "fecha_inicio", "fecha_fin", "dias_estimados"],
        ["ID", "Nombre", "Estado", "Contrato", "Inicio", "Fin", "Días"], "rllrllr")
    d.filterName = "estado"
    d.filterOptions = ["", "activa", "inactiva", "terminada"]
    d.openKind = "obra"
    d.openCell = 0
    d.entity = "obra"
    return d
}

export function resumenSet(): Dataset {
    let d = new Dataset("Resumen", "/api/resumen",
        ["id", "nombre", "valor_contrato", "total_mano_obra", "total_materiales", "pct_mano_obra", "pct_materiales"],
        ["ID", "Obra", "Contrato", "Mano de obra", "Materiales", "% MO", "% Mat."], "rlrrrrr")
    d.openKind = "obra"
    d.openCell = 0
    d.entity = "obra"
    return d
}

export function operariosSet(): Dataset {
    let d = new Dataset("Operarios", "/api/operarios",
        ["id", "nombre", "oficio", "rango", "gasto_diario", "estado"],
        ["ID", "Nombre", "Oficio", "Rango", "Gasto/día", "Estado"], "rlllrl")
    d.filterName = "estado"
    d.filterOptions = ["", "activo", "inactivo"]
    d.openKind = "operario"
    d.openCell = 0
    d.entity = "operario"
    return d
}

export function planingSet(): Dataset {
    let d = new Dataset("Planing", "/api/planing",
        ["fecha", "obra", "operario", "obra_id", "operario_id", "id"],
        ["Fecha", "Obra", "Operario"], "lll")
    d.dates = true
    d.paged = true
    d.openKind = "obra"
    d.openCell = 3
    d.entity = "planing"
    d.idCell = 5
    return d
}

export function materialesSet(): Dataset {
    let d = new Dataset("Materiales", "/api/materiales",
        ["fecha_iso", "obra", "descripcion", "unidades", "unidad", "precio", "total", "estado", "obra_id", "id"],
        ["Fecha", "Obra", "Descripción", "Uds.", "Ud.", "Precio", "Total", "Estado"], "lllrlrrl")
    d.filterName = "estado"
    d.filterOptions = ["", "pedido", "pendiente", "Pendiente", "entregado"]
    d.dates = true
    d.paged = true
    d.openKind = "obra"
    d.openCell = 8
    d.sumCell = 6
    d.entity = "material"
    d.idCell = 9
    return d
}

export function tareasSet(): Dataset {
    let d = new Dataset("Tareas", "/api/tareas",
        ["due", "title", "list_title", "status", "notes", "completed", "updated", "id"],
        ["Vence", "Título", "Lista", "Estado"], "llll")
    d.filterName = "status"
    d.filterOptions = ["", "needsAction", "completed"]
    d.openKind = "tarea"
    d.openCell = 7
    d.entity = "tarea"
    d.idCell = 7
    return d
}

export function obraPlaningSet(id: string): Dataset {
    let d = new Dataset("Planing", "/api/obras/" + id + "/planing",
        ["fecha", "operario", "operario_id", "id"], ["Fecha", "Operario"], "ll")
    d.dates = true
    d.openKind = "operario"
    d.openCell = 2
    d.entity = "planing"
    d.idCell = 3
    return d
}

export function obraMaterialesSet(id: string): Dataset {
    let d = new Dataset("Materiales", "/api/obras/" + id + "/materiales",
        ["fecha_iso", "descripcion", "unidades", "unidad", "precio", "total", "estado", "id"],
        ["Fecha", "Descripción", "Uds.", "Ud.", "Precio", "Total", "Estado"], "llrlrrl")
    d.filterName = "estado"
    d.filterOptions = ["", "pedido", "pendiente", "Pendiente", "entregado"]
    d.sumCell = 5
    d.entity = "material"
    d.idCell = 7
    return d
}

export function operarioPlaningSet(id: string): Dataset {
    let d = new Dataset("Planing", "/api/operarios/" + id + "/planing",
        ["fecha", "obra", "obra_id", "id"], ["Fecha", "Obra"], "ll")
    d.dates = true
    d.openKind = "obra"
    d.openCell = 2
    d.entity = "planing"
    d.idCell = 3
    return d
}
