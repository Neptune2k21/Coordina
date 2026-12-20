import { EditorState } from "prosemirror-state"
import { EditorView } from "prosemirror-view"
import { useEffect, useRef } from "react"

import {
  buildDocNodeViews,
  buildDocPlugins,
  docSchema,
} from "@/features/docs/editor/doc-schema"
import { cn } from "@/lib/utils"
import type { DocContent } from "@/types/doc"

import "prosemirror-view/style/prosemirror.css"
import "@/features/docs/components/doc-editor.css"

type DocEditorProps = {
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

/** The ProseMirror editor, built from the docs extensions. */
export function DocEditor({
  initialContent,
  isEditable,
  onChange,
  className,
  label,
}: DocEditorProps) {
  const mount = useRef<HTMLDivElement>(null)
  const view = useRef<EditorView | null>(null)
  const onChangeRef = useRef(onChange)
  const editable = useRef(isEditable)

  useEffect(() => {
    onChangeRef.current = onChange
    editable.current = isEditable
    view.current?.setProps({ editable: () => isEditable })
  }, [isEditable, onChange])

  useEffect(() => {
    if (!mount.current) return

    const editor = new EditorView(mount.current, {
      state: EditorState.create({
        doc: docSchema.nodeFromJSON(initialContent ?? emptyDocument),
        plugins: buildDocPlugins(),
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
        if (transaction.docChanged) {
          onChangeRef.current(next.doc.toJSON() as DocContent)
        }
      },
    })
    view.current = editor

    return () => {
      editor.destroy()
      view.current = null
    }
    // The editor owns its document once created.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return <div ref={mount} className={cn("doc-editor", className)} />
}
