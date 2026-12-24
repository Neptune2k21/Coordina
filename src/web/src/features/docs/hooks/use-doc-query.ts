import { useCallback, useState } from "react"
import { useLocation, useNavigate } from "react-router"

/**
 * The search typed in the documents, kept in the address as `?q=` so it can be
 * shared, reloaded and come back to from the page it opened. One search is one
 * step back, however many letters it took.
 */
export function useDocQuery() {
  const { search } = useLocation()
  const navigate = useNavigate()
  const inAddress = new URLSearchParams(search).get("q") ?? ""
  // The address follows a moment later: until then the field shows what was
  // typed, or its cursor would jump.
  const [typed, setTyped] = useState<string | null>(null)
  if (typed !== null && typed === inAddress) setTyped(null)

  const setQuery = useCallback(
    (next: string) => {
      setTyped(next)
      void navigate(
        { search: next ? `?${new URLSearchParams({ q: next })}` : "" },
        { replace: new URLSearchParams(window.location.search).has("q") }
      )
    },
    [navigate]
  )
  /** For when opening a page changes the address by itself. */
  const forget = useCallback(() => setTyped(null), [])

  return { query: typed ?? inAddress, setQuery, forget }
}
