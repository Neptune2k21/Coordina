import {
  Copy,
  LinkSimple,
  MarkdownLogo,
  Palette,
  Plus,
  Swap,
  TextAa,
  Trash,
} from "@phosphor-icons/react"
import { toggleMark } from "prosemirror-commands"
import { TextSelection, type EditorState } from "prosemirror-state"
import type { EditorView } from "prosemirror-view"
import { useState, type ReactNode } from "react"

import {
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
} from "@/components/ui/context-menu"
import {
  deleteBlock,
  duplicateBlock,
  focusBlock,
  insertParagraphAfter,
  topBlockAt,
} from "@/features/docs/editor/block-commands"
import {
  canTurnInto,
  menuEntries,
  type DocMenuEntry,
} from "@/features/docs/editor/block-groups"
import type { DocBlock } from "@/features/docs/editor/extension"
import { docColors } from "@/features/docs/editor/extensions/marks"
import { isMarkActive, setColor } from "@/features/docs/editor/mark-commands"
import { copyAsMarkdown } from "@/features/docs/editor/markdown-clipboard"

const marksMenu = [
  { mark: "bold", label: "Bold", keys: "Ctrl B" },
  { mark: "italic", label: "Italic", keys: "Ctrl I" },
  { mark: "underline", label: "Underline", keys: "Ctrl U" },
  { mark: "strike", label: "Strikethrough", keys: "Ctrl Shift S" },
  { mark: "code", label: "Inline code", keys: "Ctrl E" },
]

/**
 * The editor's right-click menu: insert any block below, turn this block
 * into another, format and colour the selection, and the block's own actions.
 */
export function EditorContextMenu({
  view,
  state,
  isEditable,
  onAddLink,
  children,
}: {
  view: EditorView | null
  state: EditorState | null
  isEditable: boolean
  onAddLink: () => void
  children: ReactNode
}) {
  const [blockAt, setBlockAt] = useState<number | null>(null)

  const remember = (event: React.MouseEvent) => {
    if (!view) return
    const found = view.posAtCoords({ left: event.clientX, top: event.clientY })
    if (!found) return
    const { from, to } = view.state.selection
    // A right click outside the selection moves the cursor there, as in other editors.
    if (found.pos < from || found.pos > to) {
      view.dispatch(
        view.state.tr.setSelection(
          TextSelection.near(view.state.doc.resolve(found.pos))
        )
      )
    }
    setBlockAt(topBlockAt(view.state, found.pos)?.position ?? null)
  }

  // The trigger always wraps the editor: swapping the wrapper once the view
  // exists would remount the element ProseMirror is attached to.
  return (
    <ContextMenu>
      <ContextMenuTrigger asChild onContextMenu={remember}>
        {children}
      </ContextMenuTrigger>
      {view && state ? (
        <EditorMenuItems
          view={view}
          state={state}
          isEditable={isEditable}
          blockAt={blockAt}
          onAddLink={onAddLink}
        />
      ) : null}
    </ContextMenu>
  )
}

