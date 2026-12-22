import { EditorState } from "prosemirror-state"
import { EditorView } from "prosemirror-view"
import { useEffect, useRef, useState } from "react"

import { BlockHandle } from "@/features/docs/components/editor-block-handle"
import { EditorContextMenu } from "@/features/docs/components/editor-context-menu"
import { SlashMenu } from "@/features/docs/components/editor-slash-menu"
import { TableToolbar } from "@/features/docs/components/editor-table-toolbar"
import {
  FloatingToolbar,
  LinkBubble,
  type ToolbarPanel,
} from "@/features/docs/components/editor-toolbar"
import {
  buildDocNodeViews,
  buildDocPlugins,
  docSchema,
} from "@/features/docs/editor/doc-schema"
import { docFilesPlugin, type DocFiles } from "@/features/docs/editor/doc-files"
import { slashMenu, type SlashKeys } from "@/features/docs/editor/slash-menu"
import { cn } from "@/lib/utils"
import type { DocContent } from "@/types/doc"

import "prosemirror-view/style/prosemirror.css"
import "@/features/docs/components/doc-editor.css"

type DocEditorProps = {
  /** The page's files, for images, attachments, paste and drop. */
  files?: DocFiles
  /** The starting document; later changes to it are ignored, so key the editor by page. */
  initialContent: DocContent | null
  isEditable: boolean
  onChange: (content: DocContent) => void
  className?: string
  label: string
}

const emptyDocument: DocContent = {
  type: "doc",
  content: [{ type: "paragraph" }],
}

/**
 * The ProseMirror editor, built from the docs extensions, with what surrounds
 * it: the `/` menu, the toolbar over selected text, the link bubble, the
 * block handle and the right-click menu.
 */
export function DocEditor({
  initialContent,
  isEditable,
  onChange,
  className,
  label,
  files,
}: DocEditorProps) {
  const frame = useRef<HTMLDivElement>(null)
  const mount = useRef<HTMLDivElement>(null)
  const onChangeRef = useRef(onChange)
  const editable = useRef(isEditable)
  const slashKeys = useRef<SlashKeys["current"]>(null)
  const [view, setView] = useState<EditorView | null>(null)
  const [state, setState] = useState<EditorState | null>(null)
  const [panel, setPanel] = useState<ToolbarPanel>(null)

  useEffect(() => {
    onChangeRef.current = onChange
    editable.current = isEditable
    view?.setProps({ editable: () => isEditable })
  }, [isEditable, onChange, view])

  useEffect(() => {
    if (!mount.current) return

    const editor = new EditorView(mount.current, {
      state: EditorState.create({
        doc: docSchema.nodeFromJSON(initialContent ?? emptyDocument),
        plugins: buildDocPlugins([
          slashMenu(slashKeys),
          ...(files ? [docFilesPlugin(files, docSchema)] : []),
        ]),
      }),
      nodeViews: buildDocNodeViews(),
      editable: () => editable.current,
      attributes: {
        "aria-label": label,
        "aria-multiline": "true",
        role: "textbox",
      },
      dispatchTransaction(transaction) {
        const next = editor.state.apply(transaction)
        editor.updateState(next)
        setState(next)
        if (transaction.docChanged) {
          onChangeRef.current(next.doc.toJSON() as DocContent)
        }
      },
    })
    setView(editor)
    setState(editor.state)
    // Escape in the text closes whatever panel the toolbar had open.
    const onKey = (event: KeyboardEvent) =>
      event.key === "Escape" && setPanel(null)
    editor.dom.addEventListener("keydown", onKey)

    return () => {
      editor.dom.removeEventListener("keydown", onKey)
      editor.destroy()
      setView(null)
    }
    // The editor owns its document once created.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <EditorContextMenu
      view={view}
      state={state}
      isEditable={isEditable}
      onAddLink={() => setPanel("link")}
    >
      {/* The frame reaches into the left margin, where the block handle sits,
          so moving to the handle keeps it shown. */}
      <div ref={frame} className={cn("relative -ml-16 pl-16", className)}>
        <div ref={mount} className="doc-editor" />
        {view && state && isEditable ? (
          <>
            <BlockHandle view={view} frame={frame} />
            <SlashMenu view={view} state={state} keysRef={slashKeys} />
            <FloatingToolbar
              view={view}
              state={state}
              panel={panel}
              onPanel={setPanel}
            />
            <LinkBubble view={view} state={state} />
            <TableToolbar view={view} state={state} />
          </>
        ) : null}
      </div>
    </EditorContextMenu>
  )
}
