import { describe, expect, it } from "vitest"
import { songNameKey, songsToCopy } from "./song-sharing"

describe("songsToCopy", () => {
  it("copia solo las que la otra iglesia no tiene, sin importar acentos ni mayúsculas", () => {
    const source = [{ name: "Santo" }, { name: "Dios Incomparable" }, { name: "Ven a Cristo" }]
    expect(songsToCopy(source, ["santo", "dios incomparable "]).map(song => song.name)).toEqual(["Ven a Cristo"])
  })

  it("no repite las del origen que se llaman igual ni copia nombres vacíos", () => {
    const source = [{ name: "Aleluya" }, { name: "ALELUYA" }, { name: "   " }]
    expect(songsToCopy(source, []).map(song => song.name)).toEqual(["Aleluya"])
  })

  it("compara con acentos y espacios de más", () => {
    expect(songNameKey("  Canción   de  júbilo ")).toBe("cancion de jubilo")
  })
})
