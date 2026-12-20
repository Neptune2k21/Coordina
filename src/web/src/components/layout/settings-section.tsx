import { cn } from "@/lib/utils"

type SettingsSectionProps = {
  title: string
  description: React.ReactNode
  tone?: "default" | "danger"
  children: React.ReactNode
}

/** One titled block of a settings page: what it is on the left, its controls on the right. */
export function SettingsSection({
  children,
  description,
  title,
  tone = "default",
}: SettingsSectionProps) {
  return (
    <section
      aria-label={title}
      className={cn(
        "grid gap-4 rounded-lg border bg-surface p-5 elevation-1 md:grid-cols-[minmax(0,15rem)_minmax(0,1fr)] md:gap-8 md:p-6",
        tone === "danger" ? "border-danger/30" : "border-line"
      )}
    >
      <header className="grid content-start gap-1">
        <h2
          className={cn(
            "font-display text-title-3",
            tone === "danger" && "text-danger"
          )}
        >
          {title}
        </h2>
        <p className="text-body text-ink-2">{description}</p>
      </header>
      <div className="grid min-w-0 content-start gap-4">{children}</div>
    </section>
  )
}

/** A settings page's title, with what it belongs to above it. */
export function SettingsHeader({
  kicker,
  title,
  description,
  aside,
}: {
  kicker?: React.ReactNode
  title: React.ReactNode
  description?: React.ReactNode
  aside?: React.ReactNode
}) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-4">
      <div className="grid min-w-0 gap-1">
        {kicker ? <p className="text-label text-muted">{kicker}</p> : null}
        <h1 className="truncate font-display text-title-1">{title}</h1>
        {description ? (
          <p className="text-body text-ink-2">{description}</p>
        ) : null}
      </div>
      {aside}
    </header>
  )
}
