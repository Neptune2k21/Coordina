import { useCallback, useEffect, useRef, useState } from "react"

import * as boardApi from "@/features/board/api/board-api"
import {
  defaultPlanningPreferences,
  type PlanningPreferences,
} from "@/features/board/model/planning-preferences"
import { listWorkspaceMembers } from "@/features/workspaces"
import { ApiError } from "@/lib/api"
import type {
  Board,
  BoardCardDependencyAnalysis,
  BoardGraph,
  BoardLearning,
  BoardMilestone,
} from "@/types/task"
import type { WorkspaceMember } from "@/types/workspace"

type BoardScope = {
  accessToken: string | null
  workspaceId: string
  projectId: string
}

type UseBoardResourceOptions = BoardScope & {
  onError: (error: unknown, fallback: string) => void
  planning?: PlanningPreferences
}

export function useBoardResource({
  accessToken,
  workspaceId,
  projectId,
  onError,
  planning = defaultPlanningPreferences,
}: UseBoardResourceOptions) {
  const { maxSize, context, includeUnassigned, preferAssigned } = planning
  const [board, setBoard] = useState<Board | null>(null)
  const [members, setMembers] = useState<WorkspaceMember[]>([])
  const [boardGraph, setBoardGraph] = useState<BoardGraph | null>(null)
  const [milestones, setMilestones] = useState<BoardMilestone[]>([])
  const [learning, setLearning] = useState<BoardLearning | null>(null)
  // Loading from the first render, so a board on its way never shows as missing.
  const [isLoading, setIsLoading] = useState(Boolean(accessToken))
  const latestRequest = useRef(0)
  const onErrorRef = useRef(onError)

  useEffect(() => {
    onErrorRef.current = onError
  }, [onError])

  const reload = useCallback(async () => {
    const request = ++latestRequest.current
    const isCurrent = () => request === latestRequest.current

    if (!accessToken) {
      setBoard(null)
      setIsLoading(false)
      return
    }

    setIsLoading(true)

    try {
      const [loadedBoard, loadedMembers] = await Promise.all([
        boardApi
          .getDefaultBoard(accessToken, workspaceId, projectId)
          .catch(nullWhenNotFound),
        listWorkspaceMembers(accessToken, workspaceId),
      ])

      if (!isCurrent()) {
        return
      }

      setBoard(loadedBoard)
      setMembers(loadedMembers)
      setBoardGraph(null)
    } catch (requestError) {
      if (!isCurrent()) {
        return
      }

      if (isNotFound(requestError)) {
        setBoard(null)
        return
      }

      onErrorRef.current(requestError, "Unable to load board.")
    } finally {
      if (isCurrent()) {
        setIsLoading(false)
      }
    }
  }, [accessToken, projectId, workspaceId])

  useEffect(() => {
    queueMicrotask(() => {
      setBoard(null)
      setBoardGraph(null)
      void reload()
    })
  }, [reload])

  useEffect(() => {
    if (!accessToken || !board) {
      queueMicrotask(() => setBoardGraph(null))
      return
    }

    let ignore = false

    boardApi
      .getBoardGraph(accessToken, workspaceId, projectId, board.id, {
        maxSize,
        context,
        preferAssigned,
        includeUnassigned,
      })
      .then((graph) => {
        if (!ignore) {
          setBoardGraph(graph)
        }
      })
      .catch(() => {
        if (!ignore) {
          setBoardGraph(null)
        }
      })

    return () => {
      ignore = true
    }
  }, [
    accessToken,
    maxSize,
    board,
    context,
    includeUnassigned,
    preferAssigned,
    projectId,
    workspaceId,
  ])

  // Forecasts belong to the board, not to anyone's planning preferences, so
  // they only reload when the board changes.
  useEffect(() => {
    if (!accessToken || !board) {
      queueMicrotask(() => setMilestones([]))
      return
    }

    let ignore = false

    boardApi
      .getBoardMilestones(accessToken, workspaceId, projectId, board.id)
      .then((loaded) => {
        if (!ignore) {
          setMilestones(loaded)
        }
      })
      .catch(() => {
        if (!ignore) {
          setMilestones([])
        }
      })

    return () => {
      ignore = true
    }
  }, [accessToken, board, projectId, workspaceId])

  // What the forecasts learned is shown with them, and changes as rarely.
  useEffect(() => {
    if (!accessToken || !board) {
      queueMicrotask(() => setLearning(null))
      return
    }

    let ignore = false

    boardApi
      .getBoardLearning(accessToken, workspaceId, projectId, board.id)
      .then((loaded) => {
        if (!ignore) {
          setLearning(loaded)
        }
      })
      .catch(() => {
        if (!ignore) {
          setLearning(null)
        }
      })

    return () => {
      ignore = true
    }
  }, [accessToken, board, projectId, workspaceId])

  return {
    board,
    boardGraph,
    isLoading,
    learning,
    members,
    milestones,
    reload,
    setBoard,
  }
}

type UseCardDependencyAnalysisOptions = BoardScope & {
  board: Board | null
  cardId: string | null
}

export function useCardDependencyAnalysis({
  accessToken,
  workspaceId,
  projectId,
  board,
  cardId,
}: UseCardDependencyAnalysisOptions) {
  const [analysis, setAnalysis] = useState<BoardCardDependencyAnalysis | null>(
    null
  )
  // Loading from the first render, so a board on its way never shows as missing.
  const [isLoading, setIsLoading] = useState(Boolean(accessToken))

  useEffect(() => {
    if (!accessToken || !board || !cardId) {
      queueMicrotask(() => {
        setAnalysis(null)
        setIsLoading(false)
      })
      return
    }

    let ignore = false
    queueMicrotask(() => {
      if (!ignore) {
        setIsLoading(true)
      }
    })

    boardApi
      .getCardDependencyAnalysis(
        accessToken,
        workspaceId,
        projectId,
        board.id,
        cardId
      )
      .then((result) => {
        if (!ignore) {
          setAnalysis(result)
        }
      })
      .catch(() => {
        if (!ignore) {
          setAnalysis(null)
        }
      })
      .finally(() => {
        if (!ignore) {
          setIsLoading(false)
        }
      })

    return () => {
      ignore = true
    }
  }, [accessToken, board, cardId, projectId, workspaceId])

  return { analysis, isLoading }
}

export function isNotFound(error: unknown) {
  return error instanceof ApiError && error.status === 404
}

function nullWhenNotFound(error: unknown): null {
  if (isNotFound(error)) {
    return null
  }

  throw error
}
