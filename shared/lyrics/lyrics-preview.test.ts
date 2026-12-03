import { describe, expect, it } from "vitest"
import { lyricsPreview } from "./lyrics-preview"

describe("lyricsPreview", () => {
  it("deja solo la letra, sin acordes ni nombres de sección", () => {
    const lyrics = "Verso 1\nAm     G         Am\nSolo a Dios sea la gloria\nAm           G\nPorque él ha hecho grandes cosas"
    expect(lyricsPreview(lyrics)).toBe("Solo a Dios sea la gloria / Porque él ha hecho grandes cosas")
  })

  it("junta los espacios de más y corta las letras largas", () => {
    expect(lyricsPreview("Cuan   grande  es Él")).toBe("Cuan grande es Él")
    expect(lyricsPreview("la ".repeat(100)).length).toBe(160)
  })

  it("una letra sin renglones de letra queda vacía", () => {
    expect(lyricsPreview("C  F  G")).toBe("")
  })
})
