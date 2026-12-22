import { typedQuery } from "@/features/docs/editor/typed-query"

/** `/` at a word's start, then words such as "heading 2", never two spaces in a row. */
export const slashQuery = typedQuery(
  "slashMenu",
  /(?:^|\s)\/((?:[\p{L}\p{N}-]+ ?){0,4})$/u
)

/** `@` at a word's start, so never in an email, then a name of a few words. */
export const mentionQuery = typedQuery(
  "mentionMenu",
  /(?:^|[\s(￼])@((?:[\p{L}\p{N}\p{M}'’._#&-]+ ?){0,6})$/u
)
