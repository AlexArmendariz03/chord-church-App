import { Suspense } from "react"
import Projector from "@/features/live/client/components/projector"

export default function ProjectorPage() {
  return (
    <Suspense fallback={null}>
      <Projector />
    </Suspense>
  )
}
