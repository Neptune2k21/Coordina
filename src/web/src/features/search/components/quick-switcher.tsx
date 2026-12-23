import {
  CaretRight,
  File,
  FlagPennant,
  Gear,
  Kanban,
  ListChecks,
  MagnifyingGlass,
  UserCircle,
  WarningCircle,
} from "@phosphor-icons/react"
import {
  Fragment,
  lazy,
  Suspense,
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from "react"

import { CardId } from "@/components/ui/card-id"
import { CardTile } from "@/components/ui/card-tile"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog"
import { Glider } from "@/components/ui/glider"
import { Kbd } from "@/components/ui/kbd"
import { MatchedName } from "@/components/ui/matched-name"
import { Skeleton } from "@/components/ui/skeleton"
import { ProjectDot, ProjectIconMark } from "@/features/projects"
import { useNameSearch } from "@/features/search/hooks/use-name-search"
import {
  factOf,
  fillOfHit,
  jumpSections,
  trailOf,
  type Jump,
} from "@/features/search/model/jumps"
import { cn } from "@/lib/utils"
import type { NameHit } from "@/types/search"

// The pages' icons come with the documents, loaded when one is first shown.
const DocIcon = lazy(() =>
  import("@/features/docs/components/doc-icon").then((module) => ({
    default: module.DocIcon,
  }))
)

const maxQueryLength = 100

const screenIcons: Record<string, ReactNode> = {
  "/app": <ListChecks />,
  "/app/projects": <Kanban />,
  "/app/settings": <Gear />,
  "/app/profile": <UserCircle />,
}

type QuickSwitcherProps = {
  isOpen: boolean
  onOpenChange: (isOpen: boolean) => void
  /** The project on screen: its things come first and do not repeat its name. */
  projectId: string | null
  onJump: (path: string) => void
}

/** Jumps to a page, a card, a milestone, a project or a screen by its name. */
export function QuickSwitcher({
  isOpen,
  onOpenChange,
  projectId,
  onJump,
}: QuickSwitcherProps) {
  // Opened from the keyboard, it has no button to give the focus back to.
  const returnTo = useRef<Element | null>(null)

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent
        showClose={false}
        onOpenAutoFocus={() => {
          returnTo.current = document.activeElement
        }}
        onCloseAutoFocus={(event) => {
          event.preventDefault()
          if (returnTo.current instanceof HTMLElement) returnTo.current.focus()
        }}
        className="top-[12svh] max-h-[min(560px,76svh)] max-w-[620px] translate-y-0 grid-cols-[minmax(0,1fr)] grid-rows-[auto_minmax(0,1fr)_auto] gap-0 overflow-hidden p-0"
      >
        <DialogTitle className="sr-only">Jump to</DialogTitle>
        <DialogDescription className="sr-only">
          Type a name, choose with the arrow keys and open with Enter.
        </DialogDescription>
        <Switcher
          projectId={projectId}
          onJump={(path) => {
            returnTo.current = null
            onOpenChange(false)
            onJump(path)
          }}
        />
      </DialogContent>
    </Dialog>
  )
}

function Switcher({
  projectId,
  onJump,
}: {
  projectId: string | null
  onJump: (path: string) => void
}) {
  const id = useId()
  const list = useRef<HTMLDivElement>(null)
  const [typed, setTyped] = useState("")
  const query = typed.trim()
  const { hits, answered, error, isSettled } = useNameSearch(query, projectId)
  const sections = jumpSections(hits, answered, query)
  const jumps = sections.flatMap((section) => section.jumps)
  const [cursor, setCursor] = useState({ for: "", index: 0 })
  const index =
    cursor.for === query
      ? Math.min(cursor.index, Math.max(jumps.length - 1, 0))
      : 0
  const pointed = jumps.at(index)
  // Enter pressed before the answer came opens what the answer puts first.
  const [awaited, setAwaited] = useState<string | null>(null)
  const isAwaited = awaited === query && isSettled
  const first = jumps.at(0)?.path

  useEffect(() => {
    if (!isAwaited) return
    if (first) onJump(first)
    else queueMicrotask(() => setAwaited(null))
  }, [first, isAwaited, onJump])

  useEffect(() => {
    list.current
      ?.querySelector('[aria-selected="true"]')
      ?.scrollIntoView?.({ block: "nearest" })
  }, [index, query])

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.nativeEvent.isComposing) return
    if (event.key === "Enter") {
      event.preventDefault()
      if (!isSettled) setAwaited(query)
      else if (pointed) onJump(pointed.path)
      return
    }
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return
    event.preventDefault()
    if (jumps.length === 0) return
    const step = event.key === "ArrowDown" ? 1 : -1
    setCursor({
      for: query,
      index: (index + step + jumps.length) % jumps.length,
    })
  }

  const optionId = (position: number) => `${id}-${position}`

  return (
    <>
      <label className="flex h-14 items-center gap-3 border-b border-line px-5 text-muted">
        <MagnifyingGlass
          aria-hidden
          className={cn(
            "size-5 shrink-0 transition-colors duration-(--dur-state)",
            query && "text-moss"
          )}
        />
        <input
          role="combobox"
          aria-expanded
          aria-controls={id}
          aria-label="Jump to"
          aria-activedescendant={pointed ? optionId(index) : undefined}
          autoComplete="off"
          spellCheck={false}
          maxLength={maxQueryLength}
          placeholder="Page, card, milestone or project"
          value={typed}
          onChange={(event) => {
            setTyped(event.target.value)
            setCursor({ for: "", index: 0 })
          }}
          onKeyDown={onKeyDown}
          className="min-w-0 flex-1 bg-transparent text-[17px] text-ink outline-none placeholder:text-muted"
        />
      </label>

      <div
        ref={list}
        id={id}
        role="listbox"
        aria-label="Results"
        aria-busy={!isSettled}
        className="relative overflow-y-auto p-2"
      >
        <Glider at={`${answered}:${query}:${index}:${jumps.length}`} />
        {answered === null ? <Waiting /> : null}
        {error ? (
          <Note icon={<WarningCircle className="text-danger" />}>{error}</Note>
        ) : query && isSettled && hits.length === 0 ? (
          <Note icon={<MagnifyingGlass />}>
            Nothing is named “{query}” in this workspace.
          </Note>
        ) : null}
        {sections.map((section) => (
          <div key={section.title} role="group" aria-label={section.title}>
            <p
              aria-hidden
              className="px-3 pt-2 pb-1 text-caption font-semibold text-muted"
            >
              {section.title}
            </p>
            {section.jumps.map((jump) => {
              const position = jumps.indexOf(jump)
              return (
                <button
                  key={jump.id}
                  id={optionId(position)}
                  type="button"
                  role="option"
                  tabIndex={-1}
                  aria-selected={position === index}
                  onMouseMove={() =>
                    position !== index &&
                    setCursor({ for: query, index: position })
                  }
                  onClick={() => onJump(jump.path)}
                  className="group relative flex min-h-11 w-full items-center gap-3 rounded-sm px-3 py-1.5 text-left outline-none active:scale-[0.985] motion-safe:transition-transform motion-safe:duration-(--dur-press)"
                >
                  <JumpIcon jump={jump} />
                  {jump.hit?.card ? (
                    <CardId>
                      <MatchedName
                        name={jump.hit.card.identifier}
                        query={query}
                      />
                    </CardId>
                  ) : null}
                  <span className="min-w-0 flex-1 truncate text-[15px] font-semibold text-ink">
                    <MatchedName name={jump.name} query={query} />
                  </span>
                  <JumpFacts jump={jump} projectId={projectId} />
                </button>
              )
            })}
          </div>
        ))}
      </div>

      <footer className="flex h-11 items-center gap-4 border-t border-line bg-surface-2 px-5 text-caption text-muted">
        <Trail
          key={pointed?.id}
          names={pointed?.hit ? trailOf(pointed.hit) : []}
        />
        {pointed ? (
          <span className="flex shrink-0 items-center gap-1.5">
            <Kbd>Enter</Kbd> open
          </span>
        ) : null}
        <span className="flex shrink-0 items-center gap-1.5">
          <Kbd>Esc</Kbd> close
        </span>
      </footer>
    </>
  )
}

