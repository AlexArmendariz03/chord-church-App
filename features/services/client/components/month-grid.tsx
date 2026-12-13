"use client"

import { LeftOutlined, RightOutlined } from "@ant-design/icons"
import dayjs, { type Dayjs } from "dayjs"
import "dayjs/locale/es"
import { useState } from "react"

const WEEKDAYS = ["lun", "mar", "mié", "jue", "vie", "sáb", "dom"]

const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1)

type MonthGridProps = {
  value: Dayjs | null
  onPick: (date: Dayjs) => void
}

// "Otra fecha": el mes completo con días grandes, fáciles de tocar en tablet y teléfono.
// Los días que ya pasaron no se pueden elegir.
export const MonthGrid = ({ value, onPick }: MonthGridProps) => {
  const today = dayjs().startOf("day")
  const [month, setMonth] = useState(() => (value ?? today).startOf("month"))
  // La semana empieza en lunes: huecos antes del día 1
  const blanks = (month.day() + 6) % 7
  const days = Array.from({ length: month.daysInMonth() }, (_, index) => month.date(index + 1))

  return (
    <div className="month-grid">
      <div className="month-grid-header">
        <button
          type="button" className="date-time-nav"
          aria-label="Mes anterior" disabled={!month.isAfter(today, "month")}
          onClick={() => setMonth(month.subtract(1, "month"))}>
          <LeftOutlined />
        </button>
        <span className="month-grid-title">{capitalize(month.locale("es").format("MMMM YYYY"))}</span>
        <button
          type="button" className="date-time-nav"
          aria-label="Mes siguiente" onClick={() => setMonth(month.add(1, "month"))}>
          <RightOutlined />
        </button>
      </div>
      <div className="month-grid-days">
        {WEEKDAYS.map(weekday => <span key={weekday} className="month-grid-weekday">{weekday}</span>)}
        {Array.from({ length: blanks }, (_, index) => <span key={`hueco-${index}`} />)}
        {days.map(day => {
          const isSelected = Boolean(value?.isSame(day, "day"))
          return (
            <button
              key={day.date()} type="button"
              className={`month-grid-day${isSelected ? " is-selected" : ""}${day.isSame(today, "day") ? " is-today" : ""}`}
              disabled={day.isBefore(today)} aria-pressed={isSelected}
              aria-label={day.locale("es").format("dddd D [de] MMMM")} onClick={() => onPick(day)}>
              {day.date()}
            </button>
          )
        })}
      </div>
    </div>
  )
}
