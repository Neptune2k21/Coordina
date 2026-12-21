import { toggleMark } from "prosemirror-commands"
import { defaultMarkdownSerializer } from "prosemirror-markdown"
import { InputRule } from "prosemirror-inputrules"
import type { MarkType } from "prosemirror-model"

import type { DocExtension } from "@/features/docs/editor/extension"

/**
 * Marks the text between two delimiters as it is typed, `**like this**`, and
 * drops the delimiters.
 */
function markInputRule(pattern: RegExp, markType: MarkType) {
  return new InputRule(pattern, (state, match, start, end) => {
    const [full, prefix, text] = match
    const delimiter = (full.length - prefix.length - text.length) / 2
    const openStart = start + prefix.length
    const textStart = openStart + delimiter

    // The closing delimiter's last character is being typed, so it is not in
    // the document yet: the rest of it ends at `end`.
    return state.tr
      .delete(textStart + text.length, end)
      .delete(openStart, textStart)
      .addMark(openStart, openStart + text.length, markType.create())
      .removeStoredMark(markType)
  })
}

/** The colours text and highlights take, drawn from the Feutre tokens. */
export const docColors = [
  { color: "gray", label: "Gray" },
  { color: "green", label: "Green" },
  { color: "blue", label: "Blue" },
  { color: "violet", label: "Violet" },
  { color: "amber", label: "Amber" },
  { color: "red", label: "Red" },
] as const

export type DocColor = (typeof docColors)[number]["color"]

const isDocColor = (value: string | null): value is DocColor =>
  docColors.some((entry) => entry.color === value)

/** Links people may follow: web, mail and paths inside Coordina, never scripts. */
export function isSafeHref(href: string) {
  return /^(https?:\/\/|mailto:|\/)/i.test(href)
}

/** Turns `[text](https://…)` into the text, linked. */
function linkInputRule(markType: MarkType) {
  return new InputRule(
    /\[([^\]]+)\]\(([^)\s]+)\)$/,
    (state, match, start, end) => {
      const [, text, href] = match
      if (!isSafeHref(href)) return null

      return state.tr
        .replaceWith(
          start,
          end,
          state.schema.text(text, [markType.create({ href })])
        )
        .removeStoredMark(markType)
    }
  )
}

/** Bold, italic, underline, strikethrough, inline code and links. */
export const marks: DocExtension = {
  name: "marks",
  marks: {
    link: {
      attrs: { href: { validate: "string" } },
      inclusive: false,
      parseDOM: [
        {
          tag: "a[href]",
          getAttrs: (dom) => {
            const href = dom.getAttribute("href") ?? ""
            return isSafeHref(href) ? { href } : false
          },
        },
      ],
      toDOM: (mark) => [
        "a",
        {
          // A document can come from outside this editor: an unsafe link
          // shows as text that goes nowhere.
          href: isSafeHref(String(mark.attrs.href))
            ? String(mark.attrs.href)
            : null,
          rel: "noopener noreferrer nofollow",
          target: "_blank",
        },
        0,
      ],
    },
    bold: {
      parseDOM: [
        { tag: "strong" },
        {
          tag: "b",
          getAttrs: (dom) => dom.style.fontWeight !== "normal" && null,
        },
      ],
      toDOM: () => ["strong", 0],
    },
    italic: {
      parseDOM: [{ tag: "em" }, { tag: "i" }],
      toDOM: () => ["em", 0],
    },
    underline: {
      parseDOM: [{ tag: "u" }],
      toDOM: () => ["u", 0],
    },
    strike: {
      parseDOM: [{ tag: "s" }, { tag: "del" }],
      toDOM: () => ["s", 0],
    },
    code: {
      excludes: "_",
      parseDOM: [{ tag: "code" }],
      toDOM: () => ["code", 0],
    },
    textColor: {
      attrs: { color: { validate: "string" } },
      parseDOM: [
        {
          tag: "span[data-color]",
          getAttrs: (dom) => {
            const color = dom.getAttribute("data-color")
            return isDocColor(color) ? { color } : false
          },
        },
      ],
      toDOM: (mark) => ["span", { "data-color": String(mark.attrs.color) }, 0],
    },
    highlight: {
      attrs: { color: { validate: "string" } },
      parseDOM: [
        {
          tag: "mark",
          getAttrs: (dom) => {
            const color = dom.getAttribute("data-color") ?? "amber"
            return isDocColor(color) ? { color } : false
          },
        },
      ],
      toDOM: (mark) => ["mark", { "data-color": String(mark.attrs.color) }, 0],
    },
  },
  inputRules: (schema) => [
    markInputRule(/(^|[^*])(?:\*\*)([^*]+)(?:\*\*)$/, schema.marks.bold),
    markInputRule(/(^|[^*])(?:\*)([^*]+)(?:\*)$/, schema.marks.italic),
    markInputRule(/(^|[^_\w])(?:_)([^_]+)(?:_)$/, schema.marks.italic),
    markInputRule(/(^|[^~])(?:~~)([^~]+)(?:~~)$/, schema.marks.strike),
    markInputRule(/(^|[^`])(?:`)([^`]+)(?:`)$/, schema.marks.code),
    linkInputRule(schema.marks.link),
  ],
  keymap: (schema) => ({
    "Mod-b": toggleMark(schema.marks.bold),
    "Mod-i": toggleMark(schema.marks.italic),
    "Mod-u": toggleMark(schema.marks.underline),
    "Mod-Shift-s": toggleMark(schema.marks.strike),
    "Mod-e": toggleMark(schema.marks.code),
  }),
  markdown: {
    tokens: {
      em: { mark: "italic" },
      strong: { mark: "bold" },
      s: { mark: "strike" },
      code_inline: { mark: "code", noCloseToken: true },
      link: {
        mark: "link",
        getAttrs: (token) => ({ href: token.attrGet("href") ?? "" }),
      },
    },
    marks: {
      italic: {
        open: "*",
        close: "*",
        mixable: true,
        expelEnclosingWhitespace: true,
      },
      bold: {
        open: "**",
        close: "**",
        mixable: true,
        expelEnclosingWhitespace: true,
      },
      strike: {
        open: "~~",
        close: "~~",
        mixable: true,
        expelEnclosingWhitespace: true,
      },
      underline: { open: "", close: "" },
      textColor: { open: "", close: "" },
      highlight: { open: "", close: "" },
      code: defaultMarkdownSerializer.marks.code,
      link: defaultMarkdownSerializer.marks.link,
    },
  },
}
