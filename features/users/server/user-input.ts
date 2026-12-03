import { isAssignableRole, type AssignableRole } from "@/shared/auth/permissions"

// Valida el cuerpo para crear (POST) y editar (PUT) un usuario, como song-input.ts con las alabanzas.
// El rol master no se acepta: ve todas las iglesias y solo se da con el script create-user.

export type NewUserBody = { username?: unknown; password?: unknown; role?: unknown; name?: unknown }
export type UserUpdateBody = { password?: unknown; role?: unknown; name?: unknown; active?: unknown }

// Igual que el script create-user: al menos 8 caracteres
export const MIN_PASSWORD_LENGTH = 8
const MAX_PASSWORD_LENGTH = 200
// Minúsculas, números, punto, guion y guion bajo: se escribe igual en cualquier teclado
const USERNAME = /^[a-z0-9._-]{3,40}$/
export const MAX_NAME_LENGTH = 60

// El nombre es opcional: vacío se guarda como null y la app saluda con el usuario
const parseName = (name: unknown): { error: string } | { value: string | null } => {
  if (name === null || name === undefined) return { value: null }
  if (typeof name !== "string") return { error: "Escribe un nombre válido" }
  const trimmed = name.trim().replace(/\s+/g, " ")
  if (trimmed.length > MAX_NAME_LENGTH) return { error: `El nombre puede tener hasta ${MAX_NAME_LENGTH} caracteres` }
  return { value: trimmed || null }
}

const passwordError = (password: unknown) => {
  if (typeof password !== "string" || password.length < MIN_PASSWORD_LENGTH) return `La contraseña debe tener al menos ${MIN_PASSWORD_LENGTH} caracteres`
  if (password.length > MAX_PASSWORD_LENGTH) return "La contraseña es demasiado larga"
  return null
}

export function parseNewUser({ username, password, role, name }: NewUserBody):
  | { error: string }
  | { error?: undefined; data: { username: string; password: string; role: AssignableRole; name: string | null } } {
  const normalized = typeof username === "string" ? username.trim().toLowerCase() : ""
  if (!USERNAME.test(normalized)) return { error: "El usuario debe tener de 3 a 40 letras sin acentos, números, punto o guion, sin espacios" }
  const badPassword = passwordError(password)
  if (badPassword) return { error: badPassword }
  if (!isAssignableRole(role)) return { error: "Elige un rol válido" }
  const parsedName = parseName(name)
  if ("error" in parsedName) return { error: parsedName.error }
  return { data: { username: normalized, password: password as string, role, name: parsedName.value } }
}

export type UserChanges = { password?: string; role?: AssignableRole; name?: string | null; active?: boolean }

// Se cambia lo que venga: el rol, la contraseña, el nombre, si está activa, o varios a la vez
export function parseUserUpdate({ password, role, name, active }: UserUpdateBody):
  | { error: string }
  | { error?: undefined; data: UserChanges } {
  if (password === undefined && role === undefined && name === undefined && active === undefined) return { error: "No hay nada que cambiar" }
  if (password !== undefined) {
    const badPassword = passwordError(password)
    if (badPassword) return { error: badPassword }
  }
  if (role !== undefined && !isAssignableRole(role)) return { error: "Elige un rol válido" }
  if (active !== undefined && typeof active !== "boolean") return { error: "Elige si la cuenta está activa" }
  const parsedName = name === undefined ? null : parseName(name)
  if (parsedName && "error" in parsedName) return { error: parsedName.error }
  return {
    data: {
      ...(password === undefined ? {} : { password: password as string }),
      ...(role === undefined ? {} : { role: role as AssignableRole }),
      ...(parsedName ? { name: parsedName.value } : {}),
      ...(active === undefined ? {} : { active: active as boolean })
    }
  }
}
