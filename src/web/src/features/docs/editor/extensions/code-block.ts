import { Code } from "@phosphor-icons/react"
import { setBlockType } from "prosemirror-commands"
import { textblockTypeInputRule } from "prosemirror-inputrules"
import type { Node } from "prosemirror-model"
import { Plugin, PluginKey, TextSelection } from "prosemirror-state"
import {
  Decoration,
  DecorationSet,
  type EditorView,
  type NodeView,
} from "prosemirror-view"

import {
  isBlock,
  turnIntoTextblock,
} from "@/features/docs/editor/block-commands"
import type { lowlight as Lowlight } from "@/features/docs/editor/code-highlighter"
import type { DocExtension } from "@/features/docs/editor/extension"

/** The languages offered in a code block's picker, by highlight.js name. */
export const codeLanguages: Array<[string, string]> = [
  ["", "Plain text"],
  ["bash", "Bash"],
  ["c", "C"],
  ["cpp", "C++"],
  ["csharp", "C#"],
  ["css", "CSS"],
  ["diff", "Diff"],
  ["go", "Go"],
  ["graphql", "GraphQL"],
  ["xml", "HTML / XML"],
  ["java", "Java"],
  ["javascript", "JavaScript"],
  ["json", "JSON"],
  ["kotlin", "Kotlin"],
  ["markdown", "Markdown"],
  ["php", "PHP"],
  ["python", "Python"],
  ["ruby", "Ruby"],
  ["rust", "Rust"],
  ["scss", "SCSS"],
  ["sql", "SQL"],
  ["swift", "Swift"],
  ["typescript", "TypeScript"],
  ["yaml", "YAML"],
]

const aliases: Record<string, string> = {
  js: "javascript",
  ts: "typescript",
  tsx: "typescript",
  jsx: "javascript",
  sh: "bash",
  shell: "bash",
  html: "xml",
  cs: "csharp",
  py: "python",
  yml: "yaml",
  md: "markdown",
  rb: "ruby",
}

const offered = new Set(
  codeLanguages.map(([language]) => language).filter(Boolean)
)

/** The highlight.js name of a language as people type it, or null when not offered. */
export function languageOf(name: string | null | undefined) {
  const key = (name ?? "").toLowerCase()
  const language = aliases[key] ?? key
  return offered.has(language) ? language : null
}

type Highlighter = typeof Lowlight

// highlight.js loads with the first code block that has a language.
let highlighter: Highlighter | null = null
let loading: Promise<void> | null = null

function loadHighlighter() {
  loading ??= import("@/features/docs/editor/code-highlighter").then(
    (module) => {
      highlighter = module.lowlight
    }
  )
  return loading
}

function hasHighlightedCode(doc: Node) {
  let found = false
  doc.descendants((node) => {
    if (found) return false
    if (
      node.type.name === "codeBlock" &&
      languageOf(node.attrs.language as string | null)
    )
      found = true
    return !node.isTextblock
  })
  return found
}

type Span = { from: number; to: number; classes: string }

type HastNode = {
  type: string
  value?: string
  properties?: { className?: string[] }
  children?: HastNode[]
}

/** The highlighted spans of some code, with offsets inside it. */
function spansOf(
  lowlight: Highlighter,
  code: string,
  language: string
): Span[] {
  const spans: Span[] = []
  let offset = 0

  const walk = (node: HastNode, classes: string[]) => {
    if (node.type === "text") {
      const length = node.value?.length ?? 0
      if (classes.length > 0 && length > 0) {
        spans.push({
          from: offset,
          to: offset + length,
          classes: classes.join(" "),
        })
      }
      offset += length
      return
    }
    const own = node.properties?.className ?? []
    for (const child of node.children ?? []) walk(child, [...classes, ...own])
  }

  walk(lowlight.highlight(language, code), [])
  return spans
}

const highlighted = new WeakMap<Node, Span[]>()

function decorationsOf(doc: Node) {
  const decorations: Decoration[] = []

  const lowlight = highlighter
  if (!lowlight) return DecorationSet.empty

  doc.descendants((node, position) => {
    if (node.type.name !== "codeBlock") return true
    const language = languageOf(node.attrs.language as string | null)
    if (!language) return false
    let spans = highlighted.get(node)
    if (!spans) {
      spans = spansOf(lowlight, node.textContent, language)
      highlighted.set(node, spans)
    }
    for (const span of spans) {
      decorations.push(
        Decoration.inline(position + 1 + span.from, position + 1 + span.to, {
          class: span.classes,
        })
      )
    }
    return false
  })

  return DecorationSet.create(doc, decorations)
}

const highlightKey = new PluginKey<DecorationSet>("codeHighlight")

/** A code block with its language picker and a copy button above the code. */
class CodeBlockView implements NodeView {
  dom: HTMLElement
  contentDOM: HTMLElement
  private header: HTMLElement
  private picker: HTMLSelectElement
  private copy: HTMLButtonElement
  private node: Node
  private view: EditorView

