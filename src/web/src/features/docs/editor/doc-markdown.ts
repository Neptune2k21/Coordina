import MarkdownIt, { type StateCore, type Token } from "markdown-it"
import {
  MarkdownParser,
  MarkdownSerializer,
  type ParseSpec,
} from "prosemirror-markdown"
import { Slice, type Node, type Schema } from "prosemirror-model"
import { Plugin } from "prosemirror-state"

import type {
  DocExtension,
  DocMarkdown,
  MarkSerializerSpec,
} from "@/features/docs/editor/extension"
import {
  cardFilterOf,
  isEntityHref,
  mentionOf,
} from "@/features/docs/editor/entity-links"
import { calloutTones } from "@/features/docs/editor/extensions/callout"
import { isSafeHref } from "@/features/docs/editor/extensions/marks"
import { isDateKey } from "@/lib/dates"
import type { DocContent } from "@/types/doc"

/** Reads and writes documents as Markdown, from what each extension declares. */
export type DocMarkdownCodec = {
  parse: (markdown: string) => Node
  serialize: (doc: Node) => string
}

function textOf(node: DocContent) {
  return (node.content ?? []).map((child) => child.text ?? "").join("")
}

/** Drops `count` characters from the start of a paragraph's text. */
function dropStart(paragraph: DocContent, count: number): DocContent {
  const [first, ...rest] = paragraph.content ?? []
  if (!first?.text) return paragraph
  const text = first.text.slice(count)
  return { ...paragraph, content: text ? [{ ...first, text }, ...rest] : rest }
}

const hrefOf = (node: DocContent | undefined) => {
  const href = node?.marks?.find((mark) => mark.type === "link")?.attrs?.href
  return typeof href === "string" ? href : ""
}

/** A `coordina:` link is a mention; one that names nothing is only its text. */
function shapeEntityLink(node: DocContent): DocContent {
  const target = mentionOf(hrefOf(node))
  return target
    ? {
        type: "mention",
        attrs: { ...target, label: target.kind === "page" ? "" : node.text },
      }
    : { ...node, marks: node.marks?.filter((mark) => mark.type !== "link") }
}

/** Where a block may stand in place of a paragraph. */
const blockParents = new Set(["doc", "blockquote"])

/** `> [!DECISION] 2027-03-04 [Sam](coordina:person/…)`, then what was decided. */
function shapeDecision(content: DocContent[]): DocContent | null {
  const [head, ...rest] = content
  const match = /^\[!DECISION\]\s*(\d{4}-\d{2}-\d{2})?/.exec(textOf(head))
  if (!match || rest.some((block) => block.type !== "paragraph")) return null
  const author = head.content?.find(
    (node) => node.type === "mention" && node.attrs?.kind === "person"
  )
  return {
    type: "decision",
    attrs: {
      date: isDateKey(match[1]) ? match[1] : null,
      authorId: author?.attrs?.id ?? null,
      authorName: author?.attrs?.label ?? "",
    },
    content: rest.length > 0 ? rest : [{ type: "paragraph" }],
  }
}

/**
 * What Markdown has no token for: `- [ ] task` lists become to-do lists,
 * GitHub alerts (`> [!NOTE]`) become callouts, and `coordina:` links become
 * mentions, card lists and decisions.
 */
function shapeExtras(node: DocContent, parentType = ""): DocContent {
  if (hrefOf(node).startsWith("coordina:")) return shapeEntityLink(node)

  const filter =
    node.type === "paragraph" &&
    node.content?.length === 1 &&
    blockParents.has(parentType)
      ? cardFilterOf(hrefOf(node.content[0]))
      : null
  if (filter) return { type: "cardList", attrs: filter }

  const content = node.content?.map((child) => shapeExtras(child, node.type))
  const shaped = { ...node, ...(content ? { content } : {}) }

  if (
    shaped.type === "bulletList" &&
    content?.every((item) =>
      /^\[[ xX]\]\s/.test(textOf(item.content?.[0] ?? { type: "paragraph" }))
    )
  ) {
    return {
      type: "taskList",
      content: content.map((item) => {
        const [first, ...rest] = item.content ?? []
        return {
          type: "taskItem",
          attrs: { checked: /^\[[xX]\]/.test(textOf(first)) },
          content: [dropStart(first, 4), ...rest],
        }
      }),
    }
  }

  const decision =
    shaped.type === "blockquote" && content?.[0] ? shapeDecision(content) : null
  if (decision) return decision

  const alert =
    shaped.type === "blockquote"
      ? /^\[!(\w+)\]\s*/.exec(textOf(content?.[0] ?? { type: "paragraph" }))
      : null
  const tone =
    alert &&
    calloutTones.find((entry) => entry.alert === alert[1].toUpperCase())
  if (alert && tone && content) {
    const first = dropStart(content[0], alert[0].length)
    const rest =
      (first.content?.length ?? 0) > 0
        ? [first, ...content.slice(1)]
        : content.slice(1)
    return {
      type: "callout",
      attrs: { tone: tone.tone },
      content: rest.length > 0 ? rest : [{ type: "paragraph" }],
    }
  }

  return shaped
}

