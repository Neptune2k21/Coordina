import { useLayoutEffect, useRef, useState } from "react"
import type * as React from "react"

import { cn } from "@/lib/utils"

type Tab<V extends string> = {
  value: V
  label: React.ReactNode
  count?: number
}

type TabsProps<V extends string> = {
  tabs: ReadonlyArray<Tab<V>>
  value: V
  onValueChange: (value: V) => void
  "aria-label": string
  className?: string
}

/** Text tabs in a pill tray; a white indicator stretches and slides to the chosen tab. */
function Tabs<V extends string>({
  tabs,
  value,
  onValueChange,
  className,
  ...props
}: TabsProps<V>) {
  const refs = useRef(new Map<V, HTMLButtonElement>())
  const [indicator, setIndicator] = useState<{ left: number; width: number }>()
  const index = tabs.findIndex((tab) => tab.value === value)

  useLayoutEffect(() => {
    const measure = () => {
      const element = refs.current.get(value)
      if (element) {
        setIndicator({ left: element.offsetLeft, width: element.offsetWidth })
      }
    }

    measure()
    void document.fonts?.ready.then(measure)
    window.addEventListener("resize", measure)
    return () => window.removeEventListener("resize", measure)
  }, [value, tabs])

  function go(next: number) {
    const tab = tabs[(next + tabs.length) % tabs.length]
    onValueChange(tab.value)
    refs.current.get(tab.value)?.focus()
  }

  return (
    <div
      role="tablist"
      aria-label={props["aria-label"]}
      data-slot="tabs"
      className={cn(
        // On a narrow screen the tray scrolls sideways instead of wrapping.
        "relative inline-flex w-fit max-w-full [scrollbar-width:none] gap-0.5 overflow-x-auto rounded-full bg-tray p-[3px] [&::-webkit-scrollbar]:hidden",
        className
      )}
    >
      {indicator ? (
        <span
          aria-hidden
          className="absolute top-[3px] bottom-[3px] left-0 rounded-full bg-surface elevation-1 transition-[transform,width] duration-(--dur-move) ease-spring-soft"
          style={{
            transform: `translateX(${indicator.left}px)`,
            width: indicator.width,
          }}
        />
      ) : null}
      {tabs.map((tab, i) => (
        <button
          key={tab.value}
          ref={(element) => {
            if (element) refs.current.set(tab.value, element)
            else refs.current.delete(tab.value)
          }}
          type="button"
          role="tab"
          aria-selected={tab.value === value}
          tabIndex={tab.value === value ? 0 : -1}
          onClick={(event) => {
            onValueChange(tab.value)
            event.currentTarget.scrollIntoView?.({
              block: "nearest",
              inline: "nearest",
            })
          }}
          onKeyDown={(event) => {
            if (event.key === "ArrowRight") go(index + 1)
            if (event.key === "ArrowLeft") go(index - 1)
          }}
          className={cn(
            "relative z-10 inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-[14px] font-semibold whitespace-nowrap text-muted transition-colors duration-(--dur-state) outline-none focus-visible:shadow-(--focus-ring) aria-selected:text-ink",
            i === index && "text-ink"
          )}
        >
          {tab.label}
          {tab.count !== undefined ? (
            <span className="font-mono text-data-sm font-normal text-muted">
              {tab.count}
            </span>
          ) : null}
        </button>
      ))}
    </div>
  )
}

export { Tabs }
