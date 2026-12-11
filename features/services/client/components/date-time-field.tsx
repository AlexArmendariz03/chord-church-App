"use client"

import dayjs, { type Dayjs } from "dayjs"
import "dayjs/locale/es"
import { useState } from "react"
import { DEFAULT_TIMES, timeLabel } from "@/features/services/date-time-choices"
import { MonthGrid } from "./month-grid"
import { TimeGrid } from "./time-grid"

// Días que se ofrecen de un toque, empezando hoy
const DAYS_AHEAD = 7

type Draft = { date: Dayjs | null; time: string | null }

type DateTimeFieldProps = {
  // Form.Item pasa value y onChange
  value?: Dayjs | null
  onChange?: (value: Dayjs | null) => void
  // Las horas que más usa la iglesia ("HH:mm"), para elegirlas de un toque
  times?: string[]
}

const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1)
// "sáb." → "sáb"
const shortWeekday = (day: Dayjs) => day.locale("es").format("ddd").replace(".", "")

// Fecha y hora con botones grandes (los próximos días y las horas de siempre), fáciles de tocar en
// tablet y teléfono; "Otra fecha…" y "Otra hora…" abren el mes completo y la hora a elegir.
// Mientras falte una de las dos, el valor queda vacío y el formulario pide completarlo.
export const DateTimeField = ({ value, onChange, times = DEFAULT_TIMES }: DateTimeFieldProps) => {
  // Lo elegido en cada parte, aunque la otra siga vacía
  const [draft, setDraft] = useState<Draft>({ date: null, time: null })
  const [open, setOpen] = useState<"date" | "time" | null>(null)
  // Este campo manda null mientras falta algo; undefined es un formulario recién abierto o reiniciado
  const partial = value === undefined ? { date: null, time: null } : draft
  const date = value ? value.startOf("day") : partial.date
  const time = value ? value.format("HH:mm") : partial.time

  const update = (next: Draft) => {
    setDraft(next)
    if (!next.date || !next.time) {
      onChange?.(null)
      return
    }
    const [hour, minute] = next.time.split(":").map(Number)
    onChange?.(next.date.hour(hour).minute(minute).second(0).millisecond(0))
  }

  const today = dayjs().startOf("day")
  const days = Array.from({ length: DAYS_AHEAD }, (_, index) => today.add(index, "day"))
  // Una fecha elegida en el calendario (o la de un servicio que se edita) también sale como botón
  if (date && !days.some(day => day.isSame(date, "day"))) days.push(date)
  const timeOptions = time && !times.includes(time) ? [...times, time].sort() : times
  const toggle = (part: "date" | "time") => setOpen(current => (current === part ? null : part))
  const summaryDate = date?.locale("es").format(date.year() === today.year() ? "dddd D [de] MMMM" : "dddd D [de] MMMM [de] YYYY")

  return (
    <div className="date-time-field">
      <fieldset className="date-time-part">
        <legend>Fecha</legend>
        <div className="date-time-days">
          {days.map((day, index) => {
            const isSelected = Boolean(date?.isSame(day, "day"))
            return (
              <button
                key={day.valueOf()} type="button"
                className={`date-time-day${isSelected ? " is-selected" : ""}`} aria-pressed={isSelected}
                aria-label={day.locale("es").format("dddd D [de] MMMM")}
                onClick={() => {
                  update({ date: day, time })
                  setOpen(null)
                }}>
                <span className="date-time-day-name">{index === 0 && day.isSame(today, "day") ? "Hoy" : shortWeekday(day)}</span>
                <span className="date-time-day-number">{day.date()}</span>
              </button>
            )
          })}
        </div>
        <button
          type="button" className="date-time-more"
          aria-expanded={open === "date"} onClick={() => toggle("date")}>
          {open === "date" ? "Cerrar calendario" : "Otra fecha…"}
        </button>
        {open === "date" && <MonthGrid
          value={date} onPick={day => {
            update({ date: day, time })
            setOpen(null)
          }} />}
      </fieldset>

      <fieldset className="date-time-part">
        <legend>Hora</legend>
        <div className="date-time-times">
          {timeOptions.map(option => (
            <button
              key={option} type="button"
              className={`date-time-chip${option === time ? " is-selected" : ""}`} aria-pressed={option === time}
              onClick={() => {
                update({ date, time: option })
                setOpen(null)
              }}>
              {timeLabel(option)}
            </button>
          ))}
          <button
            type="button" className="date-time-chip is-more"
            aria-expanded={open === "time"} onClick={() => toggle("time")}>
            Otra hora…
          </button>
        </div>
        {open === "time" && <TimeGrid
          value={time} onChange={next => update({ date, time: next })}
          onDone={() => setOpen(null)} />}
      </fieldset>

      {summaryDate && time && <p className="date-time-summary">{capitalize(summaryDate)}, {timeLabel(time)}</p>}
    </div>
  )
}
