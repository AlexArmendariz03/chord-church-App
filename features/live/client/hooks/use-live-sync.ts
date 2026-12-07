"use client"

import { useEffect, useEffectEvent, useRef, useState } from "react"
import { FOLLOW_INTERVAL_MS, positionToFollow, type LivePosition } from "../../live-position"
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
}

// En curso: el dirigente comparte dónde va. Cada músico navega por su cuenta: que el dirigente cambie
// de alabanza no le mueve la pantalla. Si quiere, enciende "Seguir al dirigente" (solo la alabanza:
// las páginas las pasa cada quien).
export const useServiceSync = (serviceId: string | undefined, { leads, position, songIds, selectSong }: ServiceSyncOptions) => {
  const [followLeader, setFollowLeader] = useState(false)
  useLeaderBroadcast(serviceId, position, leads)
  useFollowLeader(serviceId, !leads && followLeader, target => {
    if (target.songId && target.songId !== position?.songId && songIds.includes(target.songId)) selectSong(target.songId)
  })
  return { followLeader, setFollowLeader }
}
