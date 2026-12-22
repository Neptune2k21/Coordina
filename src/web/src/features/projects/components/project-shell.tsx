import { ArrowLeft, Gear, Kanban, Notebook } from "@phosphor-icons/react"
import { lazy, Suspense, useCallback, useEffect, useState } from "react"
import { NavLink } from "react-router"

import { Tag } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { ApiError } from "@/lib/api"
import { cn } from "@/lib/utils"
import { useAuth } from "@/features/auth"
import { ProjectIconMark } from "@/features/projects/components/project-personalization"
import { ProjectSettings } from "@/features/projects/components/project-settings"
import { getProject } from "@/features/projects/project-api"
import type { Project } from "@/types/project"
import { ProjectBoard } from "@/features/board"
import { useWorkspaces } from "@/features/workspaces"

// The editor and its languages load when the Docs tab first opens.
const DocsView = lazy(() =>
  import("@/features/docs").then((docs) => ({ default: docs.DocsView }))
)

const CardDocsSection = lazy(() =>
  import("@/features/docs/components/card-docs-section").then((section) => ({
    default: section.CardDocsSection,
  }))
)

type ProjectShellProps = {
  projectId: string
  view: ProjectView
  /** The document open in the Docs view, if any. */
  docPageId?: string
  onOpenDocPage: (pageId: string | null) => void
  onOpenCard: (cardId: string) => void
  onBack: () => void
}

type ProjectView = "board" | "docs" | "settings"

const views: Array<{
  id: ProjectView
  label: string
  path: string
  icon: React.ComponentType<{ className?: string }>
}> = [
  { id: "board", label: "Board", path: "", icon: Kanban },
  { id: "docs", label: "Docs", path: "/docs", icon: Notebook },
  { id: "settings", label: "Settings", path: "/settings", icon: Gear },
]

export function ProjectShell({
  projectId,
  view,
  docPageId,
  onOpenDocPage,
  onOpenCard,
  onBack,
}: ProjectShellProps) {
  const { session } = useAuth()
  const { activeWorkspace, activeWorkspaceId } = useWorkspaces()
  const [project, setProject] = useState<Project | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(false)

  const loadProject = useCallback(async () => {
    if (!session || !activeWorkspaceId) {
      setProject(null)
      return
    }

    setIsLoading(true)
    setError(null)

    try {
      setProject(
        await getProject(session.accessToken, activeWorkspaceId, projectId)
      )
    } catch (requestError) {
      if (requestError instanceof ApiError) {
        setError(requestError.message)
      } else {
        setError("Unable to load project.")
      }
    } finally {
      setIsLoading(false)
    }
  }, [activeWorkspaceId, projectId, session])

  useEffect(() => {
    queueMicrotask(() => {
      setProject(null)
      void loadProject()
    })
  }, [loadProject])

  if (!activeWorkspace || !activeWorkspaceId) {
    return null
  }

  if (isLoading) {
    return <ProjectShellSkeleton />
  }

  if (error || !project) {
    return (
      <Card className="bg-white/82 shadow-[0_24px_70px_rgba(24,24,27,0.08)] backdrop-blur-xl dark:bg-white/[0.055]">
        <CardHeader>
          <CardTitle>Project unavailable</CardTitle>
          <CardDescription>
            {error ??
              "This project could not be found in the active workspace."}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button
            type="button"
            variant="outline"
            className="h-9 rounded-md px-3"
            onClick={onBack}
          >
            <ArrowLeft className="size-4" />
            Back to projects
          </Button>
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="grid grid-cols-1 gap-3">
      <header className="flex flex-wrap items-center gap-3 px-1">
        <ProjectIconMark icon={project.icon} color={project.color} />
        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
          <h1 className="truncate font-display text-title-2">{project.name}</h1>
          {project.status !== "ACTIVE" ? (
            <Tag tone={project.status === "COMPLETED" ? "moss" : "neutral"}>
              {project.status === "COMPLETED" ? "Completed" : "Archived"}
            </Tag>
          ) : null}
        </div>
        <nav
          aria-label="Project views"
          className="inline-flex gap-0.5 rounded-full bg-tray p-[3px]"
        >
          {views.map((item) => {
            const Icon = item.icon

            return (
              <NavLink
                key={item.id}
                to={`/app/projects/${project.id}${item.path}`}
                end
                aria-current={view === item.id ? "page" : undefined}
                className={() =>
                  cn(
                    "inline-flex h-8 items-center gap-1.5 rounded-full px-3.5 text-[14px] font-semibold text-muted transition-[background-color,color,box-shadow] duration-(--dur-state) outline-none hover:text-ink focus-visible:shadow-(--focus-ring) max-sm:px-2.5",
                    view === item.id && "bg-surface text-ink elevation-1"
                  )
                }
              >
                <Icon className="size-4" />
                <span className="max-sm:sr-only">{item.label}</span>
              </NavLink>
            )
          })}
        </nav>
      </header>

      <div className="min-w-0">
        {view === "board" ? (
          <ProjectBoard
            project={project}
            workspace={activeWorkspace}
            renderCardDocs={(card, members) => (
              <Suspense fallback={null}>
                <CardDocsSection
                  key={card.id}
                  projectId={project.id}
                  cardId={card.id}
                  members={members}
                  onOpenPage={onOpenDocPage}
                />
              </Suspense>
            )}
          />
        ) : view === "docs" ? (
          <Suspense
            fallback={<Skeleton className="h-[560px] w-full rounded-xl" />}
          >
            <DocsView
              projectId={project.id}
              pageId={docPageId}
              isReadOnly={project.status === "COMPLETED"}
              onOpenPage={onOpenDocPage}
              onOpenCard={onOpenCard}
            />
          </Suspense>
        ) : (
          <ProjectSettings
            key={project.id}
            project={project}
            onProjectChange={setProject}
            onDeleted={onBack}
          />
        )}
      </div>
    </div>
  )
}

function ProjectShellSkeleton() {
  return (
    <div className="grid gap-4">
      <Skeleton className="h-9 w-80 max-w-full" />
      <Skeleton className="h-12 w-full rounded-md" />
      <div className="grid gap-3 xl:grid-cols-4">
        <Skeleton className="h-64 w-full rounded-lg" />
        <Skeleton className="h-64 w-full rounded-lg" />
        <Skeleton className="h-64 w-full rounded-lg" />
        <Skeleton className="h-64 w-full rounded-lg" />
      </div>
    </div>
  )
}
