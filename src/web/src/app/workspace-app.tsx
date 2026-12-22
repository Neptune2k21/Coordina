import { CircleNotch } from "@phosphor-icons/react"
import {
  Navigate,
  Route,
  Routes,
  useMatch,
  useNavigate,
  useParams,
} from "react-router"

import { AppShell } from "@/app/app-shell"
import { Panel } from "@/components/ui/panel"
import { ProfilePage } from "@/features/auth"
import { ProjectShell, ProjectsPage } from "@/features/projects"
import { MyWorkPage } from "@/features/work"
import {
  WorkspaceJoinPage,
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
  const { activeWorkspace, error, isLoading, workspaces } = useWorkspaces()
  const joinLink = useMatch("/app/join/:code")

  if (isLoading) {
    return (
      <main className="grid min-h-svh place-items-center px-5 ambient">
        <Panel padding="md" className="flex items-center gap-3 text-ink-2">
          <CircleNotch className="size-4 animate-spin" aria-hidden />
          Loading workspaces
        </Panel>
      </main>
    )
  }

  if (error) {
    return (
      <main className="grid min-h-svh place-items-center px-5 ambient">
        <Panel padding="md" className="max-w-md text-danger">
          {error}
        </Panel>
      </main>
    )
  }

  if (joinLink?.params.code) {
    return <WorkspaceJoinPage code={joinLink.params.code} />
  }

  if (workspaces.length === 0 || !activeWorkspace) {
    return <WorkspaceOnboarding />
  }

  return (
    <Routes>
      <Route element={<AppShell />}>
        <Route index element={<MyWorkRoute />} />
        <Route path="projects" element={<ProjectsRoute />} />
        <Route path="projects/:projectId" element={<ProjectRoute />} />
        <Route path="projects/:projectId/:view" element={<ProjectRoute />} />
        <Route
          path="projects/:projectId/docs/:pageId"
          element={<ProjectRoute />}
        />
        <Route path="settings" element={<SettingsRoute />} />
        <Route
          path="workspace-settings"
          element={<Navigate to="/app/settings" replace />}
        />
        <Route path="profile" element={<ProfilePage />} />
        <Route path="*" element={<Navigate to="/app" replace />} />
      </Route>
    </Routes>
  )
}

function MyWorkRoute() {
  const navigate = useNavigate()

  return (
    <MyWorkPage
      onOpenCard={(projectId, cardId) =>
        void navigate(`/app/projects/${projectId}?card=${cardId}`)
      }
      onOpenMilestone={(projectId, cardId) =>
        void navigate(`/app/projects/${projectId}?forecast=${cardId}`)
      }
    />
  )
}

function ProjectsRoute() {
  const navigate = useNavigate()

  return (
    <ProjectsPage
      onOpenProject={(projectId) => void navigate(`/app/projects/${projectId}`)}
      onOpenProjectSettings={(projectId) =>
        void navigate(`/app/projects/${projectId}/settings`)
      }
    />
  )
}

function ProjectRoute() {
  const navigate = useNavigate()
  const { projectId = "", view, pageId } = useParams()
  const isDocs = view === "docs" || pageId !== undefined

  if (view !== undefined && view !== "settings" && view !== "docs") {
    return <Navigate to={`/app/projects/${projectId}`} replace />
  }

  return (
    <ProjectShell
      key={projectId}
      projectId={projectId}
      view={isDocs ? "docs" : view === "settings" ? "settings" : "board"}
      docPageId={pageId}
      onOpenDocPage={(id) =>
        void navigate(`/app/projects/${projectId}/docs${id ? `/${id}` : ""}`)
      }
      onOpenCard={(cardId) =>
        void navigate(`/app/projects/${projectId}?card=${cardId}`)
      }
      onBack={() => void navigate("/app/projects")}
    />
  )
}

function SettingsRoute() {
  const navigate = useNavigate()

  return (
    <WorkspaceSettingsPage
      onWorkspaceDeleted={() => void navigate("/app", { replace: true })}
    />
  )
}
