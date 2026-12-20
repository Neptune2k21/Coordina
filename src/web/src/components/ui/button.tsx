import type * as React from "react"
import type { VariantProps } from "class-variance-authority"
import { CircleNotch } from "@phosphor-icons/react"
import { Slot } from "radix-ui"

import { buttonVariants } from "@/components/ui/button-variants"
import { cn } from "@/lib/utils"

type ButtonProps = React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean
    /** Swaps the leading icon for a spinner and keeps the label, so the width holds. */
    loading?: boolean
  }

function Button({
  className,
  variant = "secondary",
  size = "md",
  asChild = false,
  loading = false,
  disabled,
  children,
  ...props
}: ButtonProps) {
  const Comp = asChild ? Slot.Root : "button"

  return (
    <Comp
      data-slot="button"
      data-variant={variant}
      data-size={size}
      aria-busy={loading || undefined}
      disabled={Boolean(disabled) || loading}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    >
      {asChild ? (
        children
      ) : (
        <>
          {loading ? (
            <CircleNotch className="animate-spin" aria-hidden />
          ) : null}
          {children}
        </>
      )}
    </Comp>
  )
}

type IconButtonProps = Omit<ButtonProps, "size" | "children"> & {
  /** Read by screen readers and shown as the native tooltip. */
  label: string
  icon: React.ReactNode
  size?: "md" | "sm"
}

function IconButton({
  label,
  icon,
  size = "md",
  variant = "ghost",
  ...props
}: IconButtonProps) {
  return (
    <Button
      aria-label={label}
      title={label}
      variant={variant}
      size={size === "sm" ? "icon-sm" : "icon"}
      {...props}
    >
      {icon}
    </Button>
  )
}

export { Button, IconButton }
export type { ButtonProps }
