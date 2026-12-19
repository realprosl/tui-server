// Descargas en cola. Las peticiones son síncronas y paran la pantalla, así que
// se hacen de una en una y después de pintar: primero se ve "Cargando…".

let names: string[] = []
let jobs: (() => void)[] = []
let scheduled = false

function runNext(): void {
    scheduled = false
    if (jobs.length == 0) { return }
    const job = jobs[0]
    names = names.slice(1)
    jobs = jobs.slice(1)
    job()
    schedule()
}

function schedule(): void {
    if (scheduled || jobs.length == 0) { return }
    scheduled = true
    setTimeout(() => { runNext() }, 0)
}

/** Añade una descarga. Si ya hay una con ese nombre esperando, la sustituye. */
export function enqueue(name: string, job: () => void): void {
    const at = names.indexOf(name)
    if (at >= 0) {
        jobs[at] = job
    } else {
        names.push(name)
        jobs.push(job)
    }
    schedule()
}
