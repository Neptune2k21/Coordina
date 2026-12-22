const palette =
  "slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose"

/** A pattern found in any text of the code: a class name, a style, a template. */
function inText(pattern, message, flags = "") {
  return ["Literal[value", "TemplateElement[value.raw"].map((node) => ({
    selector: `${node}=/${pattern}/${flags}]`,
    message,
  }))
}

const feutre = [
  ...inText(
    `\\b(?:${palette})-[0-9]{2,3}\\b`,
    "Use a Feutre colour token (ink, moss, prob, warn, danger, project-<hue>…), not a Tailwind palette colour."
  ),
  ...inText(
    "\\p{Emoji_Presentation}",
    "Use a Phosphor icon: an emoji looks different on every system and ignores the theme.",
    "u"
  ),
]

const motion = [
  ...inText(
    "\\bduration-(?:[0-9]|\\[)",
    "Use a Feutre duration: duration-(--dur-instant), --dur-press, --dur-state or --dur-move."
  ),
  ...inText(
    "cubic-bezier\\(",
    "Use ease-out, ease-spring or ease-spring-soft, or their values in '@/lib/motion' for an animation started from code."
  ),
]

const controls = [
  {
    selector: "JSXOpeningElement[name.name='select']",
    message:
      "Use Picker from '@/components/ui/picker': the browser's own list ignores the theme.",
  },
  {
    selector:
      "JSXAttribute[name.name='type'][value.value=/^(?:date|time|datetime-local|month|week|color)$/]",
    message:
      "Use DatePicker from '@/components/ui/date-picker': the browser's own panels ignore the theme.",
  },
]

const dates = [
  {
    selector:
      "MemberExpression[object.name='Intl'][property.name=/^(?:DateTimeFormat|RelativeTimeFormat)$/]",
    message:
      "Write dates with '@/lib/dates', so the same date reads the same everywhere.",
  },
  {
    selector: "MemberExpression[property.name=/^toLocale(?:Date|Time)String$/]",
    message:
      "Write dates with '@/lib/dates', so the same date reads the same everywhere.",
  },
]

const markup = [
  {
    selector: "JSXAttribute[name.name='dangerouslySetInnerHTML']",
    message: "Render elements: markup from a string can run a script.",
  },
  {
    selector:
      "AssignmentExpression > MemberExpression.left[property.name=/^(?:innerHTML|outerHTML)$/]",
    message:
      "Build nodes, or parse with DOMParser, which runs nothing: markup from a string can run a script.",
  },
  {
    selector:
      "CallExpression[callee.property.name=/^(?:insertAdjacentHTML|createContextualFragment)$/]",
    message:
      "Build nodes, or parse with DOMParser, which runs nothing: markup from a string can run a script.",
  },
]

const requests = [
  {
    selector: "CallExpression[callee.name='fetch']",
    message:
      "Call the API with '@/lib/api', which refreshes the session and reads its errors.",
  },
]

const all = { feutre, motion, controls, dates, markup, requests }

function allBut(files, ...exceptions) {
  const rules = Object.entries(all)
    .filter(([name]) => !exceptions.includes(name))
    .flatMap(([, entries]) => entries)

  return {
    files,
    rules: { "no-restricted-syntax": ["error", ...rules] },
  }
}

/**
 * What the app does in one place only, and where that place is. Each later
 * entry replaces the ones before it for its files, because a
 * no-restricted-syntax never adds to an earlier one.
 */
export const webConventions = [
  allBut(["**/*.{ts,tsx}"]),
  allBut(["src/lib/dates.ts"], "dates"),
  allBut(["src/lib/motion.ts"], "motion"),
  allBut(["src/lib/api.ts"], "requests"),
  allBut(["src/components/ui/native-select.tsx"], "controls"),
  // The product film and the launch story are staged like a video, to their own timing.
  allBut(
    [
      "src/features/board/components/{film,launch,story}-*.{ts,tsx}",
      "src/features/board/components/product-film.tsx",
    ],
    "motion"
  ),
  // Tests write whatever they check, pasted markup included.
  allBut(["**/*.test.{ts,tsx}", "e2e/**"], "motion", "dates", "markup"),
]
