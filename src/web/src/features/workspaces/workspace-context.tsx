import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react"

import { useAuth } from "@/features/auth"
import {
  changeWorkspaceMemberRole,
  createWorkspaceInvite,
  createWorkspace,
  deleteWorkspace,
  joinWorkspace,
  leaveWorkspace,
  listWorkspaceMembers,
  listWorkspaces,
  removeWorkspaceMember,
  renameWorkspace,
} from "@/features/workspaces/workspace-api"
import type {
  Workspace,
  WorkspaceInvite,
  WorkspaceMember,
  WorkspaceRole,
} from "@/types/workspace"

const activeWorkspaceStorageKey = "coordina.activeWorkspaceId"

type WorkspaceContextValue = {
  activeWorkspace: Workspace | null
  activeWorkspaceId: string | null
  error: string | null
  isLoading: boolean
  isMutating: boolean
  workspaces: Workspace[]
  changeMemberRole: (
    workspaceId: string,
    memberUserId: string,
    role: WorkspaceRole
  ) => Promise<WorkspaceMember>
  create: (name: string) => Promise<Workspace>
  createInvite: (workspaceId: string) => Promise<WorkspaceInvite>
  join: (inviteCode: string) => Promise<Workspace>
  leave: (workspaceId: string) => Promise<void>
  listMembers: (workspaceId: string) => Promise<WorkspaceMember[]>
  remove: (workspaceId: string) => Promise<void>
  rename: (workspaceId: string, name: string) => Promise<Workspace>
  removeMember: (workspaceId: string, memberUserId: string) => Promise<void>
  refresh: () => Promise<void>
  setActiveWorkspaceId: (workspaceId: string) => void
}

const WorkspaceContext = createContext<WorkspaceContextValue | null>(null)

