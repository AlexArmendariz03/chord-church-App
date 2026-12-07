"use client"

import { Segmented } from "antd"
import { ACTIVE_DAYS, activitySummary, type Activity } from "@/features/users/last-seen"
import type { UserListItem } from "@/features/users/types"

export type ActivityFilter = "all" | Activity

type UsersActivityProps = {
  users: UserListItem[]
  value: ActivityFilter
  onChange: (value: ActivityFilter) => void
}

// Arriba de la lista de Usuarios: cuántas cuentas entraron en el último mes, cuántas no y cuántas
// nunca, y un filtro para ver solo esas. Las cuentas desactivadas no cuentan.
export const UsersActivity = ({ users, value, onChange }: UsersActivityProps) => {
  const counts = activitySummary(users)
  return (
    <div className="users-activity">
      <Segmented<ActivityFilter>
        value={value} onChange={onChange}
        aria-label="Filtrar por último acceso"
        options={[
          { value: "all", label: `Todos (${users.length})` },
          { value: "active", label: `Entraron (${counts.active})` },
          { value: "inactive", label: `Sin entrar ${ACTIVE_DAYS} días (${counts.inactive})` },
          { value: "never", label: `Nunca (${counts.never})` }
        ]} />
    </div>
  )
}
