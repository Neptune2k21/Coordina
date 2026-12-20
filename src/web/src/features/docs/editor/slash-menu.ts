import { Plugin, PluginKey, type EditorState } from "prosemirror-state"

/** The `/query` the cursor is after, where it starts, and where the cursor is. */
export type SlashQuery = { query: string; from: number; to: number }

type SlashState = { open: SlashQuery | null; dismissedAt: number | null }

export const slashKey = new PluginKey<SlashState>("slashMenu")

// A / at a word start, then words such as "heading 2", never two spaces in a row.
const trigger = /(?:^|\s)\/((?:[\p{L}\p{N}-]+ ?){0,4})$/u

/** The `/query` right before the cursor, at a word's start, outside code. */
function queryAt(state: EditorState): SlashQuery | null {
  const { selection } = state
  const { $from } = selection
  if (
    !selection.empty ||
    !$from.parent.isTextblock ||
    $from.parent.type.spec.code
  )
    return null

  const before = $from.parent.textBetween(0, $from.parentOffset, undefined, "￼")
  const match = trigger.exec(before)
  if (!match) return null

  const from = $from.pos - match[1].length - 1
  return { query: match[1], from, to: $from.pos }
}

/** What the `/` menu has to do with a key while it is open. */
export type SlashKeys = { current: ((event: KeyboardEvent) => boolean) | null }

/**
 * Opens the block menu after a `/` typed at the start of a word, and gives it
 * the keys it needs (arrows, Enter, Escape) before the blocks see them.
 * Escape closes it until the cursor leaves that `/`.
 */
export function slashMenu(keys: SlashKeys) {
  return new Plugin<SlashState>({
    key: slashKey,
    state: {
      init: () => ({ open: null, dismissedAt: null }),
      apply: (transaction, previous, _old, state) => {
        const query = queryAt(state)
        const dismissedAt =
          transaction.getMeta(slashKey) === "dismiss"
            ? (query?.from ?? null)
            : query?.from === previous.dismissedAt
              ? previous.dismissedAt
              : null
        return {
          open: query && query.from !== dismissedAt ? query : null,
          dismissedAt,
        }
      },
    },
    props: {
      handleKeyDown: (view, event) =>
        Boolean(slashKey.getState(view.state)?.open) &&
        (keys.current?.(event) ?? false),
    },
  })
}

/** The open `/` query, if the menu is open. */
export function slashQuery(state: EditorState) {
  return slashKey.getState(state)?.open ?? null
}
