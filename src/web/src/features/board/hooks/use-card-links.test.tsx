import { act, cleanup, renderHook } from "@testing-library/react"
import type { ReactNode } from "react"
import { MemoryRouter, useLocation, useNavigate } from "react-router"
import { afterEach, describe, expect, it, vi } from "vitest"

import { useCardLinks } from "@/features/board/hooks/use-card-links"
import type { Board } from "@/types/task"

const boardWith = (...ids: string[]) =>
  ({ lists: [{ cards: ids.map((id) => ({ id })) }] }) as unknown as Board

function follow(at: string, initial: Board | null) {
  const onOpenCard = vi.fn()
  const reload = vi.fn(() => Promise.resolve())
  const hook = renderHook(
    ({ board }: { board: Board | null }) => ({
      forecast: useCardLinks({ board, reload, onOpenCard }),
      navigate: useNavigate(),
      search: useLocation().search,
    }),
    {
      initialProps: { board: initial },
      wrapper: ({ children }: { children: ReactNode }) => (
        <MemoryRouter initialEntries={[at]}>{children}</MemoryRouter>
      ),
    }
  )
  const go = (path: string) =>
    act(async () => {
      await hook.result.current.navigate(path)
    })
  return { ...hook, go, onOpenCard, reload }
}

const settle = () => act(() => Promise.resolve())

describe("useCardLinks", () => {
  afterEach(cleanup)

  it("follows a link once the board is loaded, then cleans the address", async () => {
    const { result, rerender, onOpenCard } = follow("/p?card=a", null)
    await settle()
    expect(onOpenCard).not.toHaveBeenCalled()

    rerender({ board: boardWith("a") })
    await settle()

    expect(onOpenCard).toHaveBeenCalledWith("a")
    expect(result.current.search).toBe("")
  })

  it("follows links while the board is open, even twice to the same card", async () => {
    const { go, onOpenCard } = follow("/p", boardWith("a", "b"))

    await go("/p?card=b")
    await go("/p?card=b")

    expect(onOpenCard.mock.calls).toEqual([["b"], ["b"]])
  })

  it("opens a milestone's forecast again after it was closed", async () => {
    const { go, result, onOpenCard } = follow("/p", boardWith("m"))

    await go("/p?forecast=m")
    const first = result.current.forecast
    await go("/p?forecast=m")

    expect(first).toEqual({ cardId: "m" })
    expect(result.current.forecast).not.toBe(first)
    expect(onOpenCard).not.toHaveBeenCalled()
  })

  it("reloads the board once for a card it does not have yet", async () => {
    const { go, rerender, onOpenCard, reload } = follow("/p", boardWith("a"))

    await go("/p?card=new")
    expect(reload).toHaveBeenCalledTimes(1)
    rerender({ board: boardWith("a", "new") })
    await settle()
    expect(onOpenCard).toHaveBeenCalledWith("new")

    await go("/p?card=gone")
    rerender({ board: boardWith("a") })
    await settle()
    expect(reload).toHaveBeenCalledTimes(2)
    expect(onOpenCard).toHaveBeenCalledTimes(1)
  })
})
