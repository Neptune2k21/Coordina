// @vitest-environment node
import { Linter } from "eslint"
import tseslint from "typescript-eslint"
import { describe, expect, it } from "vitest"

import { webConventions } from "./web-conventions.js"

const config = [
  {
    files: ["**/*.{ts,tsx}"],
    languageOptions: {
      parser: tseslint.parser,
      parserOptions: { ecmaFeatures: { jsx: true } },
    },
  },
  ...webConventions,
]

function problems(file, source) {
  return new Linter()
    .verify(source, config, { filename: file })
    .map((message) => message.message)
}

const component = "src/features/board/components/board-card.tsx"

describe("web conventions", () => {
  it.each([
    [`const a = <p className="text-moss duration-(--dur-state)" />`],
    [`const a = <p className={\`ease-spring \${b}\`} />`],
    [`const a = <input type="search" />`],
    [`const a = new Date(b)`],
    [`const a = node.innerHTML`],
    [`const a = "Drafted → done · 3 × faster ©"`],
  ])("lets %s through", (source) => {
    expect(problems(component, source)).toEqual([])
  })

  it.each([
    [`const a = <p className="text-green-500" />`, "Feutre colour token"],
    [`const a = <p className={\`bg-red-50 \${b}\`} />`, "Feutre colour token"],
    [`const a = <p>{"🎉"}</p>`, "Phosphor icon"],
    [`const a = <p className="duration-300" />`, "Feutre duration"],
    [`const a = <p className="duration-[90ms]" />`, "Feutre duration"],
    [
      `node.animate(frames, { easing: "cubic-bezier(0, 0, 1, 1)" })`,
      "@/lib/motion",
    ],
    [`const a = <select />`, "Picker"],
    [`const a = <Input type="date" />`, "DatePicker"],
    [`const a = new Intl.DateTimeFormat("en")`, "@/lib/dates"],
    [`const a = day.toLocaleDateString()`, "@/lib/dates"],
    [`const a = <p dangerouslySetInnerHTML={b} />`, "can run a script"],
    [`node.innerHTML = pasted`, "can run a script"],
    [`node.insertAdjacentHTML("beforeend", pasted)`, "can run a script"],
    [`void fetch("/boards")`, "@/lib/api"],
  ])("refuses %s", (source, reason) => {
    expect(problems(component, source)).toEqual([
      expect.stringContaining(reason),
    ])
  })

  it.each([
    ["src/lib/dates.ts", `const a = new Intl.DateTimeFormat("en")`],
    ["src/lib/motion.ts", `const a = "cubic-bezier(0, 0, 1, 1)"`],
    ["src/lib/api.ts", `void fetch("/boards")`],
    ["src/components/ui/native-select.tsx", `const a = <select />`],
    [
      "src/features/board/components/film-write.tsx",
      `const a = <p className="duration-300" />`,
    ],
    ["src/features/docs/x.test.ts", `node.innerHTML = pasted`],
  ])("lets %s do its own part", (file, source) => {
    expect(problems(file, source)).toEqual([])
  })

  it("keeps the other conventions where one is lifted", () => {
    expect(
      problems("src/lib/dates.ts", `const a = "text-green-500"`)
    ).toHaveLength(1)
  })
})
