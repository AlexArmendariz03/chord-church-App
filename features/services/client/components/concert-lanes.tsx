"use client"

import { Form, type FormInstance } from "antd"
import type { SongListItem } from "@/features/songs/types"
import { SongLane } from "./song-lane"

// Los campos del concierto dentro del formulario de servicio (service-form.tsx)
type ConcertFields = {
  welcomeSongId?: string
  offeringSongId?: string
  adoracionSongIds: string[]
  farewellSongId?: string
}

type ConcertLanesProps = {
  form: FormInstance
  jubiloSongs: SongListItem[]
  adoracionSongs: SongListItem[]
  // Para el aviso de alabanzas repetidas en el mes
  datesBySong: Map<string, string[]>
  monthName: string
}

// Cada parte lleva una sola alabanza: el campo guarda un id y su grupo trabaja con listas
const asList = (value?: string | null) => ({ value: value ? [value] : [] })
const firstOf = (value?: string[]) => value?.[0]
const required = (message: string) => [{ required: true, message }]

// Concierto de sábado: cuatro partes de una alabanza cada una, en el orden en que se tocan
export const ConcertLanes = ({ form, jubiloSongs, adoracionSongs, datesBySong, monthName }: ConcertLanesProps) => {
  const welcome = Form.useWatch("welcomeSongId", form) as ConcertFields["welcomeSongId"]
  const offering = Form.useWatch("offeringSongId", form) as ConcertFields["offeringSongId"]
  const farewell = Form.useWatch("farewellSongId", form) as ConcertFields["farewellSongId"]
  // Una alabanza va una sola vez: la elegida en una parte no se ofrece en las otras de júbilo
  const otherJubilo = (...ids: Array<string | undefined>) => ids.filter((id): id is string => Boolean(id))
  const laneProps = { datesBySong, monthName, maxCount: 1 }

  return (
    <div className="service-form-lanes">
      <Form.Item
        name="welcomeSongId" className="service-form-lane"
        getValueProps={asList} normalize={firstOf}
        rules={required("Elige la alabanza de bienvenida")}>
        <SongLane
          kind="jubilo" title="Bienvenida"
          songs={jubiloSongs} excludeIds={otherJubilo(offering, farewell)}
          firstPosition={1} placeholder="Elegir de júbilo"
          emptyText="Júbilo, para recibir a la gente" {...laneProps} />
      </Form.Item>
      <Form.Item
        name="offeringSongId" className="service-form-lane"
        getValueProps={asList} normalize={firstOf}
        rules={required("Elige la alabanza de la ofrenda")}>
        <SongLane
          kind="ofrenda" title="Ofrenda"
          songs={jubiloSongs} excludeIds={otherJubilo(welcome, farewell)}
          firstPosition={2} placeholder="Elegir de júbilo"
          emptyText="Júbilo, mientras se recoge la ofrenda" {...laneProps} />
      </Form.Item>
      <Form.Item
        name="adoracionSongIds" className="service-form-lane"
        rules={[
          { required: true, type: "array", min: 1, message: "Elige la alabanza del llamado" },
          { type: "array", max: 1, message: "El llamado lleva solo 1" }
        ]}>
        <SongLane
          kind="adoracion" title="Llamado"
          songs={adoracionSongs} firstPosition={3}
          placeholder="Elegir de adoración" emptyText="Adoración, para el llamado"
          {...laneProps} />
      </Form.Item>
      <Form.Item
        name="farewellSongId" className="service-form-lane"
        getValueProps={asList} normalize={firstOf}
        rules={required("Elige la alabanza de despedida")}>
        <SongLane
          kind="jubilo" title="Despedida"
          songs={jubiloSongs} excludeIds={otherJubilo(welcome, offering)}
          firstPosition={4} placeholder="Elegir de júbilo"
          emptyText="Júbilo, para despedir" {...laneProps} />
      </Form.Item>
    </div>
  )
}
