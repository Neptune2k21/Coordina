import { List } from "@phosphor-icons/react"
import { Dialog as DialogPrimitive } from "radix-ui"
import { useEffect, useRef, useState } from "react"
import { Outlet, useMatch, useNavigate } from "react-router"

import { Sidebar } from "@/app/sidebar"
import { IconButton } from "@/components/ui/button"
import { QuickSwitcher } from "@/features/search"
import { useWorkspaces } from "@/features/workspaces"
import { useShortcut } from "@/lib/shortcuts"
import { cn } from "@/lib/utils"

/** One shell for every signed-in screen: the lit ground, the sidebar, the page. */
export function AppShell() {
  const navigate = useNavigate()
  const { activeWorkspace, activeWorkspaceId } = useWorkspaces()
  const projectId =
    useMatch("/app/projects/:projectId/*")?.params.projectId ?? null
  const isProject = projectId !== null
  const [isNavOpen, setIsNavOpen] = useState(false)
  const [isSwitcherOpen, setIsSwitcherOpen] = useState(false)
  const previousWorkspaceId = useRef(activeWorkspaceId)

  useEffect(() => {
    const previous = previousWorkspaceId.current
    previousWorkspaceId.current = activeWorkspaceId

    if (previous && previous !== activeWorkspaceId && isProject) {
      void navigate("/app/projects")
    }
  }, [activeWorkspaceId, isProject, navigate])

  useShortcut("mod+k", () => setIsSwitcherOpen((isOpen) => !isOpen))
  useShortcut("g w", () => void navigate("/app"))
  useShortcut("g p", () => void navigate("/app/projects"))
  useShortcut("g s", () => void navigate("/app/settings"))

  return (
    <div className="relative h-svh overflow-hidden text-ink ambient">
      <QuickSwitcher
        isOpen={isSwitcherOpen}
        onOpenChange={setIsSwitcherOpen}
        projectId={projectId}
        onJump={(path) => void navigate(path)}
      />
      <div className="grid h-full lg:grid-cols-[272px_minmax(0,1fr)]">
        <aside className="hidden min-h-0 p-3 pr-0 lg:block">
          <Sidebar
            className="h-full"
            onSearch={() => setIsSwitcherOpen(true)}
          />
        </aside>
        <div className="flex min-h-0 min-w-0 flex-col">
          <header className="flex shrink-0 items-center gap-2 px-3 pt-3 lg:hidden">
            <DialogPrimitive.Root open={isNavOpen} onOpenChange={setIsNavOpen}>
              <DialogPrimitive.Trigger asChild>
                <IconButton
                  label="Open navigation"
                  icon={<List />}
                  variant="secondary"
                />
              </DialogPrimitive.Trigger>
              <DialogPrimitive.Portal>
                <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-scrim backdrop-blur-[6px] data-[state=open]:animate-fade-in" />
                <DialogPrimitive.Content className="fixed inset-y-3 left-3 z-50 flex w-[min(300px,calc(100%-1.5rem))] outline-none data-[state=open]:animate-slide-in">
                  <DialogPrimitive.Title className="sr-only">
                    Navigation
                  </DialogPrimitive.Title>
                  <DialogPrimitive.Description className="sr-only">
                    Workspace, projects and settings
                  </DialogPrimitive.Description>
                  <Sidebar
                    className="w-full"
                    onNavigate={() => setIsNavOpen(false)}
                    onSearch={() => {
                      setIsNavOpen(false)
                      setIsSwitcherOpen(true)
                    }}
                  />
                </DialogPrimitive.Content>
              </DialogPrimitive.Portal>
            </DialogPrimitive.Root>
            <span className="truncate font-display text-title-3">
              {activeWorkspace?.name}
            </span>
          </header>
          <div className="min-h-0 flex-1 overflow-y-auto">
            <main
              className={cn(
                "mx-auto w-full",
                isProject
                  ? "px-3 py-3 lg:px-4"
                  : "max-w-[1240px] px-4 py-6 sm:px-6 lg:px-10 lg:py-8"
              )}
            >
              <Outlet />
            </main>
          </div>
        </div>
      </div>
    </div>
  )
}
