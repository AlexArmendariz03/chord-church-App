// La vista del dirigente: todas las alabanzas en una pantalla (júbilo y adoración en su propia lista,
// la ofrenda aparte). Siguiente recorre el servicio en orden: al terminar la adoración pasa a la
// oración y a los anuncios (si traen texto) y luego a la ofrenda.

import type { GuideStep } from "./service-steps"

export type BoardGroupKind = "jubilo" | "adoracion" | "ofrenda"

export const BOARD_GROUP_LABELS: Record<BoardGroupKind, string> = { jubilo: "Júbilo", adoracion: "Adoración", ofrenda: "Ofrenda" }

// Cómo va cada alabanza respecto a la que está en curso
export type BoardStatus = "done" | "current" | "next" | "upcoming"

// index: el lugar de la alabanza en el servicio, para seleccionarla
export type BoardItem<Song> = { song: Song; index: number; status: BoardStatus }

// label: el encabezado ("Júbilo", o en un concierto "Bienvenida", "Llamado"…)
export type BoardGroup<Song> = { kind: BoardGroupKind; label: string; items: BoardItem<Song>[] }

const statusOf = (index: number, activeIndex: number): BoardStatus =>
  index < activeIndex ? "done" : index === activeIndex ? "current" : index === activeIndex + 1 ? "next" : "upcoming"

// Solo los grupos que traen alabanzas, siempre en el mismo orden; cada alabanza en el orden del servicio.
// activeIndex -1 cuando ninguna está en curso (por ejemplo, durante la oración)
// En un concierto (concertParts: el nombre de cada parte, en orden) cada alabanza va en su propio
// grupo con el nombre de su parte, en el orden en que se toca.
export const leaderBoardGroups = <Song extends { category: "jubilo" | "adoracion"; isOffering: boolean }>(
  songs: Song[],
  activeIndex: number,
  concertParts?: string[]
): BoardGroup<Song>[] => {
  const statusAt = (index: number) => (activeIndex < 0 ? "upcoming" : statusOf(index, activeIndex))
  if (concertParts) {
    return songs.map((song, index) => ({
      kind: song.isOffering ? "ofrenda" : song.category,
      label: concertParts[index] ?? BOARD_GROUP_LABELS[song.isOffering ? "ofrenda" : song.category],
      items: [{ song, index, status: statusAt(index) }]
    }))
  }
  const groups: BoardGroup<Song>[] = (["jubilo", "adoracion", "ofrenda"] as const).map(kind => ({ kind, label: BOARD_GROUP_LABELS[kind], items: [] }))
  songs.forEach((song, index) => {
    const kind: BoardGroupKind = song.isOffering ? "ofrenda" : song.category
    groups.find(group => group.kind === kind)?.items.push({ song, index, status: statusAt(index) })
  })
  return groups.filter(group => group.items.length > 0)
}

// Lo que muestra la vista del dirigente: las alabanzas o un paso de la guía
export type LeaderScreen = "songs" | GuideStep
