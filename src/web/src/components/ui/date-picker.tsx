import { Popover } from "radix-ui"
import { useState, type ReactElement } from "react"

import { Calendar } from "@/components/ui/calendar"

/** One day, from a calendar under its trigger. Picking the chosen day again clears it. */
export function DatePicker({
  value,
  minValue,
  onPick,
  children,
}: {
  value: string | null
  minValue?: string
  onPick: (value: string | null) => void
  /** The button that opens it. */
  children: ReactElement
}) {
  const [isOpen, setIsOpen] = useState(false)

  return (
    <Popover.Root open={isOpen} onOpenChange={setIsOpen}>
      <Popover.Trigger asChild>{children}</Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          align="start"
          sideOffset={8}
          collisionPadding={12}
          className="z-50 w-72 origin-(--radix-popover-content-transform-origin) animate-menu-in outline-none"
        >
          <Calendar
            value={value}
            minValue={minValue}
            onChange={(next) => {
              setIsOpen(false)
              onPick(next)
            }}
          />
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  )
}
