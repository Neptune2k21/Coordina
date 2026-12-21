import {
  ArrowLineDown,
  ArrowLineLeft,
  ArrowLineRight,
  ArrowLineUp,
  Rows,
  Table,
  TrashSimple,
} from "@phosphor-icons/react"
import {
  TextSelection,
  type Command,
  type EditorState,
} from "prosemirror-state"
import {
  addColumnAfter,
  addColumnBefore,
  addRowAfter,
  addRowBefore,
  deleteColumn,
  deleteRow,
  deleteTable,
  findTable,
  isInTable,
  selectedRect,
  toggleHeaderRow,
} from "prosemirror-tables"
import type { EditorView } from "prosemirror-view"
import type { ReactNode } from "react"

import { FloatingPanel } from "@/features/docs/components/editor-overlay"
import {
  useEditorFocus,
  useViewportTick,
} from "@/features/docs/hooks/use-editor-overlay"
import { cn } from "@/lib/utils"

type Place = "above" | "below" | "left" | "right"

type TableAction = {
  label: string
  icon: ReactNode
  command: Command
  isDanger?: boolean
  /** Where the new row or column goes, for the cursor to follow. */
  place?: Place
}

const groups: TableAction[][] = [
  [
    {
      label: "Row above",
      icon: <ArrowLineUp />,
      command: addRowBefore,
      place: "above",
    },
    {
      label: "Row below",
      icon: <ArrowLineDown />,
      command: addRowAfter,
      place: "below",
    },
    {
      label: "Column left",
      icon: <ArrowLineLeft />,
      command: addColumnBefore,
      place: "left",
    },
    {
      label: "Column right",
      icon: <ArrowLineRight />,
      command: addColumnAfter,
      place: "right",
    },
  ],
  [
    {
      label: "Header row on or off",
      icon: <Rows weight="duotone" />,
      command: toggleHeaderRow,
    },
  ],
  [
    { label: "Delete row", icon: <Rows />, command: deleteRow, isDanger: true },
    {
      label: "Delete column",
      icon: <Rows className="rotate-90" />,
      command: deleteColumn,
      isDanger: true,
    },
    {
      label: "Delete table",
      icon: <TrashSimple />,
      command: deleteTable,
      isDanger: true,
    },
  ],
]

/** Adds a row or column, then puts the cursor in its cell, as spreadsheets do. */
function addAndGo(view: EditorView, command: Command, place: Place) {
  const before = selectedRect(view.state)
  if (!command(view.state, view.dispatch, view)) return
  const row = place === "below" ? before.bottom : before.top
  const column = place === "right" ? before.right : before.left
  const after = selectedRect(view.state)
  const cell = after.tableStart + after.map.positionAt(row, column, after.table)
  view.dispatch(
    view.state.tr.setSelection(
      TextSelection.near(view.state.doc.resolve(cell + 1))
    )
  )
}

/** Over a table the cursor is in: add or remove rows and columns, the header row, the table. */
export function TableToolbar({
  view,
  state,
}: {
  view: EditorView
  state: EditorState
}) {
  const { hasFocus } = useEditorFocus(view)
  const table = isInTable(state) ? findTable(state.selection.$from) : null
  const isShown = table !== null && hasFocus
  useViewportTick(isShown)

  if (!isShown) return null

  const dom = view.nodeDOM(table.pos)
  if (!(dom instanceof HTMLElement)) return null
  const box = dom.getBoundingClientRect()

  return (
    <FloatingPanel
      left={box.left + 160}
      top={box.top - 8}
      above
      label="Table"
      className="flex items-center gap-0.5 p-1"
    >
      <span className="flex items-center gap-1.5 px-1.5 text-caption font-semibold text-muted">
        <Table weight="duotone" className="size-4" />
        Table
      </span>
      {groups.map((group, index) => (
        <span key={index} className="flex items-center gap-0.5">
          <span aria-hidden className="mx-0.5 h-5 w-px bg-line" />
          {group.map((action) => (
            <button
              key={action.label}
              type="button"
              aria-label={action.label}
              title={action.label}
              onClick={() => {
                if (action.place) addAndGo(view, action.command, action.place)
                else action.command(view.state, view.dispatch, view)
                view.focus()
              }}
              className={cn(
                "grid size-8 place-items-center rounded-sm text-ink-2 outline-none focus-visible:shadow-(--focus-ring) [&_svg]:size-4",
                action.isDanger
                  ? "hover:bg-danger-soft hover:text-danger"
                  : "hover:bg-tray hover:text-ink"
              )}
            >
              {action.icon}
            </button>
          ))}
        </span>
      ))}
    </FloatingPanel>
  )
}
