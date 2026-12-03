import { leaderScreensOf, leaderScreenTo, type LeaderScreen } from "../leader-board"
import type { GuideStep } from "../service-steps"

type Direction = "prev" | "next"

type SongNavigation = {
  guideStep: GuideStep | null
  guideSteps: GuideStep[]
  activeSongId: string | undefined
  openGuide: (step: number) => void
  selectSong: (serviceSongId: string) => void
  navigate: (direction: Direction) => void
  goNext: () => void
  goPrev: () => void
  canNext: boolean
  canPrev: boolean
}

// En la vista del dirigente, Anterior / Siguiente van de pantalla en pantalla (alabanzas →
// peticiones → anuncios) y la alabanza en curso se marca tocándola en la lista. Fuera de ella se
// usa la navegación de siempre, de alabanza en alabanza.
export const leaderNavigation = (nav: SongNavigation, isLeaderView: boolean) => {
  const screens = leaderScreensOf(nav.guideSteps)
  const screen: LeaderScreen = nav.guideStep ?? "songs"
  const show = (target: LeaderScreen) => {
    if (target !== "songs") nav.openGuide(nav.guideSteps.indexOf(target))
    else if (nav.activeSongId) nav.selectSong(nav.activeSongId)
  }
  const to = (direction: Direction) => leaderScreenTo(screens, screen, direction)
  const move = (direction: Direction) => {
    const target = to(direction)
    if (target) show(target)
  }
  const nextScreen = to("next")
  const shared = { screens, screen, show, nextScreen }
  if (!isLeaderView) return { ...shared, navigate: nav.navigate, goNext: nav.goNext, goPrev: nav.goPrev, canNext: nav.canNext, canPrev: nav.canPrev }
  return {
    ...shared,
    navigate: move,
    goNext: () => move("next"),
    goPrev: () => move("prev"),
    canNext: nextScreen !== null,
    canPrev: to("prev") !== null
  }
}
