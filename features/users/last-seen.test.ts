import { describe, expect, it } from "vitest"
import { activityOf, activitySummary, lastSeenLabel } from "./last-seen"

const NOW = new Date("2026-12-07T18:00:00Z")
const ago = (ms: number) => new Date(NOW.getTime() - ms)
const MIN = 60 * 1000
const HOUR = 60 * MIN
const DAY = 24 * HOUR

describe("lastSeenLabel", () => {
  it("sin fecha: nunca ha entrado", () => {
    expect(lastSeenLabel(null, NOW)).toBe("Nunca ha entrado")
    expect(lastSeenLabel("no es fecha", NOW)).toBe("Nunca ha entrado")
  })

  it("dice cuánto hace con la unidad que se entiende mejor", () => {
    expect(lastSeenLabel(ago(2 * MIN), NOW)).toBe("Hace un momento")
    expect(lastSeenLabel(ago(20 * MIN), NOW)).toBe("Hace 20 min")
    expect(lastSeenLabel(ago(3 * HOUR), NOW)).toBe("Hace 3 h")
    expect(lastSeenLabel(ago(DAY + HOUR), NOW)).toBe("Ayer")
    expect(lastSeenLabel(ago(5 * DAY), NOW)).toBe("Hace 5 días")
  })

  it("de hace más de un mes muestra la fecha", () => {
    expect(lastSeenLabel("2026-10-03T18:00:00Z", NOW)).toMatch(/^Último acceso: 3 oct 2026$/)
  })

  it("acepta la fecha como texto, como llega de la API", () => {
    expect(lastSeenLabel(ago(3 * HOUR).toISOString(), NOW)).toBe("Hace 3 h")
  })
})

describe("activityOf y activitySummary", () => {
  it("activo en los últimos 30 días, inactivo antes y nunca sin fecha", () => {
    expect(activityOf(ago(29 * DAY), NOW)).toBe("active")
    expect(activityOf(ago(31 * DAY), NOW)).toBe("inactive")
    expect(activityOf(null, NOW)).toBe("never")
  })

  it("cuenta solo las cuentas que pueden entrar", () => {
    const users = [
      { active: true, lastSeenAt: ago(HOUR) },
      { active: true, lastSeenAt: ago(40 * DAY) },
      { active: true, lastSeenAt: null },
      { active: true, lastSeenAt: null },
      { active: false, lastSeenAt: null }
    ]
    expect(activitySummary(users, NOW)).toEqual({ active: 1, inactive: 1, never: 2 })
  })
})
