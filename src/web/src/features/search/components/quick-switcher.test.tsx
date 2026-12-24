import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { QuickSwitcher } from "@/features/search/components/quick-switcher"
import { hit } from "@/features/search/model/test-hits"
import type { NameHit } from "@/types/search"

const { findByName } = vi.hoisted(() => ({
  findByName:
    vi.fn<
      (
        token: string,
        workspaceId: string,
        query: string,
        projectId: string | null
      ) => Promise<NameHit[]>
    >(),
}))

vi.mock("@/features/search/api/search-api", () => ({ findByName }))
vi.mock("@/features/auth", () => ({
  useAuth: () => ({ session: { accessToken: "token" } }),
}))
vi.mock("@/features/workspaces", () => ({
  useWorkspaces: () => ({ activeWorkspaceId: "team" }),
}))
vi.mock("@/features/projects", () => ({
  ProjectDot: () => null,
  ProjectIconMark: () => null,
}))

const spec = hit("PAGE", "spec", "Checkout spec")
const form = hit("PAGE", "form", "Checkout form")

function open() {
  const onJump = vi.fn()
  const onOpenChange = vi.fn()
  render(
    <QuickSwitcher
      isOpen
      onOpenChange={onOpenChange}
      projectId="web"
      onJump={onJump}
    />
  )
  const input = screen.getByRole("combobox", { name: "Jump to" })
  return {
    onJump,
    onOpenChange,
    type: (value: string) => fireEvent.change(input, { target: { value } }),
    press: (key: string) => fireEvent.keyDown(input, { key }),
  }
}

const selected = () =>
  screen.getByRole("option", { selected: true }).textContent

describe("QuickSwitcher", () => {
  beforeEach(() => {
    findByName.mockImplementation((_token, _workspace, query) =>
      Promise.resolve(query === "check" ? [spec, form] : [])
    )
  })
  afterEach(() => {
    cleanup()
    findByName.mockReset()
  })

  it("moves with the arrows, round the ends, and opens with Enter", async () => {
    const { type, press, onJump, onOpenChange } = open()
    type("check")
    await screen.findByRole("option", { name: /Checkout spec/ })
    expect(selected()).toContain("Checkout spec")

    press("ArrowDown")
    expect(selected()).toContain("Checkout form")
    press("ArrowDown")
    expect(selected()).toContain("Search pages for “check”")
    press("ArrowDown")
    expect(selected()).toContain("Checkout spec")
    press("ArrowUp")
    press("ArrowUp")
    press("Enter")

    expect(onJump).toHaveBeenCalledExactlyOnceWith(
      "/app/projects/web/docs/form"
    )
    expect(onOpenChange).toHaveBeenCalledWith(false)
  })

  it("starts from the closest again when the same thing is typed anew", async () => {
    const { type, press } = open()
    type("check")
    await screen.findByRole("option", { name: /Checkout spec/ })
    press("ArrowDown")

    type("")
    type("check")

    await waitFor(() => expect(selected()).toContain("Checkout spec"))
  })

  it("waits for the answer when Enter comes before it, instead of opening the last one", async () => {
    let answer: (hits: NameHit[]) => void = () => undefined
    findByName.mockImplementation((_token, _workspace, query) =>
      query === "check"
        ? Promise.resolve([spec])
        : new Promise((resolve) => (answer = resolve))
    )
    const { type, press, onJump } = open()
    type("check")
    await screen.findByRole("option", { name: /Checkout spec/ })

    type("form")
    press("Enter")
    expect(onJump).not.toHaveBeenCalled()
    await waitFor(() =>
      expect(findByName).toHaveBeenLastCalledWith(
        "token",
        "team",
        "form",
        "web"
      )
    )
    await act(async () => {
      answer([form])
      await Promise.resolve()
    })

    expect(onJump).toHaveBeenCalledExactlyOnceWith(
      "/app/projects/web/docs/form"
    )
  })

  it("says when nothing has that name, and when the search failed", async () => {
    const { type } = open()
    type("zzz")
    expect((await screen.findByRole("status")).textContent).toContain("“zzz”")

    findByName.mockRejectedValue(new Error("offline"))
    type("check")
    await waitFor(() =>
      expect(screen.getByRole("status").textContent).toContain("did not work")
    )
  })

  it("names the project only of what is in another one", async () => {
    const other = {
      id: "app",
      key: "MOB",
      name: "Mobile",
      icon: null,
      color: null,
    }
    findByName.mockResolvedValue([
      spec,
      { ...form, name: "Checkout app", project: other },
    ])
    const { type } = open()
    type("check")

    expect(
      (await screen.findByRole("option", { name: /Checkout app/ })).textContent
    ).toContain("Mobile")
    expect(
      screen.getByRole("option", { name: /Checkout spec/ }).textContent
    ).not.toContain("Web")
  })
})
