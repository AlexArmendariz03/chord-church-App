import { NextResponse, type NextRequest } from "next/server"
import { can, type Permission } from "@/shared/auth/permissions"
import { SESSION_COOKIE_NAME, sessionTokenFrom, verifySession } from "@/shared/server/session-token"

const PUBLIC_PAGES = ["/login"]
const PUBLIC_API = ["/api/login", "/api/logout"]
// Open to everyone, with or without a session
const OPEN_PAGES = ["/terminos", "/privacidad"]
// Páginas que piden un permiso; sin él, el usuario vuelve a Inicio
// (una página puede pedir varios: el editor pide ver y administrar alabanzas)
const PAGE_PERMISSIONS: [string, Permission][] = [
  ["/alabanzas", "viewSongs"],
  ["/alabanzas/nueva", "manageSongs"],
  ["/alabanzas/editar", "manageSongs"],
  ["/servicios", "manageServices"],
  ["/en-curso", "goLive"],
  ["/proyectar", "projectLyrics"],
  ["/usuarios", "manageUsers"],
  ["/iglesias", "manageChurches"]
]

const matches = (pathname: string, paths: string[]) =>
  paths.some(path => pathname === path || pathname.startsWith(`${path}/`))

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl
  const user = await verifySession(sessionTokenFrom(request.cookies.get(SESSION_COOKIE_NAME)?.value, request.headers.get("authorization")))
  const redirectTo = (path: string) => NextResponse.redirect(new URL(path, request.url))

  if (pathname.startsWith("/api/")) {
    if (matches(pathname, PUBLIC_API) || user) return NextResponse.next()
    return NextResponse.json({ message: "Tu sesión expiró. Vuelve a iniciar sesión." }, { status: 401 })
  }

  if (matches(pathname, OPEN_PAGES)) return NextResponse.next()

  if (matches(pathname, PUBLIC_PAGES)) {
    return user ? redirectTo("/dashboard") : NextResponse.next()
  }

  if (!user) return redirectTo("/login")
  const denied = PAGE_PERMISSIONS.some(([path, permission]) => matches(pathname, [path]) && !can(user.role, permission))
  if (denied) return redirectTo("/dashboard")

  return NextResponse.next()
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:png|jpg|jpeg|svg|ico|webp)$).*)"]
}