function JumpIcon({ jump }: { jump: Jump }) {
  return (
    <span className="grid size-6 shrink-0 place-items-center text-muted transition-[color,scale] duration-(--dur-state) ease-spring group-aria-selected:scale-110 group-aria-selected:text-moss [&>svg]:size-5">
      {jump.hit ? <HitIcon hit={jump.hit} /> : screenIcons[jump.path]}
    </span>
  )
}

function HitIcon({ hit }: { hit: NameHit }) {
  switch (hit.kind) {
    case "PROJECT":
      return (
        <ProjectIconMark
          icon={hit.project.icon}
          color={hit.project.color}
          className="size-6 rounded-[8px]"
        />
      )
    case "MILESTONE":
      return <FlagPennant aria-hidden weight="fill" className="text-prob" />
    case "PAGE":
      return (
        <Suspense fallback={<File aria-hidden />}>
          <DocIcon icon={hit.icon} />
        </Suspense>
      )
    case "CARD":
      return <CardTile fill={fillOfHit(hit)} />
  }
}

/** What tells it apart: its list, its date or the page above it, and its project when that is not the one on screen. */
function JumpFacts({
  jump,
  projectId,
}: {
  jump: Jump
  projectId: string | null
}) {
  const { hit, keys } = jump
  if (!hit) return keys ? <Kbd>{keys}</Kbd> : null
  const fact = factOf(hit)

  return (
    <span className="flex max-w-[45%] shrink-0 items-center gap-2.5 text-caption text-muted">
      {hit.kind === "PROJECT" ? <CardId>{hit.project.key}</CardId> : null}
      {fact ? <span className="truncate">{fact}</span> : null}
      {hit.kind !== "PROJECT" && hit.project.id !== projectId ? (
        <span className="flex min-w-0 items-center gap-0.5">
          <ProjectDot color={hit.project.color} />
          <span className="truncate">{hit.project.name}</span>
        </span>
      ) : null}
    </span>
  )
}

/** The way to what is pointed at, so two of the same name are never confused. */
function Trail({ names }: { names: string[] }) {
  return (
    <span className="flex min-w-0 flex-1 animate-fade-in items-center gap-1 overflow-hidden">
      {names.map((name, position) => (
        <Fragment key={position}>
          {position > 0 ? (
            <CaretRight aria-hidden className="size-3 shrink-0" />
          ) : null}
          <span
            className={cn(
              "truncate",
              position === names.length - 1 && "font-semibold text-ink-2"
            )}
          >
            {name}
          </span>
        </Fragment>
      ))}
    </span>
  )
}

function Note({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  return (
    <p
      role="status"
      className="flex items-center gap-3 px-3 py-3 text-body text-ink-2 [&>svg]:size-5 [&>svg]:shrink-0"
    >
      {icon}
      <span className="min-w-0 wrap-anywhere">{children}</span>
    </p>
  )
}

function Waiting() {
  return (
    <div className="grid gap-2 px-3 py-2">
      <Skeleton className="h-4 w-24" />
      <Skeleton className="h-7 w-full" />
      <Skeleton className="h-7 w-4/5" />
    </div>
  )
}
