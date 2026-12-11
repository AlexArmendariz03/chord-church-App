"use client"

import { Popover } from "antd"
import { useState } from "react"
import type { SongListItem } from "@/features/songs/types"
import type { LaneKind } from "./song-lane"

// badge: la parte que se marca junto a la alabanza ("Ofrenda", o en un concierto "Bienvenida"…)
export type OrderItem = { song: SongListItem; kind: LaneKind; badge?: string }

const LABELS: Record<LaneKind, string> = { jubilo: "júbilo", adoracion: "adoración", ofrenda: "ofrenda" }
const AND_LIST = new Intl.ListFormat("es", { type: "conjunction" })

// Pie del formulario: cuántas alabanzas lleva el servicio, y "Ver orden" abre la lista completa
// numerada para revisarla sin subir por el formulario
export const ServiceOrderSummary = ({ items }: { items: OrderItem[] }) => {
  // Si la lista de "Ver orden" está abierta
  const [isOpen, setIsOpen] = useState(false)
  if (!items.length) return <span className="order-summary is-empty">Agrega alabanzas para ver el orden</span>

  // "2 de júbilo, 1 de adoración y la ofrenda"
  const parts = (["jubilo", "adoracion", "ofrenda"] as const)
    .map(kind => ({ kind, count: items.filter(item => item.kind === kind).length }))
    .filter(({ count }) => count > 0)
    .map(({ kind, count }) => (kind === "ofrenda" ? "la ofrenda" : `${count} de ${LABELS[kind]}`))

  const list = (
    <ol className="order-summary-list">
      {items.map(({ song, kind, badge }, index) => (
        <li key={song.id} className={`order-summary-row is-${kind}`}>
          <span className="order-summary-position">{index + 1}</span>
          <span className="order-summary-name">{song.name}</span>
          {badge && <span className="order-summary-badge">{badge}</span>}
          <span className="order-summary-key">{song.key}</span>
        </li>
      ))}
    </ol>
  )

  return (
    <span className="order-summary">
      {items.length} {items.length === 1 ? "alabanza" : "alabanzas"}: {AND_LIST.format(parts)} ·{" "}
      <Popover
        content={list} title="Orden del servicio"
        trigger="click" placement="topLeft"
        open={isOpen} onOpenChange={setIsOpen}
        classNames={{ root: "order-summary-popover" }}>
        <button
          type="button" className="service-form-link"
          aria-expanded={isOpen}>Ver orden</button>
      </Popover>
    </span>
  )
}
