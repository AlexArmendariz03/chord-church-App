"use client"

import { useEffect, useRef } from "react"
import { toGuideLines } from "@/features/live/closing-guide-lines"
import type { ServiceWithSongs } from "@/features/services/types"
import { leaderBoardGroups, type BoardStatus, type LeaderScreen } from "../../leader-board"
import { handleSideTap } from "../side-tap"
import { GuideLines } from "./closing-guide"

type ServiceSong = ServiceWithSongs["songs"][number]

type LeaderBoardProps = {
  songs: ServiceSong[]
  // Concierto: el nombre de cada parte, en orden (cada alabanza va en su propio grupo)
  concertParts?: string[]
  activeIndex: number
  // Primera pantalla: las alabanzas. Segunda: las peticiones. Tercera: los anuncios
  screen: LeaderScreen
  // Las peticiones del servicio (o las de la iglesia) y los anuncios. Sus pantallas siempre están:
  // si alguno viene vacío se dice ahí mismo, para que el dirigente no los busque en otro lado
  prayers?: string | null
  announcements?: string | null
  variant: "light" | "stage"
  // Tableta y pantalla completa: tocar un lado (fuera de las alabanzas) avanza o regresa
  sideTaps: boolean
  onNavigate: (direction: "prev" | "next") => void
  // Pantalla completa: tocar el centro muestra u oculta los controles
  onCenterTap?: () => void
  onSelectSong: (serviceSongId: string) => void
}

const STATUS_LABELS: Partial<Record<BoardStatus, string>> = { current: "Ahora", next: "Sigue" }

// Toma el lugar de la letra para el dirigente, que dirige y no toca: todas las alabanzas juntas
// (júbilo, adoración y ofrenda lado a lado, cada una con su tono) y, al llegar a la guía, la oración
// o los anuncios. Siguiente y Anterior recorren el servicio en el mismo orden que la lista y
// Proyectar; tocar una alabanza la pone en curso.
export const LeaderBoard = ({
  songs, concertParts, activeIndex, screen, prayers, announcements, variant, sideTaps, onNavigate, onCenterTap, onSelectSong
}: LeaderBoardProps) => {
  const groups = leaderBoardGroups(songs, activeIndex, concertParts)
  const prayerLines = toGuideLines(prayers)
  const announcementLines = toGuideLines(announcements)
  const currentRef = useRef<HTMLButtonElement>(null)

  // En el teléfono la lista se desliza: la alabanza en curso siempre queda a la vista
  useEffect(() => {
    currentRef.current?.scrollIntoView({ block: "nearest", behavior: "smooth" })
  }, [activeIndex, screen])

  return (
    <section
      className={`leader-board is-${variant}`}
      aria-label="Vista del dirigente"
      onClick={event => handleSideTap(event, { sideTaps, onNavigate, onCenterTap })}>
      {screen === "songs" ? (
        <div className="leader-board-sets">
          {groups.map(group => (
            <div key={group.items[0].song.id} className={`leader-board-group is-${group.kind}`}>
              <h3 className="leader-board-heading">
                {group.label}
                {!concertParts && <span className="leader-board-count">{group.items.length}</span>}
              </h3>
              <ol className="leader-board-songs">
                {group.items.map(({ song, status }) => (
                  <li key={song.id}>
                    <button
                      type="button"
                      ref={status === "current" ? currentRef : undefined}
                      className={`leader-board-song is-${status}`}
                      aria-current={status === "current" ? "true" : undefined}
                      onClick={event => {
                        // Elegir una alabanza no cuenta como tocar un lado de la pantalla
                        event.stopPropagation()
                        onSelectSong(song.id)
                      }}>
                      <span className="leader-board-number">{song.position}</span>
                      <span className="leader-board-name">
                        {song.song.name}
                        {STATUS_LABELS[status] && <span className="leader-board-status">{STATUS_LABELS[status]}</span>}
                      </span>
                      <span className="leader-board-key">{song.song.key}</span>
                    </button>
                  </li>
                ))}
              </ol>
            </div>
          ))}
        </div>
      ) : screen === "prayer" ? (
        <div className="leader-board-guide">
          <section className="leader-board-group leader-board-prayers" aria-label="Peticiones">
            <h3 className="leader-board-heading">Peticiones</h3>
            {prayerLines.length > 0
              ? <GuideLines lines={prayerLines} numbered />
              : <p className="leader-board-empty">No hay peticiones para este servicio.</p>}
          </section>
        </div>
      ) : (
        <div className="leader-board-guide">
          <section className="leader-board-group leader-board-announcements is-announcements" aria-label="Anuncios">
            <h3 className="leader-board-heading">Anuncios</h3>
            {announcementLines.length > 0
              ? <GuideLines lines={announcementLines} numbered={false} />
              : <p className="leader-board-empty">No hay anuncios. Agrégalos al editar el servicio en Servicios.</p>}
          </section>
        </div>
      )}
    </section>
  )
}
