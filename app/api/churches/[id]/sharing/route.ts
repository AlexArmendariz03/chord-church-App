import { NextResponse } from "next/server"
import { setSongSharing } from "@/features/churches/server/church-sharing"
import { errorResponse, forbidden, handle } from "@/shared/server/http"
import { requirePermission } from "@/shared/server/session"

type RouteContext = {
  params: Promise<{ id: string }>
}

// Enciende o apaga "Compartir su cancionero" (solo el master). Encendido, copia sus alabanzas a las
// demás iglesias y responde cuántas copió y a cuántas iglesias
export async function PUT(req: Request, context: RouteContext) {
  if (!(await requirePermission("manageChurches"))) return forbidden("Solo el master puede administrar iglesias")

  return handle(async () => {
    const { share } = (await req.json()) as { share?: unknown }
    if (typeof share !== "boolean") return errorResponse("Indica si se comparte o no", 400)
    return NextResponse.json(await setSongSharing((await context.params).id, share))
  }, { notFound: "Iglesia no encontrada", failed: "Error al compartir el cancionero" })
}
