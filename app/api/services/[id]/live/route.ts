import { NextResponse } from "next/server"
import { parseLivePosition } from "@/features/live/live-position"
import { findLivePosition, saveLivePosition } from "@/features/live/server/live-queries"
import { can } from "@/shared/auth/permissions"
import { errorResponse, forbidden, handle, unauthorized } from "@/shared/server/http"
import { requirePermission, requireUser } from "@/shared/server/session"

type RouteContext = {
  params: Promise<{ id: string }>
}

const NOT_FOUND = "Servicio no encontrado"

// Dónde va el dirigente: lo consultan En curso (músicos) y Proyectar cada pocos segundos
export async function GET(_req: Request, context: RouteContext) {
  const user = await requireUser()
  if (!user) return unauthorized()
  if (!can(user.role, "goLive") && !can(user.role, "projectLyrics")) return forbidden("No tienes acceso al servicio en vivo")

  return handle(async () => {
    const position = await findLivePosition(user.churchId, (await context.params).id)
    if (!position) return errorResponse(NOT_FOUND, 404)
    return NextResponse.json(position, { headers: { "Cache-Control": "no-store" } })
  }, { notFound: NOT_FOUND, failed: "Error al consultar el servicio en vivo" })
}

// El dirigente avisa a dónde se movió
export async function PUT(req: Request, context: RouteContext) {
  const user = await requirePermission("leadService")
  if (!user) return forbidden("Solo quien dirige puede mover el servicio en vivo")

  return handle(async () => {
    const parsed = parseLivePosition(await req.json().catch(() => null))
    if (parsed.error !== undefined) return errorResponse(parsed.error, 400)
    const position = await saveLivePosition(user.churchId, (await context.params).id, parsed.data)
    if (!position) return errorResponse(NOT_FOUND, 404)
    return NextResponse.json(position)
  }, { notFound: NOT_FOUND, failed: "Error al guardar el servicio en vivo" })
}
