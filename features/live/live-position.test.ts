import { describe, expect, it } from "vitest"
import { isFreshPosition, parseLivePosition, positionToFollow, type LivePosition } from "./live-position"

const NOW = new Date("2026-12-06T18:00:00Z").getTime()
const at = (minutesAgo: number) => new Date(NOW - minutesAgo * 60_000).toISOString()
const position = (overrides: Partial<LivePosition> = {}): LivePosition => ({ songId: "s2", page: 0, guideStep: null, updatedAt: at(1), ...overrides })

describe("parseLivePosition", () => {
  it("acepta la alabanza, la página y el paso de la guía", () => {
    expect(parseLivePosition({ songId: "s1", page: 2, guideStep: 1 })).toEqual({ data: { songId: "s1", page: 2, guideStep: 1 } })
    expect(parseLivePosition({ songId: "s1" })).toEqual({ data: { songId: "s1", page: 0, guideStep: null } })
  })

  it("rechaza lo que no es una posición", () => {
    expect(parseLivePosition({}).error).toBeDefined()
    expect(parseLivePosition({ songId: "s1", page: -1 }).error).toBeDefined()
    expect(parseLivePosition({ songId: "s1", page: 1.5 }).error).toBeDefined()
    expect(parseLivePosition({ songId: "s1", guideStep: "uno" }).error).toBeDefined()
    expect(parseLivePosition(null).error).toBeDefined()
  })
})

describe("isFreshPosition", () => {
  it("solo sigue posiciones de hoy y con alabanza", () => {
    expect(isFreshPosition(position(), NOW)).toBe(true)
    expect(isFreshPosition(position({ updatedAt: at(13 * 60) }), NOW)).toBe(false)
    expect(isFreshPosition(position({ songId: null }), NOW)).toBe(false)
    expect(isFreshPosition(position({ updatedAt: null }), NOW)).toBe(false)
    expect(isFreshPosition(null, NOW)).toBe(false)
  })
})

describe("positionToFollow", () => {
  it("aplica la posición nueva del dirigente una sola vez", () => {
    const current = position()
    expect(positionToFollow(current, null, NOW)).toEqual(current)
    // Ya seguida: si el músico se movió por su cuenta, no se le regresa
    expect(positionToFollow(current, current.updatedAt, NOW)).toBeNull()
    expect(positionToFollow(position({ updatedAt: at(0) }), current.updatedAt, NOW)).not.toBeNull()
  })

  it("no sigue posiciones viejas", () => {
    expect(positionToFollow(position({ updatedAt: at(24 * 60) }), null, NOW)).toBeNull()
  })
})
