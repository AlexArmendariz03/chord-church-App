import "server-only"
import { sessionAccountWhere } from "@/features/auth/server/session-account"
import { prisma } from "@/shared/server/prisma"
import type { SessionUser } from "@/shared/server/session-token"

// El último acceso de cada cuenta (Usuarios: quién entra y quién no). Se guarda a lo más una vez
// cada pocos minutos para no escribir en la base en cada página. Si falla, la app sigue igual.
const TOUCH_EVERY_MS = 5 * 60 * 1000

const staleBefore = () => new Date(Date.now() - TOUCH_EVERY_MS)

const logFailure = (error: unknown) => console.error("No se pudo guardar el último acceso", error)

// Al iniciar sesión (web y app móvil)
export const markLoggedIn = async (userId: number) => {
  await prisma.user.update({ where: { id: userId }, data: { lastSeenAt: new Date() }, select: { id: true } }).catch(logFailure)
}

// En cada página con sesión: el layout ya leyó la fecha, así que solo escribe si es vieja
export const touchIfStale = async (user: SessionUser, lastSeenAt: Date | null | undefined) => {
  if (lastSeenAt && lastSeenAt > staleBefore()) return
  await prisma.user.update({ where: sessionAccountWhere(user), data: { lastSeenAt: new Date() }, select: { id: true } }).catch(logFailure)
}

// Desde la API (la app móvil no pasa por el layout): una sola escritura que no cambia nada si es reciente
export const touchFromApi = async (user: SessionUser) => {
  const account = user.userId !== undefined ? { id: user.userId } : { churchId: user.churchId, username: user.username }
  await prisma.user.updateMany({
    where: { ...account, OR: [{ lastSeenAt: null }, { lastSeenAt: { lt: staleBefore() } }] },
    data: { lastSeenAt: new Date() }
  }).catch(logFailure)
}
