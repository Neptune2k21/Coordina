import type * as React from "react"
import { X } from "@phosphor-icons/react"
import { Dialog as SheetPrimitive } from "radix-ui"

import { IconButton } from "@/components/ui/button"
import { cn } from "@/lib/utils"

/** A glass panel that slides in from the right to work on one object without leaving the page. */
function Sheet(props: React.ComponentProps<typeof SheetPrimitive.Root>) {
  return <SheetPrimitive.Root data-slot="sheet" {...props} />
}

function SheetContent({
  className,
  kicker,
  title,
  description,
  footer,
  hideTitle = false,
  children,
  ...props
}: Omit<React.ComponentProps<typeof SheetPrimitive.Content>, "title"> & {
  kicker?: React.ReactNode
  title: React.ReactNode
  /** For a sheet that edits its title in place, below the header. */
  hideTitle?: boolean
  description?: React.ReactNode
  footer?: React.ReactNode
}) {
  return (
    <SheetPrimitive.Portal>
      <SheetPrimitive.Overlay className="fixed inset-0 z-50 bg-scrim backdrop-blur-[6px] data-[state=open]:animate-fade-in" />
      <SheetPrimitive.Content
        data-slot="sheet-content"
        className={cn(
          "fixed inset-y-3 right-3 z-50 grid w-[min(480px,calc(100%-1.5rem))] grid-rows-[auto_1fr_auto] overflow-hidden rounded-xl glass outline-none data-[state=open]:animate-slide-in max-sm:inset-0 max-sm:w-full max-sm:rounded-none",
          className
        )}
        {...props}
      >
        <header
          className={cn(
            "flex items-start justify-between gap-4 px-6 pt-6",
            hideTitle ? "pb-1" : "pb-4"
          )}
        >
          <div className="min-w-0">
            {kicker ? <p className="text-label text-muted">{kicker}</p> : null}
            <SheetPrimitive.Title
              className={cn(
                "mt-0.5 font-display text-title-2",
                hideTitle && "sr-only"
              )}
            >
              {title}
            </SheetPrimitive.Title>
            {description ? (
              <SheetPrimitive.Description className="mt-1 text-body text-ink-2">
                {description}
              </SheetPrimitive.Description>
            ) : (
              <SheetPrimitive.Description className="sr-only">
                {title}
              </SheetPrimitive.Description>
            )}
          </div>
          <SheetPrimitive.Close asChild>
            <IconButton label="Close" icon={<X />} />
          </SheetPrimitive.Close>
        </header>
        <div className="grid content-start gap-5 overflow-auto px-6 pb-6">
          {children}
        </div>
        {footer ? (
          <footer className="flex justify-end gap-2 border-t border-line px-6 py-4">
            {footer}
          </footer>
        ) : null}
      </SheetPrimitive.Content>
    </SheetPrimitive.Portal>
  )
}

const SheetClose = SheetPrimitive.Close
const SheetTrigger = SheetPrimitive.Trigger

export { Sheet, SheetClose, SheetContent, SheetTrigger }
