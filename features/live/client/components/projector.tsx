"use client"

import { useCallback, useEffect, useEffectEvent, useRef, useState } from "react"
import { EyeInvisibleOutlined, EyeOutlined, FullscreenExitOutlined, FullscreenOutlined, LeftOutlined, RightOutlined } from "@ant-design/icons"
import { App, Button, Empty, Select, Spin, Switch, Tooltip } from "antd"
import { useRouter, useSearchParams } from "next/navigation"
import { servicesApi } from "@/features/services/client/services-api"
import type { ServiceWithSongs } from "@/features/services/types"
import { errorMessage } from "@/shared/client/api"
import { formatServiceDate } from "@/shared/utils/dates"
import { LIVE_GUIDE_STEPS } from "../../live-position"
import { pickCurrentService } from "../../pick-current-service"
import type { GuideStep } from "../../service-steps"
import { useFollowLeader } from "../hooks/use-live-sync"
import { useServiceNavigation } from "../hooks/use-service-navigation"
import { useViewportClass } from "../hooks/use-viewport-class"
import { useWakeLock } from "../hooks/use-wake-lock"
import { ClosingGuide } from "./closing-guide"
import { LyricsPager, type LyricsLayoutInfo } from "./lyrics-pager"

const SERVICE_QUERY_PARAM = "servicio"
const NO_GUIDE: GuideStep[] = []
const NO_TRANSPOSE_SEMITONES = 0

