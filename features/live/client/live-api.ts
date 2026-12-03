import { apiRequest } from "@/shared/client/api"
import type { LivePosition } from "../live-position"

// La posición en vivo del dirigente (app/api/services/[id]/live)
export const liveApi = {
  get: (serviceId: string) => apiRequest<LivePosition>(`/api/services/${serviceId}/live`, { fallback: "No se pudo seguir al dirigente" }),
  save: (serviceId: string, position: { songId: string; page: number; guideStep: number | null }) =>
    apiRequest<LivePosition>(`/api/services/${serviceId}/live`, { method: "PUT", body: position, fallback: "No se pudo compartir la posición" })
}
