import "server-only"
import { prisma } from "@/shared/server/prisma"
import type { ChurchListItem, CurrentChurch, ChurchPrayers } from "@/features/churches/types"
import { copySharedSongsInto } from "./church-sharing"

// Consultas de iglesias; solo las usa el master (permiso manageChurches), salvo findChurch,
// que da el nombre de la iglesia de la sesión para el encabezado, y las peticiones de la iglesia

const CHURCH_SELECT = { id: true, name: true } as const

const SUMMARY_SELECT = { ...CHURCH_SELECT, createdAt: true, shareSongs: true, _count: { select: { users: true, songs: true, services: true } } } as const

type ChurchSummaryRow = { id: string; name: string; createdAt: Date; shareSongs: boolean; _count: { users: number; songs: number; services: number } }

const toListItem = ({ _count, createdAt, ...church }: ChurchSummaryRow): ChurchListItem =>
  ({ ...church, ..._count, createdAt: createdAt.toISOString() })

export const listChurches = async (): Promise<ChurchListItem[]> =>
  (await prisma.church.findMany({ orderBy: { name: "asc" }, select: SUMMARY_SELECT })).map(toListItem)

// Una iglesia con cuánto tiene, para su página de administración
export const findChurchSummary = async (id: string): Promise<ChurchListItem | null> => {
  const church = await prisma.church.findUnique({ where: { id }, select: SUMMARY_SELECT })
  return church ? toListItem(church) : null
}

export const findChurch = (id: string): Promise<CurrentChurch | null> =>
  prisma.church.findUnique({ where: { id }, select: CHURCH_SELECT })

// Si la consulta falla, la página sigue sin el nombre de la iglesia en vez de mostrar un error
export const findChurchSafely = async (id: string) => {
  try {
    return await findChurch(id)
  } catch (error) {
    console.error("No se pudo leer la iglesia de la sesión", error)
    return null
  }
}

// Una iglesia nueva recibe el cancionero de las que lo comparten (church-sharing.ts)
export const createChurch = async (name: string) => {
  const church = await prisma.church.create({ data: { name }, select: CHURCH_SELECT })
  await copySharedSongsInto(church.id)
  return church
}

export const renameChurch = (id: string, name: string) =>
  prisma.church.update({ where: { id }, data: { name }, select: CHURCH_SELECT })

// Las peticiones de la iglesia (momento de oración de todos sus servicios)
const PRAYERS_SELECT = { prayerGuide: true } as const

export const findChurchPrayers = async (churchId: string): Promise<ChurchPrayers> =>
  (await prisma.church.findUnique({ where: { id: churchId }, select: PRAYERS_SELECT })) ?? { prayerGuide: null }

export const saveChurchPrayers = (churchId: string, prayers: ChurchPrayers): Promise<ChurchPrayers> =>
  prisma.church.update({ where: { id: churchId }, data: prayers, select: PRAYERS_SELECT })
