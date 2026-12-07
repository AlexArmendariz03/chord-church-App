import dayjs, { type Dayjs } from "dayjs"
import { isSaturdayConcert, isSingleWorshipEvent } from "@/features/services/service-rules"
import type { ServiceSummary } from "@/features/services/types"
import type { ServiceInput } from "../services-api"

// Lo que guarda el formulario de servicio (service-form.tsx) y cómo pasa de y hacia la API
export type ServiceFormValues = {
  title: string
  eventDate: Dayjs
  jubiloSongIds: string[]
  adoracionSongIds: string[]
  offeringSongId?: string
  // Solo en un concierto de sábado: las dos de júbilo que abren y cierran
  welcomeSongId?: string
  farewellSongId?: string
  prayerGuide?: string
  announcements?: string
}

// Las alabanzas de un servicio guardado, separadas como las pide el formulario
// (en un concierto, la primera de júbilo es la bienvenida y la segunda la despedida)
export const songFields = (service: ServiceSummary) => {
  const jubiloSongIds = service.songs.filter(s => s.category === "jubilo" && !s.isOffering).sort((a, b) => a.position - b.position).map(s => s.songId)
  return {
    jubiloSongIds,
    adoracionSongIds: service.songs.filter(s => s.category === "adoracion" && !s.isOffering).sort((a, b) => a.position - b.position).map(s => s.songId),
    offeringSongId: service.songs.find(s => s.isOffering)?.songId,
    welcomeSongId: jubiloSongIds[0],
    farewellSongId: jubiloSongIds[1]
  }
}

export const formValuesOf = (service: ServiceSummary): Partial<ServiceFormValues> => ({
  title: service.title,
  eventDate: dayjs(service.eventDate),
  ...songFields(service),
  prayerGuide: service.prayerGuide ?? undefined,
  announcements: service.announcements ?? undefined
})

// Estudios, seminarios y la reunión de las 9:45 del fin de semana llevan solo 1 de adoración,
// sin júbilo, ofrenda ni guía: lo que quedó escrito en esos campos no se envía
export const toServiceInput = (values: ServiceFormValues): ServiceInput => {
  // Concierto de sábado: bienvenida y despedida van como las de júbilo (el servidor las acomoda)
  if (isSaturdayConcert(values.title, values.eventDate.toDate())) {
    return {
      title: values.title,
      eventDate: values.eventDate.toISOString(),
      jubiloSongIds: [values.welcomeSongId, values.farewellSongId].filter((id): id is string => Boolean(id)),
      adoracionSongIds: values.adoracionSongIds.slice(0, 1),
      offeringSongId: values.offeringSongId ?? null,
      prayerGuide: null,
      announcements: null
    }
  }
  const singleWorship = isSingleWorshipEvent(values.title, values.eventDate.toDate())
  return {
    title: values.title,
    eventDate: values.eventDate.toISOString(),
    jubiloSongIds: singleWorship ? [] : values.jubiloSongIds,
    adoracionSongIds: singleWorship ? values.adoracionSongIds.slice(0, 1) : values.adoracionSongIds,
    offeringSongId: singleWorship ? null : values.offeringSongId ?? null,
    prayerGuide: singleWorship ? null : values.prayerGuide,
    announcements: singleWorship ? null : values.announcements
  }
}
