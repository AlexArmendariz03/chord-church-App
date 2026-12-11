import { describe, expect, it } from "vitest"
import { commonTimes, DEFAULT_TIMES, timeLabel, toTime24 } from "./date-time-choices"

describe("commonTimes", () => {
  it("toma las horas más usadas y las ordena de la más temprana a la más tarde", () => {
    const times = ["19:00", "19:00", "19:00", "09:45", "09:45", "18:00", "18:00", "20:00"]
    expect(commonTimes(times)).toEqual(["09:45", "18:00", "19:00"])
  })

  it("con empate gana la más temprana", () => {
    expect(commonTimes(["20:00", "08:00", "12:00", "10:00"], 2)).toEqual(["08:00", "10:00"])
  })

  it("sin servicios usa las horas de siempre", () => {
    expect(commonTimes([])).toEqual(DEFAULT_TIMES)
  })

  it("con pocas horas completa sin repetir", () => {
    expect(commonTimes(["19:00", "11:00"])).toEqual(["09:45", "11:00", "19:00"])
  })
})

describe("timeLabel", () => {
  it("muestra la hora de 12 h con am o pm", () => {
    expect(timeLabel("19:00")).toBe("7:00 pm")
    expect(timeLabel("09:45")).toBe("9:45 am")
    expect(timeLabel("00:05")).toBe("12:05 am")
    expect(timeLabel("12:30")).toBe("12:30 pm")
  })
})

describe("toTime24", () => {
  it("pasa la hora de 12 h a 24 h", () => {
    expect(toTime24(7, 0, true)).toBe("19:00")
    expect(toTime24(9, 45, false)).toBe("09:45")
    expect(toTime24(12, 0, false)).toBe("00:00")
    expect(toTime24(12, 30, true)).toBe("12:30")
  })
})
