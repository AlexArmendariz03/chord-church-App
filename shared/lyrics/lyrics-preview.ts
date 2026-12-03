import { classifyLine } from "./parse-lyrics"

// Lo que alcanza a verse del inicio de la letra en la lista de Alabanzas: solo los renglones de
// letra (sin acordes ni nombres de sección), unidos en una sola línea que la lista corta con "…".
const PREVIEW_LENGTH = 160

export const lyricsPreview = (lyrics: string) =>
  lyrics
    .split("\n")
    .filter(line => classifyLine(line).type === "lyrics")
    .map(line => line.replace(/\s+/g, " ").trim())
    .filter(Boolean)
    .join(" / ")
    .slice(0, PREVIEW_LENGTH)
