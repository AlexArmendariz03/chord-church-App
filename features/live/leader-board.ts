// La vista del dirigente: todas las alabanzas en una pantalla (júbilo y adoración en su propia lista,
// la ofrenda aparte); "Siguiente" pasa a las peticiones y después a los anuncios.

import type { GuideStep } from "./service-steps"

export type BoardGroupKind = "jubilo" | "adoracion" | "ofrenda"

export const BOARD_GROUP_LABELS: Record<BoardGroupKind, string> = { jubilo: "Júbilo", adoracion: "Adoración", ofrenda: "Ofrenda" }

// Cómo va cada alabanza respecto a la que está en curso
export type BoardStatus = "done" | "current" | "next" | "upcoming"

// index: el lugar de la alabanza en el servicio, para seleccionarla
export type BoardItem<Song> = { song: Song; index: number; status: BoardStatus }

export type BoardGroup<Song> = { kind: BoardGroupKind; items: BoardItem<Song>[] }

const statusOf = (index: number, activeIndex: number): BoardStatus =>
  index < activeIndex ? "done" : index === activeIndex ? "current" : index === activeIndex + 1 ? "next" : "upcoming"

// Solo los grupos que traen alabanzas, siempre en el mismo orden; cada alabanza en el orden del servicio.
// activeIndex -1 cuando ninguna está en curso (por ejemplo, durante la oración)
export const leaderBoardGroups = <Song extends { category: "jubilo" | "adoracion"; isOffering: boolean }>(
  songs: Song[],
  activeIndex: number
): BoardGroup<Song>[] => {
  const groups: BoardGroup<Song>[] = (["jubilo", "adoracion", "ofrenda"] as const).map(kind => ({ kind, items: [] }))
  songs.forEach((song, index) => {
    const kind: BoardGroupKind = song.isOffering ? "ofrenda" : song.category
    groups.find(group => group.kind === kind)?.items.push({ song, index, status: activeIndex < 0 ? "upcoming" : statusOf(index, activeIndex) })
  })
  return groups.filter(group => group.items.length > 0)
}

// Las pantallas del dirigente, en orden: las alabanzas y luego cada paso de la guía
export type LeaderScreen = "songs" | GuideStep

export const LEADER_SCREEN_LABELS: Record<LeaderScreen, string> = { songs: "Alabanzas", prayer: "Peticiones", announcements: "Anuncios" }

export const leaderScreensOf = (guideSteps: GuideStep[]): LeaderScreen[] => ["songs", ...guideSteps]

// Anterior / Siguiente en la vista del dirigente: de pantalla en pantalla, no de alabanza en alabanza.
// null cuando ya no hay a dónde ir
export const leaderScreenTo = (screens: LeaderScreen[], current: LeaderScreen, direction: "prev" | "next"): LeaderScreen | null => {
  const target = screens.indexOf(current) + (direction === "next" ? 1 : -1)
  return target >= 0 && target < screens.length ? screens[target] : null
}
