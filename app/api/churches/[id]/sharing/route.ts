import { NextResponse } from "next/server"
import { setSongSharing } from "@/features/churches/server/church-sharing"
import { MASTER_CHURCH_ID } from "@/features/churches/song-sharing"
import { errorResponse, forbidden, handle } from "@/shared/server/http"
import { requirePermission } from "@/shared/server/session"

type RouteContext = {
  params: Promise<{ id: string }>
}

// Enciende o apaga "Recibir el cancionero de El Palomar" en una iglesia (solo el master). Encendido,
// le copia las alabanzas del Palomar y responde cuántas copió
export async function PUT(req: Request, context: RouteContext) {
  if (!(await requirePermission("manageChurches"))) return forbidden("Solo el master puede administrar iglesias")

  return handle(async () => {
    const { id } = await context.params
    if (id === MASTER_CHURCH_ID) return errorResponse("El Palomar es la iglesia de donde se copia el cancionero", 400)
    const { receive } = (await req.json()) as { receive?: unknown }
    if (typeof receive !== "boolean") return errorResponse("Indica si recibe o no el cancionero", 400)
    return NextResponse.json(await setSongSharing(id, receive))
  }, { notFound: "Iglesia no encontrada", failed: "Error al copiar el cancionero" })
}
