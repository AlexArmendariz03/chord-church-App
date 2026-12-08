import "server-only"
import { Prisma } from "@/generated/prisma/client"
import { prisma } from "@/shared/server/prisma"
import { MASTER_CHURCH_ID, songsToCopy } from "@/features/churches/song-sharing"

// Recibir el cancionero de El Palomar (solo el master). La copia va en un solo sentido, del Palomar a
// la iglesia, y es independiente: la iglesia la edita, la borra y la usa en sus servicios; no cambia
// si la del Palomar cambia, y lo que la iglesia agregue o edite nunca toca el cancionero del Palomar.

const COPY_SELECT = { name: true, key: true, category: true, lyrics: true, payload: true, isYouth: true, isService: true } as const

// Copia a la iglesia las alabanzas del Palomar que le faltan
const copyMasterSongsInto = async (churchId: string) => {
  const [masterSongs, existing] = await Promise.all([
    prisma.song.findMany({ where: { churchId: MASTER_CHURCH_ID }, select: COPY_SELECT }),
    prisma.song.findMany({ where: { churchId }, select: { name: true } })
  ])
  const missing = songsToCopy(masterSongs, existing.map(song => song.name))
  if (missing.length === 0) return 0
  const { count } = await prisma.song.createMany({
    data: missing.map(song => ({ ...song, payload: song.payload ?? Prisma.DbNull, churchId }))
  })
  return count
}

// Encender copia en ese momento todo el cancionero del Palomar (volver a encenderlo copia solo las
// nuevas); apagar deja las copias como están
export const setSongSharing = async (churchId: string, receive: boolean) => {
  const church = await prisma.church.update({ where: { id: churchId }, data: { receiveSongs: receive }, select: { receiveSongs: true } })
  const copied = receive ? await copyMasterSongsInto(churchId) : 0
  return { receiveSongs: church.receiveSongs, copied }
}