function EditorMenuItems({
  view,
  state,
  isEditable,
  blockAt,
  onAddLink,
}: {
  view: EditorView
  state: EditorState
  isEditable: boolean
  blockAt: number | null
  onAddLink: () => void
}) {
  const position = blockAt ?? state.selection.from
  const hasText = !state.selection.empty
  const marks = state.schema.marks

  return (
    <ContextMenuContent
      className="w-60"
      // Writing goes on in the text, not on the element the menu opened from.
      onCloseAutoFocus={(event) => {
        event.preventDefault()
        view.focus()
      }}
    >
      {isEditable ? (
        <>
          <ContextMenuSub>
            <ContextMenuSubTrigger>
              <Plus /> Insert below
            </ContextMenuSubTrigger>
            <ContextMenuSubContent className="w-60">
              <BlockMenuItems
                entries={menuEntries()}
                onPick={(block) => {
                  insertParagraphAfter(view, position)
                  block.apply(view)
                }}
              />
            </ContextMenuSubContent>
          </ContextMenuSub>
          <ContextMenuSub>
            <ContextMenuSubTrigger>
              <Swap /> Turn into
            </ContextMenuSubTrigger>
            <ContextMenuSubContent className="w-56">
              <BlockMenuItems
                entries={menuEntries(canTurnInto)}
                onPick={(block) => {
                  if (!hasText) focusBlock(view, position)
                  block.apply(view)
                }}
              />
            </ContextMenuSubContent>
          </ContextMenuSub>
          {hasText ? (
            <>
              <ContextMenuSub>
                <ContextMenuSubTrigger>
                  <TextAa /> Format
                </ContextMenuSubTrigger>
                <ContextMenuSubContent className="w-56">
                  {marksMenu.map((entry) => (
                    <ContextMenuItem
                      key={entry.mark}
                      onSelect={() => {
                        toggleMark(marks[entry.mark])(view.state, view.dispatch)
                        view.focus()
                      }}
                    >
                      <span
                        className={
                          isMarkActive(state, marks[entry.mark])
                            ? "font-semibold text-moss"
                            : undefined
                        }
                      >
                        {entry.label}
                      </span>
                      <ContextMenuShortcut>{entry.keys}</ContextMenuShortcut>
                    </ContextMenuItem>
                  ))}
                </ContextMenuSubContent>
              </ContextMenuSub>
              <ContextMenuSub>
                <ContextMenuSubTrigger>
                  <Palette /> Colour
                </ContextMenuSubTrigger>
                <ContextMenuSubContent className="w-52">
                  <ContextMenuLabel>Text</ContextMenuLabel>
                  <ContextMenuItem
                    onSelect={() => setColor(view, marks.textColor, null)}
                  >
                    Default
                  </ContextMenuItem>
                  {docColors.map((entry) => (
                    <ContextMenuItem
                      key={`text-${entry.color}`}
                      onSelect={() =>
                        setColor(view, marks.textColor, entry.color)
                      }
                    >
                      <span
                        aria-hidden
                        data-color={entry.color}
                        className="doc-swatch-dot"
                      />
                      {entry.label}
                    </ContextMenuItem>
                  ))}
                  <ContextMenuSeparator />
                  <ContextMenuLabel>Highlight</ContextMenuLabel>
                  <ContextMenuItem
                    onSelect={() => setColor(view, marks.highlight, null)}
                  >
                    None
                  </ContextMenuItem>
                  {docColors.map((entry) => (
                    <ContextMenuItem
                      key={`highlight-${entry.color}`}
                      onSelect={() =>
                        setColor(view, marks.highlight, entry.color)
                      }
                    >
                      <span
                        aria-hidden
                        data-color={entry.color}
                        className="doc-swatch-dot is-highlight"
                      />
                      {entry.label}
                    </ContextMenuItem>
                  ))}
                </ContextMenuSubContent>
              </ContextMenuSub>
              <ContextMenuItem onSelect={onAddLink}>
                <LinkSimple /> Link…
              </ContextMenuItem>
            </>
          ) : null}
          <ContextMenuSeparator />
          <ContextMenuItem onSelect={() => duplicateBlock(view, position)}>
            <Copy /> Duplicate block
          </ContextMenuItem>
        </>
      ) : null}
      <ContextMenuItem
        onSelect={() =>
          hasText
            ? copyAsMarkdown(view, state.selection.from, state.selection.to)
            : copyAsMarkdown(view, position)
        }
      >
        <MarkdownLogo /> Copy as Markdown
      </ContextMenuItem>
      {isEditable ? (
        <>
          <ContextMenuSeparator />
          <ContextMenuItem
            tone="danger"
            onSelect={() => deleteBlock(view, position)}
          >
            <Trash /> Delete block
          </ContextMenuItem>
        </>
      ) : null}
    </ContextMenuContent>
  )
}

/** Blocks for a menu, groups opening as sub-menus. */
function BlockMenuItems({
  entries,
  onPick,
}: {
  entries: DocMenuEntry[]
  onPick: (block: DocBlock) => void
}) {
  const item = (block: DocBlock) => (
    <ContextMenuItem key={block.id} onSelect={() => onPick(block)}>
      <block.icon weight="duotone" />
      {block.label}
      {block.shortcut ? (
        <ContextMenuShortcut>{block.shortcut.trim()}</ContextMenuShortcut>
      ) : null}
    </ContextMenuItem>
  )

  return entries.map((entry) =>
    entry.kind === "block" ? (
      item(entry.block)
    ) : (
      <ContextMenuSub key={entry.group.id}>
        <ContextMenuSubTrigger>
          <entry.group.icon weight="duotone" />
          {entry.group.label}
        </ContextMenuSubTrigger>
        <ContextMenuSubContent className="w-56">
          {entry.group.blocks.map(item)}
        </ContextMenuSubContent>
      </ContextMenuSub>
    )
  )
}
