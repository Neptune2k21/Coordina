import { ArrowRight } from "@phosphor-icons/react"
import { Link } from "react-router"

import { Tag } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { EmptyState } from "@/components/ui/empty-state"
import { Skeleton } from "@/components/ui/skeleton"
import { MilestoneGlance } from "@/features/board"
import { ProjectDot } from "@/features/projects"
import { useMyWork } from "@/features/work/use-my-work"
import { useWorkspaces } from "@/features/workspaces"
import { uiLocale } from "@/lib/locale"
import type { MyWorkItem, MyWorkMilestone } from "@/types/work"

type MyWorkPageProps = {
  onOpenCard: (projectId: string, cardId: string) => void
  onOpenMilestone: (projectId: string, cardId: string) => void
}

const todayLabel = new Intl.DateTimeFormat(uiLocale, {
  weekday: "long",
  month: "long",
  day: "numeric",
})
const dueLabel = new Intl.DateTimeFormat(uiLocale, {
  month: "short",
  day: "numeric",
  timeZone: "UTC",
})

/** The morning page: where the milestones stand, then my cards, then the free ones. */
export function MyWorkPage({ onOpenCard, onOpenMilestone }: MyWorkPageProps) {
  const { activeWorkspace } = useWorkspaces()
  const { work, isLoading, error } = useMyWork()

  return (
    <div className="mx-auto grid w-full max-w-4xl gap-8">
      <header className="grid gap-1">
        <h1 className="font-display text-title-1">My work</h1>
        <p className="text-body text-ink-2">
          {todayLabel.format(new Date())}
          {activeWorkspace ? ` · ${activeWorkspace.name}` : ""}
        </p>
      </header>

      {isLoading && !work ? (
        <MyWorkSkeleton />
      ) : error ? (
        <p role="alert" className="text-body text-danger">
          {error}
        </p>
      ) : work ? (
        <MyWorkSections
          work={work}
          onOpenCard={onOpenCard}
          onOpenMilestone={onOpenMilestone}
        />
      ) : null}
    </div>
  )
}