// Proyectar: la letra grande, sin acordes, sobre fondo oscuro, para la pantalla del templo. Quien
// proyecta elige la alabanza; si enciende "Seguir al dirigente", la pantalla va sola a la alabanza
// del dirigente y, si abre la guía, a las peticiones o los anuncios. Quien proyecta
// pasa las páginas con Siguiente, las flechas o un control de presentaciones, y puede poner la
// pantalla en negro (tecla B) entre alabanzas.
const Projector = () => {
  const router = useRouter()
  const { message } = App.useApp()
  const requestedServiceId = useSearchParams().get(SERVICE_QUERY_PARAM)
  const [services, setServices] = useState<ServiceWithSongs[]>([])
  const [loading, setLoading] = useState(true)
  const [layout, setLayout] = useState<LyricsLayoutInfo>({ pageCount: 1, fontSize: 48, autoSize: 48 })
  // Independiente: no cambia con el dirigente hasta que se encienda "Seguir al dirigente"
  const [following, setFollowing] = useState(false)
  // El paso de la guía que abrió el dirigente; quien proyecta lo cierra al pasar de página
  const [guideStep, setGuideStep] = useState<GuideStep | null>(null)
  const [blank, setBlank] = useState(false)
  const [isFullscreen, setIsFullscreen] = useState(false)
  const stageRef = useRef<HTMLDivElement>(null)
  const viewport = useViewportClass()

  useEffect(() => {
    servicesApi.upcomingWithLyrics()
      .then(setServices)
      .catch(error => message.error(errorMessage(error, "Error al cargar el servicio")))
      .finally(() => setLoading(false))
  }, [message])

  const service = pickCurrentService(services, requestedServiceId)
  const songs = service?.songs ?? []
  const { activeSong, activeIndex, pageIndex, setPageIndex, navigate, selectSong, canNext, canPrev } =
    useServiceNavigation(songs, { guideSteps: NO_GUIDE, pageCount: layout.pageCount })

  useWakeLock(Boolean(service))

  useFollowLeader(service?.id, following, position => {
    if (position.songId && position.songId !== activeSong?.id && songs.some(song => song.id === position.songId)) {
      selectSong(position.songId)
    }
    setGuideStep(position.guideStep === null ? null : LIVE_GUIDE_STEPS[position.guideStep] ?? null)
  })

  // Pasar de página (o de alabanza) cierra la guía y quita la pantalla en negro
  const move = (direction: "prev" | "next") => {
    setBlank(false)
    if (guideStep) setGuideStep(null)
    else navigate(direction)
  }

  const handleLayout = useCallback((info: LyricsLayoutInfo) => {
    setLayout(info)
    setPageIndex(current => Math.min(current, info.pageCount - 1))
  }, [setLayout, setPageIndex])

  // Flechas, Re Pág / Av Pág (controles de presentaciones) y la tecla B para la pantalla en negro
  const onKey = useEffectEvent(move)
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.altKey || event.ctrlKey || event.metaKey) return
      if (["ArrowRight", "ArrowDown", "PageDown", " "].includes(event.key)) onKey("next")
      else if (["ArrowLeft", "ArrowUp", "PageUp"].includes(event.key)) onKey("prev")
      else if (event.key.toLowerCase() === "b" || event.key === ".") setBlank(current => !current)
      else return
      event.preventDefault()
    }
    window.addEventListener("keydown", handleKeyDown)
    return () => window.removeEventListener("keydown", handleKeyDown)
  }, [])

  useEffect(() => {
    const onChange = () => setIsFullscreen(Boolean(document.fullscreenElement))
    document.addEventListener("fullscreenchange", onChange)
    return () => document.removeEventListener("fullscreenchange", onChange)
  }, [])

  const toggleFullscreen = () => {
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {})
    else stageRef.current?.requestFullscreen().catch(() => {})
  }

  if (loading) return <div className="projector is-loading"><Spin size="large" /></div>
  if (!service || !activeSong) {
    return (
      <div className="projector is-empty">
        <Empty description="No hay un servicio próximo con alabanzas para proyectar" />
      </div>
    )
  }

  const guideText = guideStep === "prayer" ? service.prayerGuide : service.announcements

  return (
    <div className={`projector ${isFullscreen ? "is-fullscreen" : ""}`}>
      <div className="projector-bar">
        <div className="projector-bar-info">
          {services.length > 1 ? (
            <Select
              size="small" value={service.id}
              aria-label="Servicio" className="projector-service"
              onChange={id => router.replace(`/proyectar?${SERVICE_QUERY_PARAM}=${id}`)}
              options={services.map(item => ({ value: item.id, label: `${item.title} · ${formatServiceDate(item.eventDate)}` }))} />
          ) : <strong>{service.title}</strong>}
          <span className="projector-now">{guideStep ? (guideStep === "prayer" ? "Peticiones" : "Anuncios") : `${activeSong.position}. ${activeSong.song.name}`}</span>
        </div>
        <div className="projector-bar-actions">
          <label className="projector-follow" data-tour="proyectar-seguir">
            <Switch
              size="small" checked={following}
              onChange={setFollowing} />
            Seguir al dirigente
          </label>
          <Tooltip title="Tecla B">
            <Button
              data-tour="proyectar-negro" icon={blank ? <EyeOutlined /> : <EyeInvisibleOutlined />}
              onClick={() => setBlank(current => !current)}>
              {blank ? "Mostrar" : "Pantalla en negro"}
            </Button>
          </Tooltip>
          <Button
            data-tour="proyectar-completa"
            type="primary" icon={isFullscreen ? <FullscreenExitOutlined /> : <FullscreenOutlined />}
            onClick={toggleFullscreen}>
            {isFullscreen ? "Salir" : "Pantalla completa"}
          </Button>
        </div>
      </div>

      <div className="projector-stage" ref={stageRef}>
        {blank ? <div className="projector-blank" aria-label="Pantalla en negro" /> : guideStep ? (
          <ClosingGuide
            step={guideStep} text={guideText}
            variant="stage" sideTaps
            onNavigate={move} forProjection />
        ) : (
          <LyricsPager
            lyrics={activeSong.song.lyrics} showChords={false}
            transpose={{ semitones: NO_TRANSPOSE_SEMITONES, key: activeSong.song.key }}
            fontOffset={0} pageIndex={pageIndex}
            variant="stage" viewport={viewport === "phone" ? "tablet" : viewport}
            onLayout={handleLayout} onNavigate={move}
            sideTaps />
        )}
      </div>

      <div className="projector-nav">
        <Button
          icon={<LeftOutlined />} disabled={!guideStep && !canPrev}
          onClick={() => move("prev")}>
          Anterior
        </Button>
        <span className="projector-progress">
          {guideStep ? "Siguiente regresa a la letra" : `Alabanza ${activeIndex + 1} de ${songs.length} · Página ${pageIndex + 1} de ${layout.pageCount}`}
        </span>
        <Button
          type="primary" disabled={!guideStep && !canNext}
          onClick={() => move("next")}>
          Siguiente <RightOutlined />
        </Button>
      </div>
    </div>
  )
}

export default Projector
