import type { Role } from "@/shared/auth/permissions"

// Un usuario como lo ve la página Usuarios: nunca lleva la contraseña
export type UserListItem = {
  id: number
  username: string
  // Cómo se le saluda; null si no se ha puesto
  name: string | null
  role: Role
  // false: desactivada desde Usuarios, no puede entrar
  active: boolean
}
