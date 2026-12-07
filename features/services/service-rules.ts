// Some events only take one worship song for the whole event, with no júbilo or offering:
// Bible studies, seminars, and the 9:45 a. m. gathering on Saturdays and Sundays.
// Los conciertos de sábado llevan su propio orden de cuatro partes (isSaturdayConcert).

// The church's local time, so the server (UTC) and the browser agree on day and hour
const CHURCH_TIME_ZONE = "America/Mexico_City"
const SINGLE_WORSHIP_DAYS = ["Sat", "Sun"]
const SINGLE_WORSHIP_TIME = "09:45"

const normalize = (text: string) => text.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase()

// "Estudio bíblico", "Seminario de jóvenes"… (but not "Estudiantes" or "Seminaristas")
const isStudy = (title?: string | null) => Boolean(title && /\b(estudios?|seminarios?)\b/.test(normalize(title)))

// Día y hora en la iglesia: "Sat" y "09:45"
const churchDayAndTime = (date: Date) => {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: CHURCH_TIME_ZONE, weekday: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23"
  }).formatToParts(date)
  const part = (type: Intl.DateTimeFormatPartTypes) => parts.find(p => p.type === type)?.value
  return { weekday: part("weekday") ?? "", time: `${part("hour")}:${part("minute")}` }
}

const validDate = (eventDate?: Date | string | null) => {
  if (!eventDate) return null
  const date = new Date(eventDate)
  return Number.isNaN(date.getTime()) ? null : date
}

// Concierto de sábado: un servicio del sábado con "concierto" en el nombre. Lleva cuatro alabanzas
// en este orden: bienvenida (júbilo), ofrenda (júbilo), llamado (adoración) y despedida (júbilo),
// sin peticiones ni anuncios.
export const isSaturdayConcert = (title?: string | null, eventDate?: Date | string | null) => {
  const date = validDate(eventDate)
  return Boolean(title && date && /\bconciertos?\b/.test(normalize(title)) && churchDayAndTime(date).weekday === "Sat")
}

export const CONCERT_PARTS = ["bienvenida", "ofrenda", "llamado", "despedida"] as const
export type ConcertPart = (typeof CONCERT_PARTS)[number]
export const CONCERT_PART_LABELS: Record<ConcertPart, string> = {
  bienvenida: "Bienvenida", ofrenda: "Ofrenda", llamado: "Llamado", despedida: "Despedida"
}

// Lo que se marca junto a una alabanza: en un concierto su parte (por su lugar en el orden);
// en los demás servicios solo la ofrenda
export const songPartLabel = (
  service: { title?: string | null; eventDate?: Date | string | null },
  index: number,
  isOffering: boolean
): string | null => {
  if (isSaturdayConcert(service.title, service.eventDate)) {
    const part = CONCERT_PARTS[index]
    if (part) return CONCERT_PART_LABELS[part]
  }
  return isOffering ? "Ofrenda" : null
}

// Los nombres de las partes, en orden, si el servicio es un concierto (para la vista del dirigente)
export const concertPartLabels = (service?: { title?: string | null; eventDate?: Date | string | null } | null) =>
  service && isSaturdayConcert(service.title, service.eventDate) ? CONCERT_PARTS.map(part => CONCERT_PART_LABELS[part]) : undefined

export const isSingleWorshipEvent = (title?: string | null, eventDate?: Date | string | null) => {
  // El concierto tiene su propio orden, aunque caiga a las 9:45
  if (isSaturdayConcert(title, eventDate)) return false
  if (isStudy(title)) return true
  const date = validDate(eventDate)
  if (!date) return false
  const { weekday, time } = churchDayAndTime(date)
  return SINGLE_WORSHIP_DAYS.includes(weekday) && time === SINGLE_WORSHIP_TIME
}

// El dirigente lleva peticiones y anuncios en todos menos en estudios, la reunión de las 9:45 y conciertos
export const hasLeaderGuide = (title?: string | null, eventDate?: Date | string | null) =>
  !isSingleWorshipEvent(title, eventDate) && !isSaturdayConcert(title, eventDate)

// Un servicio sigue "En curso" (y entre los próximos) estas horas después de empezar; luego pasa a anteriores.
// La usan la API y las tarjetas, para que las dos cambien siempre al mismo tiempo.
export const IN_PROGRESS_HOURS = 6

// Los servicios que empezaron antes de este momento ya son anteriores
export const pastServiceCutoff = (now = new Date()) => new Date(now.getTime() - IN_PROGRESS_HOURS * 60 * 60 * 1000)
