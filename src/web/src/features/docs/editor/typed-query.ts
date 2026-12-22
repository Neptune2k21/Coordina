import { Plugin, PluginKey, type EditorState } from "prosemirror-state"
import type { EditorView } from "prosemirror-view"

/** The text typed after a trigger such as `/`, where the trigger is, and where the cursor is. */
export type TypedQuery = { query: string; from: number; to: number }

/** What an open menu does with a key; true when it used it. */
export type MenuKeys = { current: ((event: KeyboardEvent) => boolean) | null }

type QueryState = { open: TypedQuery | null; dismissedAt: number | null }

/**
 * A menu that opens while its trigger character and a query are right before
 * the cursor, outside code, and that gets the keys it needs (arrows, Enter,
 * Escape) before the blocks see them. Dismissing it lasts until the cursor
 * leaves that trigger. `pattern` ends with the trigger, then a group with the
 * query.
 */
export function typedQuery(name: string, pattern: RegExp) {
  const key = new PluginKey<QueryState>(name)

  function queryAt({ selection }: EditorState): TypedQuery | null {
    const { $from } = selection
    if (
      !selection.empty ||
      !$from.parent.isTextblock ||
      $from.parent.type.spec.code
    )
      return null

    const before = $from.parent.textBetween(
      0,
      $from.parentOffset,
      undefined,
      "￼"
    )
    const match = pattern.exec(before)
    if (!match) return null

    const from = $from.pos - match[1].length - 1
    return { query: match[1], from, to: $from.pos }
  }

  const openQuery = (state: EditorState) => key.getState(state)?.open ?? null

  return {
    /** The query being typed, if the menu is open. */
    of: openQuery,
    dismiss: (view: EditorView) =>
      view.dispatch(view.state.tr.setMeta(key, "dismiss")),
    plugin: (keys: MenuKeys) =>
      new Plugin<QueryState>({
        key,
        state: {
          init: () => ({ open: null, dismissedAt: null }),
          apply: (transaction, previous, _old, state) => {
            const query = queryAt(state)
            const dismissedAt =
              transaction.getMeta(key) === "dismiss"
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
            openQuery(view.state) !== null && (keys.current?.(event) ?? false),
        },
      }),
  }
}
