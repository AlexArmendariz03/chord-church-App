"use client"

import { AutoComplete, Button, Col, Form, Input, Modal, Popover, Row, type FormInstance } from "antd"
import "dayjs/locale/es"
import { useMemo, useState } from "react"
import type { ChurchPrayers } from "@/features/churches/types"
import { toGuideLines } from "@/features/live/closing-guide-lines"
import { CONCERT_PART_LABELS, isSaturdayConcert, isSingleWorshipEvent } from "@/features/services/service-rules"
import type { SongListItem } from "@/features/songs/types"
import type { ServiceInput } from "../services-api"
import { useMonthUsage } from "../use-month-usage"
import { ConcertLanes } from "./concert-lanes"
import { DateTimeField } from "./date-time-field"
import { ServiceOrderSummary, type OrderItem } from "./service-order-summary"
import { toServiceInput, type ServiceFormValues } from "./service-form-values"
import { SongLane } from "./song-lane"

export { formValuesOf, songFields, type ServiceFormValues } from "./service-form-values"

const PRAYER_PLACEHOLDER = "Vacío: se usan las peticiones de la iglesia.\nEscribe aquí solo si este servicio lleva otra oración."
const CHURCH_PRAYERS_PLACEHOLDER = "Vamos a orar…\n1) Por esta iglesia\n- Nuestros nuevos conversos\n2) Por nuestro pastor\n“Si tiene una petición, levante la mano”"
// Cómo se escribe la guía: se muestra al tocar "¿Cómo se escribe?"
const GUIDE_FORMAT = (
  <ul className="service-form-format">
    <li>Un punto por línea; se numeran solos.</li>
    <li>&quot;-&quot; al inicio lo vuelve sub-punto.</li>
    <li>Una línea que termina en &quot;:&quot; o &quot;…&quot; es un título.</li>
    <li>Una frase entre comillas queda como nota.</li>
  </ul>
)
const ANNOUNCEMENTS_PLACEHOLDER = "Dar los anuncios del día de mañana:\nSeminarios a las 9:00 a. m."

type ServiceFormProps = {
  form: FormInstance<ServiceFormValues>
  songs: SongListItem[]
  // El servicio que se edita; null al crear uno
  editingServiceId: string | null
  saving: boolean
  onSubmit: (service: ServiceInput) => void
  // Solo dentro del modal
  onCancel?: () => void
  // Nombres de otros servicios, para sugerirlos al escribir
  titleSuggestions?: string[]
  // Las horas que más usa la iglesia ("HH:mm"), para elegirlas de un toque
  usualTimes?: string[]
  // Las peticiones de la iglesia: salen en el momento de oración si el servicio no trae las suyas
  churchPrayers?: string | null
  onSaveChurchPrayers?: (prayers: ChurchPrayers) => Promise<boolean>
}

// Cada parte del formulario: Evento, Orden de alabanzas y Guía, con su título y una ayuda corta
const Step = ({ title, hint, children }: { title?: string; hint?: React.ReactNode; children: React.ReactNode }) => (
  <section className="service-form-step">
    {title && (
      <header className="service-form-step-header">
        <h3 className="service-form-step-title">{title}</h3>
        {hint && <p className="service-form-step-hint">{hint}</p>}
      </header>
    )}
    {children}
  </section>
)

// La ofrenda es un solo id en el formulario; su grupo trabaja con listas
const asList = (value?: string | null) => ({ value: value ? [value] : [] })
const firstOf = (value?: string[]) => value?.[0]

