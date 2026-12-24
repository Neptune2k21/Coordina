import { useEffect, useState } from "react"

import { ApiError } from "@/lib/api"

/** Long enough to skip the letters typed in one go, too short to be felt. */
const typingPauseMs = 90

type Answer<T> = { to: string; hits: T[]; error: string | null }

/**
 * What a search finds, as it is typed. The last answer stays until the next
 * one comes, so the list does not blink; `isSettled` says whether it answers
 * what is typed now. Without `find` there is nothing to search yet.
 */
export function useTypedSearch<T>(
  query: string,
  find: ((query: string) => Promise<T[]>) | null
) {
  const [answer, setAnswer] = useState<Answer<T> | null>(null)

  useEffect(() => {
    let isCurrent = true
    const settle = (next: Answer<T> | null) => {
      if (isCurrent) setAnswer(next)
    }
    const timer = find
      ? setTimeout(
          () => {
            find(query)
              .then((hits) => settle({ to: query, hits, error: null }))
              .catch((error: unknown) =>
                settle({
                  to: query,
                  hits: [],
                  error:
                    error instanceof ApiError
                      ? error.message
                      : "The search did not work. Try again.",
                })
              )
          },
          query ? typingPauseMs : 0
        )
      : undefined
    if (!find) queueMicrotask(() => settle(null))

    return () => {
      isCurrent = false
      clearTimeout(timer)
    }
  }, [find, query])

  return {
    hits: answer?.hits ?? [],
    answered: answer?.to ?? null,
    error: answer?.error ?? null,
    isSettled: answer?.to === query,
  }
}
