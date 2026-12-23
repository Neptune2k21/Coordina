import { uiLocale } from "@/lib/locale"

/**
 * Days travel as keys, `2027-03-04`: a day has no time and no time zone, so a
 * due date stays the same day for everyone. Every date the app shows is
 * written here, so the same date always reads the same way.
 */

export function todayDateKey(date = new Date()) {
  const year = date.getFullYear()
  const month = `${date.getMonth() + 1}`.padStart(2, "0")
  const day = `${date.getDate()}`.padStart(2, "0")

  return `${year}-${month}-${day}`
}

/** Midnight of that day where the user is; `new Date(key)` would be the day before west of London. */
export function dateFromKey(value: string) {
  const [year, month, day] = value.split("-").map(Number)

  return new Date(year, (month ?? 1) - 1, day ?? 1)
}

/** A day that exists; the API refuses any other. */
export function isDateKey(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value))
    return false
  const day = new Date(`${value}T00:00:00Z`)
  return !Number.isNaN(day.getTime()) && day.toISOString().startsWith(value)
}

export function daysUntilDateKey(value: string, today = todayDateKey()) {
  const start = dateFromKey(today).getTime()
  const target = dateFromKey(value).getTime()

  return Math.ceil((target - start) / 86_400_000)
}

const written = (options: Intl.DateTimeFormatOptions) => {
  const format = new Intl.DateTimeFormat(uiLocale, options)
  return (day: string | Date) =>
    format.format(typeof day === "string" ? dateFromKey(day) : day)
}

/** Mar 4 */
export const shortDate = written({ month: "short", day: "numeric" })

/** Mar 4, 2027: for what may be years old. */
export const longDate = written({ dateStyle: "medium" })

/** Mar 4, with the year when it is another one: for a day that may be far off. */
export function clearDate(day: string, today = todayDateKey()) {
  return day.slice(0, 4) === today.slice(0, 4) ? shortDate(day) : longDate(day)
}

/** Thursday, March 4 */
export const fullDay = written({
  weekday: "long",
  month: "long",
  day: "numeric",
})

/** March 2027 */
export const monthAndYear = written({ month: "long", year: "numeric" })

const moment = new Intl.DateTimeFormat(uiLocale, {
  dateStyle: "medium",
  timeStyle: "short",
})

/** Mar 4, 2027, 9:30 AM, from the instant the API sends. */
export function dateAndTime(instant: string) {
  return moment.format(new Date(instant))
}