/**
 * Table cells hold paragraphs in the editor, but Markdown puts their text
 * right in the cell: wrap it so each cell reads as one paragraph.
 */
function wrapCellText(state: StateCore) {
  const tokens: Token[] = []
  for (const token of state.tokens) {
    const opensCell = token.type === "th_open" || token.type === "td_open"
    const closesCell = token.type === "th_close" || token.type === "td_close"
    if (closesCell) tokens.push(new state.Token("paragraph_close", "p", -1))
    tokens.push(token)
    if (opensCell) tokens.push(new state.Token("paragraph_open", "p", 1))
  }
  state.tokens = tokens
}

export function buildDocMarkdown(
  schema: Schema,
  extensions: DocExtension[]
): DocMarkdownCodec {
  const tokens: Record<string, ParseSpec> = {}
  const nodes: NonNullable<DocMarkdown["nodes"]> = {}
  const marks: Record<string, MarkSerializerSpec> = {}
  for (const { markdown } of extensions) {
    Object.assign(tokens, markdown?.tokens)
    Object.assign(nodes, markdown?.nodes)
    Object.assign(marks, markdown?.marks)
  }

  // Images come with their own block; until then they read as text.
  const markdownIt = new MarkdownIt("default", {
    html: false,
    linkify: false,
  }).disable(["image"])
  // Any other link stays as the text it was written as.
  markdownIt.validateLink = (href) => isSafeHref(href) || isEntityHref(href)
  markdownIt.core.ruler.push("cell_paragraphs", wrapCellText)
  const parser = new MarkdownParser(schema, markdownIt, tokens)
  const serializer = new MarkdownSerializer(nodes, marks)

  return {
    parse: (markdown) =>
      schema.nodeFromJSON(
        shapeExtras(parser.parse(markdown).toJSON() as DocContent)
      ),
    serialize: (doc) => serializer.serialize(doc, { tightLists: true }),
  }
}

const markdownHints =
  /^(#{1,6} |[-*+] |\d+[.)] |> |```|---\s*$)|\*\*[^*\n]+\*\*|\[[^\]\n]+\]\([^)\s]+\)|`[^`\n]+`/m
// A table: a row of cells, then the line of dashes under its header.
const markdownTable = /^\s*\|.*\|\s*\n\s*\|?\s*:?-{3,}/m
const structuredHtml = /<(h[1-6]|ul|ol|li|table|blockquote|pre)\b/i

/** Whether pasted text is Markdown worth reading as such. */
export function looksLikeMarkdown(text: string) {
  return markdownHints.test(text) || markdownTable.test(text)
}

/**
 * Pastes Markdown as blocks. Rich HTML, from Coordina itself or another
 * editor, keeps going through the schema's own parsing, as does anything
 * pasted inside code.
 */
export function markdownPaste(codec: DocMarkdownCodec) {
  return new Plugin({
    props: {
      handlePaste: (view, event) => {
        const text = event.clipboardData?.getData("text/plain") ?? ""
        const html = event.clipboardData?.getData("text/html") ?? ""
        if (view.state.selection.$from.parent.type.spec.code) return false
        if (html.includes("data-pm-slice") || structuredHtml.test(html))
          return false
        if (!looksLikeMarkdown(text)) return false

        const doc = codec.parse(text)
        view.dispatch(
          view.state.tr
            .replaceSelection(new Slice(doc.content, 1, 1))
            .scrollIntoView()
        )
        return true
      },
    },
  })
}
