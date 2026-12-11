// Las opciones de un toque para la fecha y la hora del formulario de servicio

// Si la iglesia todavía tiene pocos servicios, se completan con estas horas ("HH:mm", 24 h)
export const DEFAULT_TIMES = ["09:45", "19:00", "19:30"]

// Las horas que más usa la iglesia, de la más temprana a la más tarde. Recibe la hora de cada
// servicio ("19:00"); si son menos de `count` distintas, completa con DEFAULT_TIMES.
export const commonTimes = (times: string[], count = 3) => {
  const uses = new Map<string, number>()
  for (const time of times) uses.set(time, (uses.get(time) ?? 0) + 1)
  const mostUsed = [...uses.entries()]
    .sort(([timeA, usesA], [timeB, usesB]) => usesB - usesA || timeA.localeCompare(timeB))
    .slice(0, count)
    .map(([time]) => time)
  const filler = DEFAULT_TIMES.filter(time => !mostUsed.includes(time)).slice(0, count - mostUsed.length)
  return [...mostUsed, ...filler].sort()
}

// "19:00" → "7:00 pm"; "09:45" → "9:45 am"
export const timeLabel = (time: string) => {
  const [hour, minute] = time.split(":").map(Number)
  const hour12 = hour % 12 || 12
  return `${hour12}:${String(minute).padStart(2, "0")} ${hour < 12 ? "am" : "pm"}`
}

// Hora de 12 h con am/pm → "HH:mm" de 24 h
export const toTime24 = (hour12: number, minute: number, isPm: boolean) => {
  const hour = (hour12 % 12) + (isPm ? 12 : 0)
  return `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`
}
