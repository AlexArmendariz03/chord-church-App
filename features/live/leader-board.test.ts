import { describe, expect, it } from "vitest"
import { leaderBoardGroups, leaderScreensOf, leaderScreenTo } from "./leader-board"

const song = (name: string, category: "jubilo" | "adoracion", isOffering = false) => ({ name, category, isOffering })

const SERVICE = [
  song("Garantiza victoria", "jubilo"),
  song("Dios incomparable", "adoracion"),
  song("Con alegría", "jubilo"),
  song("Santo por siempre", "adoracion"),
  song("Cuando miro tu santidad", "adoracion", true)
]

const names = (groups: ReturnType<typeof leaderBoardGroups<(typeof SERVICE)[number]>>) =>
  groups.map(group => [group.kind, group.items.map(item => item.song.name)])

describe("leaderBoardGroups", () => {
  it("junta las de júbilo y las de adoración en su lista, en el orden del servicio, y la ofrenda aparte", () => {
    expect(names(leaderBoardGroups(SERVICE, 0))).toEqual([
      ["jubilo", ["Garantiza victoria", "Con alegría"]],
      ["adoracion", ["Dios incomparable", "Santo por siempre"]],
      ["ofrenda", ["Cuando miro tu santidad"]]
    ])
  })

  it("marca las que ya pasaron, la que está en curso y la que sigue, aunque estén en listas distintas", () => {
    const groups = leaderBoardGroups(SERVICE, 1)
    const status = Object.fromEntries(groups.flatMap(group => group.items.map(item => [item.song.name, item.status])))
    expect(status).toEqual({
      "Garantiza victoria": "done",
      "Dios incomparable": "current",
      "Con alegría": "next",
      "Santo por siempre": "upcoming",
      "Cuando miro tu santidad": "upcoming"
    })
    expect(groups[1].items[0].index).toBe(1)
  })

  it("sin alabanza en curso ninguna se marca, y no salen listas vacías", () => {
    const groups = leaderBoardGroups([song("Santo", "adoracion")], -1)
    expect(groups).toEqual([{ kind: "adoracion", items: [{ song: song("Santo", "adoracion"), index: 0, status: "upcoming" }] }])
  })
})

describe("leaderScreenTo", () => {
  const screens = leaderScreensOf(["prayer", "announcements"])

  it("Siguiente va de las alabanzas a las peticiones y luego a los anuncios", () => {
    expect(screens).toEqual(["songs", "prayer", "announcements"])
    expect(leaderScreenTo(screens, "songs", "next")).toBe("prayer")
    expect(leaderScreenTo(screens, "prayer", "next")).toBe("announcements")
    expect(leaderScreenTo(screens, "announcements", "next")).toBeNull()
  })

  it("Anterior regresa por el mismo camino", () => {
    expect(leaderScreenTo(screens, "announcements", "prev")).toBe("prayer")
    expect(leaderScreenTo(screens, "prayer", "prev")).toBe("songs")
    expect(leaderScreenTo(screens, "songs", "prev")).toBeNull()
  })

  it("sin guía solo queda la pantalla de alabanzas", () => {
    expect(leaderScreenTo(leaderScreensOf([]), "songs", "next")).toBeNull()
  })
})
