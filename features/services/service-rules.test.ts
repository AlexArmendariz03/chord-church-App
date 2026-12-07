import { describe, expect, it } from "vitest"
import { hasLeaderGuide, IN_PROGRESS_HOURS, isSaturdayConcert, isSingleWorshipEvent, pastServiceCutoff, songPartLabel } from "./service-rules"

describe("isSingleWorshipEvent", () => {
  it("estudios y seminarios llevan una sola alabanza", () => {
    expect(isSingleWorshipEvent("Estudio bíblico")).toBe(true)
    expect(isSingleWorshipEvent("SEMINARIO de jóvenes")).toBe(true)
  })

  it("no confunde palabras parecidas", () => {
    expect(isSingleWorshipEvent("Estudiantes")).toBe(false)
    expect(isSingleWorshipEvent("Seminaristas")).toBe(false)
    expect(isSingleWorshipEvent("Servicio dominical")).toBe(false)
  })

  it("sábado y domingo a las 9:45 a. m., hora de la iglesia", () => {
    // Ciudad de México es UTC−6: 9:45 local son las 15:45 UTC
    expect(isSingleWorshipEvent("Reunión", "2026-10-31T15:45:00Z")).toBe(true)
    expect(isSingleWorshipEvent("Reunión", "2026-11-01T15:45:00Z")).toBe(true)
    // Viernes a la misma hora y domingo a otra hora
    expect(isSingleWorshipEvent("Reunión", "2026-10-30T15:45:00Z")).toBe(false)
    expect(isSingleWorshipEvent("Reunión", "2026-11-01T17:00:00Z")).toBe(false)
  })

  it("una fecha inválida o vacía no cuenta", () => {
    expect(isSingleWorshipEvent("Reunión", "no es fecha")).toBe(false)
    expect(isSingleWorshipEvent("Reunión", null)).toBe(false)
  })
})

describe("pastServiceCutoff", () => {
  it("un servicio pasa a anteriores 6 horas después de empezar", () => {
    const now = new Date("2026-10-27T18:00:00Z")
    expect(IN_PROGRESS_HOURS).toBe(6)
    expect(pastServiceCutoff(now).toISOString()).toBe("2026-10-27T12:00:00.000Z")
  })
})

// Sábado 7 p. m. en Ciudad de México (UTC−6) es domingo 01:00 UTC
const SATURDAY_NIGHT = "2026-12-13T01:00:00Z"

describe("isSaturdayConcert", () => {
  it("sábado con \"concierto\" en el nombre, sin importar acentos ni mayúsculas", () => {
    expect(isSaturdayConcert("Concierto de alabanza", SATURDAY_NIGHT)).toBe(true)
    expect(isSaturdayConcert("GRAN CONCIERTO", SATURDAY_NIGHT)).toBe(true)
    expect(isSaturdayConcert("Conciertos navideños", SATURDAY_NIGHT)).toBe(true)
  })

  it("otro día, otro nombre o una palabra parecida no cuentan", () => {
    // Viernes 7 p. m.
    expect(isSaturdayConcert("Concierto", "2026-12-12T01:00:00Z")).toBe(false)
    expect(isSaturdayConcert("Servicio de sábado", SATURDAY_NIGHT)).toBe(false)
    expect(isSaturdayConcert("Conciertista invitado", SATURDAY_NIGHT)).toBe(false)
    expect(isSaturdayConcert("Concierto", null)).toBe(false)
  })

  it("aunque sea a las 9:45 lleva su orden de concierto y no la de una sola alabanza", () => {
    expect(isSingleWorshipEvent("Concierto", "2026-10-31T15:45:00Z")).toBe(false)
    expect(isSaturdayConcert("Concierto", "2026-10-31T15:45:00Z")).toBe(true)
  })

  it("no lleva peticiones ni anuncios", () => {
    expect(hasLeaderGuide("Concierto", SATURDAY_NIGHT)).toBe(false)
    expect(hasLeaderGuide("Servicio de sábado", SATURDAY_NIGHT)).toBe(true)
  })
})

describe("songPartLabel", () => {
  it("en un concierto marca cada parte por su lugar", () => {
    const concert = { title: "Concierto", eventDate: SATURDAY_NIGHT }
    expect([0, 1, 2, 3].map(index => songPartLabel(concert, index, index === 1))).toEqual(["Bienvenida", "Ofrenda", "Llamado", "Despedida"])
  })

  it("en los demás servicios solo marca la ofrenda", () => {
    const service = { title: "Servicio", eventDate: SATURDAY_NIGHT }
    expect(songPartLabel(service, 0, false)).toBeNull()
    expect(songPartLabel(service, 3, true)).toBe("Ofrenda")
  })
})
