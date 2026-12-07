"use client"

import { useEffect, useEffectEvent, useRef, useState } from "react"
import { FOLLOW_INTERVAL_MS, isFreshPosition, positionToFollow, type LivePosition } from "../../live-position"
import { liveApi } from "../live-api"

// Espera un poco antes de avisar: si el dirigente pasa varias alabanzas seguidas, solo cuenta la última
const BROADCAST_DELAY_MS = 400

// El dirigente comparte dónde va cada vez que cambia de alabanza, de página o de paso de la guía
export const useLeaderBroadcast = (
  serviceId: string | undefined,
  position: { songId: string; page: number; guideStep: number | null } | null,
  enabled: boolean
) => {
  const songId = position?.songId
  const page = position?.page ?? 0
  const guideStep = position?.guideStep ?? null

  useEffect(() => {
    if (!enabled || !serviceId || !songId) return
    const timer = setTimeout(() => {
      // Si falla (sin señal), el siguiente cambio lo vuelve a intentar
      liveApi.save(serviceId, { songId, page, guideStep }).catch(() => {})
    }, BROADCAST_DELAY_MS)
    return () => clearTimeout(timer)
  }, [enabled, serviceId, songId, page, guideStep])
}

// Músicos y proyección: consultan cada pocos segundos dónde va el dirigente y llaman a onFollow
// solo cuando se movió (si la persona se movió por su cuenta, no se le regresa hasta entonces).
// connected: si la última consulta respondió, para mostrarlo en pantalla.
export const useFollowLeader = (serviceId: string | undefined, enabled: boolean, onFollow: (position: LivePosition) => void) => {
  const follow = useEffectEvent(onFollow)
  const lastFollowed = useRef<string | null>(null)
  const [connected, setConnected] = useState(true)

  useEffect(() => {
    if (!enabled || !serviceId) return
    // Al (volver a) encender, se va de una vez a donde está el dirigente
    lastFollowed.current = null
    let cancelled = false
    const check = async () => {
      // Con la pantalla apagada o en otra pestaña no hace falta consultar
      if (document.hidden) return
      try {
        const position = await liveApi.get(serviceId)
        if (cancelled) return
        setConnected(true)
        const target = positionToFollow(position, lastFollowed.current)
        if (target) {
          lastFollowed.current = target.updatedAt
          follow(target)
        }
      } catch {
        if (!cancelled) setConnected(false)
      }
    }
    check()
    const timer = setInterval(check, FOLLOW_INTERVAL_MS)
    document.addEventListener("visibilitychange", check)
    return () => {
      cancelled = true
      clearInterval(timer)
      document.removeEventListener("visibilitychange", check)
    }
  }, [enabled, serviceId])

  return { connected }
}

type ServiceSyncOptions = {
  // Quien dirige comparte su posición; los demás la siguen
  leads: boolean
  position: { songId: string; page: number; guideStep: number | null } | null
  songIds: string[]
  selectSong: (serviceSongId: string) => void
  // Al abrir En curso, quien dirige retoma la posición guardada del servicio
  restore: (position: LivePosition) => void
}

// En curso: el dirigente comparte dónde va. Cada músico navega por su cuenta: que el dirigente cambie
// de alabanza no le mueve la pantalla. Si quiere, enciende "Seguir al dirigente" (solo la alabanza:
// las páginas las pasa cada quien).
//
// Abrir o recargar En curso no mueve el servicio: quien dirige primero lee dónde va y lo retoma, y
// solo comparte su posición después de moverse a propósito (markMoved: Siguiente, Anterior o tocar
// una alabanza). Así un master o un segundo dirigente que solo abre la página no regresa a todos
// a la alabanza 1.
export const useServiceSync = (serviceId: string | undefined, { leads, position, songIds, selectSong, restore }: ServiceSyncOptions) => {
  const [followLeader, setFollowLeader] = useState(false)
  // El servicio en el que quien dirige ya se movió a propósito
  const [movedIn, setMovedIn] = useState<string | null>(null)
  const onRestore = useEffectEvent(restore)

  useEffect(() => {
    if (!leads || !serviceId) return
    let cancelled = false
    liveApi.get(serviceId)
      .then(saved => {
        if (!cancelled && isFreshPosition(saved) && saved.songId && songIds.includes(saved.songId)) onRestore(saved)
      })
      .catch(() => {})
    return () => { cancelled = true }
    // songIds cambia de referencia en cada render; basta con leer una vez por servicio
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [leads, serviceId])

  useLeaderBroadcast(serviceId, position, leads && movedIn === serviceId)
  useFollowLeader(serviceId, !leads && followLeader, target => {
    if (target.songId && target.songId !== position?.songId && songIds.includes(target.songId)) selectSong(target.songId)
  })
  return { followLeader, setFollowLeader, markMoved: () => setMovedIn(serviceId ?? null) }
}