export function WorkspaceProvider({ children }: { children: React.ReactNode }) {
  const { session } = useAuth()
  const [workspaces, setWorkspaces] = useState<Workspace[]>([])
  const [activeWorkspaceId, setActiveWorkspaceIdState] = useState<
    string | null
  >(() => localStorage.getItem(activeWorkspaceStorageKey))
  const [isLoading, setIsLoading] = useState(false)
  const [isMutating, setIsMutating] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const persistActiveWorkspaceId = useCallback((workspaceId: string) => {
    localStorage.setItem(activeWorkspaceStorageKey, workspaceId)
    setActiveWorkspaceIdState(workspaceId)
  }, [])

  const reconcileActiveWorkspace = useCallback(
    (nextWorkspaces: Workspace[]) => {
      const storedWorkspaceId = localStorage.getItem(activeWorkspaceStorageKey)
      const nextActiveWorkspace =
        nextWorkspaces.find(
          (workspace) => workspace.id === storedWorkspaceId
        ) ?? nextWorkspaces[0]

      if (nextActiveWorkspace) {
        persistActiveWorkspaceId(nextActiveWorkspace.id)
        return
      }

      localStorage.removeItem(activeWorkspaceStorageKey)
      setActiveWorkspaceIdState(null)
    },
    [persistActiveWorkspaceId]
  )

  // Only a new token reloads the list: a profile change also replaces the
  // session, and reloading would remount the page the user is on.
  const accessToken = session?.accessToken

  const refresh = useCallback(async () => {
    if (!accessToken) {
      setWorkspaces([])
      setActiveWorkspaceIdState(null)
      return
    }

    setIsLoading(true)
    setError(null)

    try {
      const nextWorkspaces = await listWorkspaces(accessToken)
      setWorkspaces(nextWorkspaces)
      reconcileActiveWorkspace(nextWorkspaces)
    } catch (requestError) {
      if (requestError instanceof Error) {
        setError(requestError.message)
      } else {
        setError("Unable to load workspaces.")
      }
    } finally {
      setIsLoading(false)
    }
  }, [accessToken, reconcileActiveWorkspace])

  useEffect(() => {
    queueMicrotask(() => void refresh())
  }, [refresh])

  const setActiveWorkspaceId = useCallback(
    (workspaceId: string) => {
      persistActiveWorkspaceId(workspaceId)
    },
    [persistActiveWorkspaceId]
  )

  const create = useCallback(
    async (name: string) => {
      if (!session) {
        throw new Error("Sign in before creating a workspace.")
      }

      setIsMutating(true)

      try {
        const workspace = await createWorkspace(session.accessToken, name)
        setWorkspaces((current) =>
          [...current, workspace].sort((a, b) => a.name.localeCompare(b.name))
        )
        persistActiveWorkspaceId(workspace.id)
        return workspace
      } finally {
        setIsMutating(false)
      }
    },
    [persistActiveWorkspaceId, session]
  )

  const rename = useCallback(
    async (workspaceId: string, name: string) => {
      if (!session) {
        throw new Error("Sign in before renaming a workspace.")
      }

      setIsMutating(true)

      try {
        const workspace = await renameWorkspace(
          session.accessToken,
          workspaceId,
          name
        )
        setWorkspaces((current) =>
          current
            .map((item) => (item.id === workspace.id ? workspace : item))
            .sort((a, b) => a.name.localeCompare(b.name))
        )
        return workspace
      } finally {
        setIsMutating(false)
      }
    },
    [session]
  )

  const join = useCallback(
    async (inviteCode: string) => {
      if (!session) {
        throw new Error("Sign in before joining a workspace.")
      }

      setIsMutating(true)

      try {
        const workspace = await joinWorkspace(session.accessToken, inviteCode)
        setWorkspaces((current) => {
          const withoutDuplicate = current.filter(
            (item) => item.id !== workspace.id
          )
          return [...withoutDuplicate, workspace].sort((a, b) =>
            a.name.localeCompare(b.name)
          )
        })
        persistActiveWorkspaceId(workspace.id)
        return workspace
      } finally {
        setIsMutating(false)
      }
    },
    [persistActiveWorkspaceId, session]
  )

  const createInvite = useCallback(
    async (workspaceId: string) => {
      if (!session) {
        throw new Error("Sign in before creating an invitation code.")
      }

      setIsMutating(true)

      try {
        return await createWorkspaceInvite(session.accessToken, workspaceId)
      } finally {
        setIsMutating(false)
      }
    },
    [session]
  )

  const listMembers = useCallback(
    async (workspaceId: string) => {
      if (!session) {
        throw new Error("Sign in before listing workspace members.")
      }

      return await listWorkspaceMembers(session.accessToken, workspaceId)
    },
    [session]
  )

  const removeMember = useCallback(
    async (workspaceId: string, memberUserId: string) => {
      if (!session) {
        throw new Error("Sign in before removing a workspace member.")
      }

      setIsMutating(true)

      try {
        await removeWorkspaceMember(
          session.accessToken,
          workspaceId,
          memberUserId
        )
      } finally {
        setIsMutating(false)
      }
    },
    [session]
  )

  const changeMemberRole = useCallback(
    async (workspaceId: string, memberUserId: string, role: WorkspaceRole) => {
      if (!session) {
        throw new Error("Sign in before changing a member's role.")
      }

      setIsMutating(true)

      try {
        const member = await changeWorkspaceMemberRole(
          session.accessToken,
          workspaceId,
          memberUserId,
          role
        )

        // Stepping down changes what this user may do in the workspace.
        if (memberUserId === session.user.id) {
          setWorkspaces((current) =>
            current.map((workspace) =>
              workspace.id === workspaceId
                ? { ...workspace, role: member.role }
                : workspace
            )
          )
        }

        return member
      } finally {
        setIsMutating(false)
      }
    },
    [session]
  )

  const leave = useCallback(
    async (workspaceId: string) => {
      if (!session) {
        throw new Error("Sign in before leaving a workspace.")
      }

      setIsMutating(true)

      try {
        await leaveWorkspace(session.accessToken, workspaceId)
        const nextWorkspaces = workspaces.filter(
          (workspace) => workspace.id !== workspaceId
        )
        setWorkspaces(nextWorkspaces)
        reconcileActiveWorkspace(nextWorkspaces)
      } finally {
        setIsMutating(false)
      }
    },
    [reconcileActiveWorkspace, session, workspaces]
  )

  const remove = useCallback(
    async (workspaceId: string) => {
      if (!session) {
        throw new Error("Sign in before deleting a workspace.")
      }

      setIsMutating(true)

      try {
        await deleteWorkspace(session.accessToken, workspaceId)
        const nextWorkspaces = workspaces.filter(
          (workspace) => workspace.id !== workspaceId
        )
        setWorkspaces(nextWorkspaces)
        reconcileActiveWorkspace(nextWorkspaces)
      } finally {
        setIsMutating(false)
      }
    },
    [reconcileActiveWorkspace, session, workspaces]
  )

  const activeWorkspace =
    workspaces.find((workspace) => workspace.id === activeWorkspaceId) ?? null

  const value = useMemo(
    () => ({
      activeWorkspace,
      activeWorkspaceId,
      changeMemberRole,
      create,
      createInvite,
      error,
      isLoading,
      isMutating,
      join,
      leave,
      listMembers,
      refresh,
      remove,
      removeMember,
      rename,
      setActiveWorkspaceId,
      workspaces,
    }),
    [
      activeWorkspace,
      activeWorkspaceId,
      changeMemberRole,
      create,
      createInvite,
      error,
      isLoading,
      isMutating,
      join,
      leave,
      listMembers,
      refresh,
      remove,
      removeMember,
      rename,
      setActiveWorkspaceId,
      workspaces,
    ]
  )

  return (
    <WorkspaceContext.Provider value={value}>
      {children}
    </WorkspaceContext.Provider>
  )
}

// eslint-disable-next-line react-refresh/only-export-components
export function useWorkspaces() {
  const context = useContext(WorkspaceContext)

  if (!context) {
    throw new Error("useWorkspaces must be used within WorkspaceProvider.")
  }

  return context
}
