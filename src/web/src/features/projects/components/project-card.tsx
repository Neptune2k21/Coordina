import {
  Archive,
  ArrowCounterClockwise,
  CircleNotch,
  DotsThree,
  GearSix,
  Trash,
} from "@phosphor-icons/react"

import { Avatar } from "@/components/ui/avatar"
import { Tag } from "@/components/ui/badge"
import { IconButton } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { ProjectIconMark } from "@/features/projects/components/project-personalization"
import { uiLocale } from "@/lib/locale"
import type { Project } from "@/types/project"

type ProjectCardProps = {
  isMutating: boolean
  isWorkspaceOwner: boolean
  onArchive: (project: Project) => void
  onOpenSettings?: (projectId: string) => void
  onOpen?: (projectId: string) => void
  onPermanentDelete: (project: Project) => void
  onRestore: (project: Project) => void
  project: Project
  sessionUserId: string | null
}

const updatedFormat = new Intl.DateTimeFormat(uiLocale, {
  month: "short",
  day: "numeric",
})

export function ProjectCard({
  isMutating,
  isWorkspaceOwner,
  onArchive,
  onOpenSettings,
  onOpen,
  onPermanentDelete,
  onRestore,
  project,
  sessionUserId,
}: ProjectCardProps) {
  const isProjectOwner = project.projectOwnerId === sessionUserId
  const canManage =
    (isWorkspaceOwner || isProjectOwner) && project.status !== "COMPLETED"
  const owner = project.projectOwnerName ?? "Workspace member"

  return (
    <article className="relative grid content-start gap-3 rounded-md border border-line bg-surface p-4 elevation-1 transition-[translate,box-shadow] duration-(--dur-state) ease-spring-soft hover:-translate-y-0.5 hover:elevation-lift">
      <div className="flex items-start gap-3">
        <ProjectIconMark icon={project.icon} color={project.color} />
        <div className="grid min-w-0 flex-1 gap-1">
          <h3 className="truncate text-body-strong">
            <button
              type="button"
              className="rounded-sm text-left outline-none after:absolute after:inset-0 after:rounded-md after:content-[''] focus-visible:after:shadow-(--focus-ring)"
              onClick={() => onOpen?.(project.id)}
            >
              {project.name}
            </button>
          </h3>
          {project.status !== "ACTIVE" ? (
            <Tag tone={project.status === "COMPLETED" ? "moss" : "neutral"}>
              {project.status === "COMPLETED" ? "Completed" : "Archived"}
            </Tag>
          ) : null}
        </div>
        {canManage || isWorkspaceOwner ? (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <IconButton
                label={`${project.name} actions`}
                size="sm"
                className="relative z-10 -mt-1 -mr-1"
                icon={
                  isMutating ? (
                    <CircleNotch className="animate-spin" />
                  ) : (
                    <DotsThree weight="bold" />
                  )
                }
              />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              {canManage ? (
                <DropdownMenuItem onSelect={() => onOpenSettings?.(project.id)}>
                  <GearSix />
                  Project settings
                </DropdownMenuItem>
              ) : null}
              {canManage && project.status !== "ARCHIVED" ? (
                <DropdownMenuItem onSelect={() => onArchive(project)}>
                  <Archive />
                  Archive project
                </DropdownMenuItem>
              ) : null}
              {canManage && project.status === "ARCHIVED" ? (
                <DropdownMenuItem onSelect={() => onRestore(project)}>
                  <ArrowCounterClockwise />
                  Restore project
                </DropdownMenuItem>
              ) : null}
              {isWorkspaceOwner ? (
                <>
                  {canManage ? <DropdownMenuSeparator /> : null}
                  <DropdownMenuItem
                    tone="danger"
                    onSelect={() => onPermanentDelete(project)}
                  >
                    <Trash />
                    Delete permanently
                  </DropdownMenuItem>
                </>
              ) : null}
            </DropdownMenuContent>
          </DropdownMenu>
        ) : null}
      </div>
      <p className="line-clamp-2 min-h-11 text-body text-ink-2">
        {project.description || "No description yet."}
      </p>
      <footer className="flex items-center gap-2 text-caption text-muted">
        <Avatar name={owner} size="sm" />
        <span className="truncate">{owner}</span>
        <span aria-hidden>·</span>
        <span className="shrink-0">
          Updated {updatedFormat.format(new Date(project.updatedAt))}
        </span>
      </footer>
    </article>
  )
}
