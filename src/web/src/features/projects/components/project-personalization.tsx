import {
  Bug,
  CalendarBlank,
  ChartLineUp,
  Code,
  Database,
  Flag,
  FolderOpen,
  GlobeHemisphereWest,
  Kanban,
  Lightning,
  Megaphone,
  RocketLaunch,
  ShieldCheck,
  Sparkle,
  Target,
  UsersThree,
} from "@phosphor-icons/react"
import type { ComponentType } from "react"

import { cn } from "@/lib/utils"

type IconComponent = ComponentType<{
  className?: string
  weight?: "regular" | "bold" | "fill" | "duotone" | "thin" | "light"
}>

type ProjectIconOption = {
  icon: IconComponent
  label: string
  value: string
}

type ProjectColorOption = {
  label: string
  mark: string
  ring: string
  swatch: string
  value: string
}

const projectIconOptions = [
  { value: "kanban", label: "Kanban", icon: Kanban },
  { value: "rocket", label: "Launch", icon: RocketLaunch },
  { value: "target", label: "Goal", icon: Target },
  { value: "calendar", label: "Timeline", icon: CalendarBlank },
  { value: "code", label: "Engineering", icon: Code },
  { value: "database", label: "Data", icon: Database },
  { value: "bug", label: "Bugs", icon: Bug },
  { value: "chart", label: "Metrics", icon: ChartLineUp },
  { value: "users", label: "Team", icon: UsersThree },
  { value: "shield", label: "Security", icon: ShieldCheck },
  { value: "sparkle", label: "Ideas", icon: Sparkle },
  { value: "folder", label: "Folder", icon: FolderOpen },
  { value: "globe", label: "Global", icon: GlobeHemisphereWest },
  { value: "lightning", label: "Fast work", icon: Lightning },
  { value: "flag", label: "Milestone", icon: Flag },
  { value: "megaphone", label: "Marketing", icon: Megaphone },
] satisfies ProjectIconOption[]

const projectColorOptions = [
  {
    value: "slate",
    label: "Slate",
    mark: "bg-project-slate-soft text-project-slate",
    ring: "ring-project-slate",
    swatch: "bg-project-slate",
  },
  {
    value: "teal",
    label: "Teal",
    mark: "bg-project-teal-soft text-project-teal",
    ring: "ring-project-teal",
    swatch: "bg-project-teal",
  },
  {
    value: "sky",
    label: "Sky",
    mark: "bg-project-sky-soft text-project-sky",
    ring: "ring-project-sky",
    swatch: "bg-project-sky",
  },
  {
    value: "indigo",
    label: "Indigo",
    mark: "bg-project-indigo-soft text-project-indigo",
    ring: "ring-project-indigo",
    swatch: "bg-project-indigo",
  },
  {
    value: "rose",
    label: "Rose",
    mark: "bg-project-rose-soft text-project-rose",
    ring: "ring-project-rose",
    swatch: "bg-project-rose",
  },
  {
    value: "amber",
    label: "Amber",
    mark: "bg-project-amber-soft text-project-amber",
    ring: "ring-project-amber",
    swatch: "bg-project-amber",
  },
  {
    value: "emerald",
    label: "Emerald",
    mark: "bg-project-emerald-soft text-project-emerald",
    ring: "ring-project-emerald",
    swatch: "bg-project-emerald",
  },
  {
    value: "violet",
    label: "Violet",
    mark: "bg-project-violet-soft text-project-violet",
    ring: "ring-project-violet",
    swatch: "bg-project-violet",
  },
] satisfies ProjectColorOption[]

function getProjectIconOption(icon?: string | null) {
  return projectIconOptions.find((option) => option.value === icon)
}

function getProjectColorOption(color?: string | null) {
  return projectColorOptions.find((option) => option.value === color)
}

function ProjectIconMark({
  className,
  color,
  icon,
}: {
  className?: string
  color?: string | null
  icon?: string | null
}) {
  const iconOption = getProjectIconOption(icon) ?? projectIconOptions[0]
  const colorOption = getProjectColorOption(color)
  const Icon = iconOption.icon

  return (
    <span
      className={cn(
        "grid size-8 shrink-0 place-items-center rounded-[10px] text-sm",
        colorOption?.mark ?? "bg-surface-2 text-ink-2",
        className
      )}
      title={iconOption.label}
    >
      <Icon className="size-4" weight="bold" />
    </span>
  )
}

function ProjectIconPicker({
  color,
  onChange,
  value,
}: {
  color?: string | null
  onChange: (icon: string) => void
  value: string
}) {
  const selectedMark =
    getProjectColorOption(color)?.mark ?? "bg-moss-soft text-moss"

  return (
    <div role="radiogroup" aria-label="Icon" className="flex flex-wrap gap-1.5">
      {projectIconOptions.map((option) => {
        const Icon = option.icon
        const isSelected = value === option.value

        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-label={option.label}
            aria-checked={isSelected}
            title={option.label}
            onClick={() => onChange(option.value)}
            className={cn(
              "grid size-10 place-items-center rounded-sm transition-[background-color,color,scale] duration-(--dur-state) ease-spring-soft outline-none focus-visible:shadow-(--focus-ring) active:scale-95",
              isSelected
                ? selectedMark
                : "text-muted hover:bg-surface-2 hover:text-ink"
            )}
          >
            <Icon
              className="size-[18px]"
              weight={isSelected ? "bold" : "regular"}
            />
          </button>
        )
      })}
    </div>
  )
}

function ProjectColorPicker({
  onChange,
  value,
}: {
  onChange: (color: string) => void
  value: string
}) {
  return (
    <div
      role="radiogroup"
      aria-label="Color"
      className="flex flex-wrap items-center gap-2.5"
    >
      {projectColorOptions.map((option) => {
        const isSelected = value === option.value

        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-label={option.label}
            aria-checked={isSelected}
            title={option.label}
            onClick={() => onChange(option.value)}
            className={cn(
              "size-7 rounded-full ring-offset-2 ring-offset-surface transition-[scale,box-shadow] duration-(--dur-state) ease-spring-soft outline-none hover:scale-110 focus-visible:shadow-(--focus-ring)",
              option.swatch,
              option.ring,
              isSelected && "ring-2"
            )}
          />
        )
      })}
    </div>
  )
}

/** The project's color as a small dot, for navigation lists. */
function ProjectDot({ color }: { color?: string | null }) {
  return (
    <i
      aria-hidden
      className={cn(
        "m-1 size-2.5 shrink-0 rounded-full",
        getProjectColorOption(color)?.swatch ?? "bg-muted"
      )}
    />
  )
}

export { ProjectColorPicker, ProjectDot, ProjectIconMark, ProjectIconPicker }
