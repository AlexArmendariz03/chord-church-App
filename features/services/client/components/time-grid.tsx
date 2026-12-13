"use client"

import { Button } from "antd"
import { timeLabel, toTime24 } from "@/features/services/date-time-choices"

const HOURS = Array.from({ length: 12 }, (_, index) => index + 1)
const MINUTES = Array.from({ length: 12 }, (_, index) => index * 5)
// Si todavía no hay hora, se parte de las 7:00 pm
const START_TIME = "19:00"

type TimeGridProps = {
  // "HH:mm" de 24 h
  value: string | null
  onChange: (time: string) => void
  onDone: () => void
}

// "Otra hora": botones grandes para la hora, los minutos (de 5 en 5) y a. m. / p. m., en lugar de
// las columnas que se deslizan, que cuestan trabajo en tablet
export const TimeGrid = ({ value, onChange, onDone }: TimeGridProps) => {
  const [hour, minute] = (value ?? START_TIME).split(":").map(Number)
  const hour12 = hour % 12 || 12
  const isPm = hour >= 12
  const set = (next: { hour12?: number; minute?: number; isPm?: boolean }) =>
    onChange(toTime24(next.hour12 ?? hour12, next.minute ?? minute, next.isPm ?? isPm))
  const chip = (label: string, isOn: boolean, onClick: () => void, ariaLabel?: string) => (
    <button
      key={label} type="button"
      className={`date-time-chip${isOn ? " is-selected" : ""}`} aria-pressed={isOn}
      aria-label={ariaLabel} onClick={onClick}>
      {label}
    </button>
  )

  return (
    <div className="time-grid">
      <div className="time-grid-group">
        <span className="time-grid-label">Hora</span>
        <div className="time-grid-options">
          {HOURS.map(option => chip(String(option), Boolean(value) && option === hour12, () => set({ hour12: option })))}
        </div>
      </div>
      <div className="time-grid-group">
        <span className="time-grid-label">Minutos</span>
        <div className="time-grid-options">
          {MINUTES.map(option => chip(
            `:${String(option).padStart(2, "0")}`, Boolean(value) && option === minute,
            () => set({ minute: option }), `${option} minutos`
          ))}
        </div>
      </div>
      <div className="time-grid-footer">
        <div
          className="time-grid-period" role="group"
          aria-label="Mañana o tarde">
          {chip("a. m.", Boolean(value) && !isPm, () => set({ isPm: false }))}
          {chip("p. m.", Boolean(value) && isPm, () => set({ isPm: true }))}
        </div>
        <strong className="time-grid-value">{value ? timeLabel(value) : ""}</strong>
        <Button
          type="primary" size="large"
          onClick={onDone}>Listo</Button>
      </div>
    </div>
  )
}
