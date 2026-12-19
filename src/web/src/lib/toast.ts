import { useSyncExternalStore } from "react"

type ToastInput = {
  message: string
  /** Shown as an Undo button. Prefer it over asking for confirmation first. */
  undo?: () => unknown
}

type Toast = ToastInput & { id: number }

let current: Toast | null = null
let nextId = 1
const listeners = new Set<() => void>()

function emit() {
  for (const listener of listeners) listener()
}

/** Shows one toast, replacing the one on screen. */
function toast(input: ToastInput) {
  current = { ...input, id: nextId++ }
  emit()
  return current.id
}

function dismissToast(id?: number) {
  if (current && (id === undefined || current.id === id)) {
    current = null
    emit()
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

function useCurrentToast() {
  return useSyncExternalStore(
    subscribe,
    () => current,
    () => null
  )
}

export { dismissToast, toast, useCurrentToast }
export type { Toast, ToastInput }
