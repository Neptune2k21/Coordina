import { describe, expect, it } from "vitest"

import {
  clearDate,
  dateFromKey,
  daysUntilDateKey,
  fullDay,
  isDateKey,
  longDate,
  monthAndYear,
  shortDate,
  todayDateKey,
} from "@/lib/dates"

describe("dates", () => {
  it("keeps a day the same day in any time zone", () => {
    expect(todayDateKey(dateFromKey("2027-03-04"))).toBe("2027-03-04")
  })

  it("writes a day the way each place needs it", () => {
    expect(shortDate("2027-03-04")).toBe("Mar 4")
    expect(longDate("2027-03-04")).toBe("Mar 4, 2027")
    expect(fullDay("2027-03-04")).toBe("Thursday, March 4")
    expect(monthAndYear(new Date(2027, 2, 1))).toBe("March 2027")
  })

  it.each(["2027-02-31", "20270-01-01", "2027-3-4", "", null])(
    "refuses %s, which is not a day",
    (value) => {
      expect(isDateKey(value)).toBe(false)
    }
  )

  it("says the year only of a day in another one", () => {
    expect(clearDate("2027-03-04", "2027-12-31")).toBe("Mar 4")
    expect(clearDate("2028-03-04", "2027-12-31")).toBe("Mar 4, 2028")
  })

  it("counts the days left, across a month's end", () => {
    expect(daysUntilDateKey("2027-03-02", "2027-02-27")).toBe(3)
    expect(daysUntilDateKey("2027-02-26", "2027-02-27")).toBe(-1)
  })
})
