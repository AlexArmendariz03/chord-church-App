// Último acceso de cada cuenta, para la página Usuarios: quién entra y quién no.

// Quien entró en estos días cuenta como "activo"
export const ACTIVE_DAYS = 30

const MINUTE = 60 * 1000
const HOUR = 60 * MINUTE
const DAY = 24 * HOUR
const SHORT_DATE = new Intl.DateTimeFormat("es-MX", { day: "numeric", month: "short", year: "numeric", timeZone: "America/Mexico_City" })

const toDate = (value: Date | string | null | undefined) => {
  if (!value) return null
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? null : date
}

// "Nunca ha entrado", "Hace un momento", "Hace 20 min", "Hace 3 h", "Ayer", "Hace 5 días" o la fecha
export const lastSeenLabel = (value: Date | string | null | undefined, now = new Date()) => {
  const date = toDate(value)
  if (!date) return "Nunca ha entrado"
  const elapsed = Math.max(0, now.getTime() - date.getTime())
  if (elapsed < 5 * MINUTE) return "Hace un momento"
  if (elapsed < HOUR) return `Hace ${Math.floor(elapsed / MINUTE)} min`
  if (elapsed < DAY) return `Hace ${Math.floor(elapsed / HOUR)} h`
  const days = Math.floor(elapsed / DAY)
  if (days === 1) return "Ayer"
  if (days < ACTIVE_DAYS) return `Hace ${days} días`
  return `Último acceso: ${SHORT_DATE.format(date).replace(".", "")}`
}

export type Activity = "active" | "inactive" | "never"

// Activo: entró en los últimos ACTIVE_DAYS días; inactivo: antes; nunca: no tiene fecha
export const activityOf = (value: Date | string | null | undefined, now = new Date()): Activity => {
  const date = toDate(value)
  if (!date) return "never"
  return now.getTime() - date.getTime() <= ACTIVE_DAYS * DAY ? "active" : "inactive"
}

// Cuántas cuentas hay en cada grupo (solo las cuentas activas: las desactivadas no pueden entrar)
export const activitySummary = (users: { active: boolean; lastSeenAt: Date | string | null }[], now = new Date()) => {
  const counts: Record<Activity, number> = { active: 0, inactive: 0, never: 0 }
  users.filter(user => user.active).forEach(user => { counts[activityOf(user.lastSeenAt, now)] += 1 })
  return counts
}
