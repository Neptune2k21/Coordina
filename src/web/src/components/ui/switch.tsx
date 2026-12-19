import type * as React from "react"

import { cn } from "@/lib/utils"

type SwitchProps = Omit<React.ComponentProps<"button">, "onChange"> & {
  checked: boolean
  onCheckedChange: (checked: boolean) => void
}

/** An on/off setting that applies at once. The knob stretches while pressed and springs across. */
function Switch({
  checked,
  onCheckedChange,
  className,
  ...props
}: SwitchProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      data-slot="switch"
      onClick={() => onCheckedChange(!checked)}
      className={cn(
        "group/switch relative h-[26px] w-11 shrink-0 rounded-full bg-tray shadow-[inset_0_0_0_1px_var(--line-control)] transition-[background-color,box-shadow] duration-(--dur-state) outline-none focus-visible:shadow-(--focus-ring) disabled:cursor-not-allowed disabled:opacity-50 aria-checked:bg-moss aria-checked:shadow-none",
        className
      )}
      {...props}
    >
      <span
        aria-hidden
        className="absolute top-[3px] left-[3px] h-5 w-5 rounded-[10px] bg-white shadow-[0_1px_3px_#00000040] transition-[translate,width] duration-(--dur-move) ease-spring group-active/switch:w-6 group-aria-checked/switch:translate-x-[18px] group-aria-checked/switch:group-active/switch:translate-x-[14px]"
      />
    </button>
  )
}

export { Switch }
