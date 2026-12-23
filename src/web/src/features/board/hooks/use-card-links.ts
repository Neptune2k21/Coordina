import { useEffect, useRef, useState } from "react"
import { useLocation, useNavigate } from "react-router"

import type { Board } from "@/types/task"

/**
 * Follows links to a card, `?card={id}`, or to a milestone's forecast,
 * `?forecast={id}`, whether the board was open or not. The address is cleaned
 * once followed, so reloading the page does not open the card again. Returns
 * the forecast to open.
 */
export function useCardLinks({
  board,
  reload,
  onOpenCard,
}: {
  board: Board | null
  reload: () => Promise<unknown>
  onOpenCard: (cardId: string) => void
}) {
  const { key, pathname, search } = useLocation()
  const navigate = useNavigate()
  const [forecast, setForecast] = useState<{ cardId: string } | null>(null)
  const reloadedFor = useRef<string | null>(null)

  useEffect(() => {
    const params = new URLSearchParams(search)
    const linkedCard = params.get("card")
    const cardId = linkedCard ?? params.get("forecast")
    if (!board || !cardId) return

    const isOnBoard = board.lists.some((list) =>
      list.cards.some((card) => card.id === cardId)
    )
    // Someone may have added it since the board was loaded.
    if (!isOnBoard && reloadedFor.current !== key) {
      reloadedFor.current = key
      void reload()
      return
    }

    if (isOnBoard) {
      queueMicrotask(() =>
        linkedCard ? onOpenCard(cardId) : setForecast({ cardId })
      )
    }
    void navigate(pathname, { replace: true })
  }, [board, key, navigate, onOpenCard, pathname, reload, search])

  return forecast
}
