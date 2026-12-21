import {
  ArrowSquareOut,
  CaretDown,
  Check,
  Code,
  LinkBreak,
  LinkSimple,
  PencilSimple,
  TextB,
  TextItalic,
  TextStrikethrough,
  TextUnderline,
} from "@phosphor-icons/react"
import { toggleMark } from "prosemirror-commands"
import type { MarkType } from "prosemirror-model"
import { TextSelection, type EditorState } from "prosemirror-state"
import type { EditorView } from "prosemirror-view"
import { useState, type ReactNode } from "react"

import { FloatingPanel } from "@/features/docs/components/editor-overlay"
import {
  useEditorFocus,
  useViewportTick,
} from "@/features/docs/hooks/use-editor-overlay"
import { canTurnInto } from "@/features/docs/editor/block-groups"
import { docBlocks } from "@/features/docs/editor/doc-schema"
import { docColors } from "@/features/docs/editor/extensions/marks"
import {
  isMarkActive,
  linkAt,
  normalizeHref,
  setColor,
  setLink,
} from "@/features/docs/editor/mark-commands"
import { cn } from "@/lib/utils"

const formats: Array<{
  mark: string
  label: string
  keys: string
  icon: ReactNode
}> = [
  {
    mark: "bold",
    label: "Bold",
    keys: "Ctrl B",
    icon: <TextB weight="bold" />,
  },
  { mark: "italic", label: "Italic", keys: "Ctrl I", icon: <TextItalic /> },
  {
    mark: "underline",
    label: "Underline",
    keys: "Ctrl U",
    icon: <TextUnderline />,
  },
  {
    mark: "strike",
    label: "Strikethrough",
    keys: "Ctrl Shift S",
    icon: <TextStrikethrough />,
  },
  { mark: "code", label: "Inline code", keys: "Ctrl E", icon: <Code /> },
]

/** Blocks text can turn into from the toolbar: the ones that keep it as text. */
const textBlocks = docBlocks.filter(canTurnInto)

export type ToolbarPanel = "turn" | "color" | "link" | null

function ToolButton({
  label,
  isActive = false,
  onClick,
  children,
  className,
}: {
  label: string
  isActive?: boolean
  onClick: () => void
  children: ReactNode
  className?: string
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      aria-pressed={isActive}
      onClick={onClick}
      className={cn(
        "grid h-8 min-w-8 place-items-center rounded-sm px-1.5 text-ink-2 outline-none hover:bg-tray hover:text-ink focus-visible:shadow-(--focus-ring) aria-pressed:bg-moss-soft aria-pressed:text-moss [&_svg]:size-4",
        className
      )}
    >
      {children}
    </button>
  )
}

/** The bar over selected text: block type, marks, link and colours. */
export function FloatingToolbar({
  view,
  state,
  panel,
  onPanel: setPanel,
}: {
  view: EditorView
  state: EditorState
  /** The panel open under the bar, owned by the editor so other menus can open one. */
  panel: ToolbarPanel
  onPanel: (panel: ToolbarPanel) => void
}) {
  const { hasFocus, isPressing } = useEditorFocus(view)
  const { selection } = state
  const isText =
    selection instanceof TextSelection &&
    !selection.empty &&
    !selection.$from.parent.type.spec.code
  const isShown = isText && (hasFocus || panel !== null) && !isPressing
  useViewportTick(isShown)

  if (!isShown) {
    if (panel !== null && !isText) queueMicrotask(() => setPanel(null))
    return null
  }

  const start = view.coordsAtPos(selection.from)
  const end = view.coordsAtPos(selection.to)
  const top = Math.min(start.top, end.top) - 10
  const left =
    (Math.min(start.left, end.left) + Math.max(start.right, end.right)) / 2
  const current =
    textBlocks.find((block) => block.isActive(state)) ?? textBlocks[0]
  const marks = state.schema.marks
  const close = () => setPanel(null)

  return (
    <FloatingPanel
      left={left}
      top={top}
      above
      label="Formatting"
      className="grid gap-1 p-1"
    >
      <div
        className="flex items-center gap-0.5"
        onKeyDown={(event) => event.key === "Escape" && (close(), view.focus())}
      >
        <ToolButton
          label="Turn into"
          isActive={panel === "turn"}
          onClick={() => setPanel(panel === "turn" ? null : "turn")}
          className="gap-1 px-2 text-label font-semibold [&]:flex"
        >
          <current.icon weight="duotone" />
          {current.label}
          <CaretDown className="size-3!" />
        </ToolButton>
        <span aria-hidden className="mx-0.5 h-5 w-px bg-line" />
        {formats.map((format) => (
          <ToolButton
            key={format.mark}
            label={`${format.label} (${format.keys})`}
            isActive={isMarkActive(state, marks[format.mark])}
            onClick={() => {
              toggleMark(marks[format.mark])(view.state, view.dispatch)
              view.focus()
            }}
          >
            {format.icon}
          </ToolButton>
        ))}
        <ToolButton
          label="Link"
          isActive={panel === "link" || isMarkActive(state, marks.link)}
          onClick={() => setPanel(panel === "link" ? null : "link")}
        >
          <LinkSimple />
        </ToolButton>
        <ToolButton
          label="Colour"
          isActive={panel === "color"}
          onClick={() => setPanel(panel === "color" ? null : "color")}
        >
          <span aria-hidden className="text-[15px] leading-none font-bold">
            A
          </span>
        </ToolButton>
      </div>

      {panel === "turn" ? (
        <div
          role="menu"
          aria-label="Turn into"
          className="grid max-h-72 gap-px overflow-y-auto border-t border-line pt-1"
        >
          {textBlocks.map((block) => (
            <button
              key={block.id}
              type="button"
              role="menuitem"
              onClick={() => {
                block.apply(view)
                close()
              }}
              className="flex items-center gap-2.5 rounded-sm px-2 py-1.5 text-left text-[14px] outline-none hover:bg-tray focus-visible:bg-tray"
            >
              <block.icon
                aria-hidden
                weight="duotone"
                className="size-4 text-muted"
              />
              <span className="flex-1">{block.label}</span>
              {block === current ? (
                <Check aria-hidden className="size-3.5 text-moss" />
              ) : null}
            </button>
          ))}
        </div>
      ) : null}

      {panel === "color" ? (
        <ColorPanel view={view} state={state} onPicked={close} />
      ) : null}

      {panel === "link" ? (
        <LinkField
          initial={linkAt(state)?.href ?? ""}
          onDone={(href) => {
            if (href !== undefined) setLink(view, href)
            close()
          }}
        />
      ) : null}
    </FloatingPanel>
  )
}

