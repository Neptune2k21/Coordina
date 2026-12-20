import { useEffect, useState } from "react"
import { X } from "@phosphor-icons/react"

import { Button, IconButton } from "@/components/ui/button"
import { dismissToast, toast, useCurrentToast } from "@/lib/toast"

const VISIBLE_MS = 4000
const VISIBLE_WITH_UNDO_MS = 6000

/** The single toast of the app: a glass pill that rises from the bottom with Undo when the action allows it. */
function Toaster() {
  const current = useCurrentToast()
  const [isPaused, setIsPaused] = useState(false)

  useEffect(() => {
    if (!current || isPaused) return undefined
    const timer = setTimeout(
      () => dismissToast(current.id),
      current.undo ? VISIBLE_WITH_UNDO_MS : VISIBLE_MS
    )
    return () => clearTimeout(timer)
  }, [current, isPaused])

  async function undo() {
    if (!current?.undo) return
    const { id, undo: revert } = current
    dismissToast(id)
    try {
      await revert()
    } catch {
      toast({
        message: "Could not undo. Try again from where you made the change.",
      })
    }
  }

  return (
    <section
      aria-label="Notifications"
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 bottom-[calc(20px+env(safe-area-inset-bottom,0px))] z-[60] flex justify-center px-4"
    >
      {current ? (
        <div
          key={current.id}
          onPointerEnter={() => setIsPaused(true)}
          onPointerLeave={() => setIsPaused(false)}
          className="pointer-events-auto inline-flex max-w-full animate-rise items-center gap-3 rounded-full py-2 pr-2 pl-[18px] text-[14px] text-ink glass"
        >
          <span className="py-1.5">{current.message}</span>
          {current.undo ? (
            <Button size="sm" variant="secondary" onClick={() => void undo()}>
              Undo
            </Button>
          ) : null}
          <IconButton
            label="Dismiss"
            size="sm"
            icon={<X />}
            onClick={() => dismissToast(current.id)}
          />
        </div>
      ) : null}
    </section>
  )
}

export { Toaster }
