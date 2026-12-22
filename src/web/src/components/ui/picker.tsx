import { Check, MagnifyingGlass } from "@phosphor-icons/react"
import { Popover } from "radix-ui"
import {
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactElement,
  type ReactNode,
} from "react"

import { Glider } from "@/components/ui/glider"

export type PickerOption<Value> = {
  value: Value
  label: string
  icon?: ReactNode
  /** What choosing it would give, such as a count. */
  detail?: ReactNode
}

/** From here on, finding an option by eye is slower than typing it. */
const searchFrom = 8

/**
 * One choice among a few, from a small panel under its trigger. The option
 * pointed at is reported before it is chosen, so what it changes can be shown.
 */
export function Picker<Value extends string | null>({
  label,
  value,
  options,
  onPick,
  onPoint,
  children,
}: {
  label: string
  value: Value
  options: Array<PickerOption<Value>>
  onPick: (value: Value) => void
  onPoint?: (value: Value | undefined) => void
  /** The button that opens it. */
  children: ReactElement
}) {
  const [isOpen, setIsOpen] = useState(false)

  const change = (open: boolean) => {
    setIsOpen(open)
    if (!open) onPoint?.(undefined)
  }

  return (
    <Popover.Root open={isOpen} onOpenChange={change}>
      <Popover.Trigger asChild>{children}</Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          align="start"
          sideOffset={8}
          collisionPadding={12}
          className="z-50 w-64 origin-(--radix-popover-content-transform-origin) animate-menu-in rounded-md border border-line bg-surface p-1.5 elevation-2 outline-none"
        >
          <PickerList
            label={label}
            value={value}
            options={options}
            onPoint={onPoint}
            onPick={(picked) => {
              change(false)
              onPick(picked)
            }}
          />
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  )
}

function PickerList<Value extends string | null>({
  label,
  value,
  options,
  onPick,
  onPoint,
}: {
  label: string
  value: Value
  options: Array<PickerOption<Value>>
  onPick: (value: Value) => void
  onPoint?: (value: Value | undefined) => void
}) {
  const id = useId()
  const list = useRef<HTMLDivElement>(null)
  const [query, setQuery] = useState("")
  const [index, setIndex] = useState(() =>
    Math.max(
      options.findIndex((option) => option.value === value),
      0
    )
  )
  const isSearchable = options.length >= searchFrom
  const shown = options.filter((option) =>
    option.label.toLowerCase().includes(query.trim().toLowerCase())
  )
  const current = Math.min(index, Math.max(shown.length - 1, 0))

  useEffect(() => {
    list.current
      ?.querySelector('[aria-selected="true"]')
      ?.scrollIntoView?.({ block: "nearest" })
  }, [current])

  const point = (next: number) => {
    setIndex(next)
    onPoint?.(shown[next]?.value)
  }

  const onKeyDown = (event: KeyboardEvent) => {
    if (shown.length === 0) return
    const steps: Record<string, number> = {
      ArrowDown: (current + 1) % shown.length,
      ArrowUp: (current - 1 + shown.length) % shown.length,
      ...(isSearchable ? {} : { Home: 0, End: shown.length - 1 }),
    }
    if (event.key in steps) point(steps[event.key])
    else if (event.key === "Enter") onPick(shown[current].value)
    else return
    event.preventDefault()
  }

  const optionId = (position: number) => `${id}-${position}`
  const keyboard = {
    onKeyDown,
    autoFocus: true,
    "aria-activedescendant": shown.length > 0 ? optionId(current) : undefined,
  }

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-1.5">
      {isSearchable ? (
        <label className="flex h-9 items-center gap-2 rounded-sm bg-tray px-2.5 text-ink-2 focus-within:shadow-(--focus-ring)">
          <MagnifyingGlass aria-hidden className="size-4" />
          <input
            role="combobox"
            aria-expanded
            aria-controls={id}
            aria-label={`Search: ${label}`}
            placeholder="Search"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value)
              setIndex(0)
            }}
            className="min-w-0 flex-1 bg-transparent text-[14px] text-ink outline-none placeholder:text-muted"
            {...keyboard}
          />
        </label>
      ) : null}
      <div
        ref={list}
        id={id}
        role="listbox"
        aria-label={label}
        tabIndex={isSearchable ? undefined : 0}
        className="relative grid max-h-72 grid-cols-[minmax(0,1fr)] gap-px overflow-y-auto outline-none"
        {...(isSearchable ? {} : keyboard)}
      >
        <Glider at={`${query}:${current}`} />
        {shown.map((option, position) => (
          <button
            key={option.value ?? ""}
            id={optionId(position)}
            type="button"
            role="option"
            tabIndex={-1}
            aria-selected={position === current}
            onMouseMove={() => position !== current && point(position)}
            onClick={() => onPick(option.value)}
            className="relative flex min-h-9 items-center gap-2.5 rounded-sm px-2 py-1 text-left outline-none active:scale-[0.985] motion-safe:transition-transform motion-safe:duration-(--dur-press)"
          >
            {option.icon ? (
              <span className="grid size-[22px] shrink-0 place-items-center text-muted [&>svg]:size-[18px]">
                {option.icon}
              </span>
            ) : null}
            <span className="min-w-0 flex-1 truncate text-[14px] font-semibold text-ink">
              {option.label}
            </span>
            {option.value === value ? (
              <Check
                aria-label="Chosen"
                weight="bold"
                className="size-3.5 text-moss"
              />
            ) : null}
            {option.detail !== undefined ? (
              <span className="font-mono text-data-sm text-muted">
                {option.detail}
              </span>
            ) : null}
          </button>
        ))}
        {shown.length === 0 ? (
          <p className="px-2 py-1.5 text-caption text-muted">
            Nothing matches.
          </p>
        ) : null}
      </div>
    </div>
  )
}
