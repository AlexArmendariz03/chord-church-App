import "server-only"
import { prisma } from "@/shared/server/prisma"
import type { LivePosition } from "../live-position"

// La posición en vivo del servicio, guardada en el mismo servicio. Siempre dentro de la iglesia de
// la sesión: nadie ve ni mueve el servicio de otra iglesia.

const toPosition = (service: { liveSongId: string | null; livePage: number; liveGuideStep: number | null; liveUpdatedAt: Date | null }): LivePosition => ({
  songId: service.liveSongId,
  page: service.livePage,
  guideStep: service.liveGuideStep,
  updatedAt: service.liveUpdatedAt?.toISOString() ?? null
})

const LIVE_SELECT = { liveSongId: true, livePage: true, liveGuideStep: true, liveUpdatedAt: true } as const

export const findLivePosition = async (churchId: string, serviceId: string) => {
  const service = await prisma.service.findFirst({ where: { id: serviceId, churchId }, select: LIVE_SELECT })
  return service ? toPosition(service) : null
}

// La alabanza tiene que ser de ese servicio; si no, no se guarda (null)
export const saveLivePosition = async (churchId: string, serviceId: string, { songId, page, guideStep }: { songId: string; page: number; guideStep: number | null }) => {
  const song = await prisma.serviceSong.findFirst({ where: { id: songId, serviceId, service: { churchId } }, select: { id: true } })
  if (!song) return null
  const service = await prisma.service.update({
    where: { id: serviceId, churchId },
    data: { liveSongId: songId, livePage: page, liveGuideStep: guideStep, liveUpdatedAt: new Date() },
    select: LIVE_SELECT
  })
  return toPosition(service)
}
