// Dónde va el servicio en vivo según el dirigente. El dirigente la guarda cada vez que cambia de
// alabanza, de página o de paso de la guía; los músicos y proyección la consultan cada pocos
// segundos y la siguen (cada quien con su propio tamaño de letra, así que solo siguen la alabanza
// y el paso de la guía, no la página).

export type LivePosition = {
  // La alabanza del servicio (ServiceSong.id); null si el dirigente aún no empieza
  songId: string | null
  page: number
  // Paso de la guía abierto (0 = peticiones, 1 = anuncios); null con la alabanza en pantalla
  guideStep: number | null
  updatedAt: string | null
}

// El paso de la guía se guarda como número fijo (0 peticiones, 1 anuncios), igual en todas las
// vistas: el dirigente con la letra puede no tener los dos pasos y su índice no serviría
export const LIVE_GUIDE_STEPS = ["prayer", "announcements"] as const

// Cada cuánto se consulta la posición del dirigente
export const FOLLOW_INTERVAL_MS = 3000

// Una posición de hace más de 12 horas es de otro día: no se sigue
const FRESH_FOR_MS = 12 * 60 * 60 * 1000

export const isFreshPosition = (position: LivePosition | null, now = Date.now()): position is LivePosition & { updatedAt: string } =>
  Boolean(position?.updatedAt && position.songId && now - new Date(position.updatedAt).getTime() < FRESH_FOR_MS)

const MAX_ID_LENGTH = 100
const MAX_PAGE = 500
const MAX_GUIDE_STEP = 10

// Valida lo que manda el dirigente al cambiar de lugar
export const parseLivePosition = (body: unknown):
  | { error: string }
  | { error?: undefined; data: { songId: string; page: number; guideStep: number | null } } => {
  const { songId, page, guideStep } = (body ?? {}) as { songId?: unknown; page?: unknown; guideStep?: unknown }
  if (typeof songId !== "string" || !songId || songId.length > MAX_ID_LENGTH) return { error: "Falta la alabanza" }
  const validPage = page === undefined ? 0 : page
  if (!Number.isInteger(validPage) || (validPage as number) < 0 || (validPage as number) > MAX_PAGE) return { error: "Página inválida" }
  const validStep = guideStep ?? null
  if (validStep !== null && (!Number.isInteger(validStep) || (validStep as number) < 0 || (validStep as number) > MAX_GUIDE_STEP)) {
    return { error: "Paso de la guía inválido" }
  }
  return { data: { songId, page: validPage as number, guideStep: validStep as number | null } }
}

// La posición nueva del dirigente que hay que aplicar, o null si no cambió desde la última que se
// siguió. Así, si el músico se mueve por su cuenta, no se le regresa hasta que el dirigente avance.
export const positionToFollow = (position: LivePosition | null, lastFollowed: string | null, now = Date.now()) => {
  if (!isFreshPosition(position, now)) return null
  return position.updatedAt === lastFollowed ? null : position
}
