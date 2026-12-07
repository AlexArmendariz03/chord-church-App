"use client"

import { useEffect, useRef, useState } from "react"
import { FullscreenExitOutlined, FullscreenOutlined } from "@ant-design/icons"
import { App, Button, Empty, Select, Spin, Switch } from "antd"
import { useRouter, useSearchParams } from "next/navigation"
import { servicesApi } from "@/features/services/client/services-api"
import type { ServiceWithSongs } from "@/features/services/types"
import { errorMessage } from "@/shared/client/api"
import { songPartLabel } from "@/features/services/service-rules"
import { formatServiceDate } from "@/shared/utils/dates"
import { LIVE_GUIDE_STEPS } from "../../live-position"
import { pickCurrentService } from "../../pick-current-service"
import { GUIDE_STEP_LABELS, guideStepsOf, sequenceIndexOf, serviceSequence, type GuideStep, type SequenceItem } from "../../service-steps"
import { useFollowLeader } from "../hooks/use-live-sync"
import { useWakeLock } from "../hooks/use-wake-lock"

const SERVICE_QUERY_PARAM = "servicio"
// Con más elementos la lista pasa a dos columnas para que quepa en una sola pantalla
const ONE_COLUMN_MAX = 8

type ServiceSong = ServiceWithSongs["songs"][number]

// La parte en un concierto ("Bienvenida", "Llamado"…); si no, la ofrenda o el tipo
const typeLabel = (service: ServiceWithSongs, song: ServiceSong, index: number) =>
  songPartLabel(service, index, song.isOffering) ?? (song.category === "jubilo" ? "Júbilo" : "Adoración")
const typeClass = (song: ServiceSong) => (song.isOffering ? "ofrenda" : song.category)

const statusOf = (index: number, current: number) =>
  current < 0 ? "upcoming" : index < current ? "done" : index === current ? "current" : index === current + 1 ? "next" : "upcoming"

const STATUS_LABELS: Record<string, string> = { current: "Ahora", next: "Sigue" }

// Proyectar: el orden del servicio en grande para la pantalla del templo (la letra la proyecta otro
// programa). Es independiente: no cambia con el dirigente. Si se enciende "Seguir al dirigente", marca lo que se está tocando ("Ahora"), lo que sigue ("Sigue")
// y atenúa lo que ya pasó, tomando la posición que comparte el dirigente.
const Projector = () => {
  const router = useRouter()
  const { message } = App.useApp()
  const requestedServiceId = useSearchParams().get(SERVICE_QUERY_PARAM)
  const [services, setServices] = useState<ServiceWithSongs[]>([])
  const [loading, setLoading] = useState(true)
  const [following, setFollowing] = useState(false)
  // Dónde va el dirigente, según lo último que compartió
  const [leaderAt, setLeaderAt] = useState<{ songId: string | null; guideStep: GuideStep | null } | null>(null)
  const [isFullscreen, setIsFullscreen] = useState(false)
  const stageRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    servicesApi.upcomingWithLyrics()
      .then(setServices)
      .catch(error => message.error(errorMessage(error, "Error al cargar el servicio")))
      .finally(() => setLoading(false))
  }, [message])

  const service = pickCurrentService(services, requestedServiceId)
  useWakeLock(Boolean(service))

  useFollowLeader(service?.id, following, position => {
    setLeaderAt({ songId: position.songId, guideStep: position.guideStep === null ? null : LIVE_GUIDE_STEPS[position.guideStep] ?? null })
  })

  useEffect(() => {
    const onChange = () => setIsFullscreen(Boolean(document.fullscreenElement))
    document.addEventListener("fullscreenchange", onChange)
    return () => document.removeEventListener("fullscreenchange", onChange)
  }, [])

  const toggleFullscreen = () => {
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {})
    else stageRef.current?.requestFullscreen().catch(() => {})
  }

  const toggleFollowing = (on: boolean) => {
    setFollowing(on)
    if (!on) setLeaderAt(null)
  }

  if (loading) return <div className="projector is-loading"><Spin size="large" /></div>
  if (!service || service.songs.length === 0) {
    return (
      <div className="projector is-empty">
        <Empty description="No hay un servicio próximo con alabanzas" />
      </div>
    )
  }

  const sequence = serviceSequence(service.songs, guideStepsOf(service))
  const current = following && leaderAt ? sequenceIndexOf(sequence, leaderAt) : -1
  const columns = sequence.length > ONE_COLUMN_MAX ? 2 : 1
  const rows = Math.ceil(sequence.length / columns)

  const renderItem = (item: SequenceItem<ServiceSong>, index: number) => {
    const status = statusOf(index, current)
    return (
      <li
        key={item.kind === "song" ? item.song.id : item.step}
        className={`projector-item is-${status} ${item.kind === "song" ? `is-${typeClass(item.song)}` : "is-guide"}`}
        aria-current={status === "current" ? "true" : undefined}>
        <span className="projector-item-number">{item.kind === "song" ? item.song.position : "•"}</span>
        <span className="projector-item-name">
          {item.kind === "song" ? item.song.song.name : GUIDE_STEP_LABELS[item.step]}
          {STATUS_LABELS[status] && <span className="projector-item-status">{STATUS_LABELS[status]}</span>}
        </span>
        {item.kind === "song" && <span className="projector-item-type">{typeLabel(service, item.song, item.songIndex)}</span>}
      </li>
    )
  }

  return (
    <div className="projector">
      <div className="projector-bar">
        {services.length > 1 ? (
          <Select
            value={service.id} aria-label="Servicio"
            className="projector-service"
            onChange={id => router.replace(`/proyectar?${SERVICE_QUERY_PARAM}=${id}`)}
            options={services.map(item => ({ value: item.id, label: `${item.title} · ${formatServiceDate(item.eventDate)}` }))} />
        ) : <span />}
        <div className="projector-bar-actions">
          <label className="projector-follow" data-tour="proyectar-seguir">
            <Switch
              size="small" checked={following}
              onChange={toggleFollowing} />
            Seguir al dirigente
          </label>
          <Button
            data-tour="proyectar-completa" type="primary"
            icon={isFullscreen ? <FullscreenExitOutlined /> : <FullscreenOutlined />} onClick={toggleFullscreen}>
            {isFullscreen ? "Salir" : "Pantalla completa"}
          </Button>
        </div>
      </div>

      {/* Lo que ve la gente: siempre cabe en una pantalla (la letra se ajusta al alto y al ancho) */}
      <div
        className="projector-stage" ref={stageRef}
        style={{ "--projector-rows": rows, "--projector-columns": columns } as React.CSSProperties}>
        <header className="projector-heading">
          <h1 className="projector-title">{service.title}</h1>
          <span className="projector-date">{formatServiceDate(service.eventDate)}</span>
        </header>
        <ol className={`projector-list ${columns > 1 ? "is-two-columns" : ""}`}>
          {sequence.map(renderItem)}
        </ol>
      </div>
    </div>
  )
}

export default Projector
