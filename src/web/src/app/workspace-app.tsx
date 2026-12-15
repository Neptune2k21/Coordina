import { CircleNotch } from "@phosphor-icons/react"
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react"

import { SaasShell } from "@/app/saas-shell"
import { Card, CardContent } from "@/components/ui/card"
import { ProfilePage } from "@/features/auth"
import { ProjectShell, ProjectsPage } from "@/features/projects"
import { MyWorkPage } from "@/features/work"
import {
  WorkspaceOnboarding,
  WorkspaceProvider,
  WorkspaceSettingsPage,
  useWorkspaces,
} from "@/features/workspaces"

export function WorkspaceApp() {
  return (
    <WorkspaceProvider>
      <WorkspaceAppContent />
    </WorkspaceProvider>
  )
}

function WorkspaceAppContent() {
  const { activeWorkspace, activeWorkspaceId, error, isLoading, workspaces } =
    useWorkspaces()
  const [currentPath, setCurrentPath] = useState(window.location.pathname)
  const previousWorkspaceId = useRef<string | null>(null)

  useEffect(() => {
    const handlePopState = () => setCurrentPath(window.location.pathname)

    window.addEventListener("popstate", handlePopState)
    return () => window.removeEventListener("popstate", handlePopState)
  }, [])

  const navigate = useCallback((path: string) => {
    window.history.pushState({}, "", path)
    window.dispatchEvent(new PopStateEvent("popstate"))
    setCurrentPath(path)
  }, [])

  const isProjectsPage = currentPath.startsWith("/app/projects")
  const isSettingsPage = currentPath.startsWith("/app/workspace-settings")
  const isProfilePage = currentPath === "/app/profile"
  const projectMatch = /^\/app\/projects\/([^/]+)$/.exec(currentPath)
  const isProjectDetailPage = Boolean(projectMatch)

  useLayoutEffect(() => {
    const previous = previousWorkspaceId.current
    previousWorkspaceId.current = activeWorkspaceId

    if (
      previous &&
      activeWorkspaceId &&
      previous !== activeWorkspaceId &&
      isProjectDetailPage
    ) {
      navigate("/app/projects")
    }
  }, [activeWorkspaceId, isProjectDetailPage, navigate])

  if (isLoading) {
    return (
      <main className="grid min-h-svh place-items-center px-5">
        <Card>
          <CardContent className="flex items-center gap-3 p-5 text-sm text-muted-foreground">
            <CircleNotch className="size-4 animate-spin" />
            Loading workspaces
          </CardContent>
        </Card>
      </main>
    )
  }

  if (error) {
    return (
      <main className="grid min-h-svh place-items-center px-5">
        <Card className="max-w-md border-destructive/30 bg-destructive/5">
          <CardContent className="p-5 text-sm text-destructive">
            {error}
          </CardContent>
        </Card>
      </main>
    )
  }

  if (workspaces.length === 0 || !activeWorkspace) {
    return <WorkspaceOnboarding />
  }

  return (
    <SaasShell currentPath={currentPath} onNavigate={navigate}>
      {projectMatch ? (
        <ProjectShell
          projectId={projectMatch[1]}
          onBack={() => navigate("/app/projects")}
        />
      ) : isProjectsPage ? (
        <ProjectsPage
          onOpenProject={(projectId) => navigate(`/app/projects/${projectId}`)}
        />
      ) : isSettingsPage ? (
        <WorkspaceSettingsPage onWorkspaceDeleted={() => navigate("/app")} />
      ) : isProfilePage ? (
        <ProfilePage />
      ) : (
        <MyWorkPage
          onOpenCard={(projectId, cardId) =>
            navigate(`/app/projects/${projectId}?card=${cardId}`)
          }
        />
      )}
    </SaasShell>
  )
}
