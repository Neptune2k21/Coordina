import { CaretRight } from "@phosphor-icons/react"
import { ContextMenu as ContextMenuPrimitive } from "radix-ui"
import type * as React from "react"

import { cn } from "@/lib/utils"

const panel =
  "z-50 grid min-w-56 gap-px overflow-hidden rounded-md p-1.5 text-ink glass data-[state=open]:animate-menu-in"

const item =
  "relative flex min-h-9 cursor-default items-center gap-2.5 rounded-sm px-2.5 py-1.5 text-[14px] outline-none select-none focus:bg-tray data-[disabled]:pointer-events-none data-[disabled]:opacity-50 data-[state=open]:bg-tray [&_svg]:size-4 [&_svg]:shrink-0 [&_svg]:text-muted"

const ContextMenu = ContextMenuPrimitive.Root
const ContextMenuTrigger = ContextMenuPrimitive.Trigger
const ContextMenuSub = ContextMenuPrimitive.Sub

function ContextMenuContent({
  className,
  ...props
}: React.ComponentProps<typeof ContextMenuPrimitive.Content>) {
  return (
    <ContextMenuPrimitive.Portal>
      <ContextMenuPrimitive.Content
        className={cn(
          panel,
          "origin-(--radix-context-menu-content-transform-origin)",
          className
        )}
        {...props}
      />
    </ContextMenuPrimitive.Portal>
  )
}

function ContextMenuItem({
  className,
  tone,
  ...props
}: React.ComponentProps<typeof ContextMenuPrimitive.Item> & {
  tone?: "danger"
}) {
  return (
    <ContextMenuPrimitive.Item
      data-tone={tone}
      className={cn(
        item,
        "data-[tone=danger]:text-danger data-[tone=danger]:focus:bg-danger-soft data-[tone=danger]:[&_svg]:text-danger",
        className
      )}
      {...props}
    />
  )
}

function ContextMenuSubTrigger({
  className,
  children,
  ...props
}: React.ComponentProps<typeof ContextMenuPrimitive.SubTrigger>) {
  return (
    <ContextMenuPrimitive.SubTrigger className={cn(item, className)} {...props}>
      {children}
      <CaretRight aria-hidden className="ml-auto size-3.5!" />
    </ContextMenuPrimitive.SubTrigger>
  )
}

function ContextMenuSubContent({
  className,
  ...props
}: React.ComponentProps<typeof ContextMenuPrimitive.SubContent>) {
  return (
    <ContextMenuPrimitive.Portal>
      <ContextMenuPrimitive.SubContent
        sideOffset={6}
        className={cn(
          panel,
          "max-h-[min(70svh,480px)] overflow-y-auto",
          className
        )}
        {...props}
      />
    </ContextMenuPrimitive.Portal>
  )
}

function ContextMenuLabel({
  className,
  ...props
}: React.ComponentProps<typeof ContextMenuPrimitive.Label>) {
  return (
    <ContextMenuPrimitive.Label
      className={cn(
        "px-2.5 py-1.5 text-caption font-semibold text-muted",
        className
      )}
      {...props}
    />
  )
}

function ContextMenuSeparator({
  className,
  ...props
}: React.ComponentProps<typeof ContextMenuPrimitive.Separator>) {
  return (
    <ContextMenuPrimitive.Separator
      className={cn("mx-1.5 my-1 h-px bg-line", className)}
      {...props}
    />
  )
}

/** A key or typed shortcut shown at the end of an item. */
function ContextMenuShortcut({ children }: { children: React.ReactNode }) {
  return (
    <span className="ml-auto pl-4 font-mono text-data-sm text-muted">
      {children}
    </span>
  )
}

export {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuLabel,
  ContextMenuSeparator,
  ContextMenuShortcut,
  ContextMenuSub,
  ContextMenuSubContent,
  ContextMenuSubTrigger,
  ContextMenuTrigger,
}
