import { CaretUpDown, Check, Gear, Plus, SignIn } from "@phosphor-icons/react"
import { useState } from "react"
import { useNavigate } from "react-router"

import { initialsOf } from "@/components/ui/avatar-tone"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { WorkspaceCreateDialog } from "@/features/workspaces/components/workspace-create-dialog"
import { WorkspaceJoinForm } from "@/features/workspaces/components/workspace-join-form"
import { roleLabel } from "@/features/workspaces/role-label"
import { useWorkspaces } from "@/features/workspaces/workspace-context"
import { cn } from "@/lib/utils"

function WorkspaceBadge({
  name,
  small = false,
}: {
  name: string
  small?: boolean
}) {
  return (
    <span
      aria-hidden
      className={cn(
        "grid shrink-0 place-items-center bg-linear-to-br from-moss-hi to-moss font-display font-bold text-on-moss shadow-(--highlight)",
        small
          ? "size-6 rounded-[7px] text-[11px]"
          : "size-[34px] rounded-[10px] text-[14px]"
      )}
    >
      {initialsOf(name)}
    </span>
  )
}

export function WorkspaceSwitcher() {
  const { activeWorkspace, setActiveWorkspaceId, workspaces } = useWorkspaces()
  const navigate = useNavigate()
  const [isCreateWorkspaceOpen, setIsCreateWorkspaceOpen] = useState(false)
  const [isJoinOpen, setIsJoinOpen] = useState(false)
  const name = activeWorkspace?.name ?? "Select a workspace"

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button
            type="button"
            aria-label={`Workspace: ${name}`}
            className="flex w-full min-w-0 items-center gap-2.5 rounded-md py-1.5 pr-2.5 pl-1.5 text-left transition-colors duration-(--dur-state) outline-none hover:bg-tray focus-visible:shadow-(--focus-ring) aria-expanded:bg-tray"
          >
            <WorkspaceBadge name={name} />
            <span className="grid min-w-0 flex-1">
              <span className="truncate text-[14px] leading-[18px] font-bold">
                {name}
              </span>
              {activeWorkspace ? (
                <span className="text-caption text-muted">
                  {roleLabel(activeWorkspace.role)}
                </span>
              ) : null}
            </span>
            <CaretUpDown className="size-4 text-muted" aria-hidden />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="w-72">
          <DropdownMenuLabel>Workspaces</DropdownMenuLabel>
          {workspaces.map((workspace) => (
            <DropdownMenuItem
              key={workspace.id}
              onSelect={() => setActiveWorkspaceId(workspace.id)}
            >
              <WorkspaceBadge name={workspace.name} small />
              <span className="grid min-w-0 flex-1">
                <span className="truncate">{workspace.name}</span>
                <span className="text-caption text-muted">
                  {roleLabel(workspace.role)}
                </span>
              </span>
              {workspace.id === activeWorkspace?.id ? (
                <Check className="text-moss!" weight="bold" />
              ) : null}
            </DropdownMenuItem>
          ))}
          <DropdownMenuSeparator />
          <DropdownMenuItem onSelect={() => void navigate("/app/settings")}>
            <Gear />
            Workspace settings
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => setIsCreateWorkspaceOpen(true)}>
            <Plus />
            Create a workspace
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => setIsJoinOpen(true)}>
            <SignIn />
            Join with a code
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <Dialog open={isJoinOpen} onOpenChange={setIsJoinOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Join a workspace</DialogTitle>
            <DialogDescription>
              Paste the code someone sent you. You join as a member.
            </DialogDescription>
          </DialogHeader>
          <WorkspaceJoinForm
            id="join-workspace-menu"
            onJoined={() => setIsJoinOpen(false)}
          />
        </DialogContent>
      </Dialog>
      <WorkspaceCreateDialog
        open={isCreateWorkspaceOpen}
        trigger="none"
        onOpenChange={setIsCreateWorkspaceOpen}
      />
    </>
  )
}
