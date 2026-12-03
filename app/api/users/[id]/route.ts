import { updateUserResponse } from "@/features/users/server/user-responses"
import { forbidden } from "@/shared/server/http"
import { requirePermission } from "@/shared/server/session"

type RouteContext = {
  params: Promise<{ id: string }>
}

// Cambia el nombre, el rol, la contraseña o si está activa una cuenta de la iglesia de la sesión
export async function PUT(req: Request, context: RouteContext) {
  const sessionUser = await requirePermission("manageUsers")
  if (!sessionUser) return forbidden("No tienes permiso para administrar usuarios")
  return updateUserResponse(sessionUser.churchId, sessionUser, (await context.params).id, req)
}
