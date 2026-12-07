"use client"

import { createContext, useContext, type PropsWithChildren } from "react"
import { can, type Permission } from "@/shared/auth/permissions"
import type { CurrentChurch } from "@/features/churches/types"
import type { SessionUser } from "@/shared/server/session-token"
import { displayName } from "@/shared/utils/user"

// name: cómo se le saluda (el nombre guardado en la cuenta, o el usuario si no tiene)
type SessionValue = { user: SessionUser | null; church: CurrentChurch | null; name?: string | null }

const SessionContext = createContext<SessionValue>({ user: null, church: null })

type SessionProviderProps = PropsWithChildren<SessionValue>

export const SessionProvider = ({ user, church, name, children }: SessionProviderProps) => (
  <SessionContext.Provider value={{ user, church, name }}>{children}</SessionContext.Provider>
)

// La interfaz decide qué mostrar con can("permiso"), igual que el proxy y la API (shared/auth/permissions.ts)
export const useSession = () => {
  const { user, church, name } = useContext(SessionContext)
  return {
    user, church, role: user?.role,
    displayName: name?.trim() || displayName(user?.username),
    can: (permission: Permission) => can(user?.role, permission)
  }
}
