import "server-only"
import type { SongCategory } from "@/generated/prisma/client"
import { prisma } from "@/shared/server/prisma"
import { isSaturdayConcert, isSingleWorshipEvent } from "@/features/services/service-rules"

export type ServiceBody = {
  title?: string
  eventDate?: string
  jubiloSongIds?: string[]
  adoracionSongIds?: string[]
  // Opcional: la alabanza de la ofrenda, después de la adoración (de júbilo o de adoración)
  offeringSongId?: string | null
  // Leader's guide after the last song (optional, one item per line)
  prayerGuide?: string | null
  announcements?: string | null
}

// Un servicio ya validado, listo para guardarse (service-queries.ts)
export type ServiceInput = {
  title: string
  eventDate: Date
  prayerGuide: string | null
  announcements: string | null
  songs: Array<{ songId: string; category: SongCategory; position: number; isOffering: boolean }>
}

type ParsedService = { error: string } | { error?: undefined, data: ServiceInput }

const MAX_TITLE_LENGTH = 200
const MAX_GUIDE_LENGTH = 5000
const MAX_SONGS = 50
const CONCERT_ERROR = "El concierto lleva 4 alabanzas: bienvenida, ofrenda y despedida de júbilo, y el llamado de adoración"

// Empty or whitespace-only text is stored as null. También lo usan las peticiones de la iglesia
export const optionalText = (value: unknown) =>
  typeof value === "string" && value.trim() ? value.trim().slice(0, MAX_GUIDE_LENGTH) : null

const isIdList = (value: unknown): value is string[] =>
  Array.isArray(value) && value.length <= MAX_SONGS && value.every(id => typeof id === "string" && id.length <= 100)

// Shared by create (POST) and edit (PUT): validates the body and builds the ordered song list
// júbilo → adoración → ofrenda. Solo acepta alabanzas del cancionero de la iglesia de la sesión.
// Un concierto de sábado manda en jubiloSongIds la bienvenida y la despedida, en adoracionSongIds
// el llamado y en offeringSongId la ofrenda (de júbilo); se guarda bienvenida → ofrenda → llamado → despedida.
export async function parseServiceBody(churchId: string, body: ServiceBody): Promise<ParsedService> {
  const { title, eventDate, jubiloSongIds = [], adoracionSongIds = [] } = body
  const offeringSongId = body.offeringSongId || null

  if (!isIdList(jubiloSongIds) || !isIdList(adoracionSongIds) || (offeringSongId !== null && typeof offeringSongId !== "string")) {
    return { error: "Selección de canciones inválida" }
  }
  const selectedIds = [...jubiloSongIds, ...adoracionSongIds, ...(offeringSongId ? [offeringSongId] : [])]
  const parsedDate = typeof eventDate === "string" && eventDate ? new Date(eventDate) : null

  if (typeof title !== "string" || !title.trim() || title.length > MAX_TITLE_LENGTH || !parsedDate || Number.isNaN(parsedDate.getTime())) {
    return { error: "Título y fecha del evento son obligatorios" }
  }

  // Studies, seminars and the weekend 9:45 gathering: one worship song, no júbilo, offering or leader's guide
  const singleWorship = isSingleWorshipEvent(title, parsedDate)
  const concert = isSaturdayConcert(title, parsedDate)
  if (concert) {
    if (jubiloSongIds.length !== 2 || adoracionSongIds.length !== 1 || !offeringSongId) {
      return { error: CONCERT_ERROR }
    }
  } else if (singleWorship) {
    if (jubiloSongIds.length > 0 || adoracionSongIds.length !== 1 || offeringSongId) {
      return { error: "Este evento lleva solo 1 canción de adoración, sin júbilo ni ofrenda" }
    }
  } else if (jubiloSongIds.length < 1 || adoracionSongIds.length < 1) {
    return { error: "Selecciona al menos 1 canción de júbilo y 1 de adoración, sin repetir" }
  }

  if (new Set(selectedIds).size !== selectedIds.length) {
    return { error: "No repitas canciones en el servicio" }
  }

  const songs = await prisma.song.findMany({ where: { id: { in: selectedIds }, churchId }, select: { id: true, category: true } })
  const categoryOf = new Map(songs.map(song => [song.id, song.category]))
  const matches = (ids: string[], category: SongCategory) => ids.every(id => categoryOf.get(id) === category)

  if (!matches(jubiloSongIds, "jubilo") || !matches(adoracionSongIds, "adoracion")) {
    return { error: "La selección no coincide con los tipos de canción" }
  }

  // La ofrenda puede ser de júbilo o de adoración; se guarda con su propio tipo
  const offeringCategory = offeringSongId ? categoryOf.get(offeringSongId) : undefined
  if (offeringSongId && !offeringCategory) {
    return { error: "La selección no coincide con los tipos de canción" }
  }

  if (concert && offeringCategory !== "jubilo") {
    return { error: CONCERT_ERROR }
  }

  const ordered = concert ? [
    { songId: jubiloSongIds[0], category: "jubilo" as const, isOffering: false },
    { songId: offeringSongId as string, category: "jubilo" as const, isOffering: true },
    { songId: adoracionSongIds[0], category: "adoracion" as const, isOffering: false },
    { songId: jubiloSongIds[1], category: "jubilo" as const, isOffering: false }
  ] : [
    ...jubiloSongIds.map(songId => ({ songId, category: "jubilo" as const, isOffering: false })),
    ...adoracionSongIds.map(songId => ({ songId, category: "adoracion" as const, isOffering: false })),
    ...(offeringSongId && offeringCategory ? [{ songId: offeringSongId, category: offeringCategory, isOffering: true }] : [])
  ]

  return {
    data: {
      title: title.trim(),
      eventDate: parsedDate,
      prayerGuide: singleWorship || concert ? null : optionalText(body.prayerGuide),
      announcements: singleWorship || concert ? null : optionalText(body.announcements),
      songs: ordered.map((song, index) => ({ ...song, position: index + 1 }))
    }
  }
}