function ColorPanel({
  view,
  state,
  onPicked,
}: {
  view: EditorView
  state: EditorState
  onPicked: () => void
}) {
  const swatch = (
    type: MarkType,
    color: string | null,
    label: string,
    kind: "text" | "highlight"
  ) => (
    <button
      key={`${kind}-${color ?? "none"}`}
      type="button"
      title={label}
      aria-label={label}
      onClick={() => {
        setColor(view, type, color)
        onPicked()
      }}
      data-color={color ?? undefined}
      className={cn(
        "doc-swatch grid size-7 place-items-center rounded-sm border border-line text-[13px] font-bold outline-none hover:elevation-1 focus-visible:shadow-(--focus-ring)",
        kind === "highlight" && "is-highlight"
      )}
    >
      A
    </button>
  )
  const marks = state.schema.marks

  return (
    <div className="grid gap-2 border-t border-line p-1.5 pt-2">
      <span className="text-caption font-semibold text-muted">Text</span>
      <div className="flex gap-1">
        {swatch(marks.textColor, null, "Default text colour", "text")}
        {docColors.map((entry) =>
          swatch(marks.textColor, entry.color, `${entry.label} text`, "text")
        )}
      </div>
      <span className="text-caption font-semibold text-muted">Highlight</span>
      <div className="flex gap-1">
        {swatch(marks.highlight, null, "No highlight", "highlight")}
        {docColors.map((entry) =>
          swatch(
            marks.highlight,
            entry.color,
            `${entry.label} highlight`,
            "highlight"
          )
        )}
      </div>
    </div>
  )
}

/** Where a link goes: Enter applies, Escape cancels, an empty field removes it. */
function LinkField({
  initial,
  onDone,
}: {
  initial: string
  onDone: (href?: string | null) => void
}) {
  const [value, setValue] = useState(initial)
  const [isInvalid, setIsInvalid] = useState(false)

  const apply = () => {
    if (!value.trim()) return onDone(null)
    const href = normalizeHref(value)
    if (href) onDone(href)
    else setIsInvalid(true)
  }

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault()
        apply()
      }}
      className="grid gap-1 border-t border-line p-1.5 pt-2"
    >
      <div className="flex items-center gap-1">
        <input
          autoFocus
          value={value}
          onChange={(event) => {
            setValue(event.target.value)
            setIsInvalid(false)
          }}
          onKeyDown={(event) => event.key === "Escape" && onDone()}
          placeholder="Paste or type a link"
          aria-label="Link"
          aria-invalid={isInvalid}
          className="h-8 w-64 rounded-sm bg-tray px-2.5 text-[14px] outline-none focus-visible:shadow-(--focus-ring) aria-invalid:shadow-[0_0_0_1.5px_var(--danger)]"
        />
        <ToolButton label="Apply link" onClick={apply}>
          <Check />
        </ToolButton>
        {initial ? (
          <ToolButton label="Remove link" onClick={() => onDone(null)}>
            <LinkBreak />
          </ToolButton>
        ) : null}
      </div>
      {isInvalid ? (
        <p className="px-1 text-caption text-danger">
          Use a web address, an email (mailto:) or a path.
        </p>
      ) : null}
    </form>
  )
}

/** Under the cursor in a link: where it goes, and to open, change or remove it. */
export function LinkBubble({
  view,
  state,
}: {
  view: EditorView
  state: EditorState
}) {
  const { hasFocus, isPressing } = useEditorFocus(view)
  const [isEditing, setIsEditing] = useState(false)
  const link = state.selection.empty ? linkAt(state) : null
  const isShown = link !== null && (hasFocus || isEditing) && !isPressing
  useViewportTick(isShown)

  if (!isShown || !link) return null

  const at = view.coordsAtPos(link.from)

  return (
    <FloatingPanel
      left={at.left}
      top={at.bottom + 8}
      label="Link"
      className="flex items-center gap-1 p-1"
    >
      {isEditing ? (
        <LinkField
          initial={link.href}
          onDone={(href) => {
            if (href !== undefined) setLink(view, href)
            setIsEditing(false)
            view.focus()
          }}
        />
      ) : (
        <>
          <a
            href={link.href}
            target="_blank"
            rel="noopener noreferrer"
            className="flex max-w-64 items-center gap-1.5 truncate rounded-sm px-2 py-1 text-[13px] text-moss underline-offset-2 hover:underline"
          >
            <ArrowSquareOut aria-hidden className="size-3.5 shrink-0" />
            <span className="truncate">{link.href}</span>
          </a>
          <ToolButton label="Edit link" onClick={() => setIsEditing(true)}>
            <PencilSimple />
          </ToolButton>
          <ToolButton label="Remove link" onClick={() => setLink(view, null)}>
            <LinkBreak />
          </ToolButton>
        </>
      )}
    </FloatingPanel>
  )
}