  constructor(node: Node, view: EditorView, getPos: () => number | undefined) {
    this.node = node
    this.view = view
    this.dom = document.createElement("div")
    this.dom.className = "doc-code"

    this.header = document.createElement("div")
    this.header.className = "doc-code-header"
    this.header.contentEditable = "false"

    this.picker = document.createElement("select")
    this.picker.setAttribute("aria-label", "Language")
    for (const [value, label] of codeLanguages) {
      this.picker.append(new Option(label, value))
    }
    this.picker.addEventListener("change", () => {
      const position = getPos()
      if (position === undefined) return
      view.dispatch(
        view.state.tr.setNodeMarkup(position, undefined, {
          ...this.node.attrs,
          language: this.picker.value || null,
        })
      )
      view.focus()
    })

    this.copy = document.createElement("button")
    this.copy.type = "button"
    this.copy.textContent = "Copy"
    this.copy.addEventListener("click", () => {
      void navigator.clipboard?.writeText(this.node.textContent).then(() => {
        this.copy.textContent = "Copied"
        setTimeout(() => (this.copy.textContent = "Copy"), 1400)
      })
    })

    this.header.append(this.picker, this.copy)
    const pre = document.createElement("pre")
    this.contentDOM = document.createElement("code")
    pre.append(this.contentDOM)
    this.dom.append(this.header, pre)
    this.render()
  }

  update(node: Node) {
    if (node.type !== this.node.type) return false
    this.node = node
    this.render()
    return true
  }

  stopEvent(event: Event) {
    return this.header.contains(event.target as globalThis.Node)
  }

  ignoreMutation(mutation: MutationRecord | { type: "selection" }) {
    return (
      mutation.type !== "selection" && this.header.contains(mutation.target)
    )
  }

  private render() {
    const language = languageOf(this.node.attrs.language as string | null) ?? ""
    this.picker.value = language
    this.picker.disabled = !this.view.editable
    this.dom.dataset.language = language
  }
}

/** Code, typed with three backticks and an optional language, highlighted as written. */
export const codeBlock: DocExtension = {
  name: "codeBlock",
  nodes: {
    codeBlock: {
      group: "block",
      content: "text*",
      marks: "",
      code: true,
      defining: true,
      attrs: { language: { default: null } },
      parseDOM: [
        {
          tag: "pre",
          preserveWhitespace: "full",
          getAttrs: (dom) => ({ language: languageOf(dom.dataset.language) }),
        },
      ],
      toDOM: (node) => [
        "pre",
        node.attrs.language
          ? { "data-language": String(node.attrs.language) }
          : {},
        ["code", 0],
      ],
    },
  },
  inputRules: (schema) => [
    textblockTypeInputRule(
      /^```([a-z0-9+#-]*)\s$/i,
      schema.nodes.codeBlock,
      (match) => ({
        language: languageOf(match[1]),
      })
    ),
  ],
  keymap: (schema) => ({
    "Mod-Alt-c": setBlockType(schema.nodes.codeBlock),
    // Enter on an empty last line leaves the code, as in other editors.
    Enter: (state, dispatch) => {
      const { $from, empty } = state.selection
      const block = $from.parent
      if (!empty || block.type !== schema.nodes.codeBlock) return false
      if (
        $from.parentOffset !== block.content.size ||
        !block.textContent.endsWith("\n")
      )
        return false
      const after = $from.after()
      const transaction = state.tr.delete($from.pos - 1, $from.pos)
      const at = transaction.mapping.map(after)
      transaction.insert(at, schema.nodes.paragraph.create())
      dispatch?.(
        transaction
          .setSelection(TextSelection.create(transaction.doc, at + 1))
          .scrollIntoView()
      )
      return true
    },
    Tab: (state, dispatch) => {
      if (state.selection.$from.parent.type !== schema.nodes.codeBlock)
        return false
      dispatch?.(state.tr.insertText("  "))
      return true
    },
  }),
  nodeViews: () => ({
    codeBlock: (node, view, getPos) => new CodeBlockView(node, view, getPos),
  }),
  plugins: () => [
    new Plugin<DecorationSet>({
      key: highlightKey,
      state: {
        init: (_config, state) => decorationsOf(state.doc),
        apply: (transaction, decorations) =>
          transaction.docChanged ||
          transaction.getMeta(highlightKey) === "loaded"
            ? decorationsOf(transaction.doc)
            : decorations,
      },
      props: { decorations: (state) => highlightKey.getState(state) },
      view: (view) => {
        const load = () => {
          if (highlighter || !hasHighlightedCode(view.state.doc)) return
          void loadHighlighter().then(() => {
            if (!view.isDestroyed)
              view.dispatch(view.state.tr.setMeta(highlightKey, "loaded"))
          })
        }
        load()
        return { update: load }
      },
    }),
  ],
  blocks: (schema) => [
    {
      id: "code",
      label: "Code",
      description: "Code, highlighted for its language.",
      icon: Code,
      keywords: "snippet source pre program",
      shortcut: "```",
      apply: (view) => turnIntoTextblock(view, schema.nodes.codeBlock),
      isActive: (state) => isBlock(state, schema.nodes.codeBlock),
    },
  ],
  markdown: {
    tokens: {
      code_block: { block: "codeBlock", noCloseToken: true },
      fence: {
        block: "codeBlock",
        getAttrs: (token) => ({ language: languageOf(token.info.trim()) }),
        noCloseToken: true,
      },
    },
    nodes: {
      codeBlock: (state, node) => {
        const runs = node.textContent.match(/`{3,}/gm)
        const fence = runs ? `${runs.sort().at(-1)}\`` : "```"
        state.write(`${fence}${String(node.attrs.language ?? "")}\n`)
        state.text(node.textContent, false)
        state.write("\n")
        state.write(fence)
        state.closeBlock(node)
      },
    },
  },
}
