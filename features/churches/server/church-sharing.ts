import "server-only"
import { Prisma } from "@/generated/prisma/client"
import { prisma } from "@/shared/server/prisma"
import { songsToCopy } from "@/features/churches/song-sharing"

// Compartir el cancionero (solo el master). Las copias son independientes: cada iglesia las edita,
// las borra y las usa en sus servicios, y no cambian si la original cambia.

const COPY_SELECT = { name: true, key: true, category: true, lyrics: true, payload: true, isYouth: true, isService: true } as const

type CopyResult = { songs: number; churches: number }

// Copia las alabanzas de una iglesia a otra, sin repetir las que ya tiene con el mismo nombre
const copyInto = async (sourceSongs: Prisma.SongGetPayload<{ select: typeof COPY_SELECT }>[], targetId: string) => {
  const existing = await prisma.song.findMany({ where: { churchId: targetId }, select: { name: true } })
  const missing = songsToCopy(sourceSongs, existing.map(song => song.name))
  if (missing.length === 0) return 0
  const { count } = await prisma.song.createMany({
    data: missing.map(song => ({ ...song, payload: song.payload ?? Prisma.DbNull, churchId: targetId }))
  })
  return count
}

// Copia el cancionero de una iglesia a todas las demás
const copyToOthers = async (sourceId: string): Promise<CopyResult> => {
  const [sourceSongs, targets] = await Promise.all([
    prisma.song.findMany({ where: { churchId: sourceId }, select: COPY_SELECT }),
    prisma.church.findMany({ where: { id: { not: sourceId } }, select: { id: true } })
  ])
  let songs = 0
  for (const target of targets) songs += await copyInto(sourceSongs, target.id)
  return { songs, churches: targets.length }
}

// Encender copia todo en ese momento (volver a encender copia solo lo nuevo); apagar deja las
// copias como están y ya no copia a las iglesias que se creen después
export const setSongSharing = async (churchId: string, share: boolean) => {
  const church = await prisma.church.update({ where: { id: churchId }, data: { shareSongs: share }, select: { shareSongs: true } })
  const copied = share ? await copyToOthers(churchId) : { songs: 0, churches: 0 }
  return { shareSongs: church.shareSongs, copied }
}

// Una iglesia nueva recibe el cancionero de las que lo comparten
export const copySharedSongsInto = async (churchId: string) => {
  const sources = await prisma.church.findMany({ where: { shareSongs: true, id: { not: churchId } }, select: { id: true }, orderBy: { name: "asc" } })
  let songs = 0
  for (const source of sources) {
    songs += await copyInto(await prisma.song.findMany({ where: { churchId: source.id }, select: COPY_SELECT }), churchId)
  }
  return songs
}
