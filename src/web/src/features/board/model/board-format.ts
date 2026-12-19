import { dateFromKey } from "@/features/board/model/dates"
import { uiLocale } from "@/lib/locale"

export function shortDate(value: string) {
  return new Intl.DateTimeFormat(uiLocale, {
    month: "short",
    day: "numeric",
  }).format(dateFromKey(value))
}

export function userLabel(user: { name: string | null; email: string | null }) {
  return user.name ?? user.email ?? "Workspace member"
}

export function formatDateTime(value: string) {
  return new Intl.DateTimeFormat(uiLocale, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value))
}