function MyWorkSections({
  work,
  onOpenCard,
  onOpenMilestone,
}: MyWorkPageProps & {
  work: NonNullable<ReturnType<typeof useMyWork>["work"]>
}) {
  const mine = work.next.filter((item) => !item.isUnassigned)
  // A milestone nobody owns is shown above, not offered as a card to take.
  const milestoneIds = new Set(
    work.milestones.map((entry) => entry.milestone.cardId)
  )
  const free = work.next.filter(
    (item) => item.isUnassigned && !milestoneIds.has(item.plan.card.id)
  )
  const more = work.nextTotal - work.next.length
  const hasCards = work.now.length + work.next.length + work.blocked.length > 0

  if (!hasCards && work.milestones.length === 0) {
    return (
      <EmptyState
        title="Nothing on your plate"
        body="Cards assigned to you and the milestones of your projects show up here."
        action={
          <Button asChild variant="primary">
            <Link to="/app/projects">
              Go to projects
              <ArrowRight />
            </Link>
          </Button>
        }
      />
    )
  }

  return (
    <>
      {work.milestones.length > 0 ? (
        <section aria-labelledby="work-milestones" className="grid gap-2">
          <SectionTitle id="work-milestones" count={work.milestones.length}>
            Milestones
          </SectionTitle>
          <ul className="grid gap-1.5">
            {work.milestones.map((entry) => (
              <li key={entry.milestone.cardId}>
                <MilestoneEntry entry={entry} onOpen={onOpenMilestone} />
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {hasCards ? null : (
        <p className="text-body text-ink-2">
          No card for you right now. Cards assigned to you show up here.
        </p>
      )}

      <WorkSection title="Now" items={work.now} onOpenCard={onOpenCard} />
      <WorkSection
        title="Next"
        items={mine}
        onOpenCard={onOpenCard}
        footer={
          more > 0 ? `${more} more ready across your projects.` : undefined
        }
      />
      <WorkSection
        title="Up for grabs"
        hint="Ready, and nobody owns them yet."
        items={free}
        onOpenCard={onOpenCard}
      />
      <WorkSection
        title="Blocked"
        hint="Yours, waiting on another card."
        items={work.blocked}
        onOpenCard={onOpenCard}
      />
    </>
  )
}

function MilestoneEntry({
  entry,
  onOpen,
}: {
  entry: MyWorkMilestone
  onOpen: (projectId: string, cardId: string) => void
}) {
  return (
    <MilestoneGlance
      milestone={entry.milestone}
      context={entry.project.name}
      icon={<ProjectDot color={entry.project.color} />}
      onOpen={() => onOpen(entry.project.id, entry.milestone.cardId)}
    />
  )
}

function SectionTitle({
  id,
  count,
  hint,
  children,
}: {
  id: string
  count: number
  hint?: string
  children: React.ReactNode
}) {
  return (
    <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
      <h2 id={id} className="text-label text-ink-2">
        {children}
      </h2>
      <span className="font-mono text-data-sm text-muted">{count}</span>
      {hint ? <span className="text-caption text-muted">{hint}</span> : null}
    </div>
  )
}

function WorkSection({
  title,
  hint,
  items,
  footer,
  onOpenCard,
}: {
  title: string
  hint?: string
  items: MyWorkItem[]
  footer?: string
  onOpenCard: (projectId: string, cardId: string) => void
}) {
  if (items.length === 0 && !footer) {
    return null
  }

  const id = `work-${title.toLowerCase().replaceAll(" ", "-")}`

  return (
    <section aria-labelledby={id} className="grid gap-2">
      <SectionTitle id={id} count={items.length} hint={hint}>
        {title}
      </SectionTitle>
      {items.length > 0 ? (
        <ol className="grid divide-y divide-line overflow-hidden rounded-md border border-line bg-surface elevation-1">
          {items.map((item) => (
            <li key={item.plan.card.id}>
              <WorkItem item={item} onOpenCard={onOpenCard} />
            </li>
          ))}
        </ol>
      ) : null}
      {footer ? <p className="text-caption text-muted">{footer}</p> : null}
    </section>
  )
}

function WorkItem({
  item,
  onOpenCard,
}: {
  item: MyWorkItem
  onOpenCard: (projectId: string, cardId: string) => void
}) {
  const [reason] = item.plan.reasons

  return (
    <button
      type="button"
      className="grid w-full gap-0.5 px-3.5 py-2.5 text-left transition-colors duration-(--dur-state) outline-none hover:bg-surface-2 focus-visible:shadow-[inset_0_0_0_2px_var(--moss)]"
      onClick={() => onOpenCard(item.project.id, item.plan.card.id)}
    >
      <span className="flex min-w-0 items-center gap-2">
        <span className="min-w-0 flex-1 truncate text-body-strong">
          {item.plan.card.title}
        </span>
        {item.dueDate ? (
          <Tag tone="neutral" className="font-mono">
            {dueLabel.format(new Date(item.dueDate))}
          </Tag>
        ) : null}
      </span>
      <span className="flex min-w-0 items-center gap-1.5 text-caption text-muted">
        <ProjectDot color={item.project.color} />
        <span className="shrink-0">{item.project.name}</span>
        {reason ? <span className="truncate">· {reason}</span> : null}
      </span>
    </button>
  )
}

function MyWorkSkeleton() {
  return (
    <div className="grid gap-3">
      <Skeleton className="h-4 w-24" />
      <Skeleton className="h-14 w-full rounded-md" />
      <Skeleton className="h-14 w-full rounded-md" />
      <Skeleton className="mt-4 h-4 w-16" />
      <Skeleton className="h-28 w-full rounded-md" />
    </div>
  )
}
