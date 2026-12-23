import {
  Gear,
  Kanban,
  ListChecks,
  MagnifyingGlass,
  SignOut,
  UserCircle,
} from "@phosphor-icons/react"
import type * as React from "react"
import { NavLink, useLocation, useNavigate } from "react-router"

import { Avatar } from "@/components/ui/avatar"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Kbd } from "@/components/ui/kbd"
import { useAuth } from "@/features/auth"
import { ProjectDot, useSidebarProjects } from "@/features/projects"
import { WorkspaceSwitcher } from "@/features/workspaces"
import { modKey } from "@/lib/shortcuts"
import { cn } from "@/lib/utils"

function NavItem({
  to,
  end = false,
  icon,
  children,
  onNavigate,
}: {
  to: string
  end?: boolean
  icon: React.ReactNode
  children: React.ReactNode
  onNavigate?: () => void
}) {
  return (
    <li>
      <NavLink
        to={to}
        end={end}
        onClick={onNavigate}
        className={({ isActive }) =>
          cn(
            "flex min-h-9 items-center gap-2.5 rounded-sm px-2.5 text-[14px] font-semibold text-ink-2 transition-[background-color,color,box-shadow] duration-(--dur-state) outline-none hover:bg-tray hover:text-ink focus-visible:shadow-(--focus-ring) [&_svg]:size-[18px] [&_svg]:shrink-0",
            isActive && "bg-surface text-ink elevation-1 [&_svg]:text-moss"
          )
        }
      >
        {icon}
        <span className="min-w-0 flex-1 truncate">{children}</span>
      </NavLink>
    </li>
  )
}

function UserMenu() {
  const { session, signOut } = useAuth()
  const navigate = useNavigate()
  const name = session?.user.name ?? session?.user.email ?? "You"

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label="User actions"
          className="flex w-full min-w-0 items-center gap-2.5 rounded-sm p-1.5 text-left transition-colors duration-(--dur-state) outline-none hover:bg-tray focus-visible:shadow-(--focus-ring) aria-expanded:bg-tray"
        >
          <Avatar name={name} size="md" />
          <span className="grid min-w-0 flex-1">
            <span className="truncate text-[14px] leading-[18px] font-semibold">
              {name}
            </span>
            <span className="truncate text-caption text-muted">
              {session?.user.email}
            </span>
          </span>
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" side="top" className="w-64">
        <DropdownMenuLabel>{session?.user.email}</DropdownMenuLabel>
        <DropdownMenuItem onSelect={() => void navigate("/app/profile")}>
          <UserCircle />
          Profile
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={signOut}>
          <SignOut />
          Sign out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

/** The same navigation on every screen: workspace, My work, projects, settings and the account. */
export function Sidebar({
  className,
  onNavigate,
  onSearch,
}: {
  className?: string
  onNavigate?: () => void
  onSearch: () => void
}) {
  const { pathname } = useLocation()
  const projects = useSidebarProjects(pathname)

  return (
    <nav
      aria-label="Main"
      className={cn("flex flex-col gap-5 rounded-xl p-3 glass", className)}
    >
      <div className="grid gap-2">
        <WorkspaceSwitcher />
        <button
          type="button"
          onClick={onSearch}
          aria-keyshortcuts="Control+K Meta+K"
          className="group flex h-9 items-center gap-2.5 rounded-sm bg-tray px-2.5 text-[14px] text-ink-2 transition-[background-color,color,box-shadow] duration-(--dur-state) outline-none hover:bg-surface hover:text-ink hover:elevation-1 focus-visible:shadow-(--focus-ring)"
        >
          <MagnifyingGlass
            aria-hidden
            className="size-[18px] shrink-0 transition-[color,scale] duration-(--dur-state) ease-spring group-hover:scale-110 group-hover:text-moss"
          />
          <span className="min-w-0 flex-1 text-left">Jump to</span>
          <Kbd aria-hidden>{modKey} K</Kbd>
        </button>
      </div>
      <ul className="grid gap-px">
        <NavItem to="/app" end icon={<ListChecks />} onNavigate={onNavigate}>
          My work
        </NavItem>
        <NavItem
          to="/app/projects"
          end
          icon={<Kanban />}
          onNavigate={onNavigate}
        >
          Projects
        </NavItem>
      </ul>
      {projects.length > 0 ? (
        <section aria-labelledby="sidebar-projects" className="min-h-0">
          <h2
            id="sidebar-projects"
            className="mb-1.5 px-2.5 text-caption font-semibold text-muted"
          >
            Active projects
          </h2>
          <ul className="grid max-h-[40svh] gap-px overflow-y-auto">
            {projects.map((project) => (
              <NavItem
                key={project.id}
                to={`/app/projects/${project.id}`}
                icon={<ProjectDot color={project.color} />}
                onNavigate={onNavigate}
              >
                {project.name}
              </NavItem>
            ))}
          </ul>
        </section>
      ) : null}
      <div className="mt-auto grid gap-2 border-t border-line pt-3">
        <ul>
          <NavItem to="/app/settings" icon={<Gear />} onNavigate={onNavigate}>
            Settings
          </NavItem>
        </ul>
        <UserMenu />
      </div>
    </nav>
  )
}
