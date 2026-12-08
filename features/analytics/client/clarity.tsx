"use client"

import Clarity from "@microsoft/clarity"
import { useEffect } from "react"
import { ROLE_LABELS } from "@/shared/auth/permissions"
import { useSession } from "@/features/auth/client/session-provider"

// Microsoft Clarity: grabaciones de las visitas, mapas de calor y los errores de JavaScript que ve
// cada persona. Solo se carga en producción y con el id del proyecto (NEXT_PUBLIC_CLARITY_PROJECT_ID,
// en Vercel solo para Production): en local y en las vistas previas no se graba nada.
const PROJECT_ID = process.env.NEXT_PUBLIC_CLARITY_PROJECT_ID
const enabled = Boolean(PROJECT_ID) && process.env.NODE_ENV === "production"

let started = false

// Carga Clarity una sola vez. Lo llaman los dos componentes porque los efectos de los hijos corren
// antes que los del layout raíz: ClarityIdentify puede llegar primero y window.clarity aún no existiría.
const ensureStarted = () => {
  if (!enabled || !PROJECT_ID) return false
  if (!started) {
    started = true
    Clarity.init(PROJECT_ID)
  }
  return typeof window !== "undefined" && typeof window.clarity === "function"
}

// Clarity nunca debe tumbar la app: si algo falla (un bloqueador, el script sin cargar), se ignora
const safely = (action: () => void) => {
  try {
    action()
  } catch (error) {
    console.warn("Clarity no disponible", error)
  }
}

// En el layout raíz: graba desde el inicio de sesión
export const ClarityScript = () => {
  useEffect(() => safely(() => { ensureStarted() }), [])
  return null
}

// Dentro de la sesión: cada grabación lleva quién es, su rol y su iglesia, para filtrar en Clarity.
// El usuario va con su iglesia porque se puede repetir entre iglesias.
export const ClarityIdentify = () => {
  const { user, church, displayName } = useSession()
  const username = user?.username
  const churchId = user?.churchId
  const role = user?.role
  const churchName = church?.name

  useEffect(() => {
    if (!username || !churchId || !role) return
    safely(() => {
      if (!ensureStarted()) return
      Clarity.identify(`${churchId}:${username}`, undefined, undefined, displayName)
      Clarity.setTag("rol", ROLE_LABELS[role])
      if (churchName) Clarity.setTag("iglesia", churchName)
    })
  }, [username, churchId, role, churchName, displayName])

  return null
}

declare global {
  interface Window {
    clarity?: (...args: unknown[]) => void
  }
}