export const ServiceForm = ({
  form, songs, editingServiceId, saving, onSubmit, onCancel, titleSuggestions = [], usualTimes, churchPrayers, onSaveChurchPrayers
}: ServiceFormProps) => {
  const jubiloSongs = useMemo(() => songs.filter(song => song.category === "jubilo"), [songs])
  const adoracionSongs = useMemo(() => songs.filter(song => song.category === "adoracion"), [songs])
  const pickedJubilo = Form.useWatch("jubiloSongIds", form) ?? []
  const pickedAdoracion = Form.useWatch("adoracionSongIds", form) ?? []
  const pickedOffering = Form.useWatch("offeringSongId", form)
  // Studies and the weekend 9:45 gathering: one worship song for the whole event
  const watchedTitle = Form.useWatch("title", form)
  const watchedDate = Form.useWatch("eventDate", form)
  const singleWorship = isSingleWorshipEvent(watchedTitle, watchedDate?.toDate())
  const concert = isSaturdayConcert(watchedTitle, watchedDate?.toDate())
  const pickedWelcome = Form.useWatch("welcomeSongId", form)
  const pickedFarewell = Form.useWatch("farewellSongId", form)
  const datesBySong = useMonthUsage(watchedDate ? watchedDate.format("YYYY-MM") : null, editingServiceId)
  const monthName = watchedDate ? watchedDate.locale("es").format("MMMM") : ""
  const titleOptions = useMemo(() => {
    const typed = (watchedTitle ?? "").trim().toLowerCase()
    return [...new Set(titleSuggestions)]
      .filter(title => title.toLowerCase().includes(typed) && title.toLowerCase() !== typed)
      .slice(0, 8)
      .map(title => ({ value: title }))
  }, [titleSuggestions, watchedTitle])

  // Lo que lleva el servicio, al pie junto a Guardar
  const jubiloCount = singleWorship ? 0 : pickedJubilo.length
  const adoracionCount = singleWorship ? Math.min(1, pickedAdoracion.length) : pickedAdoracion.length
  // El orden completo como se guardará: júbilo, adoración y al final la ofrenda
  const songById = useMemo(() => new Map(songs.map(song => [song.id, song])), [songs])
  // (en un concierto: bienvenida, ofrenda, llamado y despedida)
  const picked: Array<{ id?: string; kind: OrderItem["kind"]; badge?: string }> = concert ? [
    { id: pickedWelcome, kind: "jubilo", badge: CONCERT_PART_LABELS.bienvenida },
    { id: pickedOffering, kind: "ofrenda", badge: CONCERT_PART_LABELS.ofrenda },
    { id: pickedAdoracion[0], kind: "adoracion", badge: CONCERT_PART_LABELS.llamado },
    { id: pickedFarewell, kind: "jubilo", badge: CONCERT_PART_LABELS.despedida }
  ] : [
    ...(singleWorship ? [] : pickedJubilo).map(id => ({ id, kind: "jubilo" as const })),
    ...pickedAdoracion.slice(0, adoracionCount).map(id => ({ id, kind: "adoracion" as const })),
    ...(!singleWorship && pickedOffering ? [{ id: pickedOffering, kind: "ofrenda" as const, badge: "Ofrenda" }] : [])
  ]
  const orderItems: OrderItem[] = picked.flatMap(({ id, kind, badge }) => {
    const song = id ? songById.get(id) : undefined
    return song ? [{ song, kind, badge }] : []
  })
  const laneProps = { datesBySong, monthName }

  // Las peticiones de la iglesia y su editor
  const prayerGuide = Form.useWatch("prayerGuide", form)
  const ownPrayer = Boolean(prayerGuide?.trim())
  const prayerCount = toGuideLines(churchPrayers).filter(line => line.type === "item").length
  const [prayersDraft, setPrayersDraft] = useState<string | null>(null)
  const [savingPrayers, setSavingPrayers] = useState(false)

  const saveChurchPrayers = async () => {
    if (!onSaveChurchPrayers || prayersDraft === null) return
    setSavingPrayers(true)
    const saved = await onSaveChurchPrayers({ prayerGuide: prayersDraft })
    setSavingPrayers(false)
    if (saved) setPrayersDraft(null)
  }

  return (
    <Form
      form={form} layout="vertical"
      requiredMark={false} className="service-form"
      onFinish={values => onSubmit(toServiceInput(values))}>
      <Step>
        <Form.Item
          name="title" label="Nombre del servicio"
          rules={[{ required: true, message: "Escribe el nombre" }]}>
          <AutoComplete options={titleOptions}>
            <Input placeholder="Ej. Servicio domingo" />
          </AutoComplete>
        </Form.Item>
        <Form.Item name="eventDate" rules={[{ required: true, message: "Elige la fecha y la hora" }]}>
          <DateTimeField times={usualTimes} />
        </Form.Item>
        {singleWorship && (
          <p className="service-form-note">
            Estudios, seminarios y la reunión de las 9:45 llevan solo 1 alabanza de adoración, sin júbilo, ofrenda ni guía.
          </p>
        )}
        {concert && (
          <p className="service-form-note">
            Concierto de sábado: bienvenida (júbilo), ofrenda (júbilo), llamado (adoración) y despedida (júbilo), sin peticiones ni anuncios.
          </p>
        )}
      </Step>

      <Step
        title="Orden de alabanzas"
        hint="Se tocan en este orden. Usa las flechas para cambiarlo.">
        {concert ? (
          <ConcertLanes
            form={form} jubiloSongs={jubiloSongs}
            adoracionSongs={adoracionSongs} {...laneProps} />
        ) : (
          <div className="service-form-lanes">
            {!singleWorship && (
            <Form.Item
              name="jubiloSongIds" className="service-form-lane"
              rules={[{ required: true, type: "array", min: 1, message: "Agrega al menos 1 de júbilo" }]}>
              <SongLane
                kind="jubilo" title="Júbilo"
                songs={jubiloSongs} excludeIds={pickedOffering ? [pickedOffering] : []}
                firstPosition={1} placeholder="Agregar alabanza de júbilo…"
                emptyText="Todavía no hay alabanzas de júbilo" {...laneProps} />
            </Form.Item>
          )}
            <Form.Item
              name="adoracionSongIds" className="service-form-lane"
              rules={[
              { required: true, type: "array", min: 1, message: singleWorship ? "Agrega la alabanza de adoración" : "Agrega al menos 1 de adoración" },
              ...(singleWorship ? [{ type: "array" as const, max: 1, message: "Este evento lleva solo 1" }] : [])
            ]}>
              <SongLane
                kind="adoracion" title="Adoración"
                songs={adoracionSongs} excludeIds={pickedOffering ? [pickedOffering] : []}
                firstPosition={jubiloCount + 1}
                maxCount={singleWorship ? 1 : undefined} placeholder="Agregar alabanza de adoración…"
                emptyText="Todavía no hay alabanzas de adoración" {...laneProps} />
            </Form.Item>
            {!singleWorship && (
            <Form.Item
              name="offeringSongId" className="service-form-lane"
              getValueProps={asList} normalize={firstOf}>
              <SongLane
                kind="ofrenda" title="Ofrenda"
                songs={songs} excludeIds={[...pickedJubilo, ...pickedAdoracion]}
                firstPosition={jubiloCount + adoracionCount + 1} maxCount={1}
                placeholder="Elegir la alabanza de la ofrenda…" emptyText="Se toca después de la adoración, mientras se recoge la ofrenda"
                optional {...laneProps} />
            </Form.Item>
          )}
          </div>
        )}
      </Step>

      {!singleWorship && !concert && (
        <Step
          title="Guía para el dirigente"
          hint={(
            <>
              Opcional. Un punto por línea.{" "}
              <Popover
                content={GUIDE_FORMAT} title="Cómo se escribe la guía"
                trigger="click">
                <button type="button" className="service-form-link">¿Cómo se escribe?</button>
              </Popover>
            </>
          )}>
          <Row gutter={16}>
            <Col xs={24} md={12}>
              <Form.Item name="prayerGuide" label="Oración de este servicio">
                <Input.TextArea autoSize={{ minRows: 4, maxRows: 10 }} placeholder={PRAYER_PLACEHOLDER} />
              </Form.Item>
            </Col>
            <Col xs={24} md={12}>
              <Form.Item name="announcements" label="Anuncios del mes">
                <Input.TextArea autoSize={{ minRows: 4, maxRows: 10 }} placeholder={ANNOUNCEMENTS_PLACEHOLDER} />
              </Form.Item>
            </Col>
          </Row>
          {onSaveChurchPrayers && (
            <p className="service-form-prayers">
              {!prayerCount
                ? "Todavía no hay peticiones de la iglesia. Agrégalas una vez y saldrán en el momento de oración de cada servicio."
                : ownPrayer
                  ? `Este servicio usa su propia oración en lugar de las ${prayerCount} peticiones de la iglesia.`
                  : `Este servicio usa las ${prayerCount} peticiones de la iglesia en el momento de oración.`}{" "}
              <button
                type="button" className="service-form-link"
                onClick={() => setPrayersDraft(churchPrayers ?? "")}>
                {prayerCount ? "Ver y editar peticiones" : "Agregar peticiones"}
              </button>
            </p>
          )}
          <Modal
            open={prayersDraft !== null} title="Peticiones de la iglesia"
            okText="Guardar peticiones" cancelText="Cancelar"
            confirmLoading={savingPrayers} onOk={saveChurchPrayers}
            onCancel={() => setPrayersDraft(null)} destroyOnHidden>
            <p className="service-form-step-hint">
              Salen en el momento de oración de todos los servicios, también los que ya están creados.
              Un servicio con su propia oración usa esa en su lugar.
            </p>
            <Input.TextArea
              value={prayersDraft ?? ""} onChange={event => setPrayersDraft(event.target.value)}
              autoSize={{ minRows: 10, maxRows: 22 }} placeholder={CHURCH_PRAYERS_PLACEHOLDER} />
          </Modal>
        </Step>
      )}

      <footer className="service-form-actions">
        <ServiceOrderSummary items={orderItems} />
        {onCancel && <Button onClick={onCancel}>Cancelar</Button>}
        <Button
          type="primary" htmlType="submit"
          loading={saving}>
          {editingServiceId ? "Guardar cambios" : "Guardar servicio"}
        </Button>
      </footer>
    </Form>
  )
}
