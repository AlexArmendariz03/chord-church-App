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

// En el layout raíz: graba desde el inicio de sesión
export const ClarityScript = () => {
  useEffect(() => {
    if (!enabled || started || !PROJECT_ID) return
    started = true
    Clarity.init(PROJECT_ID)
  }, [])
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
    if (!enabled || !username || !churchId || !role) return
    Clarity.identify(`${churchId}:${username}`, undefined, undefined, displayName)
    Clarity.setTag("rol", ROLE_LABELS[role])
    if (churchName) Clarity.setTag("iglesia", churchName)
  }, [username, churchId, role, churchName, displayName])

  return null
}
